import type { Metadata } from 'next'

import { requireSession } from '@/auth/require-session'
import { readTimeZone } from '@/lib/dates'
import { HydrateClient, prefetch, trpc } from '@/trpc/server'

import { INBOX_MAIN, InboxHeader } from '../inbox-header'
import { NotificationList } from './notification-list'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Notifications' }

/**
 * FR-12.1 — the in-app notification centre. In-app delivery cannot be
 * disabled, which is why this page has no "turn these off" control: the email
 * toggles live in settings, and this is the surface that always works. The
 * first tab of the inbox since phase 16, item C.14.
 */
export default async function NotificationsPage() {
  await requireSession()
  const timeZone = await readTimeZone()
  // Item 6.9 — the first page; the count over every row is the header's.
  prefetch(
    trpc.notification.list.infiniteQueryOptions(
      {},
      { getNextPageParam: (page) => page.nextCursor },
    ),
  )

  return (
    <HydrateClient>
      <main id="main" tabIndex={-1} className={INBOX_MAIN}>
        <InboxHeader current="notifications" />
        <NotificationList timeZone={timeZone} />
      </main>
    </HydrateClient>
  )
}
