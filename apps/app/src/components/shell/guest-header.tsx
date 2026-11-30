import { Button } from '@storyboard/ui/components/button'

import { Wordmark } from '@storyboard/ui/components/wordmark'
import { HeaderMenu } from '@/components/header-menu'
import Link from '@/components/link'

import { CurrentLink } from './current-link'

/**
 * Phase 16, item B.2 (decision 0054, R-3) — the top bar a guest sees on every
 * page that is not a focused task: the mark and name, which lead to Browse
 * because the dashboard needs an account (FR-1.2, item 4.10), Browse, and the
 * two ways in. Below 640 px the three fold behind Menu (phase 14, item 4.2).
 */
export function GuestHeader() {
  return (
    <header className="relative z-20 border-b border-rule bg-card print:hidden">
      <div className="mx-auto flex max-w-[1320px] items-center gap-3 px-4 py-2.5 sm:px-6">
        <Link href="/browse" className="flex min-h-11 items-center no-underline">
          <Wordmark />
        </Link>
        <div className="flex-1" />
        <nav aria-label="Site" className="flex items-center gap-1.5">
          <HeaderMenu
            from="sm"
            buttonClassName="inline-flex min-h-11 items-center rounded-[10px] px-3.5 text-[14px] font-semibold text-ink-soft hover:bg-mist hover:text-ink"
          >
            <CurrentLink
              href="/browse"
              className="inline-flex min-h-10 items-center rounded-[9px] px-3 text-[15px] font-medium text-ink-soft no-underline hover:bg-mist hover:text-ink data-current:font-bold data-current:text-ink"
            >
              Browse
            </CurrentLink>
            <Button asChild variant="ghost" size="sm" className="text-[14px]">
              <Link href="/signin">Sign in</Link>
            </Button>
            <Button asChild variant="primary" size="sm" className="text-[14px]">
              <Link href="/signup">Start writing</Link>
            </Button>
          </HeaderMenu>
        </nav>
      </div>
    </header>
  )
}
