'use client'

import { Card } from '@storyboard/ui/components/card'
import { useSuspenseQuery } from '@tanstack/react-query'

import { ContributionCalendar } from '@/components/contribution-calendar'
import { useTRPC } from '@/trpc/client'

/**
 * Phase 16, item C.4 — the Home board's "Days you wrote for someone": the
 * profile's calendar (FR-9.3, decision 0049), the last twenty weeks of it.
 */
export function CalendarRegion() {
  const trpc = useTRPC()
  const { data } = useSuspenseQuery(trpc.profile.homeStats.queryOptions())
  return (
    <Card className="p-5">
      <ContributionCalendar days={data.calendar} name="you" isSelf span="the last twenty weeks" />
    </Card>
  )
}
