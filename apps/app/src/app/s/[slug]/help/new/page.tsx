import { TRPCError } from '@trpc/server'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { cardClass } from '@storyboard/ui/components/card'
import { cn } from '@storyboard/ui/cn'

import { FocusHeader } from '@/components/shell/focus-header'
import { REQUEST_OPEN_DAYS } from '@/lib/schemas/constants'
import { caller } from '@/trpc/server'

import { OpenRequestForm } from './open-request-form'

type Params = {
  params: Promise<{ slug: string }>
  searchParams: Promise<{ section?: string }>
}

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Ask for help' }

/**
 * Screen 7 — the kind picker first, then a form that changes per kind
 * (FR-5.2), drawn as the AskForHelp board (phase 16, item C.12): a focused
 * page with the way back to the story, the three kinds as cards, and the form
 * in a card.
 */
export default async function NewRequestPage({ params, searchParams }: Params) {
  const { slug } = await params
  const { section: sectionId } = await searchParams

  let data
  try {
    data = await caller.storyboard.get({ slug })
  } catch (error) {
    if (error instanceof TRPCError && error.code === 'NOT_FOUND') notFound()
    throw error
  }
  if (!data.permissions.canOpenRequest) notFound()

  const sections = data.chapters.flatMap((chapter) =>
    chapter.sections.map((section) => ({
      id: section.id,
      lineageId: section.lineageId,
      wordCount: section.wordCount,
      label: `${String(chapter.order + 1)}.${String(section.order + 1)} ${
        section.title ?? chapter.title
      }`,
    })),
  )

  // A private story is read by its authors alone, so its requests are too:
  // nobody else will see this one, and it is not on Browse.
  const open = data.storyboard.visibility === 'PUBLIC'

  return (
    <>
      <FocusHeader
        back={{ href: `/s/${slug}`, label: 'Back to the story' }}
        place={data.storyboard.title}
        width="max-w-[1100px]"
      />
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1100px] px-4 pt-8 pb-16 outline-none sm:px-6"
      >
        <p className="text-[12px] font-bold tracking-[0.14em] text-marigold-ink uppercase">
          Ask for help
        </p>
        <h1 className="mt-2 font-display text-[clamp(2rem,4vw,2.5rem)] leading-tight font-semibold tracking-[-0.015em] text-ink">
          Mark a spot you are stuck on
        </h1>
        <p className="mt-2 max-w-measure text-[16px] leading-relaxed text-ink-soft">
          {open
            ? 'Other writers will see this and can offer help.'
            : 'While the story is private, only you and your co-authors will see this.'}{' '}
          Be specific about what is wrong — a vague ask gets vague answers.
        </p>

        <OpenRequestForm
          slug={slug}
          sections={sections}
          initialSectionId={sectionId}
          aside={<WhatHappensNext open={open} />}
        />
      </main>
    </>
  )
}

/**
 * The AskForHelp board's side cards, said only as far as they are true: where
 * the request shows depends on who can read the story; the author hears of
 * every answer (`SUGGESTION_RECEIVED`, `IDEA_RECEIVED`); nothing reaches the
 * text but what they accept; and one still open after `REQUEST_OPEN_DAYS`
 * closes by itself and says so (decision 0050). An author's own story is never
 * a seeded one, so the last always holds here.
 */
function WhatHappensNext({ open }: { open: boolean }) {
  return (
    <>
      <section aria-labelledby="next-heading" className="rounded-card bg-ink p-5 text-white">
        <h2
          id="next-heading"
          className="text-[12px] font-bold tracking-[0.14em] text-marigold uppercase"
        >
          What happens next
        </h2>
        <ol className="mt-3 grid list-decimal gap-2.5 pl-5 text-[14px] leading-relaxed text-frame-soft marker:font-bold marker:text-marigold">
          <li>
            {open
              ? 'It appears in the margin of your story and on Browse.'
              : 'It appears in the margin of your story, for its authors.'}
          </li>
          <li>You are told each time someone answers.</li>
          <li>Nothing in your text changes unless you accept it. You can close it at any time.</li>
          <li>
            Still open after {REQUEST_OPEN_DAYS} days, it closes by itself and you are told. You can
            open it again.
          </li>
        </ol>
      </section>
      <section aria-labelledby="specific-heading" className={cn(cardClass, 'p-5')}>
        <h2 id="specific-heading" className="text-[15px] font-bold text-ink">
          Good asks are specific
        </h2>
        <p className="mt-1.5 text-[14px] leading-relaxed text-ink-soft">
          &ldquo;The confession lands too early&rdquo; helps more than &ldquo;this chapter is
          boring&rdquo;. Say what must stay, and what you have already tried.
        </p>
      </section>
    </>
  )
}
