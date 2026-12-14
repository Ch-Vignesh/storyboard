'use client'

import { Button } from '@storyboard/ui/components/button'
import { cn } from '@storyboard/ui/cn'
import { usePathname } from 'next/navigation'

import { Icon, type IconName } from '@/components/icons'
import Link from '@/components/link'
import { coverColor } from '@/components/story-cover'
import { UserAvatar } from '@/components/user-avatar'
import { isWithin } from '@/lib/paths'
import { nameOf } from '@/lib/people'
import { BADGE_MAX } from '@/lib/schemas/constants'

import { signOutAction } from '../site-header-actions'
import type { MemberFrame } from './frame-data'

/**
 * Phase 16, item B.1 (decision 0054, R-3) — the member's navigation, on the
 * ink frame: the sidebar from 1024 px up and the menu below it draw this same
 * list, so the two never drift. The current page is marked for sight and for
 * a screen reader (`aria-current`). `onNavigate` lets the phone's menu close
 * when a link is followed.
 */
export function MemberNav({ frame, onNavigate }: { frame: MemberFrame; onNavigate?: () => void }) {
  const pathname = usePathname()
  const here = (href: string) => isWithin(pathname, href)
  const { person } = frame

  return (
    <div className="flex flex-1 flex-col gap-0.5" onClick={closeOnFollow(onNavigate)}>
      <Button asChild variant="marigold" className="mt-1 mb-3.5 w-full">
        <Link href="/new">
          <Icon name="plus" className="size-4 stroke-[2.4]" />
          Start a story
        </Link>
      </Button>

      <NavItem href="/" icon="home" current={here('/')}>
        Home
      </NavItem>
      <NavItem href="/browse" icon="compass" current={here('/browse')}>
        Browse
      </NavItem>
      <NavItem href="/notifications" icon="bell" current={here('/notifications')}>
        Notifications
        <Count count={frame.unread} label="unread" />
      </NavItem>
      <NavItem href="/suggestions" icon="pencil" current={here('/suggestions')}>
        Your suggestions
      </NavItem>
      {frame.invitations > 0 || here('/invitations') ? (
        <NavItem href="/invitations" icon="people" current={here('/invitations')}>
          Invitations
          <Count count={frame.invitations} label="waiting" />
        </NavItem>
      ) : null}

      <p className="px-3 pt-[18px] pb-1.5 text-[11px] font-bold tracking-[0.14em] text-frame-faint uppercase">
        Your stories
      </p>
      {frame.stories.length === 0 ? (
        <p className="px-3 pb-1 text-[13px] leading-relaxed text-frame-ink">
          Nothing yet. A story you start or co-write is listed here.
        </p>
      ) : (
        <ul className="flex flex-col gap-0.5">
          {frame.stories.map((story) => (
            <li key={story.id}>
              <Link
                href={`/s/${story.slug}/contents`}
                aria-current={here(`/s/${story.slug}`) ? 'page' : undefined}
                className={itemClass(here(`/s/${story.slug}`))}
              >
                <span
                  aria-hidden
                  className={cn('size-2.5 shrink-0 rounded-[3px]', coverColor(story.type))}
                />
                <span className="truncate">{story.title}</span>
              </Link>
            </li>
          ))}
        </ul>
      )}
      {frame.moreStories ? (
        <Link href="/#your-stories" className={cn(itemClass(false), 'text-[13px]')}>
          All your stories
          <Icon name="arrow-right" className="ml-auto size-4" />
        </Link>
      ) : null}

      <div aria-hidden className="min-h-6 flex-1" />

      {frame.adminHref ? (
        <NavItem href={frame.adminHref} icon="shield" current={here('/admin')}>
          Admin
        </NavItem>
      ) : null}
      <NavItem href="/settings" icon="sliders" current={here('/settings')}>
        Settings
      </NavItem>
      <form action={signOutAction}>
        <button type="submit" className={cn(itemClass(false), 'w-full')}>
          <Icon name="sign-out" />
          Sign out
        </button>
      </form>

      {person.username ? (
        <Link
          href={`/@${person.username}`}
          aria-current={here(`/@${person.username}`) ? 'page' : undefined}
          className="mt-1.5 flex min-h-[58px] items-center gap-3 border-t border-frame-rule px-3 pt-3.5 text-frame-ink no-underline hover:text-white"
        >
          <UserAvatar person={person} size="md" />
          <span className="flex min-w-0 flex-col leading-snug">
            <span className="truncate font-semibold text-white">{nameOf(person)}</span>
            <span className="truncate text-[12px]">@{person.username}</span>
          </span>
        </Link>
      ) : null}
    </div>
  )
}

function itemClass(current: boolean): string {
  return cn(
    'flex min-h-[42px] items-center gap-3 rounded-[10px] px-3 text-left text-[14px] font-medium no-underline transition-colors',
    current
      ? 'bg-frame-active text-white hover:text-white'
      : 'text-frame-ink hover:bg-frame-raised hover:text-white',
  )
}

function NavItem({
  href,
  icon,
  current,
  children,
}: {
  href: string
  icon: IconName
  current: boolean
  children: React.ReactNode
}) {
  return (
    <Link href={href} aria-current={current ? 'page' : undefined} className={itemClass(current)}>
      <Icon name={icon} />
      {children}
    </Link>
  )
}

/** A count beside a link, with its meaning for a screen reader. */
function Count({ count, label }: { count: number; label: string }) {
  if (count <= 0) return null
  return (
    <span className="ml-auto inline-flex h-[22px] min-w-[22px] items-center justify-center rounded-full bg-marigold px-1.5 text-[12px] font-bold text-ink tabular-nums">
      {count > BADGE_MAX ? `${String(BADGE_MAX)}+` : count}
      <span className="sr-only"> {label}</span>
    </span>
  )
}

/**
 * A link followed inside the phone's menu closes it. Not a form's submit
 * button: the menu draws its list only while open, so closing it on the press
 * took Sign out's form out of the page before the browser could submit it,
 * and Sign out did nothing on a phone (2026-12-05 audit). Signing out leaves
 * the page anyway, and the menu closes whenever the address changes.
 */
function closeOnFollow(onNavigate?: () => void) {
  return (event: React.MouseEvent) => {
    if (!onNavigate) return
    if ((event.target as HTMLElement).closest('a')) onNavigate()
  }
}
