'use client'

import { Button } from '@storyboard/ui/components/button'
import { cardClass } from '@storyboard/ui/components/card'
import { Input } from '@storyboard/ui/components/input'
import { Label } from '@storyboard/ui/components/label'
import { cn } from '@storyboard/ui/cn'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { UserAvatar } from '@/components/user-avatar'
import { nameOf, type Person } from '@/lib/people'
import { formatInZone } from '@/lib/time-zone'
import { useTRPC } from '@/trpc/client'

type Coauthor = {
  id: string
  acceptedAt: Date | null
  invitedAt: Date
  user: {
    id: string
    username: string | null
    displayName: string | null
    avatar?: { updatedAt: Date } | null
  }
}

/**
 * SRS 3.1, 3.2 — who writes this story, drawn as the StoryTools board draws
 * it (phase 16): one card, the owner first, each co-author and invitation
 * with their picture, and the invitation form at its foot.
 */
export function CoauthorManager({
  storyboardId,
  slug,
  owner,
  viewerId,
  canInvite,
  max,
  coauthors,
  timeZone,
}: {
  storyboardId: string
  slug: string
  /** The story's owner, listed first. */
  owner: NonNullable<Person> & { id: string }
  viewerId: string
  canInvite: boolean
  max: number
  coauthors: Coauthor[]
  /** Item 1.18 — the reader's zone, so the server and the browser draw the same day. */
  timeZone: string
}) {
  const trpc = useTRPC()
  const router = useRouter()
  const [username, setUsername] = useState('')

  const invite = useMutation(
    trpc.coauthor.invite.mutationOptions({
      onSuccess: () => {
        setUsername('')
        router.refresh()
      },
    }),
  )
  const remove = useMutation(
    trpc.coauthor.remove.mutationOptions({
      // Leaving a private story leaves it unreadable to them: back to their
      // dashboard rather than to a page that is now a 404.
      onSuccess: ({ left }) => (left ? router.push('/') : router.refresh()),
    }),
  )

  const full = coauthors.length >= max

  return (
    <div className={cn(cardClass, 'mt-8 max-w-[720px] p-5 sm:p-[22px]')}>
      <ul aria-label="Who writes this story" className="divide-y divide-rule-soft">
        <li className="flex items-center gap-3 py-3 first:pt-0">
          <UserAvatar person={owner} size="md" className="size-10" />
          <span className="min-w-0 flex-1">
            <span className="block text-[15px] font-bold text-ink">
              {nameOf(owner)}
              {owner.id === viewerId ? (
                <span className="font-normal text-ink-faint"> (you)</span>
              ) : null}
            </span>
            <span className="mt-0.5 block text-[12.5px] text-ink-faint">
              {owner.username ? `@${owner.username} · ` : ''}owner
            </span>
          </span>
        </li>
        {coauthors.map((coauthor) => {
          const self = coauthor.user.id === viewerId
          return (
            <li key={coauthor.id} className="flex items-center gap-3 py-3">
              {coauthor.acceptedAt ? (
                <UserAvatar person={coauthor.user} size="md" className="size-10" />
              ) : (
                // The board's mark for an invitation not yet answered.
                <span
                  aria-hidden
                  className="flex size-10 shrink-0 items-center justify-center rounded-full bg-mist font-bold text-ink-soft"
                >
                  @
                </span>
              )}
              <span className="min-w-0 flex-1">
                <span className="block text-[15px] font-bold text-ink">
                  {nameOf(coauthor.user)}
                  {coauthor.user.username ? (
                    <span className="font-normal text-ink-faint"> @{coauthor.user.username}</span>
                  ) : null}
                </span>
                <span className="mt-0.5 block text-[12.5px] text-ink-faint">
                  {coauthor.acceptedAt
                    ? `Co-author since ${formatInZone(coauthor.acceptedAt, 'long', timeZone)}`
                    : 'Invited, and not yet answered'}
                </span>
              </span>
              {self ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate({ invitationId: coauthor.id })}
                >
                  Leave this story
                </Button>
              ) : canInvite ? (
                <Button
                  size="sm"
                  variant="ghost"
                  disabled={remove.isPending}
                  onClick={() => remove.mutate({ invitationId: coauthor.id })}
                >
                  {coauthor.acceptedAt ? 'Remove' : 'Take the invitation back'}
                </Button>
              ) : null}
            </li>
          )
        })}
      </ul>
      {coauthors.length === 0 ? (
        <p className="border-t border-rule-soft pt-3 text-[14px] text-ink-soft">
          Nobody else writes this story yet.
        </p>
      ) : null}

      {canInvite ? (
        <form
          className="mt-5 space-y-2 border-t border-rule-soft pt-5"
          onSubmit={(event) => {
            event.preventDefault()
            if (username.trim()) invite.mutate({ storyboardId, username })
          }}
        >
          <Label htmlFor="coauthor-username">Invite a co-author by their username</Label>
          <div className="flex gap-2">
            <Input
              id="coauthor-username"
              value={username}
              placeholder="@username"
              autoComplete="off"
              disabled={full}
              onChange={(event) => setUsername(event.target.value)}
            />
            <Button type="submit" variant="primary" disabled={full || invite.isPending}>
              {invite.isPending ? 'Inviting' : 'Invite'}
            </Button>
          </div>
          <p className="text-[12.5px] leading-relaxed text-ink-faint">
            {full
              ? `This story has ${String(max)} co-authors or invitations, which is the most it can have.`
              : 'They are told, and become a co-author when they say yes. Their name goes on the story as a co-author.'}
          </p>
        </form>
      ) : null}

      {invite.error || remove.error ? (
        <p role="alert" className="mt-3 text-[13px] text-vermilion-ink">
          {(invite.error ?? remove.error)?.message}
        </p>
      ) : null}

      <p className="mt-5 text-[13.5px]">
        <a href={`/s/${slug}`} className="text-cobalt hover:underline">
          Back to the story
        </a>
      </p>
    </div>
  )
}
