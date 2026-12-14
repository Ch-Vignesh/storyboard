'use client'

import { Button } from '@storyboard/ui/components/button'

import { DownloadData } from '@/components/download-data'
import { Input } from '@storyboard/ui/components/input'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { ACCOUNT_DELETION_GRACE_DAYS } from '@/lib/schemas/constants'
import { formatInZone } from '@/lib/time-zone'
import { useTRPC } from '@/trpc/client'

import { LeavingCard } from './settings-card'

/**
 * Deleting an account (OD-3's second half, decision 0024).
 *
 * Two things this screen has to do that a confirmation dialog usually does not.
 *
 * It has to say what *stays*, before anybody presses anything. "Delete" implies
 * the writing goes, and here it does not: storyboards, revisions and credits
 * survive, re-attributed to "a former member", because they are not only this
 * person's — somebody else's accepted suggestion is in them and somebody else's
 * credit is on them. Somebody who would not have deleted had they known that
 * must find it out here rather than afterwards.
 *
 * And it has to be hard enough to be deliberate without being theatre. Typing
 * the username is the usual answer and it is a good one: it cannot be done by
 * a mis-click, a stray keyboard shortcut, or a page that reloaded under
 * somebody's finger, and it takes about four seconds when you mean it.
 */
export function DeleteAccount({
  username,
  deletionRequestedAt,
  timeZone,
}: {
  username: string | null
  deletionRequestedAt: Date | null
  /** Item 1.18 — the reader's zone, so the server and the browser draw the same day. */
  timeZone: string
}) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const [open, setOpen] = useState(false)
  const [typed, setTyped] = useState('')

  const router = useRouter()
  const refetch = async () => {
    await queryClient.invalidateQueries({ queryKey: trpc.settings.get.queryKey() })
    // The banner at the top of every page says a deletion is under way, drawn
    // on the server by the frame: it stayed away after asking, and stayed up
    // after stopping, until a reload (2026-12-05 audit).
    router.refresh()
  }

  const request = useMutation(
    trpc.settings.requestDeletion.mutationOptions({
      onSuccess: async () => {
        setOpen(false)
        setTyped('')
        await refetch()
      },
    }),
  )
  const cancel = useMutation(trpc.settings.cancelDeletion.mutationOptions({ onSuccess: refetch }))

  if (deletionRequestedAt) {
    const finishesAt = new Date(
      deletionRequestedAt.getTime() + ACCOUNT_DELETION_GRACE_DAYS * 24 * 60 * 60 * 1000,
    )
    return (
      <LeavingCard title="This account is being deleted" tone="warning">
        <div className="mt-3 rounded-[14px] border border-marigold-edge bg-marigold-tint p-4">
          <p className="max-w-measure text-[14px] leading-relaxed text-ink">
            It will be erased on{' '}
            <strong className="font-medium">{formatInZone(finishesAt, 'long', timeZone)}</strong>.
            Until then you can read, and you cannot write. Your profile is already hidden.
          </p>
          <p className="mt-2 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
            If you did not do this, somebody else is in your account. Stop the deletion and change
            your password.
          </p>
          {/* Item 3.14 — the copy stays on offer through the grace period, as the
              download itself does; it was offered only before asking (2026-10-26). */}
          <p className="mt-2 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
            Want a copy of everything before then? <DownloadData />
          </p>
          <Button
            variant="primary"
            className="mt-4"
            disabled={cancel.isPending}
            onClick={() => {
              cancel.mutate()
            }}
          >
            {cancel.isPending ? 'Stopping' : 'Stop the deletion'}
          </Button>
        </div>
      </LeavingCard>
    )
  }

  return (
    <LeavingCard title="Delete this account" tone="danger">
      {!open ? (
        <>
          <p className="mt-1 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
            Your name and everything that identifies you is erased after{' '}
            {ACCOUNT_DELETION_GRACE_DAYS} days. The writing stays.
          </p>
          {/* Item 3.14 — a copy of everything, offered before the button. */}
          <p className="mt-3 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
            Want a copy of everything first? <DownloadData /> It is one zip: your profile, your
            stories as Markdown, and your own suggestions, ideas and credits.
          </p>
          <Button
            variant="danger"
            className="mt-4"
            onClick={() => {
              setOpen(true)
            }}
          >
            Delete my account
          </Button>
        </>
      ) : (
        <div className="mt-3 rounded-[14px] border border-vermilion-edge bg-card p-4 sm:p-5">
          <p className="max-w-measure text-[14px] leading-relaxed text-ink">
            Deleting your account erases you, not your writing. This is the part worth reading
            before you decide.
          </p>

          <dl className="mt-4 grid grid-cols-[auto_1fr] gap-x-5 gap-y-2 text-[13.5px] leading-relaxed">
            <dt className="text-vermilion-ink">Erased</dt>
            <dd className="text-ink-soft">
              Your name, username, email, profile picture, biography and password. Your
              notifications, your reading settings, and any manuscript you uploaded but never turned
              into a story.
            </dd>
            <dt className="text-leaf-ink">Kept</dt>
            <dd className="text-ink-soft">
              Every story you own, every revision you wrote and every credit you hold — shown as{' '}
              <span className="italic">a former member</span>. Other people have contributed to your
              work and been credited on it, and that is theirs as much as yours.
            </dd>
          </dl>

          <p className="mt-4 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
            If what you want is a manuscript gone rather than an account, this will not do it.
            Delete the story first — it goes for good after thirty days — and then come back here.
            They are different things and only one of them is what this button is for.
          </p>

          <p className="mt-3 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
            Nothing happens for {ACCOUNT_DELETION_GRACE_DAYS} days. You can sign in and stop it
            until then; afterwards there is no way back, because there will be nothing to sign in
            with.
          </p>

          <div className="mt-5 max-w-sm">
            <label htmlFor="confirm-username" className="text-[13.5px] text-ink">
              Type <strong className="font-medium">{username ?? 'your username'}</strong> to confirm
            </label>
            <Input
              id="confirm-username"
              value={typed}
              autoComplete="off"
              className="mt-1.5"
              onChange={(event) => {
                setTyped(event.target.value)
              }}
            />
          </div>

          {request.error ? (
            <p role="alert" className="mt-3 text-[13px] text-vermilion-ink">
              {request.error.message}
            </p>
          ) : null}

          <p className="mt-4 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
            Before you do: <DownloadData /> — the copy is yours to keep, whatever happens next.
          </p>

          <div className="mt-4 flex flex-wrap items-center gap-3">
            <Button
              variant="danger"
              disabled={typed !== username || request.isPending}
              onClick={() => {
                // The server checks it again (phase 14, item 1.5).
                request.mutate({ confirm: typed })
              }}
            >
              {request.isPending ? 'Starting' : 'Delete my account'}
            </Button>
            <Button
              variant="ghost"
              onClick={() => {
                setOpen(false)
                setTyped('')
              }}
            >
              Keep my account
            </Button>
          </div>
        </div>
      )}
    </LeavingCard>
  )
}
