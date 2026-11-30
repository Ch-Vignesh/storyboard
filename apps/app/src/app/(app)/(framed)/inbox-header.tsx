import { cn } from '@storyboard/ui/cn'
import { segmentClass, segmentedClass } from '@storyboard/ui/components/tabs'

import Link from '@/components/link'
import { caller } from '@/trpc/server'

import { MarkAllRead } from './mark-all-read'

export type InboxTab = 'notifications' | 'suggestions' | 'invitations'

/** The three tabs' page: the board's column, a little narrower than Home's. */
export const INBOX_MAIN = 'mx-auto max-w-[860px] px-4 py-8 outline-none sm:px-8 sm:py-10'

const TABS: Array<{ tab: InboxTab; href: string; label: string; counted: string }> = [
  { tab: 'notifications', href: '/notifications', label: 'Notifications', counted: 'unread' },
  { tab: 'suggestions', href: '/suggestions', label: 'Your suggestions', counted: 'in all' },
  { tab: 'invitations', href: '/invitations', label: 'Invitations', counted: 'waiting' },
]

/**
 * Phase 16, item C.14 — the Notifications board's one inbox: its heading, how
 * many notifications are unread, "Mark all as read", and three tabs. Each tab
 * keeps its own address, so the tabs are links and the current one says so.
 *
 * The numbers are read here, on the server. Whatever changes one (opening a
 * notification, marking them read, answering an invitation, throwing a draft
 * away) refreshes the route, which reads them again, with the sidebar's.
 */
export async function InboxHeader({ current }: { current: InboxTab }) {
  const [unread, suggestions, invitations] = await Promise.all([
    caller.notification.unreadCount(),
    caller.suggestion.countMine(),
    caller.coauthor.invitations().then((rows) => rows.length),
  ])
  const counts: Record<InboxTab, number> = { notifications: unread, suggestions, invitations }

  return (
    <header>
      <div className="flex flex-wrap items-end justify-between gap-3.5">
        <div>
          <h1 className="font-display text-[clamp(2rem,4vw,2.5rem)] leading-tight font-semibold tracking-[-0.015em] text-ink">
            Inbox
          </h1>
          <p role="status" className="mt-1.5 text-[14px] text-ink-faint">
            {unread > 0 ? `${String(unread)} unread · newest first` : 'All caught up'}
          </p>
        </div>
        {/* Always drawn, as the board draws it: pressed, it no longer vanishes
            from under the keyboard's focus (phase 16, item D.5). */}
        <MarkAllRead nothingUnread={unread === 0} />
      </div>

      <nav aria-label="Inbox" className={cn(segmentedClass, 'mt-5')}>
        {TABS.map(({ tab, href, label, counted }) => (
          <Link
            key={tab}
            href={href}
            aria-current={tab === current ? 'page' : undefined}
            className={cn(segmentClass(tab === current), 'flex-none')}
          >
            {label}
            {counts[tab] > 0 ? (
              <span className="text-[12px] text-ink-faint tabular-nums">
                {counts[tab]}
                <span className="sr-only"> {counted}</span>
              </span>
            ) : null}
          </Link>
        ))}
      </nav>
    </header>
  )
}
