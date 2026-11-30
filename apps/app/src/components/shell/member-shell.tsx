import type { Session } from 'next-auth'

import { Wordmark } from '@storyboard/ui/components/wordmark'
import { DeletionBanner } from '@/components/deletion-banner'
import Link from '@/components/link'

import { AppFooter } from './app-footer'
import { loadMemberFrame } from './frame-data'
import { MemberNav } from './member-nav'
import { PhoneBar } from './phone-bar'

/**
 * Phase 16, item B.1 (decision 0054, R-3) — the frame around every page a
 * member sees that is not a focused task: the ink sidebar from 1024 px up,
 * sticky beside the page, and below that width an ink top bar whose Menu
 * opens the same list. The page brings its own `main`; the skip link in the
 * root layout jumps past all of this to it.
 *
 * The deletion banner (decision 0024) sits over the page, where it is seen
 * first on every signed-in page.
 */
export async function MemberShell({
  session,
  children,
}: {
  session: Session & { user: { id: string; username: string | null } }
  children: React.ReactNode
}) {
  const frame = await loadMemberFrame(session.user.id, session.user.username)

  return (
    <div className="min-h-screen lg:flex">
      <nav
        aria-label="Draftboard"
        data-surface="ink"
        className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col overflow-y-auto bg-ink px-3.5 py-5 lg:flex print:hidden"
      >
        <Link
          href="/"
          className="mb-2 flex min-h-[42px] items-center rounded-[10px] px-3 no-underline"
        >
          <Wordmark onInk />
        </Link>
        <MemberNav frame={frame} />
      </nav>
      <PhoneBar frame={frame} />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <DeletionBanner />
        <div className="flex-1">{children}</div>
        <AppFooter />
      </div>
    </div>
  )
}
