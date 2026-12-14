'use client'

import { Button } from '@storyboard/ui/components/button'
import { Chip } from '@storyboard/ui/components/chip'
import { Notice, noticeLinkClass } from '@storyboard/ui/components/notice'
import { BrandMark } from '@storyboard/ui/components/wordmark'
import { cn } from '@storyboard/ui/cn'
import { useQuery } from '@tanstack/react-query'
import type { inferRouterOutputs } from '@trpc/server'
import { useEffect, useRef, useState } from 'react'

import { CopyLink } from '@/components/copy-link'
import { ExampleLabel } from '@/components/example-label'
import { HeaderMenu } from '@/components/header-menu'
import { HeaderPopover, popoverItemClass } from '@/components/header-popover'
import { Icon } from '@/components/icons'
import Link from '@/components/link'
import { Manuscript } from '@/components/manuscript'
import { ReadingControls } from '@/components/reading-controls'
import { ReportButton } from '@/components/report-button'
import { SiteFooter } from '@/components/site-footer'
import { signOutAction } from '@/components/site-header-actions'
import { UserAvatar } from '@/components/user-avatar'
import { flavourForStoryType } from '@/lib/doc/schema'
import { ownShareSentence } from '@/lib/own-share'
import { nameOf, type Person } from '@/lib/people'
import type { Reading } from '@/lib/reading'
import { REQUEST_KINDS } from '@/lib/schemas/help'
import { STORY_TYPE_LABELS } from '@/lib/schemas/storyboard'
import { formatInZone } from '@/lib/time-zone'
import {
  REQUEST_KIND_EDGE,
  REQUEST_KIND_HIGHLIGHT,
  REQUEST_KIND_INK,
  REQUEST_KIND_TONE,
} from '@/lib/tones'
import type { AppRouter } from '@/server/trpc/routers/_app'
import { useTRPC } from '@/trpc/client'

import { LineageBanner } from './lineage-banner'

type StoryboardData = inferRouterOutputs<AppRouter>['storyboard']['get']
type MarginRequest = inferRouterOutputs<AppRouter>['request']['listForStoryboard'][number]

/** Item 7.3 — one person in the contributors strip, worded on the server. */
export type StripPerson = {
  key: string
  person: Person
  name: string
  /** Their profile, when there is one to link to (decision 0013). */
  href: string | null
  line: string
}

/** Phase 16, item C.6 — who is reading, for the account end of the header. */
export type ReaderAccount = { username: string; name: string; person: Person }

/** Where a section reads, counted from 0 here and from 1 in its address. */
type Position = { chapterId: string; chapterIndex: number; sectionIndex: number }

type Located = { request: MarginRequest; position: Position }

/**
 * Item 7.1 — how long a passage stays marked after its margin card, or its
 * address, took the reader to it, unless they do something first.
 */
const HIGHLIGHT_MS = 2500

/** The header's quiet buttons and links (the Reader board's `.btn`). */
const headerButton =
  'inline-flex min-h-10 items-center gap-2 rounded-control px-3 text-[14px] font-semibold whitespace-nowrap text-ink-soft no-underline transition-colors hover:bg-mist hover:text-ink'

/** A label over a column: "Contents", "In the margin". */
const columnLabel = 'text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase'

/**
 * The reader (screen 5), drawn as the Reader board (phase 16, item C.6): a
 * header of its own with the reading controls, the contents rail, the page,
 * and the margin of open requests tied to their passages by a leader rule.
 * The page is the one thing the reader's choice of paper, sepia or night
 * colours (R-2); everything around it stays as it is.
 */
export function ReaderShell({
  data,
  signedIn,
  home,
  account,
  notice,
  startAt,
  contributors,
  reading,
  lastWritten,
  edition,
  publishedNote,
  timeZone,
}: {
  data: StoryboardData
  signedIn: boolean
  /** Where the mark leads: Home for a member, Browse for a guest (item 4.10). */
  home: string
  /** Item 4.1 — the account end of the header; none for a guest. */
  account: ReaderAccount | null
  /** Shown under the header, across the page: the deletion banner (item 1.5). */
  notice?: React.ReactNode
  /** A chapter's or a section's address was followed (SRS section 4). */
  startAt?: { chapterId: string; sectionId?: string }
  /** Item 7.3 — the strip in the margin; none on a finished story. */
  contributors?: { total: number; people: StripPerson[] } | null
  /** Item 7.5 — the type size, line height and page the page was drawn at. */
  reading: Reading
  /** Item 7.6 — "last written on 9 September", in the reader's zone. */
  lastWritten?: string | null
  /**
   * Decision 0044 (item 7b.2) — reading a published edition: a still page,
   * like a finished story's, whose chapter links stay inside the edition.
   */
  edition?: { line: string; note: string | null; base: string; current: boolean } | null
  /** Item 7b.2 — on the working draft, the published edition there is. */
  publishedNote?: { text: string; href: string } | null
  /** Item 1.18 — the reader's zone, so the server and the browser draw the same days. */
  timeZone: string
}) {
  const trpc = useTRPC()
  const { storyboard, chapters, permissions, historyVisibleFrom, privateStretches, version } = data
  // FR-11.5, SRS section 4 (phase 14, item 1.14) — the chapter being read is
  // the one the address names. It was state here, so a reload went back to
  // chapter one and Back left the story. The shell is keyed by chapter in
  // reader.tsx, so arriving at another chapter starts it afresh.
  const activeChapterId = startAt?.chapterId ?? chapters[0]?.id ?? null
  // On arrival at a chapter's address, its heading takes focus, so a keyboard
  // or screen-reader user starts where the address points. A section's
  // address scrolls to the section instead (below).
  const heading = useRef<HTMLHeadingElement>(null)
  const arrivedAtChapter = startAt?.chapterId !== undefined && startAt.sectionId === undefined
  useEffect(() => {
    if (arrivedAtChapter) heading.current?.focus({ preventScroll: true })
  }, [arrivedAtChapter])

  // FR-11.5 (item 7.1) — a passage is lit while a margin card is hovered or
  // focused, and marked for a moment when a card or an address takes the
  // reader to it. The mark used to stay for good.
  const [hovered, setHovered] = useState<string | null>(null)
  const [highlighted, setHighlighted] = useState<string | null>(startAt?.sectionId ?? null)
  useEffect(() => {
    if (!highlighted) return
    const clear = () => {
      setHighlighted(null)
    }
    const timer = window.setTimeout(clear, HIGHLIGHT_MS)
    // Or at the next thing the reader does. Added after the render that set
    // the mark, so the click that set it is not that next thing.
    document.addEventListener('pointerdown', clear, { once: true })
    document.addEventListener('keydown', clear, { once: true })
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('pointerdown', clear)
      document.removeEventListener('keydown', clear)
    }
  }, [highlighted])
  const flavour = flavourForStoryType(storyboard.type)

  // NFR-1 — one chapter at a time. A 120,000-word manuscript is never one
  // payload; the rail is cheap because it carries counts, not prose. The
  // opening chapter comes with the page (item 7.4), so this starts filled.
  const chapter = useQuery({
    ...trpc.section.listForChapter.queryOptions({ chapterId: activeChapterId ?? '' }),
    enabled: activeChapterId !== null,
  })

  // Once, when the chapter it is in has loaded: after that, the reader is
  // where the reader has scrolled to.
  const arrived = useRef(false)
  const startSection = startAt?.sectionId
  useEffect(() => {
    if (!startSection || arrived.current || !chapter.data) return
    arrived.current = true
    document.getElementById(`section-${startSection}`)?.scrollIntoView({ block: 'start' })
  }, [chapter.data, startSection])

  // FR-14.1 — a finished storyboard is the work, not the workshop: no margin,
  // no request cards, and the contributors linked from the foot instead.
  const finished = storyboard.state === 'FINISHED'
  // Decision 0044 — an edition is read as a finished story is: no margin, no
  // asking for help, and no writing into it.
  const isEdition = Boolean(edition)
  const quiet = finished || isEdition

  // FR-11.5 — the margin of open requests, each tied to its section. A
  // finished storyboard has none, and does not ask for them either.
  const requests = useQuery({
    ...trpc.request.listForStoryboard.queryOptions({ storyboardId: storyboard.id }),
    enabled: !quiet,
  })

  // Requests are asked of the main draft's sections, so an alternate version
  // shows none. Each is placed in reading order (item 7.2), which is how the
  // margin orders them and how their addresses count.
  const positions = new Map<string, Position>()
  for (const [chapterIndex, entry] of chapters.entries()) {
    for (const [sectionIndex, section] of entry.sections.entries()) {
      positions.set(section.id, { chapterId: entry.id, chapterIndex, sectionIndex })
    }
  }
  const located: Located[] = []
  for (const request of version.isMain ? (requests.data ?? []) : []) {
    const position = positions.get(request.sectionId)
    if (position) located.push({ request, position })
  }
  located.sort(
    (a, b) =>
      a.position.chapterIndex - b.position.chapterIndex ||
      a.position.sectionIndex - b.position.sectionIndex,
  )
  const here = located.filter((entry) => entry.position.chapterId === activeChapterId)
  const elsewhere = located.filter((entry) => entry.position.chapterId !== activeChapterId)
  const chaptersWithRequests = new Set(located.map((entry) => entry.position.chapterId))
  const requestsBySection = new Map<string, MarginRequest[]>()
  for (const { request } of here) {
    requestsBySection.set(request.sectionId, [
      ...(requestsBySection.get(request.sectionId) ?? []),
      request,
    ])
  }

  const activeIndex = chapters.findIndex((entry) => entry.id === activeChapterId)
  // FR-10.1 — a link out of an alternate version stays in that version.
  const versionSuffix = version.isMain ? '' : `?version=${encodeURIComponent(version.id)}`
  const strip = contributors && contributors.people.length > 0 ? contributors : null
  // From the margin's width up, the margin is a column of its own; below it,
  // the cards sit under their sections and the rest follows the page.
  const hasMargin = !quiet && (located.length > 0 || strip !== null)

  // Phase 16, item C.6 — the Reader board's marigold button: how many
  // passages are waiting, to the first of them in reading order.
  const waiting = new Set(located.map((entry) => entry.request.sectionId)).size
  const firstWaiting = located[0]?.request

  /** Item 7.1 — to the passage: scrolled to, focused, and marked for a moment. */
  function showSection(sectionId: string) {
    const element = document.getElementById(`section-${sectionId}`)
    if (!element) return
    const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    element.scrollIntoView({ behavior: still ? 'auto' : 'smooth', block: 'start' })
    element.focus({ preventScroll: true })
    setHighlighted(sectionId)
  }

  // Item 7b.2 — inside an edition, a chapter is a page of the edition.
  const chapterHref = (index: number) =>
    edition
      ? `${edition.base}?chapter=${String(index + 1)}`
      : `/s/${storyboard.slug}/c/${String(index + 1)}${versionSuffix}`

  const sectionAddress = (position: Position) =>
    `/s/${storyboard.slug}/c/${String(position.chapterIndex + 1)}/${String(position.sectionIndex + 1)}`

  const story = `/s/${storyboard.slug}`
  const current = chapters[activeIndex]
  const previous = activeIndex > 0 ? chapters[activeIndex - 1] : undefined
  const next = activeIndex < chapters.length - 1 ? chapters[activeIndex + 1] : undefined

  // Everything the header had before the redesign that the board does not
  // draw in its row (item 4.3's More, kept).
  const more = (
    <>
      {/* Below `xl` the row's own links fold in here too. */}
      <div className="flex flex-col xl:hidden">
        <Link href={`${story}/contributors`} className={popoverItemClass}>
          Contributors
        </Link>
        {/* Item 6.11 — the story's address, to hand to someone. */}
        <CopyLink path={story} appearance="plain" className={popoverItemClass} />
        <Link href="/browse" className={popoverItemClass}>
          Browse
        </Link>
      </div>
      {/* FR-10.3 — the way to the spin-off button, which lives with the
          story's family tree. Nothing led there for a story nobody had spun
          off yet, until the 2026-10-16 spec review. */}
      {signedIn && permissions.canSpinOff && storyboard.visibility === 'PUBLIC' ? (
        <Link href={`${story}/lineage`} className={popoverItemClass}>
          Your own version
        </Link>
      ) : null}
      {/* FR-10.1 — an author has drafts; a reader has none to see. */}
      {permissions.canCreateVersion ? (
        <Link href={`${story}/versions`} className={popoverItemClass}>
          Versions
        </Link>
      ) : null}
      {permissions.canStructure && !isEdition ? (
        <Link href={`${story}/contents${versionSuffix}`} className={popoverItemClass}>
          Contents
        </Link>
      ) : null}
      {/* SRS 3.1 — who writes it, for the people who do. */}
      {permissions.canEdit ? (
        <Link href={`${story}/coauthors`} className={popoverItemClass}>
          Co-authors
        </Link>
      ) : null}
      {/* Item 8.10 — a co-author edits the details too. */}
      {permissions.canEdit && !isEdition ? (
        <Link href={`${story}/settings`} className={popoverItemClass}>
          Settings
        </Link>
      ) : null}
      {permissions.canExport ? (
        <Link href={`${story}/export`} className={popoverItemClass}>
          Take it out
        </Link>
      ) : null}
      {permissions.canOpenRequest && !quiet ? (
        <Link href={`${story}/help/new`} className={popoverItemClass}>
          Ask for help
        </Link>
      ) : null}
      {/* FR-13.5 (item 7.8) — for anyone who is not one of its authors; the
          form itself is under the page, where there is room for it. */}
      {!permissions.canEdit ? (
        <a href="#report" className={popoverItemClass}>
          Report this story
        </a>
      ) : null}
      {/* On a phone the guest's way in folds in here (FR-1.2). */}
      {!signedIn ? (
        <Link href={`/signin?next=${story}`} className={cn(popoverItemClass, 'sm:hidden')}>
          Sign in to help
        </Link>
      ) : null}
    </>
  )

  return (
    <div className="flex min-h-screen flex-col">
      {/* Item 7.9 — printed, a story is its text: no header, rail, margin or buttons. */}
      <header className="sticky top-0 z-30 border-b border-rule bg-card/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-[1440px] items-center gap-1 px-3 py-2.5 sm:gap-1.5 sm:px-6">
          <Link
            href={home}
            className="mr-1 flex shrink-0 items-center gap-2.5 rounded-control text-ink no-underline hover:text-ink sm:mr-2"
          >
            <BrandMark />
            <span className="font-display text-[19px] font-semibold tracking-[-0.01em] max-sm:sr-only">
              Draftboard
            </span>
          </Link>
          {current ? (
            <span className="hidden min-w-0 truncate text-[14px] text-ink-faint lg:block">
              {storyboard.title} · chapter {activeIndex + 1}
            </span>
          ) : null}
          <div className="flex-1" />

          {/* NFR-5 (item 7.5) — for a guest too, kept on their device. */}
          <ReadingControls initial={reading} signedIn={signedIn} />
          <div className="hidden items-center gap-1 xl:flex">
            <Link href={`${story}/contributors`} className={headerButton}>
              Contributors
            </Link>
            <CopyLink path={story} appearance="plain" className={headerButton} />
            <Link href="/browse" className={headerButton}>
              Browse
            </Link>
          </div>
          {waiting > 0 && firstWaiting ? (
            <Button asChild variant="marigold" size="sm" className="min-h-10 px-3 sm:px-3.5">
              <Link href={`${story}/help/${firstWaiting.publicId}`}>
                <span className="sm:hidden">{waiting} need help</span>
                <span className="max-sm:hidden">
                  {waiting === 1 ? '1 passage needs help' : `${String(waiting)} passages need help`}
                </span>
              </Link>
            </Button>
          ) : null}
          <HeaderPopover
            title="More"
            label={
              <>
                <Icon name="more" />
                <span className="max-sm:sr-only">More</span>
              </>
            }
            buttonClassName={cn(headerButton, 'max-sm:px-2.5')}
            openClassName="bg-mist text-ink"
          >
            {more}
          </HeaderPopover>
          {account ? (
            <HeaderPopover
              title="Your account"
              label={
                <>
                  <UserAvatar person={account.person} size="md" />
                  <span className="sr-only">Your account</span>
                </>
              }
              className="ml-0.5"
              buttonClassName="flex rounded-full transition-shadow hover:shadow-[0_0_0_3px_var(--color-mist)]"
              openClassName="shadow-[0_0_0_3px_var(--color-mist)]"
            >
              <Link href={`/@${account.username}`} className={cn(popoverItemClass, 'py-2')}>
                <UserAvatar person={account.person} size="md" />
                <span className="min-w-0">
                  <span className="block truncate text-ink">{account.name}</span>
                  <span className="block truncate text-[12.5px] font-normal text-ink-faint">
                    @{account.username}
                  </span>
                </span>
              </Link>
              <div className="mt-1 border-t border-rule-soft pt-1">
                <Link href="/" className={popoverItemClass}>
                  <Icon name="home" />
                  Home
                </Link>
                <form action={signOutAction}>
                  <button type="submit" className={popoverItemClass}>
                    <Icon name="sign-out" />
                    Sign out
                  </button>
                </form>
              </div>
            </HeaderPopover>
          ) : !signedIn ? (
            // FR-1.2 — the account wall sits in front of helping, not reading.
            <Button asChild variant="primary" size="sm" className="ml-1 min-h-10 max-sm:hidden">
              <Link href={`/signin?next=${story}`}>Sign in to help</Link>
            </Button>
          ) : null}
        </div>
      </header>
      {notice}

      {/* Item 7.1 — the prototype's three columns: contents, the page, and
          the margin, from the widths the board gives them room at. */}
      <div className="mx-auto w-full max-w-[1440px] flex-1 px-4 pt-5 pb-16 sm:px-6 lg:flex lg:items-start lg:gap-7 lg:pt-7 print:block print:max-w-none print:p-0">
        <nav aria-label="Contents" className="hidden w-[212px] shrink-0 lg:block print:hidden">
          <div className="sticky top-[84px]">
            <p className={cn(columnLabel, 'px-3 pb-2.5')}>Contents</p>
            <ChapterList
              chapters={chapters}
              activeChapterId={activeChapterId}
              hrefFor={chapterHref}
              open={chaptersWithRequests}
            />
          </div>
        </nav>

        <main
          id="main"
          tabIndex={-1}
          // With no margin beside it the page would run the width of the
          // screen; a book's page does not.
          className={cn('min-w-0 flex-1 outline-none', !hasMargin && 'lg:max-w-[920px]')}
        >
          {/* Item 4.3 — below `lg` the rail is gone; the same list opens here. */}
          <nav aria-label="Chapters" className="mb-4 lg:hidden print:hidden">
            <HeaderMenu
              label="Chapters"
              from="lg"
              panel="inline"
              wide="hidden"
              buttonClassName="inline-flex min-h-10 items-center gap-2 rounded-control border border-rule-strong bg-card px-3.5 text-[14px] font-semibold text-ink-soft shadow-[0_1px_2px_rgb(22_26_51/0.05)] hover:text-ink"
            >
              <ChapterList
                chapters={chapters}
                activeChapterId={activeChapterId}
                hrefFor={chapterHref}
                open={chaptersWithRequests}
              />
            </HeaderMenu>
          </nav>

          {/* Every note the page can carry, above it: about the page, not of it. */}
          <div className="mb-5 flex flex-col gap-2.5 empty:hidden print:hidden">
            {/* Decision 0044 (item 7b.2) — which edition this is, and the way
                back to the live story for the people who help write it. */}
            {edition ? (
              <Notice tone="info">
                {edition.line}.
                {edition.note ? <span className="italic"> {edition.note}</span> : null}{' '}
                {!edition.current ? (
                  <>
                    <Link href={`${story}/published`} className={noticeLinkClass}>
                      Read the current edition
                    </Link>
                    {signedIn ? ' · ' : null}
                  </>
                ) : null}
                {signedIn ? (
                  <Link href={story} className={noticeLinkClass}>
                    Read the working draft
                  </Link>
                ) : null}
              </Notice>
            ) : publishedNote && version.isMain ? (
              <Notice tone="info">
                {publishedNote.text}.{' '}
                <Link href={publishedNote.href} className={noticeLinkClass}>
                  Read the edition
                </Link>
                . This is the working draft, which keeps changing.
              </Notice>
            ) : null}

            {/* FR-10.1 — reading an alternate is never a surprise. */}
            {!version.isMain && !isEdition ? (
              <Notice tone="warning">
                You are reading {version.name}, an alternate version.{' '}
                <Link href={story} className={noticeLinkClass}>
                  Read the main draft
                </Link>
                .
              </Notice>
            ) : null}

            {/* FR-10.4 to FR-10.6 — where this came from, and who took it on. */}
            <LineageBanner
              storyboardId={storyboard.id}
              slug={storyboard.slug}
              timeZone={timeZone}
            />

            {/* FR-14.5 — as the author wrote it, unverified and unendorsed. It
                was stored and exported and never shown, until the 2026-10-16
                spec review. */}
            {storyboard.rightsNote ? (
              <Notice tone="neutral">
                From the author, about rights:{' '}
                <span className="whitespace-pre-line text-ink italic">{storyboard.rightsNote}</span>
              </Notice>
            ) : null}

            {/* Decision 0007 — say so rather than letting history look incomplete. */}
            {historyVisibleFrom ? (
              <Notice tone="neutral">
                This story was private until {formatInZone(historyVisibleFrom, 'long', timeZone)}.
                Versions written before then are visible to its authors only.
              </Notice>
            ) : null}
            {/* Decision 0039 — and so was what was written while it was private again. */}
            {privateStretches.length > 0 ? (
              <Notice tone="neutral">
                It was private again{' '}
                {privateStretches
                  .map(
                    (stretch) =>
                      `from ${formatInZone(stretch.from, 'long', timeZone)} to ${formatInZone(stretch.to, 'long', timeZone)}`,
                  )
                  .join(', and ')}
                . Versions written then are visible to its authors only.
              </Notice>
            ) : null}

            {/* FR-14.1 — said once, at the top, and then got out of the way. */}
            {finished ? (
              <Notice tone="success">
                Finished
                {storyboard.finishedAt
                  ? ` ${formatInZone(storyboard.finishedAt, 'long', timeZone)}`
                  : ''}
                .
              </Notice>
            ) : null}
          </div>

          {/* The page: the one thing paper, sepia or night colours (R-2). */}
          <div className="reading-page rounded-page px-[clamp(20px,4vw,56px)] py-[clamp(28px,5vw,60px)] shadow-page print:px-0 print:py-0">
            <header>
              <div className="flex flex-wrap items-center gap-2">
                <Chip tone="cobalt" size="sm">
                  {STORY_TYPE_LABELS[storyboard.type]}
                </Chip>
                {storyboard.genres.map((genre) => (
                  <Chip key={genre.id} tone="neutral" size="sm">
                    {genre.name}
                  </Chip>
                ))}
                {/* FR-15.3 — a seeded storyboard never looks like a real user's. */}
                {storyboard.isSeed ? <ExampleLabel /> : null}
              </div>
              <h1 className="mt-4 font-display text-[clamp(2rem,5vw,2.875rem)] leading-[1.05] font-semibold tracking-[-0.015em] text-balance [overflow-wrap:anywhere] text-(--page-ink)">
                {storyboard.title}
              </h1>
              <p className="mt-2.5 text-[14px] leading-relaxed text-(--page-soft)">
                by{' '}
                {storyboard.owner.username ? (
                  <Link
                    href={`/@${storyboard.owner.username}`}
                    className="font-semibold text-(--page-ink) hover:text-(--page-link)"
                  >
                    {nameOf(storyboard.owner)}
                  </Link>
                ) : (
                  nameOf(storyboard.owner)
                )}
                {' · '}
                <span className="tabular-nums">
                  {storyboard.wordCount.toLocaleString('en-GB')} words
                </span>
                {storyboard.visibility === 'PRIVATE' ? ' · private' : ''}
                {lastWritten ? ` · ${lastWritten}` : ''}
                {/* Item 6.17 (decision 0041) — how much is the author's own. */}
                {ownShareSentence(storyboard.ownShare)
                  ? ` · ${ownShareSentence(storyboard.ownShare) ?? ''}`
                  : ''}
              </p>
              {storyboard.logline ? (
                <p className="mt-3.5 max-w-measure font-display text-[19px] leading-relaxed text-(--page-soft) italic">
                  {storyboard.logline}
                </p>
              ) : null}
            </header>

            {chapters.length === 0 ? (
              <p className="mt-10 text-(--page-soft)">This story has no chapters yet.</p>
            ) : (
              <article className="mt-10 sm:mt-11">
                <h2
                  ref={heading}
                  tabIndex={-1}
                  data-chapter-heading
                  className="font-display text-[clamp(1.5rem,3.4vw,1.875rem)] leading-tight font-semibold text-(--page-ink)"
                >
                  {activeIndex + 1}. {current?.title}
                </h2>

                {chapter.isPending ? (
                  <p className="mt-6 text-[14px] text-(--page-faint)">Loading…</p>
                ) : chapter.isError ? (
                  // A chapter that would not load showed its title over nothing,
                  // which reads as a chapter with no text (phase 12 audit).
                  <p role="alert" className="mt-6 text-[14px] text-(--page-danger)">
                    This chapter could not be loaded.{' '}
                    <button
                      type="button"
                      className="font-semibold underline"
                      onClick={() => void chapter.refetch()}
                    >
                      Try again
                    </button>
                  </p>
                ) : (
                  <div className="manuscript mt-6">
                    {(chapter.data ?? []).map((section, position) => {
                      const lit = hovered === section.id || highlighted === section.id
                      const cards = requestsBySection.get(section.id) ?? []
                      const kind = cards[0]?.kind
                      return (
                        <section
                          key={section.id}
                          id={`section-${section.id}`}
                          // Item 7.1 — a margin card focuses the passage it
                          // belongs to, so the reader carries on from there.
                          tabIndex={-1}
                          data-lit={lit ? 'true' : undefined}
                          className={cn(
                            'relative -mx-3 scroll-mt-24 rounded-[6px] px-3 py-1 transition-[background-color,box-shadow] duration-200 outline-none focus-visible:ring-2 focus-visible:ring-cobalt/40',
                            // The board's passage marks: a faint edge in the
                            // kind's colour while it waits, the kind's wash
                            // while its card is pointed at.
                            lit
                              ? REQUEST_KIND_HIGHLIGHT[kind ?? 'UNBLOCK']
                              : kind
                                ? REQUEST_KIND_EDGE[kind]
                                : null,
                          )}
                        >
                          {section.title ? (
                            <h3 className="font-manuscript text-[19px] font-medium">
                              {section.title}
                            </h3>
                          ) : null}
                          <Manuscript
                            content={section.currentRevision?.contentJson}
                            flavour={flavour}
                          />
                          {section.wordCount === 0 ? (
                            <p className="text-[14px] text-(--page-faint) italic">
                              This section is empty.
                            </p>
                          ) : null}
                          {/* FR-11.5 — below the margin's width, each card sits
                              under its section; from it up, they are in the
                              margin and these are not drawn. */}
                          {cards.length > 0 ? (
                            <div className="mb-6 space-y-3 font-ui min-[1100px]:hidden print:hidden">
                              {cards.map((request) => (
                                <MarginCard
                                  key={request.id}
                                  request={request}
                                  slug={storyboard.slug}
                                  where={`Section ${String(position + 1)}`}
                                  lit={lit}
                                  onShow={() => {
                                    showSection(section.id)
                                  }}
                                />
                              ))}
                            </div>
                          ) : null}

                          {permissions.canEdit && !isEdition ? (
                            <div className="mb-8 flex flex-wrap items-center gap-x-2 font-ui text-[13px] print:hidden">
                              <Link
                                href={`${story}/c/${activeIndex + 1}/${position + 1}/edit${versionSuffix}`}
                                className="font-semibold text-(--page-link) hover:underline"
                              >
                                Edit
                              </Link>
                              <span aria-hidden className="text-(--page-faint)">
                                ·
                              </span>
                              <Link
                                href={`${story}/c/${activeIndex + 1}/${position + 1}/history${versionSuffix}`}
                                className="text-(--page-soft) hover:underline"
                              >
                                History
                              </Link>
                              {/* Help is asked of the main draft's sections: on an
                                  alternate this led to a form that refused once
                                  filled in (2026-12-05 audit). */}
                              {!finished &&
                              version.isMain &&
                              permissions.canOpenRequest &&
                              cards.length === 0 ? (
                                <>
                                  <span aria-hidden className="text-(--page-faint)">
                                    ·
                                  </span>
                                  <Link
                                    href={`${story}/help/new?section=${section.id}`}
                                    className="font-semibold text-(--page-mark) hover:underline"
                                  >
                                    Ask for help here
                                  </Link>
                                </>
                              ) : null}
                            </div>
                          ) : null}
                        </section>
                      )
                    })}
                  </div>
                )}

                {/* Real links to the chapters' addresses (item 1.14); none
                    for a story of one chapter. */}
                {previous || next ? (
                  <nav className="mt-11 flex flex-wrap justify-between gap-3 border-t border-(--page-rule) pt-5 font-ui text-[14px] print:hidden">
                    {previous ? (
                      <Link
                        href={chapterHref(activeIndex - 1)}
                        className="text-(--page-ink) hover:text-(--page-link) hover:underline"
                      >
                        ← {activeIndex}. {previous.title}
                      </Link>
                    ) : (
                      <span />
                    )}
                    {next ? (
                      <Link
                        href={chapterHref(activeIndex + 1)}
                        className="text-(--page-ink) hover:text-(--page-link) hover:underline"
                      >
                        {activeIndex + 2}. {next.title} →
                      </Link>
                    ) : (
                      <span />
                    )}
                  </nav>
                ) : null}
              </article>
            )}
          </div>

          {/* FR-13.5 (item 7.8) — reporting the story itself, for a reader who
              is not one of its authors: a guest is asked to sign in, and
              someone who has reported it already is told so. */}
          {!permissions.canEdit ? (
            <section
              id="report"
              aria-label="Report this story"
              className="mt-6 scroll-mt-24 px-1 print:hidden"
            >
              <ReportButton targetType="STORYBOARD" targetId={storyboard.id} />
            </section>
          ) : null}

          {/* FR-14.1 — the contributors, linked from the foot. On a finished
              manuscript this is the last thing a reader sees, which is the
              right place for it. */}
          {quiet ? (
            <p className="mt-6 px-1 text-[14px] print:hidden">
              <Link href={`${story}/contributors`} className="font-semibold">
                Everyone who helped write this
              </Link>
            </p>
          ) : null}

          {/* Items 7.2 and 7.3 — below the margin's width, what the margin
              ends with follows the page instead. */}
          {hasMargin && (elsewhere.length > 0 || strip) ? (
            <div className="mt-8 grid gap-4 min-[1100px]:hidden sm:grid-cols-2 print:hidden">
              <Elsewhere entries={elsewhere} chapters={chapters} address={sectionAddress} />
              <ContributorsStrip strip={strip} slug={storyboard.slug} />
            </div>
          ) : null}
        </main>

        {/* FR-11.5 (item 7.1) — the margin: this chapter's open requests in
            section order, then the rest of the story's, then who helped. */}
        {hasMargin ? (
          <aside
            aria-label="In the margin"
            className="hidden w-[316px] shrink-0 min-[1100px]:block print:hidden"
          >
            <div className="sticky top-[84px] max-h-[calc(100vh-100px)] overflow-y-auto pr-1 pb-10">
              <h2 className={cn(columnLabel, 'mb-3')}>In the margin</h2>
              {here.length > 0 ? (
                <ul className="space-y-3.5">
                  {here.map(({ request, position }) => {
                    const lit = hovered === request.sectionId || highlighted === request.sectionId
                    return (
                      <li key={request.id} className="flex items-start">
                        {/* The leader rule (decision 0054): pale at rest,
                            cobalt and thicker while its passage is lit. */}
                        <span
                          aria-hidden
                          className={cn(
                            'mt-[30px] w-[22px] shrink-0 rounded-full transition-[height,background-color] duration-200',
                            lit ? 'h-[3px] bg-cobalt' : 'h-[1.5px] bg-track',
                          )}
                        />
                        <MarginCard
                          className="min-w-0 flex-1"
                          request={request}
                          slug={storyboard.slug}
                          where={`Section ${String(position.sectionIndex + 1)}`}
                          lit={lit}
                          onHover={(on) => {
                            setHovered(on ? request.sectionId : null)
                          }}
                          onShow={() => {
                            showSection(request.sectionId)
                          }}
                        />
                      </li>
                    )
                  })}
                </ul>
              ) : (
                <p className="text-[13px] leading-relaxed text-ink-faint">
                  Nothing in this chapter is open for help.
                </p>
              )}
              <div className="mt-6 space-y-4">
                <Elsewhere entries={elsewhere} chapters={chapters} address={sectionAddress} />
                <ContributorsStrip strip={strip} slug={storyboard.slug} />
              </div>
            </div>
          </aside>
        ) : null}
      </div>
      <SiteFooter />
    </div>
  )
}

/**
 * FR-11.5 (item 7.1) — one open request, as the Reader board's margin card:
 * what kind of help, where, the title, the start of the ask, its size and its
 * answers. The card takes the reader to its passage; opening the request is
 * its own link, under the card, so neither is a surprise.
 */
function MarginCard({
  request,
  slug,
  where,
  lit,
  className,
  onHover,
  onShow,
}: {
  request: MarginRequest
  slug: string
  /** "Section 2": which passage of the chapter. */
  where: string
  lit: boolean
  className?: string
  onHover?: (on: boolean) => void
  onShow: () => void
}) {
  const kind = REQUEST_KINDS.find((option) => option.value === request.kind)
  const answers = request.kind === 'UNBLOCK' ? request._count.ideas : request._count.suggestions
  // The Reader board: none yet is said in words, not as a nought.
  const noun = request.kind === 'UNBLOCK' ? 'idea' : 'suggestion'
  const answerWords =
    answers === 0 ? `no ${noun}s yet` : `${String(answers)} ${answers === 1 ? noun : `${noun}s`}`

  return (
    <div
      className={className}
      onMouseEnter={() => onHover?.(true)}
      onMouseLeave={() => onHover?.(false)}
      onFocus={() => onHover?.(true)}
      onBlur={(event) => {
        // Still lit while focus moves between the card's own controls.
        if (!event.currentTarget.contains(event.relatedTarget)) onHover?.(false)
      }}
    >
      <button
        type="button"
        onClick={onShow}
        className={cn(
          'block w-full rounded-[14px] border bg-card px-4 py-3.5 text-left text-ink transition-[box-shadow,transform,border-color] duration-200',
          lit
            ? 'border-cobalt shadow-[0_0_0_3px_rgb(42_75_215/0.15),0_20px_36px_-24px_rgb(42_75_215/0.6)] motion-safe:-translate-x-1'
            : 'border-rule hover:border-cobalt',
        )}
      >
        <span className="sr-only">Show the passage: </span>
        <span className="flex items-center justify-between gap-2">
          <Chip tone={REQUEST_KIND_TONE[request.kind]} size="sm">
            {kind?.wants}
          </Chip>
          <span className="text-[12px] text-ink-faint">{where}</span>
        </span>
        <span className="mt-2.5 block text-[15px] leading-snug font-bold">{request.title}</span>
        <span className="mt-1.5 line-clamp-3 text-[13px] leading-normal text-ink-soft">
          {request.ask}
        </span>
        <span className="mt-2.5 block text-[12px] text-ink-faint tabular-nums">
          {request.kind === 'UNBLOCK'
            ? answerWords
            : `${String(request.minWords)}–${String(request.maxWords)} words · ${answerWords}`}
        </span>
      </button>
      <Link
        href={`/s/${slug}/help/${request.publicId}`}
        className={cn(
          'mt-2 ml-1 inline-block text-[13px] font-bold no-underline hover:underline',
          REQUEST_KIND_INK[request.kind],
        )}
      >
        Read what they need<span className="sr-only">: {request.title}</span> →
      </Link>
    </div>
  )
}

/**
 * Item 7.2 — open requests in the story's other chapters, so a reader on
 * chapter one still finds the stuck point in chapter four. Each links to its
 * section's address.
 */
function Elsewhere({
  entries,
  chapters,
  address,
}: {
  entries: Located[]
  chapters: StoryboardData['chapters']
  address: (position: Position) => string
}) {
  if (entries.length === 0) return null
  return (
    <section className="rounded-[14px] border border-rule bg-card p-4">
      <h2 className="text-[14px] font-bold text-ink">Elsewhere in this story</h2>
      <ul className="mt-2.5 space-y-2.5">
        {entries.map(({ request, position }) => (
          <li key={request.id} className="text-[13.5px] leading-snug">
            <Link
              href={address(position)}
              className="font-semibold text-ink hover:text-cobalt hover:underline"
            >
              {request.title}
            </Link>
            <span className="mt-0.5 block text-[12px] text-ink-faint">
              {REQUEST_KINDS.find((option) => option.value === request.kind)?.wants} ·{' '}
              {String(position.chapterIndex + 1)}. {chapters[position.chapterIndex]?.title}
            </span>
          </li>
        ))}
      </ul>
    </section>
  )
}

/**
 * Item 7.3 (FR-9.2) — who has helped, most recent first, with a line each,
 * and the way to everyone: the board's "Everyone who helped". Nothing when
 * nobody has.
 */
function ContributorsStrip({
  strip,
  slug,
}: {
  strip: { total: number; people: StripPerson[] } | null
  slug: string
}) {
  if (!strip) return null
  return (
    <section className="rounded-[14px] border border-rule bg-card p-4">
      <h2 className="text-[14px] font-bold text-ink">Everyone who helped</h2>
      <ul className="mt-3 space-y-2.5">
        {strip.people.map((entry) => (
          <li key={entry.key} className="flex items-start gap-2.5">
            <UserAvatar person={entry.person} size="md" />
            <div className="min-w-0 text-[13.5px] leading-snug">
              {entry.href ? (
                <Link href={entry.href} className="font-semibold text-ink hover:text-cobalt">
                  {entry.name}
                </Link>
              ) : (
                <span className="text-ink-soft italic">{entry.name}</span>
              )}
              <span className="block text-[12px] text-ink-faint">{entry.line}</span>
            </div>
          </li>
        ))}
      </ul>
      <p className="mt-3 text-[13px]">
        <Link href={`/s/${slug}/contributors`} className="font-semibold">
          All contributors
          {strip.total > strip.people.length ? ` (${String(strip.total)})` : ''}
        </Link>
      </p>
    </section>
  )
}

/**
 * The chapter list: the rail from `lg` up, and the "Chapters" disclosure
 * below it (item 4.3). One component, so the two never drift. A chapter with
 * an open request carries a marigold dot, said in words to a screen reader
 * (item 7.2), and its words are counted beside it.
 */
function ChapterList({
  chapters,
  activeChapterId,
  hrefFor,
  open,
}: {
  chapters: StoryboardData['chapters']
  activeChapterId: string | null
  /** The address of a chapter, by its index: the story's, or an edition's. */
  hrefFor: (index: number) => string
  open: ReadonlySet<string>
}) {
  return (
    <ol className="w-full space-y-0.5">
      {chapters.map((entry, index) => {
        const current = entry.id === activeChapterId
        const words = entry.sections.reduce((total, section) => total + section.wordCount, 0)
        return (
          <li key={entry.id}>
            <Link
              href={hrefFor(index)}
              aria-current={current ? 'page' : undefined}
              className={cn(
                'flex items-center justify-between gap-2 rounded-[9px] px-3 py-[9px] text-[14px] no-underline transition-colors',
                current
                  ? 'bg-card font-semibold text-ink shadow-[0_1px_3px_rgb(22_26_51/0.12)] hover:text-ink'
                  : 'text-ink-soft hover:bg-mist hover:text-ink',
              )}
            >
              <span className="flex min-w-0 items-center gap-1.5">
                <span className="truncate">
                  {index + 1}. {entry.title}
                  {open.has(entry.id) ? <span className="sr-only">, open for help</span> : null}
                </span>
                {open.has(entry.id) ? (
                  <span aria-hidden className="size-[7px] shrink-0 rounded-full bg-marigold" />
                ) : null}
              </span>
              {/* The Reader board: a chapter with nothing in it yet shows a dash. */}
              <span className="shrink-0 text-[12px] font-normal text-ink-faint tabular-nums">
                {words > 0 ? (
                  <>
                    {words.toLocaleString('en-GB')}
                    <span className="sr-only"> words</span>
                  </>
                ) : (
                  <>
                    <span aria-hidden>—</span>
                    <span className="sr-only">no words yet</span>
                  </>
                )}
              </span>
            </Link>
          </li>
        )
      })}
    </ol>
  )
}
