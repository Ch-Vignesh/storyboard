import { cardClass } from '@storyboard/ui/components/card'
import { Chip, Dot } from '@storyboard/ui/components/chip'
import { cn } from '@storyboard/ui/cn'
import { TRPCError } from '@trpc/server'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { currentSession } from '@/auth/require-session'
import { CopyLink } from '@/components/copy-link'
import { Icon } from '@/components/icons'
import Link from '@/components/link'
import { Manuscript } from '@/components/manuscript'
import { UserAvatar } from '@/components/user-avatar'
import { readTimeZone } from '@/lib/dates'
import { flavourForStoryType } from '@/lib/doc/schema'
import { orNotFound, requestMetadata } from '@/lib/metadata'
import { IDEA_WORDS } from '@/lib/schemas/constants'
import {
  closesByItselfOn,
  REQUEST_KINDS,
  REQUEST_STATE_LABELS,
  type RequestKind,
} from '@/lib/schemas/help'
import { formatInZone } from '@/lib/time-zone'
import {
  REQUEST_KIND_HIGHLIGHT,
  REQUEST_KIND_TONE,
  REQUEST_KIND_TOP,
  REQUEST_STATE_TONE,
} from '@/lib/tones'
import { caller } from '@/trpc/server'

import { IdeaThread } from '../idea-thread'
import { RequestActions } from '../request-actions'
import { SuggestionList } from '../suggestion-list'

type Params = { params: Promise<{ slug: string; request: string }> }

export const dynamic = 'force-dynamic'

/** A label over a card's contents: "What is wrong", "Tone", "Must hold". */
const cardLabel = 'mb-2.5 text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase'

/** Under the passage, what the mark on it means, by what was asked for. */
const PASSAGE_CAPTION: Record<RequestKind, string> = {
  REWRITE: 'The marked passage is the one to rewrite',
  CONTINUE: 'What comes next follows the marked passage',
  UNBLOCK: 'The marked passage is where the story is stuck',
}

async function load(publicId: string) {
  try {
    return await caller.request.get({ publicId })
  } catch (error) {
    if (error instanceof TRPCError && error.code === 'NOT_FOUND') notFound()
    throw error
  }
}

// Item 9.6 — "{title} — a stuck point in {story}", read as this person reads the page.
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { request } = await params
  return orNotFound(requestMetadata(caller, request))
}

/**
 * Screen 8 — the ask, the context, and everything that has come back, drawn
 * as the Request board (phase 16, item C.7): the request on the left, and on
 * the right the card that says what is asked for, what this person can do
 * about it, and what they can count on if they do.
 */
export default async function RequestPage({ params }: Params) {
  const { slug, request: publicId } = await params
  const data = await load(publicId)
  const { request, permissions, place } = data
  // At its own story's address only. Under another story's, the page framed
  // somebody's request as that story's, the example label included (the
  // 2026-10-26 final pass); a renamed story's old address lands here too.
  if (request.storyboard.slug !== slug) redirect(`/s/${request.storyboard.slug}/help/${publicId}`)

  const kind = REQUEST_KINDS.find((option) => option.value === request.kind)!
  const prose = kind.returns === 'prose'
  const flavour = flavourForStoryType(request.storyboard.type)
  const open = request.state === 'OPEN' || request.state === 'ANSWERED'
  const [session, timeZone, passage] = await Promise.all([
    currentSession(),
    readTimeZone(),
    // The board's fold: the passage as it stands, beside the story so far. A
    // section that cannot be read here any more is left out, not an error.
    caller.section.get({ sectionId: request.section.id }).catch(() => null),
  ])
  const signedIn = Boolean(session?.user)
  // Item 6.4 — what this person may still send here. Nothing for a guest or
  // an author; a refusal shows nothing rather than failing the page.
  const allowance =
    signedIn && permissions.canSubmitSuggestion
      ? await caller.suggestion.allowance({ storyboardId: request.storyboard.id }).catch(() => null)
      : null
  // Null for an example, which stays open (decision 0050, amended).
  const closes = closesByItselfOn(request)
  const closing = closes ? formatInZone(closes, 'long', timeZone) : null
  const passageText = passage?.section.currentRevision?.contentJson
  const opener = request.openedBy.displayName ?? request.openedBy.username ?? 'the author'

  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto w-full max-w-[1240px] px-4 pt-6 pb-16 outline-none sm:px-6 lg:pt-7"
    >
      <nav
        aria-label="Breadcrumb"
        className="flex flex-wrap gap-x-2 gap-y-1 text-[14px] text-ink-faint"
      >
        <Link href={`/s/${slug}`} className="hover:underline">
          {request.storyboard.title}
        </Link>
        <span aria-hidden>/</span>
        {/* Item 7.2 — counted as the reader counts, and leading to the
            passage itself rather than to chapter one. A section that has
            left the main draft has no address, so its chapter is named only. */}
        {place ? (
          <>
            <Link href={place.path.replace(/\/\d+$/u, '')} className="hover:underline">
              {place.chapterNumber}. {place.chapter}
            </Link>
            <span aria-hidden>·</span>
            <Link href={place.path} className="font-semibold hover:underline">
              Read it in the story
            </Link>
          </>
        ) : (
          <span>{request.section.chapter.title}</span>
        )}
      </nav>

      <div className="mt-4 grid gap-x-7 gap-y-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <header className="min-w-0 lg:col-start-1 lg:row-start-1">
          <div className="flex flex-wrap items-center gap-2">
            <Chip tone={REQUEST_KIND_TONE[request.kind]}>{kind.label}</Chip>
            <Chip tone={REQUEST_STATE_TONE[request.state]}>
              {open ? <Dot className={request.state === 'OPEN' ? 'bg-leaf' : 'bg-cobalt'} /> : null}
              {REQUEST_STATE_LABELS[request.state]}
            </Chip>
          </div>
          <h1 className="mt-4 font-display text-[clamp(2rem,4vw,2.75rem)] leading-[1.1] font-semibold tracking-[-0.015em] text-balance [overflow-wrap:anywhere] text-ink">
            {request.title}
          </h1>
          <div className="mt-3.5 flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[14px] text-ink-faint">
            {/* The picture stays beside the words when they wrap, on a phone. */}
            <div className="flex min-w-0 items-center gap-2.5">
              <UserAvatar person={request.openedBy} size="sm" />
              <p className="min-w-0">
                opened by{' '}
                {request.openedBy.username ? (
                  <Link
                    href={`/@${request.openedBy.username}`}
                    className="font-semibold no-underline hover:underline"
                  >
                    {opener}
                  </Link>
                ) : (
                  opener
                )}{' '}
                ·{' '}
                <time dateTime={request.createdAt.toISOString()}>
                  {formatInZone(request.createdAt, 'long', timeZone)}
                </time>
                {/* Item 6.1 — changed after it was opened. */}
                {request.editedAt ? (
                  <>
                    {' · edited '}
                    <time dateTime={request.editedAt.toISOString()}>
                      {formatInZone(request.editedAt, 'dayMonthShort', timeZone)}
                    </time>
                  </>
                ) : null}
                {/* Item 6.15 (D-8) — from the day it opens, in the reader's zone. */}
                {open && closes ? (
                  <>
                    {' · Closes on '}
                    <time dateTime={closes.toISOString()}>{closing}</time>
                  </>
                ) : null}
              </p>
            </div>
            {/* Item 6.11 — its address, to hand to someone who might help. */}
            <CopyLink
              path={`/s/${slug}/help/${request.publicId}`}
              appearance="plain"
              className="inline-flex min-h-9 items-center rounded-[9px] px-3 text-[13px] font-semibold text-ink-soft transition-colors hover:bg-mist hover:text-ink"
            />
          </div>
        </header>

        {/* The side card: what is asked for, the one thing to do, and what a
            helper can count on. Under the title on a phone, beside it here. */}
        <aside
          aria-label="Helping with this"
          className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1"
        >
          <div className={cn(cardClass, 'border-t-[5px] p-[22px]', REQUEST_KIND_TOP[request.kind])}>
            <p className="text-[13px] text-ink-faint">{prose ? 'Length asked for' : 'Ideas'}</p>
            <p className="mt-0.5 font-display text-[30px] leading-tight font-semibold text-ink tabular-nums">
              {prose
                ? `${String(request.minWords)}–${String(request.maxWords)} words`
                : `${String(IDEA_WORDS.min)}–${String(IDEA_WORDS.max)} words`}
            </p>
            <RequestActions
              slug={slug}
              requestId={request.id}
              requestPublicId={request.publicId}
              state={request.state}
              kind={request.kind}
              finished={request.storyboard.state === 'FINISHED'}
              canDecide={permissions.canOpenRequest}
              canContribute={permissions.canSubmitSuggestion}
              canPostIdea={permissions.canPostIdea}
              signedIn={signedIn}
              blockedFromHelping={data.blockedFromHelping}
              allowance={allowance}
            />
            {/* Drawn only with something in it: an example's author has no day and no promises. */}
            {open && (closing || !permissions.canOpenRequest) ? (
              <ul className="mt-[18px] grid gap-2.5 border-t border-rule-soft pt-4 text-[13.5px] text-ink-soft">
                {closing ? (
                  <li className="flex items-center gap-2.5">
                    <Icon name="clock" className="size-4" />
                    Closes by itself on {closing}
                  </li>
                ) : null}
                {/* What a helper can count on; the author needs none of it. */}
                {!permissions.canOpenRequest ? (
                  <>
                    <li className="flex items-center gap-2.5">
                      <Icon name="check" className="size-4" />
                      {prose
                        ? 'If it is accepted, you are credited for good'
                        : 'If it helps, you are credited for good'}
                    </li>
                    <li className="flex items-center gap-2.5">
                      <Icon name="lock" className="size-4" />
                      {prose
                        ? 'Your draft is private until you send it'
                        : 'An idea is advice: none goes into the text'}
                    </li>
                  </>
                ) : null}
              </ul>
            ) : null}
          </div>
        </aside>

        <div className="min-w-0 lg:col-start-1 lg:row-start-2">
          <section className={cn(cardClass, 'px-5 py-6 sm:px-[26px]')}>
            <h2 className={cardLabel}>What is wrong</h2>
            <p className="manuscript whitespace-pre-line">{request.ask}</p>
          </section>

          {/* FR-5.4 — the whole point: you can help from this alone. Open to
              begin with; the reader may fold it away. */}
          {request.preContext || passageText ? (
            <details open className="group mt-4">
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 rounded-[12px] bg-well px-4 py-3.5 text-[14px] font-bold text-ink hover:bg-mist [&::-webkit-details-marker]:hidden">
                {request.preContext
                  ? 'The story so far, and the passage as it stands'
                  : 'The passage as it stands'}
                <Icon
                  name="chevron-down"
                  className="size-4 transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="-mt-2 rounded-b-[12px] border border-t-0 border-rule bg-paper px-5 pt-6 pb-5 sm:px-6">
                {request.preContext ? (
                  <p className="manuscript whitespace-pre-line text-ink-soft">
                    {request.preContext}
                  </p>
                ) : null}
                {passageText ? (
                  <>
                    <div
                      className={cn(
                        'manuscript mt-3.5 rounded-[8px] px-3 py-2',
                        REQUEST_KIND_HIGHLIGHT[request.kind],
                      )}
                    >
                      <Manuscript content={passageText} flavour={flavour} />
                    </div>
                    <p className="mt-2.5 text-[12.5px] text-ink-faint">
                      {PASSAGE_CAPTION[request.kind]} ·{' '}
                      <span className="tabular-nums">
                        {(passage?.section.wordCount ?? 0).toLocaleString('en-GB')}
                      </span>{' '}
                      words
                    </p>
                  </>
                ) : null}
              </div>
            </details>
          ) : null}

          {request.toneNotes || request.characterNotes ? (
            <div className="mt-4 grid gap-4 sm:grid-cols-2">
              {request.toneNotes ? (
                <section className={cn(cardClass, 'px-[22px] py-5')}>
                  <h2 className={cardLabel}>Tone</h2>
                  <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink-soft">
                    {request.toneNotes}
                  </p>
                </section>
              ) : null}
              {/* Item 6.2 (FR-5.6) — the people, apart from how it sounds. */}
              {request.characterNotes ? (
                <section className={cn(cardClass, 'px-[22px] py-5')}>
                  <h2 className={cardLabel}>Characters</h2>
                  <p className="text-[15px] leading-relaxed whitespace-pre-line text-ink-soft">
                    {request.characterNotes}
                  </p>
                </section>
              ) : null}
            </div>
          ) : null}

          {/* FR-5.6 — constraints, as a checklist. */}
          {request.constraints.length > 0 ? (
            <section className={cn(cardClass, 'mt-4 px-[22px] py-5')}>
              <h2 className={cardLabel}>Must hold</h2>
              <ul className="grid gap-2.5">
                {request.constraints.map((constraint, index) => (
                  <li key={index} className="flex items-start gap-2.5 text-[15px] text-ink">
                    <Icon name="check" className="mt-0.5 size-4 text-cobalt" />
                    {constraint}
                  </li>
                ))}
              </ul>
            </section>
          ) : null}

          {/* FR-5.5 — inline and in order, never links that navigate away. */}
          {data.readingList.length > 0 ? (
            <details className={cn(cardClass, 'group mt-4 overflow-hidden')}>
              <summary className="flex cursor-pointer list-none items-center justify-between gap-3 px-[22px] py-4 text-[14px] font-bold text-ink hover:bg-well [&::-webkit-details-marker]:hidden">
                Worth reading first ({data.readingList.length}{' '}
                {data.readingList.length === 1 ? 'section' : 'sections'})
                <Icon
                  name="chevron-down"
                  className="size-4 transition-transform group-open:rotate-180"
                />
              </summary>
              <div className="border-t border-rule-soft px-[22px] py-5">
                {data.readingList.map((section) => (
                  <article key={section.lineageId} className="mb-8 last:mb-0">
                    <h3 className="text-[12px] font-bold tracking-[0.08em] text-ink-faint uppercase">
                      {section.chapter.order + 1}. {section.chapter.title}
                      {section.title ? ` — ${section.title}` : ''}
                    </h3>
                    <div className="manuscript mt-2">
                      <Manuscript
                        content={section.currentRevision?.contentJson}
                        flavour={flavour}
                      />
                    </div>
                  </article>
                ))}
              </div>
            </details>
          ) : null}

          {prose ? (
            <SuggestionList
              slug={slug}
              requestId={request.id}
              requestPublicId={request.publicId}
              suggestions={data.suggestions}
              requestState={request.state}
              canDecide={permissions.canOpenRequest}
              viewerId={session?.user.id ?? null}
              timeZone={timeZone}
            />
          ) : (
            <IdeaThread
              requestId={request.id}
              slug={slug}
              requestPublicId={request.publicId}
              timeZone={timeZone}
              ideas={data.ideas}
              canDecide={permissions.canOpenRequest}
              canPost={permissions.canPostIdea}
              signedIn={signedIn}
              blockedFromHelping={data.blockedFromHelping}
              hasHelpfulIdea={data.hasHelpfulIdea}
              viewerId={session?.user?.id ?? null}
              requestState={request.state}
              authorIds={data.authorIds}
            />
          )}
        </div>
      </div>
    </main>
  )
}
