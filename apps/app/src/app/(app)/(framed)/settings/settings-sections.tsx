'use client'

import { cn } from '@storyboard/ui/cn'
import { useEffect, useState } from 'react'

export const SETTINGS_SECTIONS = [
  { id: 'profile', label: 'Profile' },
  { id: 'account', label: 'Account and sign-in' },
  { id: 'writing', label: 'Writing' },
  { id: 'reading', label: 'Reading' },
  { id: 'email', label: 'Email' },
  { id: 'your-data', label: 'Your data and leaving' },
] as const

/**
 * Phase 16, item C.16 — the Settings board's list of sections. One page holds
 * them all, so these are links to each section's anchor, and the one being
 * read is marked as the page scrolls (`aria-current="location"`). Beside the
 * sections from 1024 px, and a row of them above below that.
 */
export function SettingsSections() {
  const [current, setCurrent] = useState<string>(SETTINGS_SECTIONS[0].id)

  useEffect(() => {
    const observer = new IntersectionObserver(
      (entries) => {
        const seen = entries
          .filter((entry) => entry.isIntersecting)
          .sort((a, b) => a.boundingClientRect.top - b.boundingClientRect.top)
        if (seen[0]) setCurrent(seen[0].target.id)
      },
      // The band a third of the way down the window: the section crossing it is the one read.
      { rootMargin: '-30% 0px -60% 0px' },
    )
    for (const section of SETTINGS_SECTIONS) {
      const element = document.getElementById(section.id)
      if (element) observer.observe(element)
    }
    return () => observer.disconnect()
  }, [])

  return (
    <nav aria-label="Settings sections" className="w-full lg:sticky lg:top-6 lg:w-[210px]">
      <ul className="flex flex-wrap gap-1 lg:flex-col lg:gap-0.5">
        {SETTINGS_SECTIONS.map((section) => (
          <li key={section.id}>
            <a
              href={`#${section.id}`}
              aria-current={current === section.id ? 'location' : undefined}
              onClick={() => setCurrent(section.id)}
              className={cn(
                'flex min-h-10 items-center rounded-[10px] px-3 text-[14px] font-semibold whitespace-nowrap no-underline transition-colors',
                current === section.id
                  ? 'bg-card text-ink shadow-[0_1px_3px_rgb(22_26_51/0.12)] hover:text-ink'
                  : 'text-ink-soft hover:bg-mist hover:text-ink',
              )}
            >
              {section.label}
            </a>
          </li>
        ))}
      </ul>
    </nav>
  )
}
