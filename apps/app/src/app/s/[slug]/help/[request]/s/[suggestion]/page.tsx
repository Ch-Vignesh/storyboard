import { Notice, noticeLinkClass } from '@storyboard/ui/components/notice'
import { TRPCError } from '@trpc/server'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { CopyLink } from '@/components/copy-link'
import { ExampleNotice } from '@/components/example-notice'
import Link from '@/components/link'
import { ReportButton } from '@/components/report-button'
import { FocusHeader } from '@/components/shell/focus-header'
import { UserAvatar } from '@/components/user-avatar'
import { readTimeZone } from '@/lib/dates'
import { orNotFound, suggestionMetadata } from '@/lib/metadata'
import { PASS_CHIPS, suggestionStateLabel, waitsOnClosedRequest } from '@/lib/schemas/help'
import { formatInZone } from '@/lib/time-zone'
import { caller } from '@/trpc/server'

import { DecisionPanel } from './decision-panel'

type Params = { params: Promise<{ slug: string; request: string; suggestion: string }> }

export const dynamic = 'force-dynamic'

// Items 9.6 and 9.8 — named for its writer and its story, and never indexed.
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { suggestion } = await params
  return orNotFound(suggestionMetadata(caller, suggestion))
}

/**
 * Screen 10 — side by side, and the decision beside it (FR-7, FR-6.10), drawn
 * as the Review board (phase 16, item C.9): a focused page with a way back to
 * the request, the helper's name and their note first, the counts, the two
 * ways of reading, and "Your decision".
 */
export default async function SuggestionPage({ params }: Params) {
  const timeZone = await readTimeZone()
  const { slug, request: requestPublicId, suggestion: suggestionPublicId } = await params

  let data
  try {
    data = await caller.suggestion.get({ publicId: suggestionPublicId })
  } catch (error) {
    if (error instanceof TRPCError && error.code === 'NOT_FOUND') notFound()
    throw error
  }

  const { suggestion, permissions, proofRevisionId, place, credit, inMainDraft } = data
  // At its own request's and story's address only, as the request page.
  const own = suggestion.request
  if (own.storyboard.slug !== slug || own.publicId !== requestPublicId) {
    redirect(`/s/${own.storyboard.slug}/help/${own.publicId}/s/${suggestionPublicId}`)
  }
  // Hidden after a report (item 2.7, decision 0045): no comparison for anyone
  // but the writer and a moderator; the page says what happened instead.
  const comparison = suggestion.redacted
    ? null
    : await caller.compare.suggestionAgainstHead({ suggestionId: suggestion.id })
  const name =
    suggestion.contributor.displayName ?? suggestion.contributor.username ?? 'a contributor'
  const closed = waitsOnClosedRequest(suggestion.state, suggestion.request.state)
  const backHref = `/s/${slug}/help/${requestPublicId}`
  const passReason =
    suggestion.state === 'PASSED' && suggestion.passReason
      ? (PASS_CHIPS.find((chip) => chip.value === suggestion.passReason)?.label ?? null)
      : null
  const requestOpen = suggestion.request.state === 'OPEN' || suggestion.request.state === 'ANSWERED'

  return (
    <>
      <FocusHeader
        back={{ href: backHref, label: 'Back to the request' }}
        place={
          <>
            <Link href={`/s/${slug}`} className="text-ink-faint no-underline hover:underline">
              {suggestion.request.storyboard.title}
            </Link>
            {` · ${suggestion.request.title}`}
          </>
        }
      />
      {/* FR-15.3 (item 7.7) — an example story says so here too. */}
      <ExampleNotice slug={slug} />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1360px] px-4 pt-6 pb-16 outline-none sm:px-6 lg:pt-7"
      >
        <header className="flex items-center gap-4">
          <UserAvatar person={suggestion.contributor} size="lg" />
          <div className="min-w-0">
            <h1 className="font-display text-[clamp(1.75rem,3.6vw,2.25rem)] leading-tight font-semibold tracking-[-0.015em] [overflow-wrap:anywhere] text-ink">
              {name}&rsquo;s suggestion
            </h1>
            <div className="mt-1 flex flex-wrap items-center gap-x-1 text-[14px] text-ink-faint">
              <span>
                {/* The Review board — where the passage is, counted as the reader counts. */}
                {place ? `Chapter ${String(place.chapterNumber)}, “${place.chapter}” · ` : null}
                {suggestion.wordCount} words ·{' '}
                {suggestionStateLabel(suggestion.state, suggestion.request.state)}
                {suggestion.submittedAt
                  ? ` · sent ${formatInZone(suggestion.submittedAt, 'dayMonth', timeZone)}`
                  : null}
                {/* D-12 (item 6.7) — changed after it was sent, and when. */}
                {suggestion.editedAt
                  ? ` · edited ${formatInZone(suggestion.editedAt, 'dateTime', timeZone)}`
                  : null}
                {' · '}
              </span>
              {/* Item 6.11 — its own address, which is permanent (FR-9.4). */}
              <CopyLink
                path={`/s/${slug}/help/${requestPublicId}/s/${suggestionPublicId}`}
                appearance="plain"
                className="rounded-[8px] px-1.5 font-semibold text-cobalt hover:underline"
              />
            </div>
          </div>
        </header>

        {/* FR-6.2 — the note goes above the prose, where it is read first. */}
        {suggestion.note ? (
          <blockquote className="mt-5 max-w-[860px] rounded-[14px] border border-leaf-edge bg-leaf-tint px-[18px] py-3.5 font-manuscript text-[16px] leading-relaxed text-leaf-ink italic">
            &ldquo;{suggestion.note}&rdquo; <span className="not-italic">— {name}</span>
          </blockquote>
        ) : null}

        <div className="mt-4 flex max-w-[860px] flex-col gap-2.5 empty:hidden">
          {/* FR-5.10 — closed without accepting, and still readable. */}
          {closed ? (
            <Notice tone="neutral">
              The request was closed without accepting this. It stays here, and on {name}&rsquo;s
              profile.
            </Notice>
          ) : null}
          {suggestion.hidden && !suggestion.redacted ? (
            <Notice tone="danger">
              Hidden after a report: it reads as removed to everyone but its writer and the
              moderators, and it cannot be accepted. Nothing has been deleted.
            </Notice>
          ) : null}
          {/* FR-6.7 — written against text that has since moved. */}
          {comparison?.isStale && !closed ? (
            <Notice tone="warning">
              {suggestion.request.kind === 'CONTINUE'
                ? 'This was written to follow an earlier version of the section, which has changed since. Accepting it puts it after that version’s text, in place of what has been added since: the comparison below shows exactly what changes.'
                : 'This was written against an earlier version of the section, which has changed since. Accepting it will replace the current text with this one.'}
            </Notice>
          ) : null}
          {passReason ? (
            <Notice tone="neutral">
              {passReason}. It stays here, and on {name}&rsquo;s profile.
            </Notice>
          ) : null}
          {/* Item 8.12 (FR-13.6) — to its writer, once it is in the story. */}
          {proofRevisionId ? (
            <Notice tone="success">
              <Link href={`/proof/${proofRevisionId}`} className={noticeLinkClass}>
                Proof that you wrote this
              </Link>
            </Notice>
          ) : null}
        </div>

        {comparison ? (
          <DecisionPanel
            suggestionId={suggestion.id}
            state={suggestion.state}
            comparison={comparison}
            contributorName={name}
            // A closed request takes no decision until it is opened again.
            canDecide={permissions.canOpenRequest && !closed}
            continues={suggestion.request.kind === 'CONTINUE'}
            headRevisionId={comparison.headRevisionId}
            backHref={backHref}
            storyHref={place?.path ?? `/s/${slug}`}
            place={place}
            credit={credit}
            inMainDraft={inMainDraft}
            requestOpen={requestOpen}
            passReason={passReason}
          />
        ) : (
          <p className="mt-6 max-w-measure font-manuscript text-[17px] leading-relaxed text-ink-faint italic">
            {suggestion.contentText}
          </p>
        )}

        {/* FR-13.5 — the person deciding on a suggestion is the person best
            placed to say it should not have been sent. */}
        <section className="mt-10 border-t border-rule pt-6">
          <ReportButton targetType="SUGGESTION" targetId={suggestion.id} />
        </section>
      </main>
    </>
  )
}
