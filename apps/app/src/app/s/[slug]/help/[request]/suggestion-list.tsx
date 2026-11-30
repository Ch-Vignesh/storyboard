'use client'

import { Button } from '@storyboard/ui/components/button'
import { cardClass } from '@storyboard/ui/components/card'
import { Chip } from '@storyboard/ui/components/chip'
import { EmptyState } from '@storyboard/ui/components/empty-state'
import { cn } from '@storyboard/ui/cn'
import { useMutation } from '@tanstack/react-query'
import Link from '@/components/link'
import { UserAvatar } from '@/components/user-avatar'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { PASS_CHIPS, suggestionStateLabel } from '@/lib/schemas/help'
import { formatInZone } from '@/lib/time-zone'
import { suggestionTone } from '@/lib/tones'
import { useTRPC } from '@/trpc/client'

type Suggestion = {
  id: string
  publicId: string
  state: 'DRAFT' | 'SUBMITTED' | 'ACCEPTED' | 'PASSED' | 'STALE' | 'WITHDRAWN'
  note: string | null
  wordCount: number
  passReason: string | null
  submittedAt: Date | null
  /** Item 6.7 — changeable by its writer until an author opens it. */
  openedAt: Date | null
  editedAt: Date | null
  contributor: {
    id: string
    username: string | null
    displayName: string | null
    avatar?: { updatedAt: Date | string } | null
  }
}

/**
 * What has come back, and what the author can do about it (FR-6.4, FR-6.11),
 * as the Request board's cards (phase 16, item C.7).
 */
export function SuggestionList({
  slug,
  requestId,
  requestPublicId,
  suggestions,
  requestState,
  canDecide,
  viewerId,
  timeZone,
}: {
  slug: string
  requestId: string
  requestPublicId: string
  suggestions: Suggestion[]
  requestState: string
  canDecide: boolean
  viewerId: string | null
  /** D-12 — "edited" says when, in the reader's zone (item 1.18). */
  timeZone: string
}) {
  // FR-5.10 — closed without accepting: nothing here can be decided, sent,
  // updated or taken back until the author opens it again.
  const closed = requestState === 'CLOSED'
  const trpc = useTRPC()
  const router = useRouter()
  const refresh = () => router.refresh()

  // Item 5.6 (FR-6.5) — withdrawing asks first; afterwards a new draft can
  // start from the withdrawn words.
  const [confirmWithdraw, setConfirmWithdraw] = useState<string | null>(null)
  const [withdrawn, setWithdrawn] = useState<string | null>(null)
  const withdraw = useMutation(
    trpc.suggestion.withdraw.mutationOptions({
      onSuccess: (_result, variables) => {
        setWithdrawn(variables.suggestionId)
        setConfirmWithdraw(null)
        refresh()
      },
    }),
  )
  const startDraft = useMutation(
    trpc.suggestion.startDraft.mutationOptions({
      onSuccess: () => router.push(`/s/${slug}/help/${requestPublicId}/write`),
    }),
  )
  const rebase = useMutation(
    trpc.suggestion.rebase.mutationOptions({
      onSuccess: () => router.push(`/s/${slug}/help/${requestPublicId}/write`),
    }),
  )

  const live = suggestions.filter((suggestion) => suggestion.state !== 'WITHDRAWN')

  return (
    <section className="mt-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 className="text-[20px] font-bold text-ink">Suggestions ({live.length})</h2>
        <p className="text-[13px] text-ink-faint">
          Accepting one puts it into the main draft, with credit
        </p>
      </div>

      {live.length === 0 ? (
        <EmptyState className="mt-3.5">
          Nothing yet. That is a normal state, not a failure.
        </EmptyState>
      ) : (
        <ul className="mt-3.5 grid gap-3">
          {live.map((suggestion) => {
            const mine = suggestion.contributor.id === viewerId
            const name =
              suggestion.contributor.displayName ?? suggestion.contributor.username ?? 'someone'

            return (
              <li
                key={suggestion.id}
                className={cn(cardClass, 'flex gap-3.5 px-4 py-4 sm:px-[18px]')}
              >
                <UserAvatar person={suggestion.contributor} size="md" />
                <div className="flex min-w-0 flex-1 flex-wrap items-start justify-between gap-x-4 gap-y-3">
                  <div className="min-w-0">
                    <p className="flex flex-wrap items-center gap-x-2 gap-y-1 text-[13px] text-ink-faint">
                      <b className="text-[15px] font-bold text-ink">{mine ? 'You' : name}</b>
                      <span>
                        {suggestion.wordCount} words
                        {suggestion.submittedAt
                          ? ` · sent ${formatInZone(suggestion.submittedAt, 'dayMonthShort', timeZone)}`
                          : ''}
                        {/* D-12 (item 6.7) — changed after it was sent. */}
                        {suggestion.editedAt
                          ? ` · edited ${formatInZone(suggestion.editedAt, 'shortTime', timeZone)}`
                          : ''}
                      </span>
                      <Chip tone={suggestionTone(suggestion.state, requestState)} size="sm">
                        {suggestionStateLabel(suggestion.state, requestState)}
                      </Chip>
                    </p>
                    {suggestion.note ? (
                      // FR-6.2 — the note goes above the prose, not below it.
                      <p className="mt-1.5 max-w-measure text-[14.5px] leading-relaxed text-ink-soft">
                        {suggestion.note}
                      </p>
                    ) : null}
                    {suggestion.state === 'PASSED' && suggestion.passReason ? (
                      <p className="mt-1.5 text-[12.5px] text-ink-faint">
                        {PASS_CHIPS.find((chip) => chip.value === suggestion.passReason)?.label}
                      </p>
                    ) : null}
                  </div>

                  {/* Free to shrink, so a phone wraps the buttons rather than
                      the page (phase 16, item D.5). */}
                  <div className="flex min-w-0 flex-wrap items-center gap-2">
                    {suggestion.state === 'DRAFT' && mine && !closed ? (
                      <Button asChild size="sm" variant="primary">
                        <Link href={`/s/${slug}/help/${requestPublicId}/write`}>
                          Finish your draft
                        </Link>
                      </Button>
                    ) : (
                      <Button asChild size="sm" variant={canDecide ? 'primary' : 'secondary'}>
                        <Link href={`/s/${slug}/help/${requestPublicId}/s/${suggestion.publicId}`}>
                          {canDecide && suggestion.state === 'SUBMITTED' && !closed
                            ? 'Read and decide'
                            : 'Read it'}
                        </Link>
                      </Button>
                    )}

                    {/* FR-6.7 — a stale suggestion can be updated and sent again
                        without costing another quota slot. */}
                    {mine && suggestion.state === 'STALE' && !closed ? (
                      <Button
                        size="sm"
                        disabled={rebase.isPending}
                        onClick={() => rebase.mutate({ suggestionId: suggestion.id })}
                      >
                        Update it against the new text
                      </Button>
                    ) : null}

                    {/* Item 6.7 (D-12) — until an author opens it, its writer may change it. */}
                    {mine && suggestion.state === 'SUBMITTED' && !suggestion.openedAt && !closed ? (
                      <Button asChild size="sm" variant="ghost">
                        <Link
                          href={`/s/${slug}/help/${requestPublicId}/write?change=${suggestion.publicId}`}
                        >
                          Change it
                        </Link>
                      </Button>
                    ) : null}
                    {mine && suggestion.state === 'SUBMITTED' && !closed ? (
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={withdraw.isPending}
                        onClick={() => setConfirmWithdraw(suggestion.id)}
                      >
                        Withdraw
                      </Button>
                    ) : null}
                  </div>
                </div>
              </li>
            )
          })}
        </ul>
      )}

      {withdrawn ? (
        <p role="status" className="mt-4 text-[13.5px] text-ink-soft">
          Withdrawn. The author no longer sees it.{' '}
          <button
            type="button"
            className="text-cobalt hover:underline disabled:text-ink-faint"
            disabled={startDraft.isPending}
            onClick={() => startDraft.mutate({ requestId, from: withdrawn })}
          >
            Start a new draft from it
          </button>
        </p>
      ) : null}

      <ConfirmDialog
        open={confirmWithdraw !== null}
        title="Withdraw this suggestion?"
        confirmLabel="Withdraw it"
        busy={withdraw.isPending}
        error={withdraw.error}
        onCancel={() => setConfirmWithdraw(null)}
        onConfirm={() => {
          if (confirmWithdraw) withdraw.mutate({ suggestionId: confirmWithdraw })
        }}
      >
        <p>It frees a slot on this request, and the author no longer sees it.</p>
        <p>You can start a new draft from it afterwards, with its words already in place.</p>
        {(() => {
          // Item 6.7 — while the author has not opened it, changing it is the
          // smaller step, and is offered here too.
          const confirming = suggestions.find((entry) => entry.id === confirmWithdraw)
          return confirming && !confirming.openedAt ? (
            <p>
              Or{' '}
              <Link
                href={`/s/${slug}/help/${requestPublicId}/write?change=${confirming.publicId}`}
                className="text-cobalt hover:underline"
              >
                change it instead
              </Link>
              : the author has not opened it yet.
            </p>
          ) : null
        })()}
      </ConfirmDialog>

      {withdraw.isError || rebase.isError || startDraft.isError ? (
        <p role="alert" className="mt-3 text-[13px] text-vermilion-ink">
          {(withdraw.error ?? rebase.error ?? startDraft.error)?.message}
        </p>
      ) : null}
    </section>
  )
}
