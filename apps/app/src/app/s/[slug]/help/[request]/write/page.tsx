import { cardClass } from '@storyboard/ui/components/card'
import { cn } from '@storyboard/ui/cn'
import { TRPCError } from '@trpc/server'
import type { Metadata } from 'next'
import { notFound, redirect } from 'next/navigation'

import { currentSession } from '@/auth/require-session'
import { DeletionBanner } from '@/components/deletion-banner'
import { ExampleNotice } from '@/components/example-notice'
import { Icon } from '@/components/icons'
import Link from '@/components/link'
import { Manuscript } from '@/components/manuscript'
import { FocusHeader } from '@/components/shell/focus-header'
import { flavourForStoryType } from '@/lib/doc/schema'
import { nameOf } from '@/lib/people'
import { caller } from '@/trpc/server'

import { SuggestionComposer } from './suggestion-composer'

type Params = {
  params: Promise<{ slug: string; request: string }>
  /** Item 6.7 — `?change=<suggestion>` opens a sent suggestion for changing. */
  searchParams: Promise<Record<string, string | string[] | undefined>>
}

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Write a suggestion' }

/** A label over a side card's contents, as on the request page. */
const cardLabel = 'text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase'

/**
 * Screen 9 — constraints pinned, word counter live, the text it follows in
 * view; drawn as the Composer board (phase 16, item C.8), a focused page with
 * a header of its own and no sidebar to wander off into.
 */
export default async function ComposerPage({ params, searchParams }: Params) {
  const { slug, request: publicId } = await params
  const { change } = await searchParams
  const session = await currentSession()
  if (!session?.user) redirect(`/signin?next=/s/${slug}/help/${publicId}/write`)
  const backHref = `/s/${slug}/help/${publicId}`

  let data
  try {
    data = await caller.request.get({ publicId })
  } catch (error) {
    if (error instanceof TRPCError && error.code === 'NOT_FOUND') notFound()
    throw error
  }

  const mine = data.suggestions.find(
    (suggestion) => suggestion.contributor.id === session.user.id && suggestion.state === 'DRAFT',
  )
  // Item 6.7 (D-12) — a sent suggestion of the person's own, changed here
  // until an author opens it. Anything else about the address goes back to
  // the request; an opened one is told why.
  let draft
  if (typeof change === 'string') {
    const found = await caller.suggestion.get({ publicId: change }).catch(() => null)
    const sent =
      found?.suggestion.contributor.id === session.user.id &&
      found.suggestion.request.publicId === publicId &&
      found.suggestion.state === 'SUBMITTED'
        ? found
        : null
    if (!sent) redirect(backHref)
    if (sent.suggestion.openedAt) {
      return (
        <>
          <FocusHeader
            back={{ href: backHref, label: 'Back to the request' }}
            place={data.request.title}
          />
          <main
            id="main"
            tabIndex={-1}
            className="mx-auto w-full max-w-2xl px-4 py-12 outline-none sm:px-6"
          >
            <h1 className="font-display text-[28px] leading-tight font-semibold text-ink">
              This cannot change now
            </h1>
            <p className="mt-3 max-w-measure text-[15px] leading-relaxed text-ink-soft">
              The author has started reading it, so it can&rsquo;t change now. Withdraw it and send
              a new one.
            </p>
            <p className="mt-6 text-[14px]">
              <Link href={backHref} className="font-semibold">
                Back to the request
              </Link>
            </p>
          </main>
        </>
      )
    }
    draft = sent
  } else {
    // Reaching the composer without a draft means the request was never started.
    if (!mine) redirect(backHref)
    draft = await caller.suggestion.get({ publicId: mine.publicId })
  }
  const [section, allowance] = await Promise.all([
    caller.section.get({ sectionId: data.request.section.id }),
    caller.suggestion.allowance({ storyboardId: data.request.storyboard.id }).catch(() => null),
  ])
  const flavour = flavourForStoryType(data.request.storyboard.type)
  const continues = data.request.kind === 'CONTINUE'
  const current = section.section.currentRevision
  // Who is told when it is sent: every author of the story. Named when there
  // is one, as the board names them; "the authors" when there are several.
  const toWhom =
    data.authorIds.length === 1 && data.authorIds[0] === data.request.openedBy.id
      ? nameOf(data.request.openedBy)
      : 'the authors'

  return (
    <SuggestionComposer
      suggestionId={draft.suggestion.id}
      flavour={flavour}
      initialContent={draft.suggestion.contentJson}
      initialNote={draft.suggestion.note ?? ''}
      constraints={data.request.constraints}
      toneNotes={data.request.toneNotes}
      characterNotes={data.request.characterNotes}
      ask={data.request.ask}
      allowance={allowance}
      minWords={data.request.minWords}
      maxWords={data.request.maxWords}
      baseRevisionId={draft.suggestion.baseRevisionId}
      headRevisionId={current?.id ?? null}
      rewrite={!continues}
      change={typeof change === 'string'}
      requestTitle={data.request.title}
      storyTitle={data.request.storyboard.title}
      kind={data.request.kind}
      toWhom={toWhom}
      backHref={backHref}
      notice={
        <>
          <DeletionBanner key="deletion" />
          {/* FR-15.3 (item 7.7) — an example story says so here too. */}
          <ExampleNotice key="example" slug={slug} />
        </>
      }
      context={
        // What this is written to follow, kept in view while it is written.
        // A continuation was written blind to the opening it follows until
        // the 2026-10-16 spec review: the composer showed neither the story
        // so far (FR-5.4) nor the section. Open for a continuation; a rewrite
        // starts from the section's text, so there it is only a reference.
        data.request.preContext || (current && current.wordCount > 0) ? (
          <>
            {data.request.preContext ? (
              <details key="so-far" open={continues} className={cn(cardClass, 'group px-5 py-4')}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                  <span className={cardLabel}>The story so far</span>
                  <Icon
                    name="chevron-down"
                    className="size-4 text-ink-faint transition-transform group-open:rotate-180"
                  />
                </summary>
                <p className="manuscript mt-3 whitespace-pre-line text-ink-soft">
                  {data.request.preContext}
                </p>
              </details>
            ) : null}
            {current && current.wordCount > 0 ? (
              <details key="section" open={continues} className={cn(cardClass, 'group px-5 py-4')}>
                <summary className="flex cursor-pointer list-none items-center justify-between gap-3 [&::-webkit-details-marker]:hidden">
                  <span className={cardLabel}>
                    {continues ? 'What yours will follow' : 'The section as it stands'}
                  </span>
                  <Icon
                    name="chevron-down"
                    className="size-4 text-ink-faint transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="manuscript mt-3 text-ink-soft">
                  <Manuscript content={current.contentJson} flavour={flavour} />
                </div>
              </details>
            ) : null}
          </>
        ) : null
      }
    />
  )
}
