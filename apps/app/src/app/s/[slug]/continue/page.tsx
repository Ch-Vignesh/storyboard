import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { NOT_INDEXED } from '@/lib/metadata'
import { caller } from '@/trpc/server'

type Params = { params: Promise<{ slug: string }> }

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Continue writing', robots: NOT_INDEXED }

/**
 * "Continue writing", from Home and from a story's header (phase 16, item
 * D.5): to the editor at the section last written in (`storyboard.continueAt`).
 * Anyone who may not write here, a guest included, is sent to read the story.
 */
export default async function ContinuePage({ params }: Params) {
  const { slug } = await params
  const at = await caller.storyboard.continueAt({ slug }).catch(() => null)
  redirect(at ?? `/s/${slug}`)
}
