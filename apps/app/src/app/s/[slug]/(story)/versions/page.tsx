import { TRPCError } from '@trpc/server'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import Link from '@/components/link'
import { readTimeZone } from '@/lib/dates'
import { NOT_INDEXED } from '@/lib/metadata'
import { caller } from '@/trpc/server'

import { VersionsPanel } from './versions-panel'

type Params = { params: Promise<{ slug: string }> }

export const dynamic = 'force-dynamic'
// Item 9.8 — the drafts behind a story, for the people writing it: not for an index.
export const metadata: Metadata = { title: 'Versions', robots: NOT_INDEXED }

/** Screen 15 — alternate versions of a storyboard (FR-10.1, FR-10.2). */
export default async function VersionsPage({ params }: Params) {
  const { slug } = await params

  let data
  try {
    data = await caller.storyboard.get({ slug })
  } catch (error) {
    if (error instanceof TRPCError && error.code === 'NOT_FOUND') notFound()
    throw error
  }
  const { storyboard } = data

  const [{ versions, events, permissions }, editions, timeZone] = await Promise.all([
    caller.version.list({ storyboardId: storyboard.id }),
    caller.publication.list({ storyboardId: storyboard.id }),
    readTimeZone(),
  ])

  return (
    <main id="main" tabIndex={-1} className="max-w-4xl py-8 lg:py-10">
      <h1 className="font-display text-[clamp(1.6rem,3vw,2rem)] leading-tight font-semibold tracking-[-0.015em] text-ink">
        Versions
      </h1>
      <p className="mt-3 max-w-measure text-[14.5px] leading-relaxed text-ink-soft">
        A version is a whole draft of {storyboard.title}. Start another when you want to try a
        different chapter without losing the one you have — nothing is overwritten, and you can make
        any of them the main draft later.
      </p>

      <VersionsPanel
        slug={slug}
        storyboardId={storyboard.id}
        initialVersions={versions}
        initialEvents={events}
        canEdit={permissions.canCreateVersion}
        timeZone={timeZone}
      />

      {/* Decision 0044's editions have a tab of their own since phase 16. */}
      <p className="mt-8 text-[14px] text-ink-soft">
        {editions.editions.length > 0
          ? `${String(editions.editions.length)} ${editions.editions.length === 1 ? 'edition has' : 'editions have'} been published from the main draft. `
          : 'No edition has been published yet. '}
        Editions are kept under{' '}
        <Link href={`/s/${slug}/publish`} className="font-semibold">
          Publish
        </Link>
        .
      </p>
    </main>
  )
}
