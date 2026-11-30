import { Button } from '@storyboard/ui/components/button'
import { Wordmark } from '@storyboard/ui/components/wordmark'
import type { Metadata } from 'next'
import Link from 'next/link'

export const metadata: Metadata = {
  title: 'Not here — Draftboard',
  robots: { index: false, follow: false },
}

/**
 * Phase 14, item 4.7 — the marketing site's 404, in Inkwell (phase 16, item
 * C.1). One page lives here, so most wrong addresses are old links or typos;
 * both ways on are the front page and the application's library of public
 * stories.
 */
export default function NotFound() {
  const appUrl = process.env.NEXT_PUBLIC_APP_URL ?? 'http://localhost:3200'

  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto flex min-h-[80svh] max-w-2xl flex-col justify-center px-6 py-16 outline-none"
    >
      <Link href="/" className="mb-10 inline-flex self-start no-underline">
        <Wordmark />
      </Link>
      <p className="text-[12px] font-bold tracking-[0.14em] text-marigold-ink uppercase">404</p>
      <h1 className="mt-3 font-display text-[40px] leading-tight font-semibold text-ink">
        There is no page here
      </h1>
      <p className="mt-3 max-w-prose text-[16px] leading-relaxed text-ink-soft">
        The address may be old, or mistyped. The front page says what Draftboard is; the library is
        where the public stories are.
      </p>
      <div className="mt-8 flex flex-wrap gap-3">
        <Button asChild variant="primary">
          <Link href="/">Front page</Link>
        </Button>
        <Button asChild variant="secondary">
          <a href={`${appUrl}/browse`}>Browse stories</a>
        </Button>
      </div>
    </main>
  )
}
