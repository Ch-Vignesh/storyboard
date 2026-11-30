'use client'

import { cn } from '@storyboard/ui/cn'
import { usePathname } from 'next/navigation'

import Link from '@/components/link'

/**
 * Decision 0043 (item 2b.7) — the panel's screens, with the current one
 * marked for the ear as for the eye; on the ink of the Admin board's own
 * sidebar since phase 16, item C.17, the reports waiting counted beside
 * Reports. The sidebar and the phone's menu draw this same list.
 */
export function AdminNav({
  screens,
  waiting,
  onNavigate,
}: {
  screens: ReadonlyArray<{ href: string; label: string }>
  /** Open reports, for whoever may open Reports; nothing otherwise. */
  waiting: number | null
  onNavigate?: () => void
}) {
  const pathname = usePathname()
  const here = (href: string) =>
    href === '/admin' ? pathname === href : pathname === href || pathname.startsWith(`${href}/`)

  return (
    <ul className="flex flex-col gap-0.5">
      {screens.map((screen) => {
        const current = here(screen.href)
        return (
          <li key={screen.href}>
            <Link
              href={screen.href}
              aria-current={current ? 'page' : undefined}
              onClick={onNavigate}
              className={cn(
                'flex min-h-[42px] items-center justify-between gap-3 rounded-[10px] px-3 text-[14px] font-semibold no-underline transition-colors',
                current
                  ? 'bg-frame-active text-white hover:text-white'
                  : 'text-frame-ink hover:bg-frame-raised hover:text-white',
              )}
            >
              {screen.label}
              {screen.href === '/admin/reports' && waiting ? (
                <span className="text-[12px] font-bold text-marigold tabular-nums">
                  {waiting}
                  <span className="sr-only"> waiting</span>
                </span>
              ) : null}
            </Link>
          </li>
        )
      })}
    </ul>
  )
}
