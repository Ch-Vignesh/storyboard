import { Wordmark } from '@storyboard/ui/components/wordmark'

import { currentSession } from '@/auth/require-session'
import Link from '@/components/link'
import { FOOTER_LINKS } from '@/components/shell/footer-links'
import { SignedInAs } from '@/components/signed-in-as'
import { env } from '@/env'

import { LibraryPanel } from './library-panel'

/**
 * Phase 16, item C.2 (decision 0054) — the way in, as the SignIn board draws
 * it: the form in a column of its own, and the library's ink panel beside it
 * from 1024 px up (below that, after it). Signing in, creating an account,
 * confirming the address, and both halves of a password reset share it.
 *
 * The name leads to the front page, which says what Draftboard is; the small
 * links at the foot are the footer's, for someone deciding whether to join.
 */
export default async function DoorLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const session = await currentSession()

  return (
    <div className="min-h-screen bg-desk lg:flex">
      <div className="flex min-h-screen min-w-0 flex-1 flex-col px-5 py-6 sm:px-10 lg:px-16">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <Link
            href={env.NEXT_PUBLIC_MARKETING_URL}
            className="flex min-h-11 items-center no-underline"
          >
            <Wordmark />
          </Link>
          {session?.user ? <SignedInAs email={session.user.email} /> : null}
        </div>
        <main
          id="main"
          tabIndex={-1}
          className="mx-auto flex w-full max-w-[420px] flex-1 flex-col justify-center py-10 outline-none"
        >
          {children}
        </main>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-5 gap-y-2 text-[13px]">
          {FOOTER_LINKS.map((link) => (
            <Link key={link.href} href={link.href} className="text-ink-faint hover:text-ink">
              {link.label}
            </Link>
          ))}
        </nav>
      </div>
      <LibraryPanel />
    </div>
  )
}
