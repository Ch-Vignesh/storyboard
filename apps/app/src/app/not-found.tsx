import { Wordmark } from '@storyboard/ui/components/wordmark'
import type { Metadata } from 'next'

import { auth } from '@/auth'
import Link from '@/components/link'
import { SiteFooter } from '@/components/site-footer'

export const metadata: Metadata = {
  title: 'Not here',
  // A 404 that could be a private draft must not invite a search engine to
  // keep the address around and try it again later.
  robots: { index: false, follow: false },
}

/**
 * The 404, which is a more important page here than in most products.
 *
 * Unpublished work does not answer 403 to a stranger — it answers 404, and a
 * reader who lacks permission is told exactly what somebody who guessed a URL
 * is told (SRS §3.2, NFR-6). That is deliberate: a 403 confirms that a
 * storyboard exists at that address, which is a leak dressed as politeness.
 *
 * The consequence is that this page is not an error screen people reach by
 * accident. It is the front door of every private draft in the product, and it
 * has to be written for two readers at once: somebody who mistyped, and somebody
 * who was sent a link to work that is not theirs to read. So it says what is
 * true for both — that there is nothing here *for you* — and it neither
 * apologises nor hints.
 *
 * Phase 14, items 4.7 and 4.10: the way in to a private story is an
 * invitation from its co-authors page, not "its settings"; and a guest's way
 * out is Browse, because the dashboard needs an account.
 */
export default async function NotFound() {
  const session = await auth().catch(() => null)
  const signedIn = Boolean(session?.user)

  // Phase 16, item C.18 — the whole window, the mark at the top for the way
  // home, the footer at the foot rather than halfway down a tall screen.
  return (
    <div className="flex min-h-svh flex-col">
      <header className="mx-auto w-full max-w-2xl px-6 pt-6">
        {/* A guest's home is Browse, as the guest bar's mark says: `/` sends
            them to sign in (2026-12-05 audit). */}
        <Link
          href={signedIn ? '/' : '/browse'}
          className="inline-flex min-h-11 items-center no-underline"
        >
          <Wordmark />
        </Link>
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto flex w-full max-w-2xl flex-1 flex-col justify-center px-6 py-16 outline-none"
      >
        <p className="text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase">404</p>
        <h1 className="mt-3 font-display text-[clamp(1.9rem,4vw,2.5rem)] leading-tight font-semibold tracking-[-0.015em] text-ink">
          There is nothing here to read
        </h1>
        <p className="mt-3 max-w-measure text-[15px] leading-relaxed text-ink-soft">
          Either this address is wrong, or the work that was here is a draft its author has not
          published. Unpublished writing is not listed and not readable, which is the point of it.
        </p>
        <p className="mt-3 max-w-measure text-[14.5px] leading-relaxed text-ink-soft">
          If it&rsquo;s private, ask its author to invite you as a co-author.
        </p>

        <div className="mt-8 flex flex-wrap gap-x-6 gap-y-2 text-[13.5px]">
          <Link href="/browse">Read something else</Link>
          {signedIn ? (
            <Link href="/">Go to your dashboard</Link>
          ) : (
            <Link href="/signin">Sign in</Link>
          )}
          <Link href="/contact">Write to a person</Link>
        </div>
      </main>
      <SiteFooter />
    </div>
  )
}
