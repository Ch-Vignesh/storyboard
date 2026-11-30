import { randomUUID } from 'node:crypto'

import { TRPCError } from '@trpc/server'
import { z } from 'zod'

import { emptyDoc, flavourForStoryType } from '@/lib/doc/schema'
import { derive } from '@/lib/doc/text'
import { publicId, slugify } from '@/lib/ids'
import {
  authoredStoryboardsWhere,
  loadStoryboard,
  visibleStoryboardsWhere,
} from '@/lib/authz/guard'
import { mainDraftOwnShare } from '@/server/own-share'
import { mainDraftPlaces } from '@/server/places'
import {
  DAILY_LIMITS,
  SIDEBAR_STORIES,
  SOFT_DELETE_GRACE_DAYS,
  STORY_BROWSE_PAGE,
} from '@/lib/schemas/constants'
import { STORY_NOT_FOUND } from '@/lib/authz'
import { DAY_MS, enforce, key, whenToRetry } from '@/server/limits'
import {
  createStoryboardSchema,
  TYPE_FAMILY_COPY,
  updateStoryboardSchema,
  visibilitySchema,
} from '@/lib/schemas/storyboard'
import { logger } from '@/lib/logger'
import { closeOpenRequests } from '@/server/close-requests'
import { storyboardRequestImpact } from '@/server/impact'

import {
  activeProcedure,
  actorFrom,
  createTRPCRouter,
  protectedProcedure,
  publicProcedure,
} from '../init'

const log = logger.child({ router: 'storyboard' })

export const storyboardRouter = createTRPCRouter({
  /**
   * FR-2.1 and FR-2.2. A new storyboard is never a blank slate: it arrives with
   * the main draft, one chapter and one empty section, all in a single
   * transaction so a failure cannot leave a storyboard with no tree.
   */
  create: activeProcedure.input(createStoryboardSchema).mutation(async ({ ctx, input }) => {
    const userId = ctx.session.user.id

    const genres = await ctx.db.genre.findMany({
      where: { id: { in: input.genreIds } },
      select: { id: true },
    })
    if (genres.length !== input.genreIds.length) {
      throw new TRPCError({ code: 'BAD_REQUEST', message: 'Unknown genre.' })
    }

    // FR-13.3 — five in any twenty-four hours (decision 0017). After the input
    // is known to be good: a limit should count the storyboards somebody
    // started, not the times they mistyped a genre.
    await enforce(
      ctx.db,
      key.storyboardsCreated(userId),
      { limit: DAILY_LIMITS.storyboardsCreated, windowMs: DAY_MS },
      (retryAt) =>
        `You can start ${String(DAILY_LIMITS.storyboardsCreated)} stories a day. Try again ${whenToRetry(retryAt)}.`,
    )

    const id = publicId()
    const slug = `${slugify(input.title)}-${id}`
    const flavour = flavourForStoryType(input.type)
    const doc = emptyDoc(flavour)
    const derived = derive(doc)

    const storyboard = await ctx.db.$transaction(async (tx) => {
      const created = await tx.storyboard.create({
        data: {
          publicId: id,
          slug,
          title: input.title,
          type: input.type,
          visibility: input.visibility,
          ownerId: userId,
          // Decision 0007: stamped the moment it is first public, never cleared.
          publicFrom: input.visibility === 'PUBLIC' ? new Date() : null,
          genres: { create: input.genreIds.map((genreId) => ({ genreId })) },
        },
        select: { id: true, slug: true, publicId: true, title: true },
      })

      // FR-2.2 — one main version, one chapter, one empty section.
      const version = await tx.version.create({
        data: {
          storyboardId: created.id,
          name: 'Main draft',
          isMain: true,
          createdById: userId,
        },
        select: { id: true },
      })

      const chapter = await tx.chapter.create({
        data: {
          versionId: version.id,
          lineageId: randomUUID(),
          order: 0,
          title: 'Chapter one',
        },
        select: { id: true },
      })

      const section = await tx.section.create({
        data: {
          chapterId: chapter.id,
          lineageId: randomUUID(),
          order: 0,
          wordCount: 0,
        },
        select: { id: true },
      })

      // The section's first revision, so history starts at the beginning and
      // the editor always has a head to write against.
      const revision = await tx.revision.create({
        data: {
          sectionId: section.id,
          contentJson: doc,
          contentText: derived.contentText,
          wordCount: derived.wordCount,
          contentHash: derived.contentHash,
          source: 'AUTHORED',
          authorId: userId,
        },
        select: { id: true },
      })

      await tx.section.update({
        where: { id: section.id },
        data: { currentRevisionId: revision.id },
      })

      return created
    })

    log.info(
      { event: 'storyboard.create', storyboardId: storyboard.id, userId },
      'storyboard created',
    )
    return storyboard
  }),

  /**
   * The reader's entry point. Returns the storyboard, its chapter list and the
   * permissions the client is allowed to act on — never a raw row, so a
   * component has nothing to decide (architecture section 7).
   *
   * Chapters carry counts only; a chapter's prose is fetched separately so a
   * 120,000-word manuscript never ships in one payload (NFR-1).
   */
  get: publicProcedure
    .input(z.object({ slug: z.string().min(1), versionId: z.string().optional() }))
    .query(async ({ ctx, input }) => {
      const actor = actorFrom(ctx.session, ctx.account)
      const { storyboardId, resource, permissions } = await loadStoryboard(ctx.db, actor, {
        slug: input.slug,
      })

      const storyboard = await ctx.db.storyboard.findUniqueOrThrow({
        where: { id: storyboardId },
        select: {
          id: true,
          publicId: true,
          slug: true,
          title: true,
          logline: true,
          type: true,
          visibility: true,
          state: true,
          rightsNote: true,
          isSeed: true,
          publicFrom: true,
          finishedAt: true,
          lastWrittenAt: true,
          // Item 2.7 — only its authors and a moderator ever get this far on a
          // hidden story; the reader shows them why.
          hiddenAt: true,
          hiddenReason: true,
          createdAt: true,
          // The picture for Co-authors' owner row (phase 16, the StoryTools board).
          owner: {
            select: {
              id: true,
              username: true,
              displayName: true,
              avatarUrl: true,
              avatar: { select: { updatedAt: true } },
            },
          },
          genres: { select: { genre: { select: { id: true, slug: true, name: true } } } },
          collaborators: {
            where: { acceptedAt: { not: null } },
            select: { user: { select: { id: true, username: true, displayName: true } } },
          },
        },
      })

      // The requested version must belong to this storyboard; otherwise a valid
      // id from someone else's storyboard would read through.
      // A removed alternate (FR-10.1, phase 14 item 1.1) is not there either.
      const version = await ctx.db.version.findFirst({
        where: input.versionId
          ? { id: input.versionId, storyboardId, deletedAt: null }
          : { storyboardId, isMain: true },
        // Item 7b.2 — an edition is read at its own address, not as an alternate.
        select: { id: true, name: true, isMain: true, frozenAt: true },
      })
      if (!version) {
        throw new TRPCError({ code: 'NOT_FOUND', message: 'That version does not exist.' })
      }

      const chapters = await ctx.db.chapter.findMany({
        where: { versionId: version.id, deletedAt: null },
        orderBy: { order: 'asc' },
        select: {
          id: true,
          lineageId: true,
          order: true,
          title: true,
          sections: {
            where: { mergedIntoId: null, deletedAt: null },
            orderBy: { order: 'asc' },
            select: { id: true, lineageId: true, order: true, title: true, wordCount: true },
          },
        },
      })

      // Decision 0007's banner should appear only when there is something it is
      // explaining. A storyboard that has always been public has `publicFrom`
      // stamped at creation, so there is no history before it — and telling
      // every reader of every public storyboard that it "was private until"
      // the day it was made is both untrue and faintly alarming.
      const reader = permissions.role !== 'owner' && permissions.role !== 'coauthor'
      const hiddenHistory =
        resource.publicFrom !== null &&
        reader &&
        (await ctx.db.revision.count({
          where: {
            createdAt: { lt: resource.publicFrom },
            section: { chapter: { version: { storyboardId } } },
          },
          take: 1,
        })) > 0
      // Decision 0039 — and the private stretches since, each named only if
      // something was written in it, for the same reason.
      const privateStretches = []
      for (const span of reader ? (resource.privateSpans ?? []) : []) {
        if (!span.endedAt) continue
        const written = await ctx.db.revision.count({
          where: {
            createdAt: { gte: span.startedAt, lt: span.endedAt },
            section: { chapter: { version: { storyboardId } } },
          },
          take: 1,
        })
        if (written > 0) privateStretches.push({ from: span.startedAt, to: span.endedAt })
      }

      // Item 6.17 (FR-9.2, decision 0041) — how much of the main draft is the
      // author's own words, for the header line; nothing for a story nobody
      // else has words in, and nothing on an alternate version.
      const contributed =
        version.isMain &&
        (await ctx.db.credit.count({ where: { storyboardId, type: { not: 'COAUTHOR' } } })) > 0
      const ownShare = contributed ? await mainDraftOwnShare(ctx.db, storyboardId) : null

      // Decision 0044 (item 7b.2) — the reader says when there is a published
      // edition, and which edition a frozen version is.
      const [latestEdition, thisEdition] = await Promise.all([
        ctx.db.publication.findFirst({
          where: { storyboardId },
          orderBy: { number: 'desc' },
          select: { number: true, publishedAt: true },
        }),
        version.frozenAt
          ? ctx.db.publication.findUnique({
              where: { versionId: version.id },
              select: { number: true },
            })
          : null,
      ])

      return {
        storyboard: {
          ...storyboard,
          genres: storyboard.genres.map((entry) => entry.genre),
          coauthors: storyboard.collaborators.map((entry) => entry.user),
          collaborators: undefined,
          wordCount: chapters.reduce(
            (total, chapter) =>
              total + chapter.sections.reduce((sum, section) => sum + section.wordCount, 0),
            0,
          ),
          ownShare,
        },
        version: { ...version, edition: thisEdition?.number ?? null },
        latestEdition,
        chapters,
        permissions,
        /** Decision 0007: the reader may not see the whole chain — and is told
         * so only when part of it is actually hidden from them. */
        historyVisibleFrom: hiddenHistory ? resource.publicFrom : null,
        privateStretches,
      }
    }),

  /**
   * Phase 14, item 8.7 — the address a story is at now, for an address from
   * before a retitling. The address asked for, if it is current: that says
   * nothing new. Otherwise the current one, but only to someone who may read
   * the story, since its new title is in it; anyone else gets null, and the
   * page gives its 404 as for any story they may not read.
   */
  currentSlug: publicProcedure
    .input(z.object({ slug: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const exact = await ctx.db.storyboard.findUnique({
        where: { slug: input.slug },
        select: { id: true },
      })
      if (exact) return input.slug
      const actor = actorFrom(ctx.session, ctx.account)
      try {
        const { storyboardId } = await loadStoryboard(ctx.db, actor, { slug: input.slug })
        const row = await ctx.db.storyboard.findUniqueOrThrow({
          where: { id: storyboardId },
          select: { slug: true },
        })
        return row.slug
      } catch (error) {
        if (error instanceof TRPCError && error.code === 'NOT_FOUND') return null
        throw error
      }
    }),

  /**
   * FR-15.3 (phase 14, item 7.7) — whether a story is a seeded example, for
   * the line under the header on its pages. Read with the story's own read
   * right: a story this person may not read is not found, as everywhere.
   */
  isExample: publicProcedure
    .input(z.object({ slug: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const actor = actorFrom(ctx.session, ctx.account)
      const { storyboardId } = await loadStoryboard(ctx.db, actor, { slug: input.slug })
      const row = await ctx.db.storyboard.findUniqueOrThrow({
        where: { id: storyboardId },
        select: { isSeed: true },
      })
      return row.isSeed
    }),

  /** FR-11.1 region one: storyboards you are writing, owned or co-authored. */
  listMine: protectedProcedure.query(async ({ ctx }) => {
    const userId = ctx.session.user.id
    const rows = await ctx.db.storyboard.findMany({
      where: authoredStoryboardsWhere(userId),
      // Item 7.6 — most recently written first; `updatedAt` moves with
      // settings, never with writing.
      orderBy: [{ lastWrittenAt: { sort: 'desc', nulls: 'last' } }, { updatedAt: 'desc' }],
      select: {
        id: true,
        slug: true,
        title: true,
        type: true,
        visibility: true,
        state: true,
        isSeed: true,
        hiddenAt: true,
        ownerId: true,
        updatedAt: true,
        lastWrittenAt: true,
        genres: { select: { genre: { select: { id: true, name: true } } } },
        // Phase 16, item C.4 — "3 open for help" on the story's card on Home.
        _count: { select: { requests: { where: { state: { in: ['OPEN', 'ANSWERED'] } } } } },
        versions: {
          where: { isMain: true },
          select: {
            chapters: {
              where: { deletedAt: null },
              select: {
                sections: {
                  where: { mergedIntoId: null, deletedAt: null },
                  select: { wordCount: true },
                },
              },
            },
          },
        },
      },
    })

    return rows.map((row) => ({
      id: row.id,
      slug: row.slug,
      title: row.title,
      type: row.type,
      visibility: row.visibility,
      state: row.state,
      isSeed: row.isSeed,
      updatedAt: row.updatedAt,
      lastWrittenAt: row.lastWrittenAt,
      role: row.ownerId === userId ? ('owner' as const) : ('coauthor' as const),
      genres: row.genres.map((entry) => entry.genre),
      openRequests: row._count.requests,
      wordCount:
        row.versions[0]?.chapters.reduce(
          (total, chapter) =>
            total + chapter.sections.reduce((sum, section) => sum + section.wordCount, 0),
          0,
        ) ?? 0,
    }))
  }),

  /**
   * Phase 16, item B.1 — "Your stories" in the member's sidebar: the ones they
   * write, most recently written first, as `listMine` orders them, and
   * whether there are more. The sidebar is drawn on every page, so this reads
   * four columns of a few rows and no word counts.
   */
  recentMine: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.storyboard.findMany({
      where: authoredStoryboardsWhere(ctx.session.user.id),
      orderBy: [{ lastWrittenAt: { sort: 'desc', nulls: 'last' } }, { updatedAt: 'desc' }],
      take: SIDEBAR_STORIES + 1,
      // The state, so Home carries on with one that can still be written in.
      select: { id: true, slug: true, title: true, type: true, state: true },
    })
    return { stories: rows.slice(0, SIDEBAR_STORIES), more: rows.length > SIDEBAR_STORIES }
  }),

  /**
   * Phase 16, item D.5 — where "Continue writing" opens, from Home and from a
   * story's header: the editor at the section of the main draft this person
   * last wrote in, or, if they have written nothing here yet, the one anyone
   * last wrote in. Both sent chapter one, section one, wherever the writing
   * had got to. Null for anyone who may not write here, and for a story with
   * no revision at all (every story is made with one).
   */
  continueAt: protectedProcedure
    .input(z.object({ slug: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const actor = actorFrom(ctx.session, ctx.account)
      const { storyboardId, permissions } = await loadStoryboard(ctx.db, actor, {
        slug: input.slug,
      })
      if (!permissions.canEdit) return null
      const inMainDraft = {
        deletedAt: null,
        mergedIntoId: null,
        chapter: { deletedAt: null, version: { storyboardId, isMain: true, deletedAt: null } },
      }
      const latest = (authorId?: string) =>
        ctx.db.revision.findFirst({
          where: { section: inMainDraft, ...(authorId ? { authorId } : {}) },
          orderBy: [{ createdAt: 'desc' }, { id: 'desc' }],
          select: { section: { select: { lineageId: true } } },
        })
      const row = (await latest(ctx.session.user.id)) ?? (await latest())
      if (!row) return null
      const lineage = row.section.lineageId
      const place = (await mainDraftPlaces(ctx.db, storyboardId, [lineage])).get(lineage)
      return place ? `${place.path}/edit` : null
    }),

  /** Title, logline, genres and the rights note (FR-2.1, FR-14.5). */
  update: activeProcedure.input(updateStoryboardSchema).mutation(async ({ ctx, input }) => {
    const actor = actorFrom(ctx.session, ctx.account)
    const { storyboardId } = await loadStoryboard(
      ctx.db,
      actor,
      { id: input.storyboardId },
      'storyboard:edit',
    )

    if (input.genreIds) {
      const genres = await ctx.db.genre.findMany({
        where: { id: { in: input.genreIds } },
        select: { id: true },
      })
      if (genres.length !== input.genreIds.length) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: 'Unknown genre.' })
      }
    }

    // Phase 14, item 8.4 (FR-2.1, D-16) — the type changes within its family
    // only: prose to prose, script to script. The sections are written in one
    // family's blocks (FR-4.2); across, every one would have to be rewritten.
    if (input.type !== undefined) {
      const current = await ctx.db.storyboard.findUniqueOrThrow({
        where: { id: storyboardId },
        select: { type: true },
      })
      const family = flavourForStoryType(current.type)
      if (family !== flavourForStoryType(input.type)) {
        throw new TRPCError({ code: 'BAD_REQUEST', message: TYPE_FAMILY_COPY[family] })
      }
    }

    // Item 8.7 — a new title, a new address; the old one goes on finding it
    // by its `publicId`, and redirects.
    const { publicId: storyPublicId } = await ctx.db.storyboard.findUniqueOrThrow({
      where: { id: storyboardId },
      select: { publicId: true },
    })
    return ctx.db.$transaction(async (tx) => {
      if (input.genreIds) {
        await tx.storyboardGenre.deleteMany({ where: { storyboardId } })
        await tx.storyboardGenre.createMany({
          data: input.genreIds.map((genreId) => ({ storyboardId, genreId })),
        })
      }
      return tx.storyboard.update({
        where: { id: storyboardId },
        data: {
          ...(input.title === undefined
            ? {}
            : { title: input.title, slug: `${slugify(input.title)}-${storyPublicId}` }),
          ...(input.logline === undefined ? {} : { logline: input.logline }),
          ...(input.rightsNote === undefined ? {} : { rightsNote: input.rightsNote }),
          ...(input.type === undefined ? {} : { type: input.type }),
        },
        select: { id: true, slug: true, title: true, logline: true, rightsNote: true },
      })
    })
  }),

  /**
   * FR-2.7, owner only. Going public stamps `publicFrom` once and never clears
   * it (decision 0007) — once a revision has been publicly readable, pretending
   * it can be unseen is exactly the false protection FR-13.6 forbids. Each
   * private stretch after that is recorded (decision 0039): what was written
   * in it was never public, and stays with the authors.
   *
   * Going private closes the open requests and tells their helpers, below.
   */
  setVisibility: activeProcedure
    .input(z.object({ storyboardId: z.string().min(1), visibility: visibilitySchema }))
    .mutation(async ({ ctx, input }) => {
      const actor = actorFrom(ctx.session, ctx.account)
      const { storyboardId, resource } = await loadStoryboard(
        ctx.db,
        actor,
        { id: input.storyboardId },
        'storyboard:setVisibility',
      )

      const goingPublic = input.visibility === 'PUBLIC'
      const updated = await ctx.db.$transaction(async (tx) => {
        const now = new Date()
        const row = await tx.storyboard.update({
          where: { id: storyboardId },
          data: {
            visibility: input.visibility,
            ...(goingPublic && resource.publicFrom === null ? { publicFrom: now } : {}),
          },
          select: { id: true, visibility: true, publicFrom: true },
        })
        // Decision 0039 — once it has been public, a private stretch is
        // recorded, so what is written in it stays private when the story is
        // public again. Opened on the way in (only if none is open: setting
        // private twice is one stretch), closed on the way out.
        if (!goingPublic && resource.publicFrom !== null) {
          const open = await tx.privateSpan.count({ where: { storyboardId, endedAt: null } })
          if (open === 0) await tx.privateSpan.create({ data: { storyboardId, startedAt: now } })
        }
        if (goingPublic) {
          await tx.privateSpan.updateMany({
            where: { storyboardId, endedAt: null },
            data: { endedAt: now },
          })
        }
        return row
      })

      /*
       * FR-2.7's second half. Going private closes every open request and tells
       * anyone with a suggestion in flight.
       *
       * This is the half that matters most and was missing longest. A public
       * storyboard turning private does not merely close the door on new work —
       * it 404s for everybody who is not an author, so a contributor who was
       * part-way through a suggestion loses the request, the passage and the
       * context all at once, with no way to ask what happened. The notification
       * is the only thing standing between that and an evening wasted.
       */
      const closed = goingPublic ? 0 : await closeOpenRequests(ctx.db, storyboardId)

      log.info(
        { event: 'storyboard.setVisibility', storyboardId, visibility: input.visibility, closed },
        'visibility changed',
      )
      return updated
    }),

  /**
   * FR-14.1 — the author says it is finished.
   *
   * A finished storyboard closes its open requests: leaving them open would be
   * an invitation the author has just withdrawn, and somebody would spend an
   * evening on a suggestion nobody can accept. Everything else stays exactly
   * where it is — the history, the credits, the spin-offs — because finished is
   * a statement about the draft, not about the record.
   *
   * Reversible, and deliberately so. A writer who marks a novel finished and
   * then sees a typo should not have to justify themselves to a dialog box.
   */
  markFinished: activeProcedure
    .input(z.object({ storyboardId: z.string().min(1), finished: z.boolean() }))
    .mutation(async ({ ctx, input }) => {
      const actor = actorFrom(ctx.session, ctx.account)
      // The same capability as changing visibility: it is the author's
      // statement about their own work, and a co-author does not make it.
      const { storyboardId } = await loadStoryboard(
        ctx.db,
        actor,
        { id: input.storyboardId },
        'storyboard:setVisibility',
      )

      const updated = await ctx.db.$transaction(async (tx) => {
        const storyboard = await tx.storyboard.update({
          where: { id: storyboardId },
          data: input.finished
            ? { state: 'FINISHED', finishedAt: new Date() }
            : { state: 'ACTIVE', finishedAt: null },
          select: { id: true, slug: true, state: true, finishedAt: true },
        })

        return storyboard
      })

      // FR-14.1 — a finished storyboard closes its open requests, and now says
      // so. Outside the transaction: notifications are not part of the decision
      // and a mail table should never be able to roll back a state change.
      if (input.finished) await closeOpenRequests(ctx.db, storyboardId)

      log.info(
        { event: 'storyboard.markFinished', storyboardId, finished: input.finished },
        input.finished ? 'storyboard marked finished' : 'storyboard reopened',
      )
      return updated
    }),

  /**
   * FR-2.6 — soft delete with a 30-day grace. The contributors whose work is
   * affected are named by `deletionImpact` so the confirmation can list them;
   * this procedure only records the decision.
   */
  delete: activeProcedure
    .input(z.object({ storyboardId: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const actor = actorFrom(ctx.session, ctx.account)
      const { storyboardId } = await loadStoryboard(
        ctx.db,
        actor,
        { id: input.storyboardId },
        'storyboard:delete',
      )

      const updated = await ctx.db.storyboard.update({
        where: { id: storyboardId },
        data: { deletedAt: new Date(), state: 'DELETED' },
        select: { id: true, deletedAt: true },
      })

      // Its requests close, and whoever was answering them is told, as when a
      // story goes private: a deleted story is a 404 to them, and was without
      // a word until the 2026-10-16 spec review.
      const closed = await closeOpenRequests(ctx.db, storyboardId)

      log.info({ event: 'storyboard.delete', storyboardId, closed }, 'storyboard soft-deleted')
      return updated
    }),

  /**
   * FR-2.6 — the owner's stories deleted and not yet removed for good, so they
   * can be brought back. Nothing listed them until the 2026-10-16 spec review,
   * so `restore` had no caller and the grace period was a promise only.
   */
  listDeleted: protectedProcedure.query(async ({ ctx }) => {
    const rows = await ctx.db.storyboard.findMany({
      where: { ownerId: ctx.session.user.id, deletedAt: { not: null } },
      orderBy: { deletedAt: 'desc' },
      select: { id: true, title: true, deletedAt: true },
    })
    return rows.map((row) => ({
      id: row.id,
      title: row.title,
      /** When the daily purge takes it (FR-2.6). */
      goneAfter: new Date(
        (row.deletedAt ?? new Date()).getTime() + SOFT_DELETE_GRACE_DAYS * 24 * 60 * 60 * 1000,
      ),
    }))
  }),

  /** Undo a soft delete inside the grace period. */
  restore: activeProcedure
    .input(z.object({ storyboardId: z.string().min(1) }))
    .mutation(async ({ ctx, input }) => {
      const userId = ctx.session.user.id
      // The guard refuses writes to a deleted storyboard by design, so this one
      // procedure checks ownership directly. It is the only way back.
      const row = await ctx.db.storyboard.findUnique({
        where: { id: input.storyboardId },
        select: { id: true, ownerId: true, deletedAt: true, finishedAt: true },
      })
      if (row?.ownerId !== userId || row.deletedAt === null) {
        throw new TRPCError({ code: 'NOT_FOUND', message: STORY_NOT_FOUND })
      }

      // Back as it was: deleting does not unfinish a story, and `finishedAt`
      // survives it. Restore made every story active until the 2026-10-16
      // spec review.
      return ctx.db.storyboard.update({
        where: { id: row.id },
        data: { deletedAt: null, state: row.finishedAt ? 'FINISHED' : 'ACTIVE' },
        select: { id: true, slug: true },
      })
    }),

  /**
   * FR-2.6 — who is affected by deleting this. The confirmation names them,
   * because "3 contributors" is a number and "Leah, Arjun and Maya" is a
   * decision.
   */
  /**
   * Phase 14, item 5.4 — what making the story private would do: the open
   * requests that close, and the people with a draft or a waiting suggestion
   * who are told. Read with the right the switch itself needs.
   */
  privacyImpact: protectedProcedure
    .input(z.object({ storyboardId: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const actor = actorFrom(ctx.session, ctx.account)
      const { storyboardId } = await loadStoryboard(
        ctx.db,
        actor,
        { id: input.storyboardId },
        'storyboard:setVisibility',
      )
      return storyboardRequestImpact(ctx.db, storyboardId)
    }),

  deletionImpact: protectedProcedure
    .input(z.object({ storyboardId: z.string().min(1) }))
    .query(async ({ ctx, input }) => {
      const actor = actorFrom(ctx.session, ctx.account)
      const { storyboardId } = await loadStoryboard(
        ctx.db,
        actor,
        { id: input.storyboardId },
        'storyboard:delete',
      )

      const credits = await ctx.db.credit.findMany({
        where: { storyboardId },
        select: {
          contributor: { select: { id: true, username: true, displayName: true } },
        },
        distinct: ['contributorId'],
      })

      return { contributors: credits.map((credit) => credit.contributor) }
    }),

  /** Titles and authors only — FR-11.6 defers anything more than this. */
  browse: publicProcedure
    .input(
      z
        .object({
          take: z
            .number()
            .int()
            .min(1)
            .max(STORY_BROWSE_PAGE.max)
            .default(STORY_BROWSE_PAGE.default),
        })
        .optional(),
    )
    .query(async ({ ctx, input }) => {
      const actor = actorFrom(ctx.session, ctx.account)
      return ctx.db.storyboard.findMany({
        where: visibleStoryboardsWhere(actor),
        orderBy: { createdAt: 'desc' },
        take: input?.take ?? 20,
        select: {
          id: true,
          slug: true,
          title: true,
          logline: true,
          type: true,
          isSeed: true,
          owner: { select: { username: true, displayName: true } },
          genres: { select: { genre: { select: { id: true, name: true } } } },
        },
      })
    }),
})
