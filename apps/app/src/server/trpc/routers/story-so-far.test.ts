/**
 * FR-5.4, amended by decision 0057 — "the story so far" taken from up to three
 * of the story's own sections: in reading order whatever order they are asked
 * in, cut to the last 500 words where longer, and only for someone who may
 * open a request on the story.
 *
 * Needs a real Postgres, so it skips when DATABASE_URL is unset. CI runs it.
 */
import { randomUUID } from 'node:crypto'

import { createPrismaClient, type PrismaClient } from '@storyboard/db'
import { afterAll, beforeAll, describe, expect, it, vi } from 'vitest'

vi.mock('@/auth', () => ({ auth: async () => null }))

const databaseUrl = process.env.DATABASE_URL

describe.skipIf(!databaseUrl)('the story so far, from sections (decision 0057)', () => {
  let db: PrismaClient
  const run = randomUUID().replaceAll('-', '').slice(0, 8)
  const people: Array<{ id: string; username: string }> = []
  const stories: string[] = []

  async function person(label: string) {
    const username = `ssf-${label}-${run}`
    const row = await db.user.create({
      data: { email: `${username}@example.test`, username, emailVerifiedAt: new Date() },
      select: { id: true },
    })
    const entry = { id: row.id, username }
    people.push(entry)
    return entry
  }

  /** A public story whose chapters hold sections with the given texts, in order. */
  async function story(ownerId: string, chapters: string[][]) {
    const storyboard = await db.storyboard.create({
      data: {
        publicId: `ssf${String(stories.length)}${run}`.slice(0, 12),
        slug: `story-so-far-${String(stories.length)}-${run}`,
        title: 'The story so far',
        type: 'NOVEL',
        visibility: 'PUBLIC',
        publicFrom: new Date(),
        ownerId,
      },
      select: { id: true },
    })
    stories.push(storyboard.id)
    const version = await db.version.create({
      data: { storyboardId: storyboard.id, name: 'Main draft', isMain: true, createdById: ownerId },
      select: { id: true },
    })
    const sectionIds: string[][] = []
    for (const [chapterIndex, texts] of chapters.entries()) {
      const chapter = await db.chapter.create({
        data: {
          versionId: version.id,
          lineageId: randomUUID(),
          order: chapterIndex,
          title: `Chapter ${String(chapterIndex + 1)}`,
        },
        select: { id: true },
      })
      const ids: string[] = []
      for (const [sectionIndex, text] of texts.entries()) {
        const section = await db.section.create({
          data: {
            chapterId: chapter.id,
            lineageId: randomUUID(),
            order: sectionIndex,
            wordCount: 0,
          },
          select: { id: true },
        })
        const revision = await db.revision.create({
          data: {
            sectionId: section.id,
            contentJson: { type: 'doc', content: [] },
            contentText: text,
            wordCount: text.split(/\s+/u).length,
            contentHash: randomUUID().replaceAll('-', '').padEnd(64, '0'),
            source: 'AUTHORED',
            authorId: ownerId,
          },
          select: { id: true },
        })
        await db.section.update({
          where: { id: section.id },
          data: { currentRevisionId: revision.id },
        })
        ids.push(section.id)
      }
      sectionIds.push(ids)
    }
    return sectionIds
  }

  async function as(who: { id: string; username: string }) {
    const { createCallerFactory } = await import('../init')
    const { appRouter } = await import('./_app')
    return createCallerFactory(appRouter)({
      db,
      session: { user: { id: who.id, username: who.username, onboarded: true }, expires: '' },
      account: {
        status: 'ACTIVE',
        isAdmin: false,
        role: 'USER' as const,
        grants: [],
        deletionRequestedAt: null,
        username: who.username,
      },
      headers: new Headers(),
    })
  }

  beforeAll(() => {
    db = createPrismaClient({ log: [] })
  })

  afterAll(async () => {
    await db.$transaction(async (tx) => {
      await tx.$executeRawUnsafe(`select set_config('storyboard.hard_delete', 'on', true)`)
      const where = { chapter: { version: { storyboardId: { in: stories } } } }
      await tx.section.updateMany({ where, data: { currentRevisionId: null } })
      await tx.revision.deleteMany({ where: { section: where } })
      await tx.section.deleteMany({ where })
      await tx.chapter.deleteMany({ where: { version: { storyboardId: { in: stories } } } })
      await tx.version.deleteMany({ where: { storyboardId: { in: stories } } })
      await tx.storyboard.deleteMany({ where: { id: { in: stories } } })
      await tx.user.deleteMany({ where: { id: { in: people.map((entry) => entry.id) } } })
    })
    await db.$disconnect()
  })

  it('takes the chosen sections in reading order, one after another', async () => {
    const owner = await person('a')
    const [[first, second] = [], [third] = []] = await story(owner.id, [
      ['The harbour was empty.', 'Nobody came that morning.'],
      ['She wrote the date anyway.'],
    ])
    const call = await as(owner)
    // Asked for out of order, given back in the order they are read.
    const got = await call.request.storySoFar({ sectionIds: [third!, first!, second!] })
    expect(got).toEqual({
      text: 'The harbour was empty.\n\nNobody came that morning.\n\nShe wrote the date anyway.',
      trimmed: false,
    })
  })

  it('keeps the last 500 words of a longer one', async () => {
    const owner = await person('b')
    const long = Array.from({ length: 400 }, (_, index) => `w${String(index)}`).join(' ')
    const [[first, second] = []] = await story(owner.id, [[long, `${long} end`]])
    const call = await as(owner)
    const { countWords } = await import('@/lib/schemas/help')
    const got = await call.request.storySoFar({ sectionIds: [first!, second!] })
    expect(got.trimmed).toBe(true)
    expect(countWords(got.text)).toBe(500)
    expect(got.text.endsWith('w399 end')).toBe(true)
  })

  it('takes three at most, and only for someone who may open a request', async () => {
    const owner = await person('c')
    const reader = await person('d')
    const [ids = []] = await story(owner.id, [['One.', 'Two.', 'Three.', 'Four.']])
    await expect((await as(owner)).request.storySoFar({ sectionIds: ids })).rejects.toThrow()
    await expect(
      (await as(reader)).request.storySoFar({ sectionIds: ids.slice(0, 1) }),
    ).rejects.toThrow()
  })

  it('takes them from one story', async () => {
    const owner = await person('e')
    const [[mine] = []] = await story(owner.id, [['Mine.']])
    const [[other] = []] = await story(owner.id, [['Another story.']])
    await expect(
      (await as(owner)).request.storySoFar({ sectionIds: [mine!, other!] }),
    ).rejects.toThrow(/one story/u)
  })
})
