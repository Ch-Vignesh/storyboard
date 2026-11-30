import type { Metadata } from 'next'

import { readTimeZone } from '@/lib/dates'
import { filtersFromParams } from '@/lib/schemas/browse'
import { BROWSE_LIMITS } from '@/lib/schemas/constants'
import { caller } from '@/trpc/server'

import { BrowseFilters } from './browse-filters'
import { BrowseSearch } from './browse-search'
import { RequestResults, StoryResults } from './results'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = {
  title: 'Browse',
  description: 'Every passage currently open for help.',
}

type Params = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/**
 * Screen 4 — FR-11.3 and FR-11.4, drawn as the Browse board (phase 16, item
 * C.5): the ink band with the search, the filters in a card beside the
 * passages, what they want as chips over them, and the stories below.
 *
 * The filters live in the URL, so a view is linkable and the back button does
 * what it looks like it does. Sorting is by a stated rule, never a score
 * (FR-11.2).
 */
export default async function BrowsePage({ searchParams }: Params) {
  const raw = await searchParams
  const params = new URLSearchParams()
  for (const [key, value] of Object.entries(raw)) {
    if (typeof value === 'string') params.set(key, value)
    else if (Array.isArray(value)) for (const entry of value) params.append(key, entry)
  }

  const filters = filtersFromParams(params)
  // Item 6.15 — the cards say when each request closes, in the reader's zone.
  const timeZone = await readTimeZone()
  const drawnAt = new Date().getTime()
  // Item 9.1 — the stories answer the same search, genres and types.
  const storyInput = { query: filters.query, genreIds: filters.genreIds, types: filters.types }
  const [requests, storyboards, genres] = await Promise.all([
    caller.browse.requests(filters),
    caller.browse.storyboards({ ...storyInput, take: BROWSE_LIMITS.storiesPage }),
    caller.user.genres(),
  ])

  return (
    <main id="main" tabIndex={-1} className="outline-none">
      <section data-surface="ink" className="bg-ink text-white">
        <div className="mx-auto max-w-[1320px] px-5 pt-10 pb-9 sm:px-8 sm:pt-12 sm:pb-10">
          {/* The Browse board's count: everything these filters match, as
              "Showing N of M" below counts it (item 9.1). */}
          <p className="text-[12px] font-bold tracking-[0.14em] text-marigold uppercase">
            Open for help · {requests.total.toLocaleString('en-GB')}{' '}
            {requests.total === 1 ? 'passage' : 'passages'}
          </p>
          <h1 className="mt-3 font-display text-[clamp(2.25rem,5vw,3.5rem)] leading-[1.05] font-semibold tracking-[-0.015em]">
            Where people are stuck
          </h1>
          <p className="mt-3.5 max-w-[640px] text-[17px] leading-relaxed text-frame-soft">
            Every passage currently open for help. You never have to read a whole book to be useful:
            each one carries enough of the story to write from.
          </p>
          {/* Keyed by the query, so clearing the filters empties the box too. */}
          <BrowseSearch key={filters.query ?? ''} filters={filters} />
        </div>
      </section>

      <div className="mx-auto flex max-w-[1320px] flex-wrap items-start gap-7 px-5 pt-7 pb-14 sm:px-8">
        <div className="w-full lg:w-[268px] lg:shrink-0">
          <BrowseFilters genres={genres} filters={filters} />
        </div>
        <div className="min-w-0 flex-1 basis-[560px]">
          {/* Item 9.1 — every page, by "Show more", and an honest count of them. */}
          <RequestResults filters={filters} initial={requests} timeZone={timeZone} now={drawnAt} />
          <StoryResults input={storyInput} initial={storyboards} timeZone={timeZone} />
        </div>
      </div>
    </main>
  )
}
