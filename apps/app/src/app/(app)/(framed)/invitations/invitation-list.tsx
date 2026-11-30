'use client'

import { Button } from '@storyboard/ui/components/button'
import { Chip } from '@storyboard/ui/components/chip'
import { EmptyState } from '@storyboard/ui/components/empty-state'
import { useMutation } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { UserAvatar } from '@/components/user-avatar'
import { nameOf } from '@/lib/people'
import { useTRPC } from '@/trpc/client'

type Invitation = {
  id: string
  invitedAt: Date
  invitedBy: {
    username: string | null
    displayName: string | null
    avatar: { updatedAt: Date } | null
  }
  storyboard: { title: string; logline: string | null; visibility: 'PUBLIC' | 'PRIVATE' }
}

/**
 * SRS 3.1 — the invitations waiting on this person, each as the Notifications
 * board draws one (phase 16, item C.14): who asked, to write what, what a
 * co-author is, and the two answers. Saying yes opens the story; saying no
 * says so here, since the invitation itself goes.
 */
export function InvitationList({ invitations }: { invitations: Invitation[] }) {
  const trpc = useTRPC()
  const router = useRouter()
  const [answered, setAnswered] = useState<string | null>(null)
  const accept = useMutation(
    trpc.coauthor.accept.mutationOptions({ onSuccess: ({ slug }) => router.push(`/s/${slug}`) }),
  )
  const decline = useMutation(
    trpc.coauthor.decline.mutationOptions({ onSuccess: () => router.refresh() }),
  )
  const busy = accept.isPending || decline.isPending

  return (
    <>
      {/* Always in the page, so what is put in it is read out. */}
      <div role="status">
        {answered ? (
          <p className="mt-[18px] rounded-card border border-rule bg-card px-5 py-4 text-[15px] text-ink shadow-card">
            {answered}
          </p>
        ) : null}
      </div>

      {invitations.length === 0 ? (
        <EmptyState className="mt-[18px]">No invitations waiting.</EmptyState>
      ) : (
        <ul className="mt-[18px] space-y-3.5">
          {invitations.map((invitation) => (
            <li
              key={invitation.id}
              className="flex flex-wrap items-start gap-3.5 rounded-card border border-rule bg-card p-5 shadow-card sm:p-[22px]"
            >
              <UserAvatar person={invitation.invitedBy} size="lg" />
              <div className="min-w-0 flex-[1_1_300px]">
                <p className="text-[17px] leading-snug font-bold text-ink">
                  {nameOf(invitation.invitedBy)} asked you to co-author &ldquo;
                  {invitation.storyboard.title}&rdquo;
                  {invitation.storyboard.visibility === 'PRIVATE' ? (
                    <Chip size="sm" className="ml-2 align-middle">
                      A private story
                    </Chip>
                  ) : null}
                </p>
                {invitation.storyboard.logline ? (
                  <p className="mt-1.5 font-manuscript text-[16px] leading-relaxed text-ink-soft">
                    {invitation.storyboard.logline}
                  </p>
                ) : null}
                {/* The Notifications board's words, held to the permission
                    matrix: a co-author writes and decides as the owner does;
                    inviting, who can read it, publishing and deleting stay the
                    owner's (lib/authz/matrix.ts). */}
                <p className="mt-1.5 max-w-measure text-[14px] leading-relaxed text-ink-soft">
                  A co-author writes any section and decides on suggestions, as the owner does, and
                  is credited as a co-author. {nameOf(invitation.invitedBy)} keeps who can read it,
                  publishing it and deleting it. You can leave whenever you like.
                </p>
                <div className="mt-3.5 flex flex-wrap gap-2.5">
                  <Button
                    variant="primary"
                    disabled={busy}
                    onClick={() => accept.mutate({ invitationId: invitation.id })}
                  >
                    Become a co-author
                  </Button>
                  <Button
                    variant="ghost"
                    disabled={busy}
                    onClick={() =>
                      decline.mutate(
                        { invitationId: invitation.id },
                        {
                          // `coauthor.decline` tells nobody, and this says so.
                          onSuccess: () =>
                            setAnswered(
                              `You said no to “${invitation.storyboard.title}”. Nobody is told.`,
                            ),
                        },
                      )
                    }
                  >
                    No, thank you
                  </Button>
                </div>
              </div>
            </li>
          ))}
        </ul>
      )}

      {accept.error || decline.error ? (
        <p role="alert" className="mt-3 text-[13px] text-vermilion-ink">
          {(accept.error ?? decline.error)?.message}
        </p>
      ) : null}
    </>
  )
}
