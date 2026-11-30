import { BrandMark } from '@storyboard/ui/components/wordmark'
import { notFound } from 'next/navigation'

import { DeletionBanner } from '@/components/deletion-banner'
import { Icon } from '@/components/icons'
import Link from '@/components/link'
import { screensFor } from '@/lib/admin-screens'
import { caller } from '@/trpc/server'

import { AdminNav } from './admin-nav'
import { AdminPhoneBar } from './admin-phone-bar'
import { currentAdminActor } from './current-actor'

/**
 * Decision 0043 (phase 14, item 2b.7) — one frame for the panel: the screens
 * this person may open, down the side. Anyone who may open none gets a 404,
 * as each screen gives on its own (NFR-6): the frame hides nothing the
 * procedures would not refuse.
 *
 * Phase 16, item C.17 (R-3) — the Admin board's own ink sidebar, not the
 * member's: the screens, the reports waiting beside Reports, and the way back
 * to the rest of the site; below 1024 px, a bar whose Menu opens the same
 * list. The page brings its own `main`; the skip link in the root layout
 * jumps past all of this to it.
 */
export default async function AdminLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  const actor = await currentAdminActor()
  const screens = screensFor(actor)
  if (screens.length === 0) notFound()
  const seesEvents = screens.some((screen) => screen.href === '/admin/events')
  // Asked only of someone who may open Reports; a refusal shows no number.
  const waiting = screens.some((screen) => screen.href === '/admin/reports')
    ? await caller.admin.openReportCount().catch(() => null)
    : null

  return (
    <div className="min-h-screen lg:flex">
      <nav
        aria-label="Admin screens"
        data-surface="ink"
        className="sticky top-0 hidden h-screen w-[248px] shrink-0 flex-col overflow-y-auto bg-ink px-3.5 py-5 lg:flex print:hidden"
      >
        <Link
          href={screens[0]?.href ?? '/admin'}
          className="mb-3 flex min-h-[42px] items-center gap-2.5 rounded-[10px] px-3 no-underline"
        >
          <BrandMark onInk />
          <span className="font-display text-[20px] leading-none font-semibold tracking-[-0.015em] text-white">
            Admin
          </span>
        </Link>
        <AdminNav screens={screens} waiting={waiting} />
        <div aria-hidden className="min-h-6 flex-1" />
        <Link
          href="/"
          className="flex min-h-[42px] items-center gap-2 rounded-[10px] px-3 text-[14px] text-frame-ink no-underline hover:bg-frame-raised hover:text-white"
        >
          <Icon name="arrow-left" className="size-4" />
          Back to Draftboard
        </Link>
      </nav>
      <AdminPhoneBar screens={screens} waiting={waiting} />
      <div className="flex min-h-screen min-w-0 flex-1 flex-col">
        <DeletionBanner />
        <div className="mx-auto w-full max-w-[1080px] flex-1 px-5 py-8 sm:px-8 sm:py-10">
          {/* The Admin board's line over every screen: who is acting, and
              that what they do here is kept (the Events screen's own words). */}
          <p className="mb-5 text-[13px] text-ink-faint">
            Signed in as {actor?.role === 'ADMIN' ? 'the administrator' : 'a sub-administrator'} ·
            every decision made here is kept in{' '}
            {seesEvents ? (
              <Link href="/admin/events" className="font-semibold">
                Events
              </Link>
            ) : (
              'Events'
            )}
          </p>
          {children}
        </div>
      </div>
    </div>
  )
}
