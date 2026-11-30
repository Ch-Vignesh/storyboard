'use client'

import { Button } from '@storyboard/ui/components/button'
import { useState } from 'react'

import { Icon } from '@/components/icons'
import type { BrowseFilters } from '@/lib/schemas/browse'

import { useFilters } from './use-filters'

/**
 * FR-11.6 — the search in Browse's ink band, as the board draws it: title and
 * author name only, and the line under it says so. Keyed by the query in the
 * address, so clearing the filters empties it too.
 */
export function BrowseSearch({ filters }: { filters: BrowseFilters }) {
  const { apply } = useFilters(filters)
  const [query, setQuery] = useState(filters.query ?? '')

  return (
    <form
      role="search"
      className="mt-6 max-w-[760px]"
      onSubmit={(event) => {
        event.preventDefault()
        apply({ query: query.trim() || undefined })
      }}
    >
      <label htmlFor="browse-search" className="sr-only">
        Search titles and authors
      </label>
      <div className="flex flex-wrap gap-2.5">
        <div className="relative min-w-0 flex-[1_1_280px]">
          <Icon
            name="search"
            className="pointer-events-none absolute top-1/2 left-4 size-[18px] -translate-y-1/2 text-ink-faint"
          />
          <input
            id="browse-search"
            type="search"
            value={query}
            onChange={(event) => setQuery(event.target.value)}
            placeholder="Title or author"
            aria-describedby="browse-search-hint"
            className="h-12 w-full rounded-field border-0 bg-card pr-4 pl-11 text-[16px] font-medium text-ink placeholder:font-normal placeholder:text-ink-faint focus-visible:shadow-[0_0_0_3px_var(--color-marigold)] focus-visible:outline-none sm:text-[15px]"
          />
        </div>
        <Button type="submit" variant="marigold" size="lg">
          Search
        </Button>
      </div>
      <p id="browse-search-hint" className="mt-2.5 text-[13px] text-frame-faint">
        Titles and author names only. Manuscripts are not searched: that is unpublished work.
      </p>
    </form>
  )
}
