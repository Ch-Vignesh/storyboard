'use client'

import { cn } from '@storyboard/ui/cn'

import type { BrowseFilters } from '@/lib/schemas/browse'
import { REQUEST_KINDS } from '@/lib/schemas/help'
import { REQUEST_KIND_FILL } from '@/lib/tones'

import { pill } from './browse-filters'
import { toggled, useFilters } from './use-filters'

/**
 * FR-11.3 — what a request wants, as the row of chips over the cards that the
 * Browse board draws (phase 16, item C.5), each with its kind's colour.
 * "Everything" clears them; any of the three can be on at once, as the
 * filter has always allowed.
 */
export function KindFilter({ filters }: { filters: BrowseFilters }) {
  const { apply } = useFilters(filters)
  const none = (filters.kinds?.length ?? 0) === 0

  return (
    <div role="group" aria-label="What they want" className="flex flex-wrap items-center gap-2">
      <button
        type="button"
        aria-pressed={none}
        onClick={() => apply({ kinds: [] })}
        className={pill(none)}
      >
        <span aria-hidden className={cn('size-[9px] rounded-full', none ? 'bg-white' : 'bg-ink')} />
        Everything
      </button>
      {REQUEST_KINDS.map((kind) => {
        const on = filters.kinds?.includes(kind.value) ?? false
        return (
          <button
            key={kind.value}
            type="button"
            aria-pressed={on}
            onClick={() => apply({ kinds: toggled(filters.kinds, kind.value) })}
            className={pill(on)}
          >
            <span
              aria-hidden
              className={cn('size-[9px] rounded-full', REQUEST_KIND_FILL[kind.value])}
            />
            {kind.label}
          </button>
        )
      })}
    </div>
  )
}
