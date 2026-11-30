import type { Metadata } from 'next'

import { safeNext } from '@/lib/safe-next'
import { HydrateClient, prefetch, trpc } from '@/trpc/server'

import { PinGenresForm } from './pin-genres-form'

/**
 * Rendered per request: it reads the session and prefetches through tRPC, both
 * of which need the incoming request. Without this Next tries to prerender it
 * at build time and fails.
 */
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Pick your genres' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/**
 * FR-1.3 step 4. Pinned genres drive the dashboard's third region and nothing
 * else (FR-11.2). The rules (FR-13.4, item 2.3) are the step after, on the
 * same page and saved with the genres (phase 16, item C.3).
 */
export default async function PinGenresPage({ searchParams }: Props) {
  // Item 3.5 — where they were going before all this; the last step lands there.
  const next = safeNext((await searchParams).next)
  prefetch(trpc.user.genres.queryOptions())

  return (
    <HydrateClient>
      <PinGenresForm next={next} />
    </HydrateClient>
  )
}
