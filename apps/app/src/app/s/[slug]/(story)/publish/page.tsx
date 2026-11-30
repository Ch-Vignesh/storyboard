import { TRPCError } from '@trpc/server'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { readTimeZone } from '@/lib/dates'
import { NOT_INDEXED } from '@/lib/metadata'
import { caller } from '@/trpc/server'

import { EditionsPanel } from '../versions/editions-panel'

type Params = { params: Promise<{ slug: string }> }

export const dynamic = 'force-dynamic'
// Item 9.8 — for the people writing it: not for an index.
export const metadata: Metadata = { title: 'Publish', robots: NOT_INDEXED }

/**
 * Decision 0044 (items 7b.1 and 7b.2) — published editions, in a tab of their
 * own as the StoryTools board draws them (phase 16), where they were a card
 * at the foot of Versions. For the story's authors, as Versions is; the
 * editions themselves are read at the story's `/published` address.
 */
export default async function PublishPage({ params }: Params) {
  const { slug } = await params

  let data
  try {
    data = await caller.storyboard.get({ slug })
  } catch (error) {
    if (error instanceof TRPCError && error.code === 'NOT_FOUND') notFound()
    throw error
  }
  if (!data.permissions.canCreateVersion) notFound()
  const { storyboard } = data

  const [editions, timeZone] = await Promise.all([
    caller.publication.list({ storyboardId: storyboard.id }),
    readTimeZone(),
  ])

  return (
    <main id="main" tabIndex={-1} className="max-w-4xl py-8 lg:py-10">
      <h1 className="font-display text-[clamp(1.6rem,3vw,2rem)] leading-tight font-semibold tracking-[-0.015em] text-ink">
        Publish
      </h1>
      <p className="mt-3 max-w-measure text-[14.5px] leading-relaxed text-ink-soft">
        An edition is {storyboard.title} as its main draft stands when it is published: a copy
        readers can rely on while the writing goes on behind it.
      </p>

      <EditionsPanel
        slug={slug}
        storyboardId={storyboard.id}
        initialEditions={editions.editions}
        canPublish={editions.canPublish}
        timeZone={timeZone}
      />
    </main>
  )
}
