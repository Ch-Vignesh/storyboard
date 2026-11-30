import { Chip } from '@storyboard/ui/components/chip'
import { EmptyState } from '@storyboard/ui/components/empty-state'
import type { Metadata } from 'next'

import { requireSession } from '@/auth/require-session'
import Link from '@/components/link'
import { readTimeZone } from '@/lib/dates'
import { PASS_CHIPS, suggestionStateLabel } from '@/lib/schemas/help'
import { formatInZone } from '@/lib/time-zone'
import { suggestionTone } from '@/lib/tones'
import { caller } from '@/trpc/server'

import { INBOX_MAIN, InboxHeader } from '../inbox-header'
import { DraftsAndStale } from './drafts'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Your suggestions' }

/**
 * FR-9.1, FR-11.1 — everything a helper has sent, and where each stands.
 *
 * The dashboard shows only news, and the profile only what was credited or
 * passed, so a suggestion still waiting could be found again only through the
 * request it was sent to. `suggestion.listMine` existed for this page and had
 * no caller until the 2026-10-16 spec review. The inbox's second tab since
 * phase 16, item C.14: what is not sent yet, then what was, each with where it
 * stands.
 */
export default async function YourSuggestionsPage() {
  const timeZone = await readTimeZone()
  await requireSession()
  const all = await caller.suggestion.listMine()
  // Item 6.5 — drafts and stale ones are yours to act on; the rest is sent.
  const drafts = all.filter((suggestion) => suggestion.state === 'DRAFT')
  const stale = all.filter((suggestion) => suggestion.state === 'STALE')
  const suggestions = all.filter(
    (suggestion) => suggestion.state !== 'DRAFT' && suggestion.state !== 'STALE',
  )

  return (
    <main id="main" tabIndex={-1} className={INBOX_MAIN}>
      <InboxHeader current="suggestions" />
      <p className="mt-5 max-w-measure text-[14.5px] leading-relaxed text-ink-soft">
        Everything you have written for someone, newest first, and where each one stands.
      </p>

      <DraftsAndStale drafts={drafts} stale={stale} timeZone={timeZone} />

      {suggestions.length === 0 && drafts.length === 0 && stale.length === 0 ? (
        <EmptyState className="mt-[18px]">
          Nothing sent yet. When you write for someone&rsquo;s passage, it is kept here.{' '}
          <Link href="/browse" className="font-semibold">
            Find a passage that needs help
          </Link>
          .
        </EmptyState>
      ) : (
        <section className="mt-[18px] rounded-card border border-rule bg-card px-1.5 pt-1.5 pb-2.5 shadow-card">
          <h2 className="px-3.5 pt-3.5 pb-1.5 text-[15px] font-bold text-ink">Sent</h2>
          {suggestions.length === 0 ? (
            <p className="px-3.5 py-2 text-[14px] text-ink-soft">Nothing sent yet.</p>
          ) : (
            <ul>
              {suggestions.map((suggestion) => {
                const path = `/s/${suggestion.request.storyboard.slug}/help/${suggestion.request.publicId}/s/${suggestion.publicId}`
                const chip = PASS_CHIPS.find((entry) => entry.value === suggestion.passReason)
                return (
                  <li key={suggestion.id}>
                    <Link
                      href={path}
                      className="flex flex-wrap items-center justify-between gap-x-3.5 gap-y-2 rounded-[12px] px-3.5 py-3 text-ink no-underline hover:bg-desk hover:text-ink"
                    >
                      <span className="min-w-0 flex-[1_1_16rem]">
                        <span className="block font-bold break-words">
                          {suggestion.request.title}
                        </span>
                        <span className="mt-0.5 block text-[13px] text-ink-soft">
                          {suggestion.request.storyboard.title}
                          {' · '}
                          {suggestion.wordCount.toLocaleString('en-GB')} words
                          {suggestion.submittedAt
                            ? ` · sent ${formatInZone(suggestion.submittedAt, 'dayMonth', timeZone)}`
                            : ''}
                          {suggestion.editedAt
                            ? ` · edited ${formatInZone(suggestion.editedAt, 'dayMonth', timeZone)}`
                            : ''}
                        </span>
                      </span>
                      <Chip
                        tone={suggestionTone(suggestion.state, suggestion.request.state)}
                        size="sm"
                        className="h-auto min-h-6 py-0.5 whitespace-normal"
                      >
                        {suggestionStateLabel(suggestion.state, suggestion.request.state)}
                        {suggestion.state === 'PASSED' && chip
                          ? ` (${chip.label.toLowerCase()})`
                          : ''}
                      </Chip>
                    </Link>
                  </li>
                )
              })}
            </ul>
          )}
        </section>
      )}
    </main>
  )
}
