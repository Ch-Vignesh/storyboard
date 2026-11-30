'use client'

import { cardClass, interactiveCardClass } from '@storyboard/ui/components/card'
import { Chip } from '@storyboard/ui/components/chip'
import { EmptyState } from '@storyboard/ui/components/empty-state'
import { cn } from '@storyboard/ui/cn'
import { useQuery, useSuspenseQuery } from '@tanstack/react-query'

import { ExampleLabel } from '@/components/example-label'
import Link from '@/components/link'
import { paramsFromFilters } from '@/lib/schemas/browse'
import { DASHBOARD_OPEN_REQUESTS } from '@/lib/schemas/constants'
import { closesByItselfOn, REQUEST_KINDS } from '@/lib/schemas/help'
import { formatInZone } from '@/lib/time-zone'
import { REQUEST_KIND_TONE, REQUEST_KIND_TOP } from '@/lib/tones'
import { useTRPC } from '@/trpc/client'

/**
 * FR-11.1 region three, drawn as the Home board's "Stuck passages in your
 * genres" (phase 16, item C.4): open requests in the genres pinned at
 * onboarding, and nothing else decides which (FR-11.2). A sample; "See all"
 * is Browse filtered to the same genres (item 9.2).
 */
export function OpenRequestsRegion({ timeZone }: { timeZone: string }) {
  const trpc = useTRPC()
  const { data: pinned } = useSuspenseQuery(trpc.user.pinnedGenres.queryOptions())
  const genreIds = pinned.map((entry) => entry.genre.id)

  const requests = useQuery(
    trpc.request.listOpen.queryOptions({ genreIds, take: DASHBOARD_OPEN_REQUESTS }),
  )
  const more = genreIds.length > 0 ? `?${paramsFromFilters({ genreIds }).toString()}` : ''

  return (
    <section aria-labelledby="stuck-heading">
      <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id="stuck-heading" className="text-[18px] font-bold text-ink">
          Stuck passages in your genres
        </h2>
        <Link
          href={`/browse${more}`}
          className="shrink-0 text-[14px] font-semibold no-underline hover:underline"
        >
          See all<span className="sr-only"> stuck passages in your genres</span>
        </Link>
      </div>
      <p className="mt-1 mb-3.5 text-[13px] text-ink-faint">
        {pinned.length > 0
          ? pinned.map((entry) => entry.genre.name).join(' · ')
          : 'You have not pinned any genres yet.'}
      </p>

      {requests.isPending ? (
        <p className="text-[14px] text-ink-faint">Loading…</p>
      ) : requests.isError ? (
        // A failure is not a fact about the genres: "nobody is stuck" would be.
        <div role="alert" className="text-[14px] text-vermilion-ink">
          These did not arrive.{' '}
          <button
            type="button"
            onClick={() => void requests.refetch()}
            className="font-semibold text-cobalt hover:underline"
          >
            Try again
          </button>
        </div>
      ) : requests.data.length === 0 ? (
        <EmptyState>
          Nobody in your genres is stuck right now. Try{' '}
          <Link href="/browse" className="font-semibold">
            everything that is open
          </Link>
          .
        </EmptyState>
      ) : (
        <ul className="grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-[repeat(auto-fill,minmax(280px,1fr))]">
          {requests.data.map((request) => {
            const kind = REQUEST_KINDS.find((option) => option.value === request.kind)
            // Null for an example, which stays open (decision 0050, amended).
            const closes = closesByItselfOn(request)
            return (
              <li key={request.id}>
                <Link
                  href={`/s/${request.storyboard.slug}/help/${request.publicId}`}
                  className={cn(
                    cardClass,
                    interactiveCardClass,
                    'block h-full border-t-4 px-5 py-[18px] text-ink no-underline hover:text-ink',
                    REQUEST_KIND_TOP[request.kind],
                  )}
                >
                  <span className="flex flex-wrap items-center gap-2">
                    <Chip tone={REQUEST_KIND_TONE[request.kind]}>{kind?.label}</Chip>
                    {request.storyboard.isSeed ? <ExampleLabel /> : null}
                  </span>
                  <span className="mt-3 block font-display text-[19px] leading-snug font-semibold text-balance">
                    {request.title}
                  </span>
                  <span className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-ink-soft">
                    {request.ask}
                  </span>
                  <span className="mt-3 block text-[13px] text-ink-faint">
                    {request.storyboard.title} ·{' '}
                    {request.storyboard.owner.displayName ?? request.storyboard.owner.username}
                    {' · '}
                    {request.kind === 'UNBLOCK'
                      ? `${String(request._count.ideas)} ${request._count.ideas === 1 ? 'idea' : 'ideas'} so far`
                      : `${String(request._count.suggestions)} ${request._count.suggestions === 1 ? 'suggestion' : 'suggestions'} · ${String(request.minWords)}–${String(request.maxWords)} words`}
                    {/* Item 6.15 (D-8) — from the day it opens, in the reader's zone. */}
                    {closes ? ` · Closes on ${formatInZone(closes, 'dayMonth', timeZone)}` : null}
                  </span>
                </Link>
              </li>
            )
          })}
        </ul>
      )}
    </section>
  )
}
