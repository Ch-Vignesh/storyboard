import { cn } from '@storyboard/ui/cn'
import { cardClass, interactiveCardClass } from '@storyboard/ui/components/card'
import { Chip } from '@storyboard/ui/components/chip'
import { EmptyState } from '@storyboard/ui/components/empty-state'
import type { Metadata } from 'next'

import { ExampleLabel } from '@/components/example-label'
import Link from '@/components/link'
import { StoryCover } from '@/components/story-cover'
import { STORY_TYPE_LABELS } from '@/lib/schemas/storyboard'

import { loadProfile } from './load-profile'

type Params = { params: Promise<{ username: string }> }

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { username } = await params
  const data = await loadProfile(username)
  const handle = data.user.username ?? username
  return {
    title: data.user.displayName ?? `@${handle}`,
    description: data.user.bio ?? undefined,
    // Item 9.8 — served at /u/{username} and /@{username} (the rewrite in
    // next.config.ts); the address the SRS gives it is the one to index.
    alternates: { canonical: `/@${handle}` },
  }
}

/**
 * Screen 13 — a profile's first tab: the stories they write that anyone can
 * read, as the Profile board's cards (phase 16, item C.15). The band, the
 * calendar and the tabs are the layout's.
 */
export default async function ProfileStoriesPage({ params }: Params) {
  const { username } = await params
  const { authored, isSelf } = await loadProfile(username)

  return (
    <section aria-labelledby="profile-stories" className="mt-6">
      <h2 id="profile-stories" className="sr-only">
        Stories
      </h2>
      {authored.length === 0 ? (
        <EmptyState>
          No stories to read here yet.
          {isSelf ? (
            <>
              {' '}
              A story is listed here once anyone can read it.{' '}
              <Link href="/new" className="font-semibold">
                Start a story
              </Link>
              .
            </>
          ) : null}
        </EmptyState>
      ) : (
        <ul className="grid gap-4 md:grid-cols-2">
          {authored.map((storyboard) => (
            <li key={storyboard.id}>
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
                  <span className="font-display text-[21px] leading-snug font-semibold text-balance break-words">
                    {storyboard.title}
                  </span>
                  <span className="mt-1 text-[13px] text-ink-soft">
                    {STORY_TYPE_LABELS[storyboard.type]}
                    {/* Item 6.17 — the same figure the story's pages give. */}
                    {storyboard.ownShare !== null
                      ? ` · ${String(storyboard.ownShare)}% the author’s own words`
                      : ''}
                  </span>
                  {storyboard.logline ? (
                    <span className="mt-2 line-clamp-2 text-[14px] leading-relaxed text-ink-soft">
                      {storyboard.logline}
                    </span>
                  ) : null}
                  <span className="mt-auto flex flex-wrap gap-1.5 pt-3">
                    {/* FR-11.4 — the open-requests badge is the call to action. */}
                    {storyboard.requests.length > 0 ? (
                      <Chip tone="marigold" size="sm">
                        {storyboard.requests.length} open for help
                      </Chip>
                    ) : null}
                    {/* Item 7b.3 (decision 0044) — published, and where to read it. */}
                    {storyboard.edition !== null ? (
                      <Chip tone="cobalt" size="sm">
                        Published, edition {storyboard.edition}
                      </Chip>
                    ) : null}
                    {/* FR-15.3 (item 7.7) */}
                    {storyboard.isSeed ? <ExampleLabel /> : null}
                  </span>
                </span>
              </Link>
            </li>
          ))}
        </ul>
      )}
    </section>
  )
}
