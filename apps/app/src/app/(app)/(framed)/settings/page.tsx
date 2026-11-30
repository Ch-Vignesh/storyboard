import type { Metadata } from 'next'

import { requireSession } from '@/auth/require-session'
import { readTimeZone } from '@/lib/dates'
import { HydrateClient, prefetch, trpc } from '@/trpc/server'

import { AccountSection } from './account-security'
import { DataSection } from './data-section'
import { EmailSection } from './email-section'
import { ProfileSection } from './profile-section'
import { ReadingSection } from './reading-section'
import { SettingsSections } from './settings-sections'
import { SignOutAsked } from './sign-out-asked'
import { WritingSection } from './writing-section'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Settings' }

/**
 * Screen 16 — the account, as the Settings board lays it out (phase 16, item
 * C.16): Sign out, which asks, beside the heading; the sections listed on the
 * left; and every section on one page, each a card at its own anchor.
 */
export default async function SettingsPage() {
  await requireSession()
  prefetch(trpc.settings.get.queryOptions())
  prefetch(trpc.user.genres.queryOptions())
  prefetch(trpc.block.list.queryOptions())
  const timeZone = await readTimeZone()

  return (
    <HydrateClient>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto max-w-[1040px] px-4 py-8 outline-none sm:px-8 sm:py-10"
      >
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h1 className="font-display text-[clamp(2rem,4vw,2.5rem)] leading-tight font-semibold tracking-[-0.015em] text-ink">
            Settings
          </h1>
          <SignOutAsked />
        </div>

        <div className="mt-6 flex flex-col gap-6 lg:flex-row lg:items-start">
          <SettingsSections />
          <div className="min-w-0 flex-1 space-y-4">
            <ProfileSection />
            {/* Items 3.1 to 3.3 and 3.16: the address, the password, the ways in, the sessions. */}
            <AccountSection timeZone={timeZone} />
            <WritingSection />
            <ReadingSection />
            <EmailSection />
            <DataSection timeZone={timeZone} />
          </div>
        </div>
      </main>
    </HydrateClient>
  )
}
