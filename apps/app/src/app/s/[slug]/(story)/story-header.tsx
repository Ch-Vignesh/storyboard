import { Button } from '@storyboard/ui/components/button'
import { Chip } from '@storyboard/ui/components/chip'
import { cn } from '@storyboard/ui/cn'

import Link from '@/components/link'
import { coverColor, coverInitial } from '@/components/story-cover'
import { readTimeZone } from '@/lib/dates'
import { STORY_TYPE_LABELS } from '@/lib/schemas/storyboard'
import { lastWrittenWords } from '@/lib/time-zone'
import { caller } from '@/trpc/server'

import { type StoryTab, StoryTabs } from './story-tabs'

/**
 * Phase 16, item C.13 — the StoryTools board's header over every story tool:
 * the story's colour and initial, what it is, its title, the counts the data
 * has (O-2), the three ways on (writing it, reading it as others do, asking
 * for help) for whoever may take them, and the tab bar of the tools this
 * viewer may open.
 *
 * Read with the viewer's own rights: anyone who may not read the story gets
 * nothing here, and the page itself answers 404.
 */
export async function StoryHeader({ slug }: { slug: string }) {
  const data = await caller.storyboard.get({ slug }).catch(() => null)
  if (!data) return null
  const { storyboard, chapters, permissions } = data
  const finished = storyboard.state === 'FINISHED'

  const [requests, strip, timeZone] = await Promise.all([
    finished
      ? []
      : caller.request.listForStoryboard({ storyboardId: storyboard.id }).catch(() => null),
    finished ? null : caller.credit.strip({ storyboardId: storyboard.id }).catch(() => null),
    readTimeZone(),
  ])

  const story = `/s/${slug}`
  // Into the editor where the writing last was (`storyboard.continueAt`); a
  // story with no section to open offers no way in.
  const firstSection = chapters[0]?.sections[0] ? `${story}/continue` : null
  const tabs: StoryTab[] = [
    ...(permissions.canStructure ? [{ href: `${story}/contents`, label: 'Contents' }] : []),
    ...(permissions.canCreateVersion
      ? [
          { href: `${story}/versions`, label: 'Versions', also: [`${story}/compare`] },
          // Decision 0044's editions, in a tab of their own as the board draws them.
          { href: `${story}/publish`, label: 'Publish' },
        ]
      : []),
    { href: `${story}/contributors`, label: 'Contributors' },
    ...(permissions.canEdit ? [{ href: `${story}/coauthors`, label: 'Co-authors' }] : []),
    { href: `${story}/lineage`, label: 'Lineage' },
    ...(permissions.canExport ? [{ href: `${story}/export`, label: 'Take it out' }] : []),
    ...(permissions.canEdit ? [{ href: `${story}/settings`, label: 'Settings' }] : []),
  ]

  return (
    <>
      {/* The StoryTools board's band: the story's own cover colour, its
          initial set huge and faint, and white on it, on a phone too. White
          clears 4.5:1 on every cover colour (contrast.test.ts), and so does the
          focus ring drawn in white here (`data-surface="cover"`). */}
      <div
        data-surface="cover"
        className={cn('relative overflow-hidden text-white', coverColor(storyboard.type))}
      >
        <span
          aria-hidden
          className="pointer-events-none absolute right-[4%] -bottom-[0.3em] font-display text-[clamp(180px,24vw,300px)] leading-none font-bold opacity-10 select-none"
        >
          {coverInitial(storyboard.title)}
        </span>
        <div className="relative mx-auto max-w-[1180px] px-4 pt-7 pb-7 sm:px-6 lg:pt-9">
          <div className="flex flex-wrap gap-2">
            <Chip tone="on-cover" size="sm">
              {STORY_TYPE_LABELS[storyboard.type]}
            </Chip>
            {storyboard.genres.length > 0 ? (
              <Chip tone="on-cover" size="sm">
                {storyboard.genres.map((genre) => genre.name).join(' · ')}
              </Chip>
            ) : null}
            <Chip tone="on-cover" size="sm">
              {storyboard.visibility === 'PUBLIC' ? 'Public' : 'Private'}
            </Chip>
            {finished ? (
              <Chip tone="on-cover" size="sm">
                Finished
              </Chip>
            ) : null}
          </div>
          <p className="mt-3.5 font-display text-[clamp(2rem,4.6vw,2.875rem)] leading-[1.08] font-semibold tracking-[-0.015em] text-balance [overflow-wrap:anywhere]">
            {storyboard.title}
          </p>
          <p className="mt-3.5 flex flex-wrap gap-x-5 gap-y-1 text-[14px]">
            <span>
              <b className="font-bold tabular-nums">
                {storyboard.wordCount.toLocaleString('en-GB')}
              </b>{' '}
              words
            </span>
            <span>
              <b className="font-bold tabular-nums">{chapters.length}</b>{' '}
              {chapters.length === 1 ? 'chapter' : 'chapters'}
            </span>
            {requests ? (
              <span>
                <b className="font-bold tabular-nums">{requests.length}</b> open for help
              </span>
            ) : null}
            {strip ? (
              <span>
                <b className="font-bold tabular-nums">{strip.total}</b>{' '}
                {strip.total === 1 ? 'person' : 'people'} credited
              </span>
            ) : null}
            {storyboard.lastWrittenAt ? (
              <span>{lastWrittenWords(storyboard.lastWrittenAt, timeZone)}</span>
            ) : null}
          </p>
          <div className="mt-5 flex flex-wrap gap-2.5">
            {permissions.canEdit && firstSection ? (
              <Button asChild variant="inverse">
                <Link href={firstSection}>Continue writing</Link>
              </Button>
            ) : null}
            <Button asChild variant="on-cover">
              <Link href={story}>Read it as others do</Link>
            </Button>
            {permissions.canOpenRequest && !finished ? (
              <Button asChild variant="marigold">
                <Link href={`${story}/help/new`}>Ask for help</Link>
              </Button>
            ) : null}
          </div>
        </div>
      </div>
      <div className="border-b border-rule bg-card">
        <div className="mx-auto max-w-[1180px] px-4 sm:px-6">
          <StoryTabs tabs={tabs} />
        </div>
      </div>
    </>
  )
}
