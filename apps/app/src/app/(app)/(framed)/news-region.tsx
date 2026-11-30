'use client'

import { Card } from '@storyboard/ui/components/card'
import { Chip, type ChipTone } from '@storyboard/ui/components/chip'
import type { SuggestionState } from '@storyboard/db'
import { useSuspenseQuery } from '@tanstack/react-query'

import { ExampleLabel } from '@/components/example-label'
import Link from '@/components/link'
import { PASS_CHIPS } from '@/lib/schemas/help'
import { useTRPC } from '@/trpc/client'

/**
 * FR-11.1 region two, drawn as the Home board's "Work you have helped with"
 * (phase 16, item C.4): requests you have helped with that have news.
 *
 * Only decisions and movement appear here. A request you sent something to
 * that has simply gone quiet is not news: listing it would turn this region
 * into a tally of things to feel bad about, which is the opposite of what
 * principle 1.3.4 ("the author is never cornered") implies for the helper's
 * side too. Everything sent is one link away, in "Your suggestions", which is
 * why the card shows even when nothing has moved (the 2026-10-16 spec review
 * found nothing listed a helper's own suggestions).
 */
export function NewsRegion() {
  const trpc = useTRPC()
  const { data } = useSuspenseQuery(trpc.request.withNews.queryOptions())

  const items = [
    ...data.suggestions.map((suggestion) => ({
      key: `s-${suggestion.id}`,
      at: suggestion.decidedAt ?? suggestion.submittedAt ?? new Date(0),
      href: `/s/${suggestion.request.storyboard.slug}/help/${suggestion.request.publicId}/s/${suggestion.publicId}`,
      title: suggestion.request.title,
      storyboard: suggestion.request.storyboard.title,
      example: suggestion.request.storyboard.isSeed,
      state: suggestion.state,
      reason: suggestion.passReason,
    })),
    ...data.ideas.map((idea) => ({
      key: `i-${idea.id}`,
      at: idea.createdAt,
      href: `/s/${idea.request.storyboard.slug}/help/${idea.request.publicId}`,
      title: idea.request.title,
      storyboard: idea.request.storyboard.title,
      example: idea.request.storyboard.isSeed,
      state: 'IDEA_HELPED' as const,
      reason: null,
    })),
  ].sort((a, b) => b.at.getTime() - a.at.getTime())

  return (
    <Card asChild className="p-2">
      <section aria-labelledby="helped-heading">
        <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-1 px-4 pt-3.5 pb-1.5">
          <h2 id="helped-heading" className="text-[18px] font-bold text-ink">
            Work you have helped with
          </h2>
          {/* Item 9.2 — this region is only what has moved; everything sent is there. */}
          <Link
            href="/suggestions"
            className="shrink-0 text-[13px] font-semibold no-underline hover:underline"
          >
            Your suggestions
          </Link>
        </div>
        {items.length === 0 ? (
          <p className="px-4 pt-1 pb-4 text-[13.5px] leading-relaxed text-ink-faint">
            Nothing has moved yet. When an author decides on something you sent, or marks your idea
            as the one that helped, it shows here.
          </p>
        ) : (
          <ul className="list-none p-0">
            {items.map((item) => (
              <li key={item.key}>
                <Link
                  href={item.href}
                  className="flex items-center justify-between gap-3 rounded-xl px-4 py-3 text-ink no-underline hover:bg-well hover:text-ink"
                >
                  <span className="min-w-0">
                    <span className="block truncate text-[14px] font-semibold">{item.title}</span>
                    <span className="mt-0.5 block text-[12.5px] text-ink-faint">
                      {/* FR-15.3 (item 7.7) */}
                      {item.example ? <ExampleLabel className="mr-1.5" /> : null}
                      {item.storyboard}
                      {item.state === 'PASSED' && item.reason
                        ? ` · ${PASS_CHIPS.find((chip) => chip.value === item.reason)?.label ?? ''}`
                        : ''}
                    </span>
                  </span>
                  <Outcome state={item.state} />
                </Link>
              </li>
            ))}
          </ul>
        )}
      </section>
    </Card>
  )
}

/**
 * The outcome, in the product's own words rather than a state name, in the
 * tone that state has everywhere (`lib/tones.ts`).
 *
 * Total over every suggestion state, not only the three the query asks for. If
 * that query ever widens, this renders something honest rather than crashing on
 * a missing key.
 */
function Outcome({ state }: { state: SuggestionState | 'IDEA_HELPED' }) {
  const styles: Record<SuggestionState | 'IDEA_HELPED', { tone: ChipTone; label: string }> = {
    ACCEPTED: { tone: 'leaf', label: 'accepted' },
    IDEA_HELPED: { tone: 'marigold', label: 'your idea helped' },
    STALE: { tone: 'marigold', label: 'needs updating' },
    PASSED: { tone: 'neutral', label: 'went a different way' },
    SUBMITTED: { tone: 'cobalt', label: 'waiting' },
    WITHDRAWN: { tone: 'neutral', label: 'withdrawn' },
    DRAFT: { tone: 'neutral', label: 'draft' },
  }
  return (
    <Chip tone={styles[state].tone} className="shrink-0">
      {styles[state].label}
    </Chip>
  )
}
