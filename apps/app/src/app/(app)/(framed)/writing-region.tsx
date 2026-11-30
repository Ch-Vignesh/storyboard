'use client'

import { Button } from '@storyboard/ui/components/button'
import { cardClass, interactiveCardClass } from '@storyboard/ui/components/card'
import { Chip } from '@storyboard/ui/components/chip'
import { EmptyState } from '@storyboard/ui/components/empty-state'
import { cn } from '@storyboard/ui/cn'
import { useMutation, useQuery, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'

import Link from '@/components/link'
import { StoryCover } from '@/components/story-cover'
import { STORY_TYPE_LABELS } from '@/lib/schemas/storyboard'
import { formatInZone, lastWrittenWords } from '@/lib/time-zone'
import { useTRPC } from '@/trpc/client'

/**
 * FR-11.1, region one, as the Home board draws it (phase 16, item C.4): each
 * story a card with its cover, most recently written first, saying when, and
 * which are finished (phase 14, item 7.6). `id="your-stories"` is where the
 * sidebar's "All your stories" leads.
 */
export function WritingRegion({ timeZone }: { timeZone: string }) {
  const trpc = useTRPC()
  const { data: storyboards } = useSuspenseQuery(trpc.storyboard.listMine.queryOptions())

  return (
    <section id="your-stories" aria-labelledby="writing-heading">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-1">
        <h2 id="writing-heading" className="text-[18px] font-bold text-ink">
          Stories you are writing
        </h2>
        {storyboards.length > 0 ? (
          <Link href="/new" className="text-[14px] font-semibold no-underline hover:underline">
            + Start another
          </Link>
        ) : null}
      </div>

      {storyboards.length === 0 ? (
        // FR-1.5 — never a dead end. The one thing worth doing is offered.
        <EmptyState>
          <p className="font-display text-[20px] font-semibold text-ink">Nothing here yet.</p>
          <p className="mx-auto mt-2 max-w-sm">
            A story starts with a chapter and an empty section, and you fill it in from there.
          </p>
          <div className="mt-5 flex flex-wrap items-center justify-center gap-3">
            <Button asChild variant="primary">
              <Link href="/new">Start your first story</Link>
            </Button>
            <Button asChild variant="secondary">
              <Link href="/import">Bring one in from a file</Link>
            </Button>
          </div>
        </EmptyState>
      ) : (
        <ul className="grid list-none grid-cols-1 gap-4 p-0 sm:grid-cols-[repeat(auto-fill,minmax(250px,1fr))]">
          {storyboards.map((storyboard) => (
            <li key={storyboard.id}>
              {/* Into the story's own tools, as the sidebar's link and the Home
                  board's cards go: these are stories the member writes. */}
              <Link
                href={`/s/${storyboard.slug}/contents`}
                className={cn(
                  cardClass,
                  interactiveCardClass,
                  'block h-full overflow-hidden text-ink no-underline hover:text-ink',
                )}
              >
                <StoryCover title={storyboard.title} type={storyboard.type} variant="band">
                  <Chip tone="on-cover">{STORY_TYPE_LABELS[storyboard.type]}</Chip>
                  {storyboard.visibility === 'PRIVATE' ? (
                    <Chip tone="on-cover">Private</Chip>
                  ) : null}
                </StoryCover>
                <span className="block px-[18px] pt-4 pb-[18px]">
                  <span className="block font-display text-[20px] leading-snug font-semibold text-balance">
                    {storyboard.title}
                  </span>
                  <span className="mt-1 block text-[13px] text-ink-faint">
                    {storyboard.genres.length > 0
                      ? storyboard.genres.map((genre) => genre.name).join(', ')
                      : STORY_TYPE_LABELS[storyboard.type]}
                    {storyboard.role === 'coauthor' ? ' · co-author' : ''}
                    {storyboard.state === 'FINISHED' ? ' · finished' : ''}
                    {storyboard.lastWrittenAt
                      ? ` · ${lastWrittenWords(storyboard.lastWrittenAt, timeZone)}`
                      : ''}
                  </span>
                  <span className="mt-3 flex flex-wrap gap-2">
                    <Chip tone="neutral">{storyboard.wordCount.toLocaleString('en-GB')} words</Chip>
                    {storyboard.openRequests > 0 ? (
                      <Chip tone="marigold">{storyboard.openRequests} open for help</Chip>
                    ) : null}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}

      <RecentlyDeleted timeZone={timeZone} />
    </section>
  )
}

/**
 * FR-2.6 — a deleted story can be brought back for thirty days. Until the
 * 2026-10-16 spec review it vanished from here the moment it was deleted, and
 * nothing anywhere could bring it back. Shown only when there is one.
 */
function RecentlyDeleted({ timeZone }: { timeZone: string }) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const router = useRouter()
  const deleted = useQuery(trpc.storyboard.listDeleted.queryOptions())
  const restore = useMutation(
    trpc.storyboard.restore.mutationOptions({
      onSuccess: async ({ slug }) => {
        await queryClient.invalidateQueries({ queryKey: trpc.storyboard.listDeleted.queryKey() })
        await queryClient.invalidateQueries({ queryKey: trpc.storyboard.listMine.queryKey() })
        router.push(`/s/${slug}`)
      },
    }),
  )

  if (!deleted.data || deleted.data.length === 0) return null

  return (
    <div className="mt-5 rounded-card border border-rule bg-card p-2">
      <h3 className="px-4 pt-3 pb-1 text-[14px] font-bold text-ink">
        Deleted, and still yours to bring back
      </h3>
      <ul className="list-none p-0">
        {deleted.data.map((story) => (
          <li
            key={story.id}
            className="flex flex-wrap items-center justify-between gap-x-6 gap-y-2 rounded-xl px-4 py-3"
          >
            <span className="min-w-0">
              <span className="block truncate font-display text-[17px] font-semibold text-ink-soft">
                {story.title}
              </span>
              <span className="mt-0.5 block text-[13px] text-ink-faint">
                Removed for good after {formatInZone(story.goneAfter, 'dayMonth', timeZone)}
              </span>
            </span>
            <Button
              size="sm"
              busy={restore.isPending && restore.variables?.storyboardId === story.id}
              disabled={restore.isPending && restore.variables?.storyboardId !== story.id}
              onClick={() => restore.mutate({ storyboardId: story.id })}
            >
              Bring it back
            </Button>
          </li>
        ))}
      </ul>
      {restore.error ? (
        <p role="alert" className="px-4 pb-3 text-[13.5px] text-vermilion-ink">
          {restore.error.message}
        </p>
      ) : null}
    </div>
  )
}
