'use client'

import type { ComparisonResult } from '@storyboard/compare'
import { Button } from '@storyboard/ui/components/button'
import { cardClass } from '@storyboard/ui/components/card'
import { Notice } from '@storyboard/ui/components/notice'
import { cn } from '@storyboard/ui/cn'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { ComparisonView } from '@/components/comparison-view'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { Icon } from '@/components/icons'
import Link from '@/components/link'
import { PASS_CHIPS } from '@/lib/schemas/help'
import { useTRPC } from '@/trpc/client'

type Chip = (typeof PASS_CHIPS)[number]['value']

/**
 * The comparison, and the decision beside it (FR-6.6, FR-6.10), drawn as the
 * Review board (phase 16, item C.9): "Your decision" in a card of its own,
 * and, once decided, what that did.
 *
 * Accepting is one button with a consequence in its name. Passing needs no
 * written reason and offers a fixed set of chips in one click — there is no
 * free-text field anywhere here, deliberately.
 */
export function DecisionPanel({
  suggestionId,
  state,
  comparison,
  contributorName,
  canDecide,
  continues,
  headRevisionId,
  backHref,
  storyHref,
  place,
  credit,
  inMainDraft,
  requestOpen,
  passReason,
}: {
  suggestionId: string
  /** The section's text as the comparison shows it (FR-6.6). */
  headRevisionId: string | null
  state: 'DRAFT' | 'SUBMITTED' | 'ACCEPTED' | 'PASSED' | 'STALE' | 'WITHDRAWN'
  comparison: ComparisonResult
  contributorName: string
  canDecide: boolean
  /** A "what comes next" request: accepting adds after the text (decision 0038). */
  continues: boolean
  backHref: string
  /** Where the passage is read, for "See it in the story" once it is in it. */
  storyHref: string
  /** Where the passage stands in the main draft; none once it has left it. */
  place: { chapterNumber: number; sectionNumber: number } | null
  /** What accepting it did for its writer (`suggestion.get`). */
  credit: 'credited' | 'erased' | 'none'
  /** Accepted, and its words still in the main draft (FR-8.5; `suggestion.get`). */
  inMainDraft: boolean
  /** Whether the request still takes suggestions, for what a pass leaves. */
  requestOpen: boolean
  /** The reason the author picked when passing, in words; none if none. */
  passReason: string | null
}) {
  const trpc = useTRPC()
  const router = useRouter()

  const [passing, setPassing] = useState(false)
  const [chip, setChip] = useState<Chip | null>(null)
  const [conflict, setConflict] = useState(false)

  const accept = useMutation(
    trpc.suggestion.accept.mutationOptions({
      onSuccess: () => {
        router.push(backHref)
        router.refresh()
      },
      onError: (error) => {
        // FR-6.6 — show the section as it is now, so a second Accept is a
        // decision about what the author has actually seen.
        if (error.data?.code === 'CONFLICT') {
          setConflict(true)
          router.refresh()
        }
      },
    }),
  )
  const pass = useMutation(
    trpc.suggestion.pass.mutationOptions({
      onSuccess: () => {
        router.push(backHref)
        router.refresh()
      },
    }),
  )

  const undecided = state === 'SUBMITTED' || state === 'STALE'
  const deciding = canDecide && undecided
  const passedForAuthor = state === 'PASSED' && canDecide
  const aside = deciding || state === 'ACCEPTED' || passedForAuthor

  return (
    <div className={cn('mt-6 grid gap-6', aside && 'lg:grid-cols-[minmax(0,1fr)_320px]')}>
      <div className="min-w-0">
        {/* The comparison's column heads are h3s: under the page's h1 they
            skipped a level (2026-12-05 audit, axe `heading-order`). */}
        <h2 className="sr-only">The comparison</h2>
        <ComparisonView
          result={comparison}
          leftLabel="The current text"
          rightLabel={`${contributorName}'s version`}
        />
      </div>

      {deciding ? (
        <aside aria-label="Your decision" className="self-start lg:sticky lg:top-24">
          <div className={cn(cardClass, 'p-[22px] shadow-lift')}>
            <h2 className="text-[16px] font-bold text-ink">Your decision</h2>
            {conflict ? (
              // FR-6.6 — someone else changed the section while this page was open.
              <Notice tone="warning" className="mt-3">
                This section changed a moment ago. The comparison now shows it as it is. Look again,
                and accept if you still want this.
              </Notice>
            ) : null}
            <p className="mt-2 text-[14px] leading-relaxed text-ink-soft">
              {continues
                ? `Accepting adds this after the end of the section and credits ${contributorName} permanently. What you wrote before it stays as it is.`
                : `Accepting writes this into your draft and credits ${contributorName} permanently. Your earlier version stays in the history.`}
            </p>
            <Button
              variant="leaf"
              className="mt-[18px] w-full"
              busy={accept.isPending}
              onClick={() => accept.mutate({ suggestionId, acknowledgedHeadId: headRevisionId })}
            >
              <Icon name="check" className="size-[18px]" />
              Accept into the main draft
            </Button>
            <Button variant="ghost" className="mt-2 w-full" onClick={() => setPassing(true)}>
              Go a different way
            </Button>
            <p className="mt-3.5 text-[12.5px] leading-relaxed text-ink-faint">
              If you go a different way, {contributorName} is told, with the reason you pick, or
              none.
            </p>
            {accept.isError && !conflict ? (
              <p role="alert" className="mt-3 text-[13px] text-vermilion-ink">
                {accept.error.message}
              </p>
            ) : null}
            {pass.isError ? (
              <p role="alert" className="mt-3 text-[13px] text-vermilion-ink">
                {pass.error.message}
              </p>
            ) : null}
          </div>

          {/* Item 5.6 (FR-6.10) — passing asks first: the four optional chips,
              each one click, and a button that names what it does. */}
          <ConfirmDialog
            open={passing}
            title="Go a different way?"
            confirmLabel="Pass on it"
            busy={pass.isPending}
            error={pass.error}
            onCancel={() => setPassing(false)}
            onConfirm={() => pass.mutate({ suggestionId, reason: chip ?? undefined })}
          >
            <p>
              {contributorName} will be told you went a different way. Their version stays on their
              profile and at this address.
            </p>
            <p className="text-ink">
              You do not owe anyone a reason. If you want to give one, pick the nearest.
            </p>
            <div className="grid gap-2 pt-1">
              {PASS_CHIPS.map((option) => (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={chip === option.value}
                  onClick={() => setChip(chip === option.value ? null : option.value)}
                  className={cn(
                    'min-h-11 rounded-[12px] border px-4 text-left text-[14px] font-semibold transition-colors',
                    chip === option.value
                      ? 'border-cobalt bg-cobalt-wash text-cobalt-ink'
                      : 'border-rule-strong bg-card text-ink-soft hover:border-ink-faint/50 hover:text-ink',
                  )}
                >
                  {option.label}
                </button>
              ))}
            </div>
          </ConfirmDialog>
        </aside>
      ) : state === 'ACCEPTED' ? (
        <aside aria-label="Accepted" className="self-start">
          <div className={cn(cardClass, 'border-leaf-edge bg-leaf-tint p-6')}>
            <span className="inline-flex size-12 items-center justify-center rounded-full bg-leaf text-white">
              <Icon name="check" className="size-6" />
            </span>
            <h2 className="mt-3.5 font-display text-[24px] leading-tight font-semibold text-leaf-ink">
              {inMainDraft ? 'In the main draft' : 'Accepted'}
            </h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-leaf-ink">
              {/* FR-8.5 — taken out since, by a restore or with its section:
                  said as it is, the credit kept (2026-12-05 audit). */}
              {!inMainDraft
                ? `This was accepted into the main draft and has since been taken out of it: the section was put back to an earlier text, or is no longer in the story.${
                    credit === 'credited'
                      ? ` ${contributorName} keeps the credit for it.`
                      : credit === 'erased'
                        ? ' Its writer has since taken their name off it.'
                        : ''
                  }`
                : credit === 'credited'
                  ? `${contributorName} is credited${
                      place
                        ? ` for chapter ${String(place.chapterNumber)}, section ${String(place.sectionNumber)}`
                        : ''
                    }, in the story, on their profile and in every export. They have been told.`
                  : credit === 'erased'
                    ? 'This was accepted into the main draft. Its writer has since taken their name off it; the words stay in the story.'
                    : `This was accepted into the main draft. ${contributorName} is one of the story’s authors, so it earns no credit: the story is theirs already.`}
            </p>
            <Button asChild variant="secondary" className="mt-4 w-full">
              <Link href={storyHref}>
                {inMainDraft ? 'See it in the story' : 'Read the story as it is'}
              </Link>
            </Button>
            <Button asChild variant="ghost" className="mt-1.5 w-full">
              <Link href={backHref}>Back to the request</Link>
            </Button>
          </div>
        </aside>
      ) : passedForAuthor ? (
        <aside aria-label="Passed" className="self-start">
          <div className={cn(cardClass, 'p-6')}>
            <h2 className="font-display text-[24px] leading-tight font-semibold text-ink">
              Passed, kindly
            </h2>
            <p className="mt-2 text-[14.5px] leading-relaxed text-ink-soft">
              {contributorName} has been told{passReason ? `: “${passReason}”` : ''}.
              {requestOpen ? ' The request stays open for others.' : ''}
            </p>
            <Button asChild variant="secondary" className="mt-4 w-full">
              <Link href={backHref}>Back to the request</Link>
            </Button>
          </div>
        </aside>
      ) : null}
    </div>
  )
}
