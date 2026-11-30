'use client'

import { cn } from '@storyboard/ui/cn'
import { useSuspenseQuery } from '@tanstack/react-query'

import { formatInZone } from '@/lib/time-zone'
import { useTRPC } from '@/trpc/client'

/**
 * Phase 16, item C.4 — the four counts Home leads with, as the Home board
 * draws them, each from data that exists (decision 0054): what needs you,
 * the words in your stories, your passages other authors kept, and the
 * requests open on your work with the soonest to close by itself.
 */
export function StatTiles({ invitations, timeZone }: { invitations: number; timeZone: string }) {
  const trpc = useTRPC()
  const { data: needs } = useSuspenseQuery(trpc.request.needsYou.queryOptions())
  const { data: stories } = useSuspenseQuery(trpc.storyboard.listMine.queryOptions())
  const { data: stats } = useSuspenseQuery(trpc.profile.homeStats.queryOptions())

  const waiting = needs.suggestions.length + needs.requests.length + invitations
  const parts = [
    plural(needs.suggestions.length, 'suggestion'),
    plural(needs.requests.length, 'request with ideas', 'requests with ideas'),
    plural(invitations, 'invitation'),
  ].filter(Boolean)
  const words = stories.reduce((total, story) => total + story.wordCount, 0)

  return (
    <dl className="mt-7 grid grid-cols-2 gap-3 sm:gap-4 lg:grid-cols-4">
      <Tile
        ink
        label="Needs you"
        value={waiting}
        note={waiting > 0 ? parts.join(', ') : 'Nothing is waiting on you.'}
        noteTone={waiting > 0 ? 'text-marigold' : 'text-frame-ink'}
      />
      <Tile
        label="Words in your stories"
        value={words}
        note={
          stories.length === 0
            ? 'No stories yet.'
            : `in ${plural(stories.length, 'story', 'stories')}`
        }
      />
      <Tile
        label="Your passages kept by others"
        value={stats.passages}
        note={
          stats.passages === 0
            ? 'None yet.'
            : `in ${plural(stats.passageStories, 'story', 'stories')}`
        }
      />
      <Tile
        label="Open requests on your work"
        value={stats.openOnMine}
        note={
          stats.nextClosesAt
            ? `The first closes on ${formatInZone(new Date(stats.nextClosesAt), 'dayMonth', timeZone)}`
            : 'None open.'
        }
        noteTone={stats.nextClosesAt ? 'text-marigold-ink' : undefined}
      />
    </dl>
  )
}

function plural(count: number, one: string, many = `${one}s`): string {
  if (count === 0) return ''
  return `${count.toLocaleString('en-GB')} ${count === 1 ? one : many}`
}

function Tile({
  label,
  value,
  note,
  noteTone,
  ink = false,
}: {
  label: string
  value: number
  note: string
  noteTone?: string
  ink?: boolean
}) {
  return (
    <div
      data-surface={ink ? 'ink' : undefined}
      className={cn(
        'flex flex-col rounded-card border px-4 py-4 shadow-card sm:px-5 sm:py-[18px]',
        ink ? 'border-ink bg-ink text-white' : 'border-rule bg-card text-ink',
      )}
    >
      <dt className={cn('text-[13px]', ink ? 'text-frame-ink' : 'text-ink-faint')}>{label}</dt>
      <dd className="m-0 flex flex-col">
        <span className="mt-1 font-display text-[32px] leading-tight font-semibold tabular-nums sm:text-[40px]">
          {value.toLocaleString('en-GB')}
        </span>
        <span
          className={cn(
            'text-[13px] font-semibold',
            noteTone ?? (ink ? 'text-frame-ink' : 'text-ink-faint'),
          )}
        >
          {note}
        </span>
      </dd>
    </div>
  )
}
