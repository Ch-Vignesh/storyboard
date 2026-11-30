'use client'

import { Button } from '@storyboard/ui/components/button'
import { Card } from '@storyboard/ui/components/card'
import { Chip } from '@storyboard/ui/components/chip'
import { useSuspenseQuery } from '@tanstack/react-query'
import type { inferRouterOutputs } from '@trpc/server'

import { InitialsAvatar } from '@/components/initials-avatar'
import Link from '@/components/link'
import { nameOf, type Person } from '@/lib/people'
import { formatInZone } from '@/lib/time-zone'
import type { AppRouter } from '@/server/trpc/routers/_app'
import { useTRPC } from '@/trpc/client'

type Invitation = inferRouterOutputs<AppRouter>['coauthor']['invitations'][number]

/**
 * FR-11.1 with the prototype (phase 14, item 6.14), drawn as the Home board's
 * first card (phase 16, item C.4): what needs the author's hand. Suggestions
 * waiting for a decision, the one that has waited longest first, each with
 * Compare; "help me think" requests with ideas and none yet marked as the one
 * that helped; invitations to co-author (SRS 3.1). Hidden when there is
 * nothing, so a reader who writes nothing never meets an empty heading.
 */
export function NeedsYouRegion({
  invitations,
  timeZone,
}: {
  invitations: Invitation[]
  timeZone: string
}) {
  const trpc = useTRPC()
  const { data } = useSuspenseQuery(trpc.request.needsYou.queryOptions())
  const count = data.suggestions.length + data.requests.length + invitations.length
  if (count === 0) return null

  const chapterOf = (section: { chapter: { order: number } }) =>
    `chapter ${String(section.chapter.order + 1)}`

  return (
    <Card asChild className="p-2">
      <section aria-labelledby="needs-you">
        <div className="flex items-center justify-between gap-4 px-4 pt-3.5 pb-1.5">
          <h2 id="needs-you" className="text-[18px] font-bold text-ink">
            Needs you
          </h2>
          <Chip tone="marigold">{count === 1 ? '1 thing' : `${String(count)} things`}</Chip>
        </div>
        <ul className="list-none p-0">
          {data.suggestions.map((suggestion) => (
            <Row
              key={`s-${suggestion.id}`}
              person={suggestion.contributor}
              title={
                <>
                  {nameOf(suggestion.contributor)} sent a suggestion for &ldquo;
                  {suggestion.request.title}&rdquo;
                </>
              }
              meta={`${suggestion.request.storyboard.title} · ${chapterOf(suggestion.request.section)} · ${String(suggestion.wordCount)} words${suggestion.submittedAt ? ` · ${formatInZone(suggestion.submittedAt, 'dayMonth', timeZone)}` : ''}`}
              href={`/s/${suggestion.request.storyboard.slug}/help/${suggestion.request.publicId}/s/${suggestion.publicId}`}
              action="Compare"
            />
          ))}
          {data.requests.map((request) => (
            <Row
              key={`r-${request.id}`}
              person={null}
              title={
                <>
                  &ldquo;{request.title}&rdquo; has{' '}
                  {request.ideas === 1 ? 'an idea' : `${String(request.ideas)} ideas`} waiting on
                  your word
                </>
              }
              meta={`${request.storyboard.title} · ${chapterOf(request.section)} · opened ${formatInZone(request.createdAt, 'dayMonth', timeZone)}`}
              href={`/s/${request.storyboard.slug}/help/${request.publicId}`}
              action="Read them"
            />
          ))}
          {invitations.map((invitation) => (
            <Row
              key={`i-${invitation.id}`}
              person={invitation.invitedBy}
              title={
                <>
                  {nameOf(invitation.invitedBy)} asked you to co-author &ldquo;
                  {invitation.storyboard.title}&rdquo;
                </>
              }
              meta={`Invitation · ${formatInZone(invitation.invitedAt, 'dayMonth', timeZone)}`}
              href="/invitations"
              action="Answer"
            />
          ))}
        </ul>
      </section>
    </Card>
  )
}

function Row({
  person,
  title,
  meta,
  href,
  action,
}: {
  person: Person
  title: React.ReactNode
  meta: string
  href: string
  action: string
}) {
  return (
    <li className="relative flex items-center gap-3.5 rounded-xl px-4 py-3.5 hover:bg-well">
      {/* The Home board: the whole row leads there. This copy of the link is
          for the pointer only; the button below is the one a keyboard and a
          screen reader reach. */}
      <Link href={href} aria-hidden tabIndex={-1} className="absolute inset-0 rounded-xl" />
      {person ? (
        <InitialsAvatar person={person} size="md" className="size-10" />
      ) : (
        <span
          aria-hidden
          className="flex size-10 shrink-0 items-center justify-center rounded-full bg-marigold-wash font-bold text-marigold-ink"
        >
          ?
        </span>
      )}
      <span className="min-w-0 flex-1">
        <span className="block text-[15px] leading-snug font-semibold text-ink">{title}</span>
        <span className="mt-0.5 block text-[13px] text-ink-faint">{meta}</span>
      </span>
      <Button asChild variant="secondary" size="sm" className="z-10 shrink-0">
        <Link href={href}>{action}</Link>
      </Button>
    </li>
  )
}
