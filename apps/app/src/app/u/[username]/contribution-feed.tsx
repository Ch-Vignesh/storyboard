'use client'

import { Button } from '@storyboard/ui/components/button'
import { Chip, type ChipTone } from '@storyboard/ui/components/chip'
import { EmptyState } from '@storyboard/ui/components/empty-state'
import { useInfiniteQuery } from '@tanstack/react-query'
import type { inferRouterOutputs } from '@trpc/server'

import Link from '@/components/link'
import { formatInZone } from '@/lib/time-zone'
import type { AppRouter } from '@/server/trpc/routers/_app'
import { useTRPC } from '@/trpc/client'

import { EraseCredit } from './erase-credit'
import { PREVIEW_DESCRIPTION_CHARS } from '@/lib/schemas/constants'

type Page = inferRouterOutputs<AppRouter>['profile']['credits']

const TYPE_LABELS = {
  PROSE: 'wrote a passage',
  IDEA: 'an idea that helped',
  COAUTHOR: 'co-author',
} as const

/** Phase 16, item C.15 — each kind's chip: accepted words in leaf, an idea in marigold. */
const TYPE_TONES: Record<keyof typeof TYPE_LABELS, ChipTone> = {
  PROSE: 'leaf',
  IDEA: 'marigold',
  COAUTHOR: 'plum',
}

/**
 * FR-9.3 — the feed of accepted work, with an excerpt and a link to where it
 * reads (phase 14, item 6.10): the passage itself, with its chapter and
 * section, rather than the story's front page; the request for an idea. A
 * page at a time, newest first; "Show older" fetches the next by its cursor.
 * The first page comes rendered from the server.
 */
export function ContributionFeed({
  username,
  initial,
  isSelf,
  timeZone,
}: {
  username: string
  initial: Page
  /** Decision 0013 — the erase control is offered only to the person it belongs to. */
  isSelf: boolean
  timeZone: string
}) {
  const trpc = useTRPC()
  const feed = useInfiniteQuery(
    trpc.profile.credits.infiniteQueryOptions(
      { username },
      {
        getNextPageParam: (page) => page.nextCursor,
        initialData: { pages: [initial], pageParams: [null] },
      },
    ),
  )
  const credits = (feed.data?.pages ?? [initial]).flatMap((page) => page.items)

  const excerptOf = (text: string | null | undefined) =>
    text && text.length > PREVIEW_DESCRIPTION_CHARS
      ? `${text.slice(0, PREVIEW_DESCRIPTION_CHARS).trimEnd()}…`
      : text

  if (credits.length === 0) {
    return (
      <EmptyState>
        Nothing yet. Contributions appear here when an author accepts a suggestion, or marks an idea
        as having helped.
      </EmptyState>
    )
  }

  return (
    <>
      <ul className="divide-y divide-rule-soft rounded-card border border-rule bg-card shadow-card">
        {credits.map((credit) => (
          <li
            key={credit.id}
            className="flex flex-wrap items-start gap-x-3.5 gap-y-2 px-4 py-4 sm:px-5"
          >
            {/* Principle 1.3.3 — the record outlives the text, and says so. */}
            <Chip tone={credit.isLive ? TYPE_TONES[credit.type] : 'neutral'} size="sm">
              {TYPE_LABELS[credit.type]}
            </Chip>
            <div className="min-w-0 flex-[1_1_240px]">
              <p>
                <Link
                  href={credit.where.path}
                  className="font-bold break-words text-ink no-underline hover:text-cobalt hover:underline"
                >
                  {credit.storyboard.title}
                </Link>
              </p>
              <p className="mt-0.5 text-[13px] text-ink-soft">
                {credit.where.chapterNumber && credit.where.sectionNumber
                  ? `Chapter ${String(credit.where.chapterNumber)}, section ${String(credit.where.sectionNumber)} · `
                  : ''}
                <time dateTime={credit.createdAt.toISOString()}>
                  {formatInZone(credit.createdAt, 'long', timeZone)}
                </time>
              </p>
              {credit.suggestion?.contentText || credit.idea?.body ? (
                <p className="mt-1.5 max-w-measure font-manuscript text-[15px] leading-relaxed text-ink">
                  {excerptOf(credit.suggestion?.contentText ?? credit.idea?.body)}
                </p>
              ) : null}
              {/* Principle 1.3.3 — the record outlives the text. */}
              {!credit.isLive ? (
                <p className="mt-1.5 text-[12.5px] text-ink-faint">
                  This writing is no longer in the main draft. The contribution stands.
                </p>
              ) : null}
              {/* Item 8.12 (FR-13.6) — the record anyone can check, to its writer. */}
              {credit.proofRevisionId ? (
                <p className="mt-1.5 text-[12.5px]">
                  <Link
                    href={`/proof/${credit.proofRevisionId}`}
                    className="text-cobalt hover:underline"
                  >
                    Proof that you wrote this
                  </Link>
                </p>
              ) : null}
              {isSelf ? (
                <EraseCredit creditId={credit.id} storyboardTitle={credit.storyboard.title} />
              ) : null}
            </div>
          </li>
        ))}
      </ul>

      {feed.hasNextPage ? (
        <div className="mt-[18px] text-center">
          <Button
            variant="ghost"
            disabled={feed.isFetchingNextPage}
            onClick={() => void feed.fetchNextPage()}
          >
            {feed.isFetchingNextPage ? 'Reading' : 'Show older'}
          </Button>
        </div>
      ) : null}
    </>
  )
}
