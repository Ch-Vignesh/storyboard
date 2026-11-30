import { cardClass } from '@storyboard/ui/components/card'
import { Chip, type ChipTone } from '@storyboard/ui/components/chip'
import { TRPCError } from '@trpc/server'
import type { Metadata } from 'next'
import Link from '@/components/link'

import { ownShareSentence } from '@/lib/own-share'
import { notFound } from 'next/navigation'

import { ReportButton } from '@/components/report-button'
import { env } from '@/env'
import { UserAvatar } from '@/components/user-avatar'
import { hasProfile, nameOf } from '@/lib/people'
import { readTimeZone } from '@/lib/dates'
import { contributorsMetadata, orNotFound } from '@/lib/metadata'
import { formatInZone } from '@/lib/time-zone'
import { caller } from '@/trpc/server'

import { CreditLines, type CreditLine } from './credit-lines'

type Params = { params: Promise<{ slug: string }> }

export const dynamic = 'force-dynamic'

// Item 9.6 — named for its story, read as this person reads the page.
export async function generateMetadata({ params }: Params): Promise<Metadata> {
  const { slug } = await params
  return orNotFound(contributorsMetadata(caller, slug))
}

const TYPE_LABELS = {
  PROSE: 'wrote a passage',
  IDEA: 'an idea that helped',
  COAUTHOR: 'co-author',
} as const

/** The StoryTools board's chip for each kind of credit, in its tone. */
const TYPE_CHIPS = {
  PROSE: { tone: 'leaf', label: 'passage' },
  IDEA: { tone: 'marigold', label: 'idea that helped' },
  COAUTHOR: { tone: 'cobalt', label: 'co-author' },
} as const satisfies Record<keyof typeof TYPE_LABELS, { tone: ChipTone; label: string }>

/** When the credit was earned, in the words of what earned it. */
const WHEN = {
  PROSE: 'accepted',
  IDEA: 'helped',
  COAUTHOR: 'since',
} as const

type Credit = Awaited<ReturnType<typeof caller.credit.forStoryboard>>['credits'][number]

/**
 * One row, drawn as the StoryTools board draws a contributor: the picture,
 * the name, where it reads and when, and the kind as a chip. One row a
 * credit, not a person (FR-9.2: every contribution with what and when), and
 * an erased person keeps theirs.
 */
async function CreditRow({ credit }: { credit: Credit }) {
  const timeZone = await readTimeZone()
  const chip = TYPE_CHIPS[credit.type]
  return (
    <li className="flex items-center gap-3 py-3">
      <UserAvatar person={credit.contributor} size="md" className="size-10" />
      <div className="min-w-0 flex-1">
        <p className="text-[15px] font-bold text-ink">
          {hasProfile(credit.contributor) ? (
            <Link
              href={`/@${credit.contributor.username}`}
              className="text-ink no-underline hover:underline"
            >
              {nameOf(credit.contributor)}
            </Link>
          ) : (
            // Decision 0013 — erased, but still counted. The row stays
            // so an author's history gains no silent gap.
            <span className="font-semibold text-ink-soft italic">{nameOf(credit.contributor)}</span>
          )}
          <span className="sr-only"> — {TYPE_LABELS[credit.type]}</span>
        </p>
        {/* Four pixels under the name, not two: the name and the place are both
            links, and closer they leave each other less than 24 px (WCAG 2.5.8). */}
        <p className="mt-1 text-[13px] text-ink-faint">
          {/* Item 6.10 — where it reads now, counted as the reader counts (FR-9.2). */}
          {credit.place ? (
            <>
              <Link href={credit.place.path} className="text-ink-faint hover:text-ink">
                Chapter {credit.place.chapterNumber}, section {credit.place.sectionNumber}
              </Link>
              {' · '}
            </>
          ) : null}
          {WHEN[credit.type]}{' '}
          <time dateTime={credit.createdAt.toISOString()}>
            {formatInZone(credit.createdAt, 'long', timeZone)}
          </time>
        </p>
        {/* FR-8.5 / principle 1.3.3 — the record survives the text. */}
        {!credit.isLive ? (
          <p className="mt-0.5 text-[12.5px] text-ink-faint">
            This writing is no longer in the main draft. The contribution stands.
          </p>
        ) : null}
      </div>
      {/* Said in words above for a screen reader; this is the board's chip. */}
      <Chip tone={chip.tone} size="sm" aria-hidden>
        {chip.label}
      </Chip>
    </li>
  )
}

/** Screen 14 — everyone who helped, with what and when (FR-9.2, FR-9.5). */
export default async function ContributorsPage({ params }: Params) {
  const timeZone = await readTimeZone()
  const { slug } = await params

  let storyboard
  try {
    storyboard = await caller.storyboard.get({ slug })
  } catch (error) {
    if (error instanceof TRPCError && error.code === 'NOT_FOUND') notFound()
    throw error
  }

  const [{ credits, contributors, ownShare }, lineage] = await Promise.all([
    caller.credit.forStoryboard({ storyboardId: storyboard.storyboard.id }),
    caller.spinOff.lineage({ storyboardId: storyboard.storyboard.id }),
  ])

  // FR-9.5 — what came with the spin-off, above what has been earned since.
  const inherited = credits.filter((credit) => credit.inheritedFromId !== null)
  const earned = credits.filter((credit) => credit.inheritedFromId === null)
  const origin = lineage.ancestors[0]

  /*
   * FR-9.6 — name, role, chapter, date and the permanent URL, in that order.
   * Built here rather than in the client component so the addresses are
   * absolute: a line pasted into a manuscript is read by somebody who has never
   * been to this site, and a relative path means nothing to them.
   */
  const creditLines: CreditLine[] = credits.map((credit) => ({
    name: nameOf(credit.contributor),
    role: TYPE_LABELS[credit.type],
    chapter: credit.place?.chapter ?? null,
    date: formatInZone(credit.createdAt, 'long', timeZone),
    url: credit.place ? `${env.NEXT_PUBLIC_APP_URL}${credit.place.path}` : null,
  }))

  return (
    <main id="main" tabIndex={-1} className="py-8 lg:py-10">
      <h1 className="font-display text-[clamp(1.6rem,3vw,2rem)] leading-tight font-semibold tracking-[-0.015em] text-ink">
        Everyone who helped
      </h1>

      {credits.length === 0 ? (
        <p className="mt-6 max-w-measure text-[14.5px] leading-relaxed text-ink-soft">
          Nobody has contributed to this story yet. When someone&rsquo;s suggestion is accepted, or
          an idea of theirs helps, they appear here permanently.
        </p>
      ) : (
        // The StoryTools board: the people in one card, and beside it (under
        // it on a phone) the same credits for a book's front matter.
        <div className="mt-3 flex flex-wrap items-start gap-4">
          <div className="min-w-0 flex-[999_1_420px]">
            <p className="max-w-measure text-[14.5px] leading-relaxed text-ink-soft">
              {contributors.length} {contributors.length === 1 ? 'writer has' : 'writers have'}{' '}
              contributed to {storyboard.storyboard.title}.
              {/* Item 6.17 (decision 0041) — and how much of it is the author's own. */}
              {ownShareSentence(ownShare) ? ` ${ownShareSentence(ownShare) ?? ''}.` : ''}
            </p>

            {/* FR-9.5 — a spin-off names the storyboard it came from, and its author. */}
            {inherited.length > 0 && origin ? (
              <section className="mt-9">
                <h2 className="text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase">
                  Inherited from{' '}
                  {origin.hidden || !origin.slug ? (
                    <span className="normal-case italic">{origin.title}</span>
                  ) : (
                    <>
                      <Link
                        href={`/s/${origin.slug}`}
                        className="text-cobalt normal-case hover:underline"
                      >
                        {origin.title}
                      </Link>{' '}
                      by {nameOf(origin.owner)}
                    </>
                  )}
                </h2>
                <p className="mt-2 text-[13px] leading-relaxed text-ink-faint">
                  These people wrote before this story was spun off
                  {origin.forkedAt ? ` on ${formatInZone(origin.forkedAt, 'long', timeZone)}` : ''}.
                  Their credit came with it and cannot be removed here.
                </p>
                <ul className="mt-4 divide-y divide-rule-soft rounded-card border border-rule bg-card shadow-card [&>li]:px-4 sm:[&>li]:px-5">
                  {inherited.map((credit) => (
                    <CreditRow key={credit.id} credit={credit} />
                  ))}
                </ul>
              </section>
            ) : null}

            <section className={inherited.length > 0 && origin ? 'mt-10' : 'mt-8'}>
              {inherited.length > 0 && origin ? (
                <h2 className="text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase">
                  Since then
                </h2>
              ) : null}

              {earned.length === 0 ? (
                <p className="mt-2 text-[13px] leading-relaxed text-ink-faint">
                  Nobody has contributed to this version yet.
                </p>
              ) : (
                <ul
                  className={`${cardClass} divide-y divide-rule-soft [&>li]:px-4 sm:[&>li]:px-5 ${
                    inherited.length > 0 && origin ? 'mt-4' : ''
                  }`}
                >
                  {earned.map((credit) => (
                    <CreditRow key={credit.id} credit={credit} />
                  ))}
                </ul>
              )}
            </section>
          </div>
          {/* FR-9.6 — the same list as plain text, for a book's front matter. */}
          <div className="min-w-0 flex-[1_1_300px] lg:sticky lg:top-6">
            <CreditLines title={storyboard.storyboard.title} lines={creditLines} />
          </div>
        </div>
      )}

      {/* FR-13.5 — reporting the storyboard itself, not a person on this list. */}
      <section className="mt-12 border-t border-rule pt-6">
        <ReportButton targetType="STORYBOARD" targetId={storyboard.storyboard.id} />
      </section>
    </main>
  )
}
