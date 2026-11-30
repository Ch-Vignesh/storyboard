import { TRPCError } from '@trpc/server'
import type { Metadata } from 'next'
import Link from '@/components/link'
import { notFound } from 'next/navigation'

import { NOT_INDEXED } from '@/lib/metadata'
import { caller } from '@/trpc/server'

import { ComparePanel } from './compare-panel'

type Params = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ a?: string; b?: string }>
}

export const dynamic = 'force-dynamic'
// Item 9.8 — two drafts side by side, of text the reader already shows: not for an index.
export const metadata: Metadata = { title: 'Compare versions', robots: NOT_INDEXED }

/** FR-7.5 — two versions of a storyboard, side by side. */
export default async function ComparePage({ params, searchParams }: Params) {
  const { slug } = await params
  const { a, b } = await searchParams

  let data
  try {
    data = await caller.storyboard.get({ slug })
  } catch (error) {
    if (error instanceof TRPCError && error.code === 'NOT_FOUND') notFound()
    throw error
  }
  const { storyboard } = data

  const { versions } = await caller.version.list({ storyboardId: storyboard.id })

  return (
    <main id="main" tabIndex={-1} className="max-w-5xl py-8 lg:py-10">
      <h1 className="font-display text-[clamp(1.6rem,3vw,2rem)] leading-tight font-semibold tracking-[-0.015em] text-ink">
        Compare versions
      </h1>

      {versions.length < 2 ? (
        <p className="mt-6 max-w-measure text-[14.5px] leading-relaxed text-ink-soft">
          {storyboard.title} has one version. Start another from the{' '}
          <Link href={`/s/${slug}/versions`} className="text-cobalt hover:underline">
            versions page
          </Link>{' '}
          and you can compare them here.
        </p>
      ) : (
        <ComparePanel
          slug={slug}
          versions={versions.map((version) => ({
            id: version.id,
            name: version.name,
            isMain: version.isMain,
          }))}
          initialBase={a ?? versions.find((version) => version.isMain)?.id ?? versions[0]!.id}
          initialTarget={b ?? versions.find((version) => !version.isMain)?.id ?? versions[1]!.id}
        />
      )}
    </main>
  )
}
