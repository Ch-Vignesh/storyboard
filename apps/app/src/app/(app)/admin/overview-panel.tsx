'use client'

import { cn } from '@storyboard/ui/cn'
import { useQuery } from '@tanstack/react-query'

import { useTRPC } from '@/trpc/client'

/**
 * Decision 0043 (phase 14, item 2b.4) — the numbers the admin opens on.
 * Counts, never pages of a hundred: the question is "how is the place doing",
 * and a number answers it where a list would need reading.
 */
export function OverviewPanel() {
  const trpc = useTRPC()
  const { data, isPending, isError, refetch } = useQuery(trpc.admin.overview.queryOptions())

  const groups = data
    ? [
        {
          heading: 'Members',
          items: [
            ['In all', data.members.total],
            ['Finished onboarding', data.members.onboarded],
            [`New in ${data.windows.recent} days`, data.members.newRecent],
            [`New in ${data.windows.month} days`, data.members.newMonth],
            [`Here in the last ${data.windows.recent} days`, data.members.seenRecent],
            [`Here in the last ${data.windows.month} days`, data.members.seenMonth],
            ['Suspended', data.members.suspended],
          ] as const,
        },
        {
          heading: 'Writing',
          items: [
            ['Stories', data.stories],
            ['Open requests', data.openRequests],
            ['Suggestions sent', data.suggestions.sent],
            ['Suggestions accepted', data.suggestions.accepted],
            ['Ideas that helped', data.ideasHelped],
            ['Section versions written', data.revisions],
          ] as const,
        },
        {
          heading: 'Trust',
          items: [
            ['Open reports', data.openReports],
            ['Server errors kept', data.serverErrors],
            ['Hidden after a report', data.hidden],
            ['Banned names', data.bannedNames],
          ] as const,
        },
      ]
    : []
  // Nothing waiting is good news; something waiting is work (the Admin board).
  const watched: ReadonlySet<string> = new Set(['Open reports', 'Server errors kept'])

  return (
    <section aria-labelledby="overview-heading" className="mt-8">
      <h2
        id="overview-heading"
        className="text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase"
      >
        The numbers
      </h2>
      <p className="mt-2 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
        Real activity only: seeded stories, the help written on them and deleted accounts are not
        counted. &ldquo;Here&rdquo; means the account did something while signed in.
      </p>

      {isPending ? (
        <p className="mt-4 text-[13.5px] text-ink-faint">Counting…</p>
      ) : isError ? (
        // A failed count is not a count of nothing (phase 16, item D.5).
        <p role="alert" className="mt-4 text-[13.5px] text-vermilion-ink">
          The numbers did not arrive.{' '}
          <button
            type="button"
            onClick={() => void refetch()}
            className="font-semibold text-cobalt hover:underline"
          >
            Try again
          </button>
        </p>
      ) : (
        groups.map((group) => (
          <div key={group.heading} className="mt-6">
            <h3 className="text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase">
              {group.heading}
            </h3>
            {/* Phase 16, item C.17 — the Admin board's tiles. */}
            <dl className="mt-3 grid grid-cols-[repeat(auto-fit,minmax(170px,1fr))] gap-3">
              {group.items.map(([label, value]) => (
                <div
                  key={label}
                  className="rounded-[14px] border border-rule bg-card px-[18px] py-4 shadow-card"
                >
                  <dt className="text-[13px] text-ink-soft">{label}</dt>
                  <dd
                    className={cn(
                      'mt-0.5 font-display text-[34px] leading-none font-semibold text-ink tabular-nums',
                      watched.has(label) && (value === 0 ? 'text-leaf-ink' : 'text-marigold-ink'),
                    )}
                  >
                    {value}
                  </dd>
                </div>
              ))}
            </dl>
          </div>
        ))
      )}
    </section>
  )
}
