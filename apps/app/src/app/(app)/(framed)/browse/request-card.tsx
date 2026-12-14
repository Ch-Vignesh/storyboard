import { cardClass, interactiveCardClass } from '@storyboard/ui/components/card'
import { Chip } from '@storyboard/ui/components/chip'
import { cn } from '@storyboard/ui/cn'

import { ExampleLabel } from '@/components/example-label'
import Link from '@/components/link'
import { nameOf } from '@/lib/people'
import { StoryCover } from '@/components/story-cover'
import { REQUEST_CARD_ASK_CHARS } from '@/lib/schemas/constants'
import { REQUEST_KINDS, closesByItselfOn } from '@/lib/schemas/help'
import type { StoryTypeValue } from '@/lib/schemas/storyboard'
import { formatInZone } from '@/lib/time-zone'
import { REQUEST_KIND_FILL, REQUEST_KIND_TONE } from '@/lib/tones'

type Request = {
  id: string
  publicId: string
  kind: 'REWRITE' | 'CONTINUE' | 'UNBLOCK'
  title: string
  ask: string
  minWords: number
  maxWords: number
  createdAt: Date
  /** Item 6.15 — "Closes on" counts from it. */
  openedAt: Date
  quiet: boolean
  storyboard: {
    slug: string
    title: string
    type: StoryTypeValue
    isSeed: boolean
    owner: {
      username: string | null
      displayName: string | null
      status?: 'ACTIVE' | 'SUSPENDED' | 'DELETED' | null
    }
    genres: Array<{ genre: { id: string; name: string } }>
  }
  _count: { suggestions: number; ideas: number }
}

/** A request this close to closing by itself says its date in marigold. */
const SOON_DAYS = 7

/**
 * One stuck passage, as the Browse board draws it (phase 16, item C.5): the
 * kind's colour along the top, what it wants and how big, the title that makes
 * a helper want it, the ask, and the story it belongs to with its cover.
 */
export function RequestCard({
  request,
  timeZone,
  now,
}: {
  request: Request
  timeZone: string
  /** When the page was drawn, so the server and the browser agree on "soon". */
  now: number
}) {
  const kind = REQUEST_KINDS.find((option) => option.value === request.kind)
  const answers = request.kind === 'UNBLOCK' ? request._count.ideas : request._count.suggestions
  const ask =
    request.ask.length > REQUEST_CARD_ASK_CHARS
      ? `${request.ask.slice(0, REQUEST_CARD_ASK_CHARS).trimEnd()}…`
      : request.ask
  // Null for an example, which stays open (decision 0050, amended).
  const closes = closesByItselfOn(request)
  const soon = closes !== null && closes.getTime() - now < SOON_DAYS * 24 * 60 * 60 * 1000

  return (
    <Link
      href={`/s/${request.storyboard.slug}/help/${request.publicId}`}
      className={cn(
        cardClass,
        interactiveCardClass,
        'flex h-full flex-col overflow-hidden text-ink no-underline hover:text-ink',
      )}
    >
      <span aria-hidden className={cn('block h-1.5', REQUEST_KIND_FILL[request.kind])} />
      <span className="flex flex-wrap items-center gap-2 px-5 pt-[18px]">
        <Chip tone={REQUEST_KIND_TONE[request.kind]}>{kind?.label}</Chip>
        {request.storyboard.isSeed ? <ExampleLabel /> : null}
        {/* FR-12.4's threshold, shown as context rather than as a warning: a
            request with no answers is a normal state (FR-15.1). */}
        {request.quiet ? <Chip tone="neutral">waiting a while</Chip> : null}
      </span>

      <span className="flex flex-1 flex-col px-5 pt-3">
        <h3 className="font-display text-[20px] leading-snug font-semibold text-balance">
          {request.title}
        </h3>
        <span className="mt-2 block text-[14px] leading-relaxed text-ink-soft">{ask}</span>
        <span className="mt-3 block text-[12.5px] text-ink-faint">
          {request.kind === 'UNBLOCK'
            ? `${String(answers)} ${answers === 1 ? 'idea' : 'ideas'}`
            : `${String(answers)} ${answers === 1 ? 'suggestion' : 'suggestions'} · ${String(request.minWords)}–${String(request.maxWords)} words`}
          {/* Item 9.1 (FR-11.3) — when it was opened, or opened again: the
              date the list is in order of, in the reader's zone. */}
          {' · Opened '}
          <time dateTime={request.openedAt.toISOString()}>
            {formatInZone(request.openedAt, 'dayMonth', timeZone)}
          </time>
          {/* Item 6.15 (D-8) — said from the day it opens, in the reader's zone. */}
          {closes ? (
            <>
              {' · '}
              <span className={soon ? 'font-semibold text-marigold-ink' : undefined}>
                {`Closes on ${formatInZone(closes, 'dayMonth', timeZone)}`}
              </span>
            </>
          ) : null}
        </span>
      </span>

      <span className="mt-4 flex items-center gap-3 border-t border-rule-soft px-5 py-3.5">
        <StoryCover
          title={request.storyboard.title}
          type={request.storyboard.type}
          variant="mini"
        />
        <span className="min-w-0 flex-1">
          <span className="block truncate text-[13.5px] font-semibold">
            {request.storyboard.title}
          </span>
          <span className="block truncate text-[12.5px] text-ink-faint">
            {nameOf(request.storyboard.owner)}
          </span>
        </span>
      </span>
    </Link>
  )
}
