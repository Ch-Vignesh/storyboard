import type { Metadata } from 'next'
import Link from '@/components/link'

import { auth } from '@/auth'
import { SiteFrame } from '@/components/shell/site-frame'
import { readTimeZone } from '@/lib/dates'
import { NOT_INDEXED } from '@/lib/metadata'
import { formatInZone } from '@/lib/time-zone'
import { caller } from '@/trpc/server'

import { locate } from '../../locate'
import { HistoryPanel } from './history-panel'

type Params = {
  params: Promise<{ slug: string; chapter: string; section: string }>
  searchParams?: Promise<{ version?: string }>
}

// Item 9.8 — every earlier wording of a passage the reader already shows: not for an index.
export const metadata: Metadata = { title: 'History', robots: NOT_INDEXED }

/**
 * Screen 11 — FR-8.3. Every revision, with who wrote it, when, and where it
 * came from. Restoring one (FR-8.4) appends; it never rewinds.
 *
 * In the viewer's frame (phase 16, item B.4); the editor beside it has a
 * header of its own (item C.11), so the frame is drawn here, not by a layout
 * the two share.
 */
export default async function SectionHistoryPage({ params, searchParams }: Params) {
  const { slug, chapter: chapterNo, section: sectionNo } = await params
  const { version } = (await searchParams) ?? {}
  const located = await locate(slug, chapterNo, sectionNo, version)

  // Back to the draft this history belongs to, not to the main one.
  const suffix = located.version.isMain ? '' : `?version=${encodeURIComponent(located.version.id)}`
  const [history, where] = await Promise.all([
    caller.section.history({ sectionId: located.section.id }),
    // Item 5.8 — the sections joined into this one keep their own histories.
    caller.section.whereabouts({ sectionId: located.section.id }).catch(() => null),
  ])
  const session = await auth()
  const timeZone = await readTimeZone()

  return (
    <SiteFrame>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-3xl px-4 py-8 outline-none sm:px-6"
      >
        <nav aria-label="Breadcrumb" className="mb-5 text-[14px] text-ink-faint">
          <Link
            href={`/s/${slug}${suffix}`}
            className="font-semibold underline underline-offset-2 hover:text-ink"
          >
            {located.storyboard.title}
          </Link>
          <span aria-hidden> / </span>
          <span>
            {located.chapterNumber}. {located.chapter.title}
          </span>
        </nav>

        <h1 className="font-display text-[clamp(1.75rem,3.4vw,2.25rem)] leading-tight font-semibold tracking-[-0.015em] text-ink">
          History of {located.section.title ?? `section ${located.sectionNumber}`}
        </h1>
        <p className="mt-2 text-[13.5px] text-ink-soft">
          Every version ever saved. Nothing here is ever overwritten or removed.
        </p>
        {where && where.joinedFrom.length > 0 ? (
          <ul className="mt-3 space-y-1 text-[13.5px] text-ink-soft">
            {where.joinedFrom.map((joined) => (
              <li key={joined.id}>
                Joined from {joined.title ? `“${joined.title}”` : 'an untitled section'} on{' '}
                {formatInZone(joined.at, 'dayMonthShort', timeZone)} —{' '}
                <Link
                  href={`/s/${slug}/sections/${joined.id}/history`}
                  className="text-cobalt hover:underline"
                >
                  its earlier versions
                </Link>
              </li>
            ))}
          </ul>
        ) : null}

        <HistoryPanel
          sectionId={located.section.id}
          initial={history}
          canRestore={located.permissions.canRestore}
          viewerId={session?.user.id ?? null}
          // Item 8.1 — back to this section, not to chapter one.
          backHref={`/s/${slug}/c/${chapterNo}/${sectionNo}${suffix}`}
          // Item 1.18 — the same zone on the server and in the browser, so the
          // hours do not change on load.
          timeZone={timeZone}
        />
      </main>
    </SiteFrame>
  )
}
