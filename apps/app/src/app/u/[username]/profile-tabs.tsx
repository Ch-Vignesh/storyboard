'use client'

import { tabBarClass, tabClass } from '@storyboard/ui/components/tabs'
import { usePathname } from 'next/navigation'

import Link from '@/components/link'

const TABS = [
  { suffix: '', label: 'Stories' },
  { suffix: '/contributions', label: 'Contributions' },
  { suffix: '/credits', label: 'Credit lines' },
] as const

/**
 * Phase 16, item C.15 — the Profile board's tabs, each its own address. The
 * layout around them is not drawn again between tabs, so the current one is
 * read from the address here. Addressed as /@{username}, or as /u/{username}
 * when reached that way: the last part is what tells them apart.
 */
export function ProfileTabs({ handle }: { handle: string }) {
  const pathname = usePathname()
  const current =
    TABS.find((tab) => tab.suffix !== '' && pathname.endsWith(tab.suffix))?.suffix ?? ''

  return (
    <nav aria-label="Profile" className={`${tabBarClass} mt-7`}>
      {TABS.map((tab) => (
        <Link
          key={tab.label}
          href={`/@${handle}${tab.suffix}`}
          aria-current={tab.suffix === current ? 'page' : undefined}
          className={tabClass(tab.suffix === current)}
        >
          {tab.label}
        </Link>
      ))}
    </nav>
  )
}
