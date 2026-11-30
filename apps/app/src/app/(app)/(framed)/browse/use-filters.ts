'use client'

import { useRouter } from 'next/navigation'

import { paramsFromFilters, type BrowseFilters } from '@/lib/schemas/browse'

/**
 * FR-11.3 — every filter on Browse is written into the address, so a view can
 * be linked, shared and gone back to; the server draws the page from it. The
 * search in the band, the kinds over the cards and the card of filters beside
 * them all write through here (phase 16, item C.5).
 */
export function useFilters(filters: BrowseFilters) {
  const router = useRouter()

  function apply(next: Partial<BrowseFilters>) {
    const params = paramsFromFilters({ ...filters, ...next })
    router.push(params.toString() ? `/browse?${params.toString()}` : '/browse')
  }

  function clear() {
    router.push('/browse')
  }

  return { apply, clear }
}

/** One value in or out of a list filter. */
export function toggled<T extends string>(list: readonly T[] | undefined, value: T): T[] {
  const current = list ?? []
  return current.includes(value) ? current.filter((entry) => entry !== value) : [...current, value]
}

/** How many filters are on, for "Clear 3 filters". */
export function activeFilters(filters: BrowseFilters): number {
  return (
    (filters.query ? 1 : 0) +
    (filters.genreIds?.length ?? 0) +
    (filters.types?.length ?? 0) +
    (filters.kinds?.length ?? 0) +
    (filters.minWords === undefined ? 0 : 1) +
    (filters.maxWords === undefined ? 0 : 1) +
    (filters.age === 'ANY' ? 0 : 1)
  )
}
