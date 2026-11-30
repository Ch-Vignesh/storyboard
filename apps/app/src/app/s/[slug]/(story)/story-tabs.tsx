'use client'

import { tabBarClass, tabClass } from '@storyboard/ui/components/tabs'
import { cn } from '@storyboard/ui/cn'
import { usePathname } from 'next/navigation'

import Link from '@/components/link'

export type StoryTab = {
  href: string
  label: string
  /** Other addresses that belong to this tab: Compare is a page of Versions. */
  also?: string[]
}

/**
 * Phase 16, item C.13 — the StoryTools board's tab bar: a row of links, one
 * an address, the current one marked. Only what the viewer may open is
 * passed in (the layout decides, from the story's permissions).
 */
export function StoryTabs({ tabs }: { tabs: StoryTab[] }) {
  const pathname = usePathname()
  const isCurrent = (tab: StoryTab) =>
    [tab.href, ...(tab.also ?? [])].some(
      (href) => pathname === href || pathname.startsWith(`${href}/`),
    )
  return (
    // The header's own rule is the bar's: its current tab's line sits on it.
    <nav aria-label="Story tools" className={cn(tabBarClass, 'overflow-x-auto border-b-0')}>
      {tabs.map((tab) => {
        const current = isCurrent(tab)
        return (
          <Link
            key={tab.href}
            href={tab.href}
            aria-current={current ? 'page' : undefined}
            className={cn(tabClass(current), 'shrink-0 no-underline')}
          >
            {tab.label}
          </Link>
        )
      })}
    </nav>
  )
}
