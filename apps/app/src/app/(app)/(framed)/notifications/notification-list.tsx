'use client'

import { cn } from '@storyboard/ui/cn'
import { Button } from '@storyboard/ui/components/button'
import { Chip } from '@storyboard/ui/components/chip'
import { EmptyState } from '@storyboard/ui/components/empty-state'
import { useMutation, useQueryClient, useSuspenseInfiniteQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import type { MouseEvent } from 'react'

import { ExampleLabel } from '@/components/example-label'
import { Icon, type IconName } from '@/components/icons'
import Link from '@/components/link'
import { NOTIFICATIONS, type NotificationType } from '@/lib/schemas/notifications'
import { formatInZone } from '@/lib/time-zone'
import { NEWS_MARK, NOTIFICATION_TONE } from '@/lib/tones'
import { useTRPC } from '@/trpc/client'

/** Phase 16, item C.14 — the mark beside each kind of row, as the Notifications board draws its six. */
const ICONS: Record<NotificationType, IconName> = {
  SUGGESTION_RECEIVED: 'pencil',
  SUGGESTION_ACCEPTED: 'check',
  SUGGESTION_PASSED: 'arrow-right',
  SUGGESTION_STALE: 'refresh',
  SUGGESTION_WITHDRAWN: 'arrow-left',
  IDEA_RECEIVED: 'question',
  IDEA_MARKED_HELPFUL: 'check',
  IDEA_REPLY: 'reply',
  COAUTHOR_INVITED: 'people',
  COAUTHOR_ACCEPTED: 'people',
  SPIN_OFF_CREATED: 'spin-off',
  CONTRIBUTION_REMOVED: 'arrow-left',
  REQUEST_QUIET_SEVEN_DAYS: 'clock',
  REQUEST_CLOSED: 'close',
  REQUEST_REOPENED: 'refresh',
  REQUEST_AUTO_CLOSED: 'clock',
  SPIN_OFF_PUBLISHED: 'spin-off',
  WEEKLY_DIGEST: 'compass',
}

/**
 * FR-12.1 — the rows, newest first, a page at a time (phase 14, item 6.9).
 * Opening a row marks it read and then goes where it leads; "Show older"
 * fetches the next page by its cursor; and each row says who did what, in
 * words worked out on the server against what this person may read. Dates
 * are in the zone the account keeps (item 1.18). The unread count, and
 * "Mark all as read", are the inbox's header (phase 16, item C.14).
 */
export function NotificationList({ timeZone }: { timeZone: string }) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const router = useRouter()

  const list = useSuspenseInfiniteQuery(
    trpc.notification.list.infiniteQueryOptions(
      {},
      { getNextPageParam: (page) => page.nextCursor },
    ),
  )
  const notifications = list.data.pages.flatMap((page) => page.items)

  // The list here, and the counts the server reads: the inbox's and the sidebar's.
  const settle = () => {
    // `pathKey`: the list is an infinite query, which `queryKey()` (a plain
    // query's key) never matched, so marking read left the list as it was.
    void queryClient.invalidateQueries({ queryKey: trpc.notification.list.pathKey() })
    router.refresh()
  }
  const markRead = useMutation(trpc.notification.markRead.mutationOptions({ onSuccess: settle }))

  /** Read first, then there. A click meant for a new tab is left to the browser. */
  function open(event: MouseEvent<HTMLAnchorElement>, id: string, href: string, isUnread: boolean) {
    if (!isUnread) return
    const plain =
      event.button === 0 && !event.metaKey && !event.ctrlKey && !event.shiftKey && !event.altKey
    if (!plain) {
      markRead.mutate({ ids: [id] })
      return
    }
    event.preventDefault()
    markRead.mutate({ ids: [id] }, { onSettled: () => router.push(href) })
  }

  if (notifications.length === 0) {
    return (
      <EmptyState className="mt-[18px]">
        Nothing yet. When someone helps with your writing, or an author decides on yours, it arrives
        here.{' '}
        <Link href="/browse" className="font-semibold">
          Find a passage that needs help
        </Link>
        .
      </EmptyState>
    )
  }

  return (
    <div className="mt-[18px]">
      {/* It failed without a word until the phase 12 audit. */}
      {markRead.error ? (
        <p role="alert" className="mb-3 text-[13px] text-vermilion-ink">
          {markRead.error.message}
        </p>
      ) : null}

      <ul className="divide-y divide-rule-soft overflow-hidden rounded-card border border-rule bg-card shadow-card">
        {notifications.map((notification) => {
          const definition = NOTIFICATIONS[notification.type]
          const tone = NOTIFICATION_TONE[notification.type]
          // Resolved on the server, against what this person may read now.
          const href = notification.path
          const isUnread = notification.readAt === null
          const row = cn(
            'flex items-start gap-3.5 px-4 py-4 sm:px-[18px]',
            isUnread && 'bg-cobalt-tint/60',
          )

          const body = (
            <>
              <span
                aria-hidden
                className={cn(
                  'inline-flex size-10 shrink-0 items-center justify-center rounded-[12px]',
                  NEWS_MARK[tone],
                )}
              >
                <Icon name={ICONS[notification.type]} />
              </span>
              <span className="min-w-0 flex-1">
                <span className="flex flex-wrap items-center gap-x-2 gap-y-1">
                  {/* Wraps on a phone rather than run past the card. */}
                  <Chip tone={tone} size="sm" className="h-auto min-h-6 py-0.5 whitespace-normal">
                    {definition.label}
                    {isUnread ? <span className="sr-only"> (unread)</span> : null}
                  </Chip>
                  <time
                    dateTime={notification.createdAt.toISOString()}
                    className="text-[12.5px] text-ink-faint"
                  >
                    {formatInZone(notification.createdAt, 'dateTime', timeZone)}
                  </time>
                </span>
                <span
                  className={cn(
                    'mt-1.5 block text-[15px] leading-normal text-ink',
                    isUnread && 'font-semibold',
                  )}
                >
                  {notification.sentence}
                </span>
                {notification.title ? (
                  <span className="mt-1 block font-manuscript text-[15px] text-ink-soft">
                    {notification.title}
                    {/* FR-15.3 (item 7.7) */}
                    {notification.example ? <ExampleLabel className="ml-2" /> : null}
                  </span>
                ) : null}
              </span>
              {/* Unread is marked by a dot *and* by weight, never colour alone (NFR-4). */}
              {isUnread ? (
                <span aria-hidden className="mt-2 size-2.5 shrink-0 rounded-full bg-cobalt" />
              ) : null}
            </>
          )

          return (
            <li key={notification.id}>
              {href ? (
                <Link
                  href={href}
                  onClick={(event) => open(event, notification.id, href, isUnread)}
                  className={cn(row, 'text-ink no-underline hover:bg-desk hover:text-ink')}
                >
                  {body}
                </Link>
              ) : (
                <div className={cn(row, 'flex-wrap sm:flex-nowrap')}>
                  {body}
                  {isUnread ? (
                    <Button
                      size="sm"
                      variant="ghost"
                      disabled={markRead.isPending}
                      onClick={() => markRead.mutate({ ids: [notification.id] })}
                      className="ml-auto"
                    >
                      Mark as read
                    </Button>
                  ) : null}
                </div>
              )}
            </li>
          )
        })}
      </ul>

      {list.hasNextPage ? (
        <div className="mt-[18px] text-center">
          <Button
            variant="ghost"
            disabled={list.isFetchingNextPage}
            onClick={() => void list.fetchNextPage()}
          >
            {list.isFetchingNextPage ? 'Reading' : 'Show older'}
          </Button>
        </div>
      ) : null}
    </div>
  )
}
