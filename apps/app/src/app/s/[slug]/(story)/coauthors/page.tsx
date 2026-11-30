import { TRPCError } from '@trpc/server'
import type { Metadata } from 'next'
import Link from '@/components/link'
import { notFound } from 'next/navigation'

import { requireSession } from '@/auth/require-session'
import { readTimeZone } from '@/lib/dates'
import { caller } from '@/trpc/server'

import { CoauthorManager } from './coauthor-manager'

type Params = { params: Promise<{ slug: string }> }

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Co-authors' }

/**
 * SRS 3.1, 3.2 — who writes this story. Its authors only: the owner invites
 * and removes, a co-author sees who else writes here and can leave. Anyone
 * else gets the 404 a stranger would.
 */
export default async function CoauthorsPage({ params }: Params) {
  const { slug } = await params
  const session = await requireSession()

  let data
  try {
    data = await caller.storyboard.get({ slug })
  } catch (error) {
    if (error instanceof TRPCError && error.code === 'NOT_FOUND') notFound()
    throw error
  }
  if (!data.permissions.canEdit) notFound()

  const list = await caller.coauthor.list({ storyboardId: data.storyboard.id })

  return (
    <main id="main" tabIndex={-1} className="max-w-2xl py-8 lg:py-10">
      <h1 className="font-display text-[clamp(1.6rem,3vw,2rem)] leading-tight font-semibold tracking-[-0.015em] text-ink">
        Co-authors
      </h1>
      <p className="mt-3 max-w-measure text-[14.5px] leading-relaxed text-ink-soft">
        A co-author writes in the main draft directly, opens requests and decides on suggestions, as
        the owner does. Only the owner invites, changes who can read it, or deletes it. Up to{' '}
        {list.max} co-authors, invitations included.
      </p>
      {/* Item 8.10 — the details are every author's, and this is where a
          co-author finds the way to them. */}
      <p className="mt-2 max-w-measure text-[14.5px] leading-relaxed text-ink-soft">
        Every author changes the story&rsquo;s title, type and genres in{' '}
        <Link href={`/s/${slug}/settings`} className="text-cobalt hover:underline">
          its settings
        </Link>
        .
      </p>

      <CoauthorManager
        storyboardId={data.storyboard.id}
        slug={slug}
        owner={data.storyboard.owner}
        viewerId={session.user.id}
        canInvite={list.canInvite}
        max={list.max}
        coauthors={list.coauthors}
        timeZone={await readTimeZone()}
      />
    </main>
  )
}
