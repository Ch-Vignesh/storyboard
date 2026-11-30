import { ExampleNotice } from '@/components/example-notice'
import { SiteFrame } from '@/components/shell/site-frame'

import { StoryHeader } from './story-header'

/**
 * Every story page that is not the reader: contents, settings, comparison,
 * contributors, lineage, versions, export and co-authors (the help pages,
 * beside this group, have the same frame). In the viewer's frame since phase
 * 16, item B.4, and under one header and tab bar since item C.13.
 * The reader (`../page.tsx` and the chapter and section addresses) stays
 * outside this group on purpose: it has its own header.
 */
export default async function StoryPagesLayout({
  children,
  params,
}: Readonly<{ children: React.ReactNode; params: Promise<{ slug: string }> }>) {
  const { slug } = await params
  return (
    <SiteFrame>
      {/* FR-15.3 (item 7.7) — a seeded story says so on every page of it. */}
      <ExampleNotice slug={slug} />
      <StoryHeader slug={slug} />
      {/* Item C.13 — each tab under the header, on its left edge. */}
      <div className="mx-auto max-w-[1180px] px-4 sm:px-6">{children}</div>
    </SiteFrame>
  )
}
