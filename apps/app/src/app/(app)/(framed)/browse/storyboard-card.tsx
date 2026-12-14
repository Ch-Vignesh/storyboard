import { cardClass, interactiveCardClass } from '@storyboard/ui/components/card'
import { Chip } from '@storyboard/ui/components/chip'
import { cn } from '@storyboard/ui/cn'

import { ExampleLabel } from '@/components/example-label'
import Link from '@/components/link'
import { nameOf } from '@/lib/people'
import { StoryCover } from '@/components/story-cover'
import { STORY_TYPE_LABELS, type StoryTypeValue } from '@/lib/schemas/storyboard'
import { lastWrittenWords } from '@/lib/time-zone'

type Storyboard = {
  id: string
  slug: string
  title: string
  logline: string | null
  type: StoryTypeValue
  isSeed: boolean
  state: 'ACTIVE' | 'FINISHED' | 'DELETED'
  lastWrittenAt: Date | null
  /** Item 7b.3 — its current edition's number, if it has been published. */
  edition: number | null
  owner: {
    username: string | null
    displayName: string | null
    status?: 'ACTIVE' | 'SUSPENDED' | 'DELETED' | null
  }
  genres: Array<{ id: string; name: string }>
  openRequests: number
  wordCount: number
}

/**
 * FR-11.4 — title, author, type, genres, word count, and a badge with the
 * number of sections open for help, on the story's cover as the profile and
 * landing boards draw one (phase 16, item C.5).
 *
 * "The badge is the primary call to action, not the title", so it is the one
 * filled marigold element, and it sits where the eye lands after the title.
 */
export function StoryboardCard({
  storyboard,
  timeZone,
}: {
  storyboard: Storyboard
  timeZone: string
}) {
  return (
    <Link
      href={`/s/${storyboard.slug}`}
      className={cn(
        cardClass,
        interactiveCardClass,
        'flex h-full gap-4 p-4 text-ink no-underline hover:text-ink',
      )}
    >
      <StoryCover title={storyboard.title} type={storyboard.type} variant="book" />
      <span className="flex min-w-0 flex-1 flex-col">
        <span className="flex flex-wrap items-center gap-2">
          {storyboard.isSeed ? <ExampleLabel /> : null}
          {storyboard.openRequests > 0 ? (
            <span className="rounded-full bg-marigold px-2.5 py-1 text-[12px] font-bold text-ink">
              {storyboard.openRequests} open
            </span>
          ) : null}
        </span>
        <h3 className="mt-2 font-display text-[20px] leading-snug font-semibold text-balance">
          {storyboard.title}
        </h3>
        <span className="mt-0.5 block truncate text-[13px] text-ink-faint">
          {nameOf(storyboard.owner)} · {STORY_TYPE_LABELS[storyboard.type]}
        </span>
        {storyboard.logline ? (
          <span className="mt-2 line-clamp-3 text-[14px] leading-relaxed text-ink-soft">
            {storyboard.logline}
          </span>
        ) : null}
        <span className="mt-auto flex flex-wrap gap-x-3 gap-y-1 pt-3 text-[12.5px] text-ink-faint">
          <span>
            {storyboard.genres.map((genre) => genre.name).join(', ')}
            {storyboard.genres.length > 0 ? ' · ' : ''}
            <span className="tabular-nums">
              {storyboard.wordCount.toLocaleString('en-GB')}
            </span>{' '}
            words
          </span>
          {/* Item 7b.3 (decision 0044) — the card is one link, to the story,
              whose page leads to the edition. */}
          {storyboard.edition !== null ? (
            <Chip tone="cobalt" size="sm">
              Published, edition {storyboard.edition}
            </Chip>
          ) : null}
          {/* Item 7.6 — when it was last written, and whether it is done. */}
          {storyboard.state === 'FINISHED' || storyboard.lastWrittenAt ? (
            <span className="w-full truncate">
              {storyboard.state === 'FINISHED' ? 'Finished' : null}
              {storyboard.state === 'FINISHED' && storyboard.lastWrittenAt ? ' · ' : null}
              {storyboard.lastWrittenAt
                ? lastWrittenWords(storyboard.lastWrittenAt, timeZone)
                : null}
            </span>
          ) : null}
        </span>
      </span>
    </Link>
  )
}
