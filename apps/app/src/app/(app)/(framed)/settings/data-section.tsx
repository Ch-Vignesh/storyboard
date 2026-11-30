'use client'

import { useSuspenseQuery } from '@tanstack/react-query'

import { DownloadData } from '@/components/download-data'
import { useTRPC } from '@/trpc/client'

import { BlockedPeople } from './blocked-people'
import { DeleteAccount } from './delete-account'
import { SettingsCard } from './settings-card'

/**
 * Screen 16 — what is yours to take, who you have blocked, and leaving: the
 * Settings board's last section. Deleting the account comes last, because it
 * is the one thing here that cannot be undone after a week (OD-3, decision
 * 0024).
 */
export function DataSection({ timeZone }: { timeZone: string }) {
  const trpc = useTRPC()
  const { data: settings } = useSuspenseQuery(trpc.settings.get.queryOptions())

  return (
    <>
      <SettingsCard id="your-data" title="Your data and leaving">
        {/* Item 3.14 — a copy of everything, whenever it is wanted. */}
        <div className="mt-4 flex flex-wrap items-center justify-between gap-x-6 gap-y-3">
          <div className="min-w-0">
            <h3 className="text-[15px] font-bold text-ink">A copy of your data</h3>
            <p className="mt-1 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
              One zip: your profile, your stories as Markdown, and your own suggestions, ideas and
              credits.
            </p>
          </div>
          <DownloadData appearance="button" />
        </div>

        {/* Decision 0046 (item 2.9). */}
        <BlockedPeople />
      </SettingsCard>
      {/* Leaving, in a card of its own under this one (the Settings board). */}
      <DeleteAccount
        username={settings.user.username}
        deletionRequestedAt={settings.user.deletionRequestedAt}
        timeZone={timeZone}
      />
    </>
  )
}
