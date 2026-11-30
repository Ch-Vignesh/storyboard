import type { Metadata } from 'next'

import { readTimeZone } from '@/lib/dates'

import { ContributionFeed } from '../contribution-feed'
import { loadProfile } from '../load-profile'
import { PassedWork } from '../passed-work'

type Params = { params: Promise<{ username: string }> }

export const dynamic = 'force-dynamic'

export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { username } = await params
  const data = await loadProfile(username)
  const handle = data.user.username ?? username
  return {
    title: `Contributions · ${data.user.displayName ?? `@${handle}`}`,
    alternates: { canonical: `/@${handle}/contributions` },
  }
}

/**
 * Screen 13 — a profile's second tab (phase 16, item C.15): FR-9.3's feed of
 * accepted work, with an excerpt and a link to where it reads, erasing your
 * own name from one (decision 0013), and FR-9.4's written but not used. On the
 * profile's first page until the Profile board gave each its tab.
 */
export default async function ProfileContributionsPage({ params }: Params) {
  const { username } = await params
  const [data, timeZone] = await Promise.all([loadProfile(username), readTimeZone()])
  const handle = data.user.username ?? username

  return (
    <section aria-labelledby="profile-contributions" className="mt-6">
      <h2 id="profile-contributions" className="sr-only">
        Contributions
      </h2>
      <ContributionFeed
        username={handle}
        initial={{ items: data.credits, nextCursor: data.creditsCursor }}
        isSelf={data.isSelf}
        timeZone={timeZone}
      />

      {/* FR-9.4 — collapsed, and private unless its author says otherwise. */}
      <PassedWork
        username={handle}
        initial={{ items: data.passed, nextCursor: data.passedCursor }}
        count={data.passedCount}
        isSelf={data.isSelf}
        isPublic={data.passedIsPublic}
        canToggle={data.canTogglePassed}
      />
    </section>
  )
}
