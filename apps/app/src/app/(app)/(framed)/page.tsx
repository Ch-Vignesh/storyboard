import { Button } from '@storyboard/ui/components/button'
import type { Metadata } from 'next'

import { requireSession } from '@/auth/require-session'
import Link from '@/components/link'
import { readTimeZone } from '@/lib/dates'
import { formatInZone, greetingFor } from '@/lib/time-zone'
import { caller, HydrateClient, prefetch, trpc } from '@/trpc/server'

import { CalendarRegion } from './calendar-region'
import { NeedsYouRegion } from './needs-you-region'
import { NewsRegion } from './news-region'
import { OpenRequestsRegion } from './open-requests-region'
import { StatTiles } from './stat-tiles'
import { WritingRegion } from './writing-region'

/**
 * Rendered per request: it reads the session and prefetches through tRPC, both
 * of which need the incoming request. Without this Next tries to prerender it
 * at build time and fails.
 */
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Home' }

/**
 * FR-11.1, drawn as Inkwell's Home board (phase 16, item C.4; decision 0054):
 * the day and a greeting in the person's own time zone, the counts the data
 * has, then what needs you (phase 14, item 6.14), the stories you are
 * writing, and stuck passages in your pinned genres; beside them, the days
 * you wrote for someone and the work you have helped with.
 *
 * "Needs you" hides itself when nothing waits. FR-1.5's "never an empty
 * state" is honoured by the rest: each offers the next thing to do even with
 * nothing in it.
 */
export default async function HomePage() {
  await requireSession()
  const timeZone = await readTimeZone()
  prefetch(trpc.request.needsYou.queryOptions())
  prefetch(trpc.storyboard.listMine.queryOptions())
  prefetch(trpc.user.pinnedGenres.queryOptions())
  prefetch(trpc.request.withNews.queryOptions())
  prefetch(trpc.profile.homeStats.queryOptions())
  // SRS 3.1 — an invitation to co-author waits here as well as in the
  // notifications, where one is easy to scroll past.
  const [invitations, me, stories] = await Promise.all([
    caller.coauthor.invitations(),
    caller.user.frame().catch(() => null),
    caller.storyboard.recentMine().catch(() => ({ stories: [], more: false })),
  ])
  const now = new Date()
  const name = me?.displayName ?? me?.username ?? null
  // The story written last is the one to carry on with (item 7.6's order),
  // unless it is finished, which nothing more is written into (FR-14.1).
  const latest = stories.stories.find((story) => story.state !== 'FINISHED')
  // With no story at all, "Stories you are writing" offers both ways to start,
  // so the header does not offer them a second time (one primary a view).
  const hasStories = stories.stories.length > 0

  return (
    <HydrateClient>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto max-w-[1120px] px-5 py-8 outline-none sm:px-8 sm:py-10"
      >
        <header className="flex flex-wrap items-end justify-between gap-4">
          <div className="min-w-0">
            <p className="text-[14px] text-ink-faint">
              {formatInZone(now, 'weekdayDayMonth', timeZone)}
            </p>
            <h1 className="mt-1.5 font-display text-[clamp(2rem,4vw,2.5rem)] leading-tight font-semibold tracking-[-0.015em] text-balance text-ink">
              {greetingFor(now, timeZone)}
              {name ? `, ${name}` : ''}
            </h1>
          </div>
          {hasStories ? (
            <div className="flex flex-wrap gap-2.5">
              {/* FR-3 — the other way in, for a writer who already has a manuscript. */}
              <Button asChild variant="secondary">
                <Link href="/import">Bring one in from a file</Link>
              </Button>
              {latest ? (
                // Into the editor where the writing last was, as the story's own
                // "Continue writing" goes (`storyboard.continueAt`).
                <Button asChild variant="primary">
                  <Link href={`/s/${latest.slug}/continue`}>
                    Continue writing<span className="sr-only">: {latest.title}</span>
                  </Link>
                </Button>
              ) : (
                <Button asChild variant="primary">
                  <Link href="/new">Start a story</Link>
                </Button>
              )}
            </div>
          ) : null}
        </header>

        <StatTiles invitations={invitations.length} timeZone={timeZone} />

        <div className="mt-7 flex flex-wrap items-start gap-6">
          <div className="flex min-w-0 flex-[999_1_520px] flex-col gap-7">
            <NeedsYouRegion invitations={invitations} timeZone={timeZone} />
            <WritingRegion timeZone={timeZone} />
            <OpenRequestsRegion timeZone={timeZone} />
          </div>
          <div className="flex min-w-0 flex-[1_1_300px] flex-col gap-6">
            <CalendarRegion />
            <NewsRegion />
          </div>
        </div>
      </main>
    </HydrateClient>
  )
}
