'use client'

import { Button } from '@storyboard/ui/components/button'
import { useInfiniteQuery } from '@tanstack/react-query'

import { MEMBER_LIST_PAGE } from '@/lib/schemas/constants'
import { useTRPC } from '@/trpc/client'

function day(date: Date): string {
  return date.toLocaleDateString('en-GB', { day: 'numeric', month: 'long', year: 'numeric' })
}

/**
 * Decision 0053 — who is here, newest first, fifty at a time. A row says who
 * the person is and anything unusual about the account; "Open the account"
 * shows its card above, where everything that can be done to it is.
 */
export function MembersList({ onOpen }: { onOpen: (query: string) => void }) {
  const trpc = useTRPC()
  const list = useInfiniteQuery(
    trpc.admin.members.infiniteQueryOptions({}, { getNextPageParam: (page) => page.nextCursor }),
  )
  const members = list.data?.pages.flatMap((page) => page.members) ?? []
  const total = list.data?.pages[0]?.total ?? 0
  const remaining = total - members.length
  const more = remaining > 0 ? Math.min(MEMBER_LIST_PAGE, remaining) : MEMBER_LIST_PAGE

  return (
    <section aria-labelledby="members-heading" className="mt-10">
      <h2
        id="members-heading"
        className="text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase"
      >
        Members{list.data ? ` · ${String(total)}` : ''}
      </h2>
      <p className="mt-2 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
        Newest first. Erased accounts are not listed; example accounts own the seeded stories and
        cannot be signed into.
      </p>

      {list.isPending ? (
        <p className="mt-4 text-[13.5px] text-ink-faint">Reading…</p>
      ) : list.isError ? (
        <p role="alert" className="mt-4 text-[13px] text-vermilion-ink">
          {list.error.message}
        </p>
      ) : (
        <ul className="mt-4 divide-y divide-rule-soft rounded-card border border-rule bg-card shadow-card [&>li]:px-4 sm:[&>li]:px-5">
          {members.map((member) => {
            const name = member.displayName ?? member.username ?? 'An account with no name yet'
            const marks = [
              member.role === 'ADMIN' ? 'Administrator' : null,
              member.role === 'SUB_ADMIN' ? 'Sub-admin' : null,
              member.example ? 'Example account' : null,
              !member.example && !member.confirmed ? 'Address not confirmed' : null,
              !member.example && member.confirmed && !member.onboarded
                ? 'Has not finished signing up'
                : null,
              member.bannedAt ? 'Banned' : member.status === 'SUSPENDED' ? 'Suspended' : null,
              member.deletionRequestedAt ? 'Being deleted' : null,
            ].filter((mark): mark is string => mark !== null)
            return (
              <li key={member.id} className="flex items-start justify-between gap-4 py-3">
                <div className="min-w-0">
                  <p className="text-[14px] text-ink">
                    {name}
                    {member.username ? (
                      <span className="text-ink-faint"> @{member.username}</span>
                    ) : null}
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed break-all text-ink-faint">
                    {member.email}
                  </p>
                  <p className="mt-0.5 text-[12.5px] leading-relaxed text-ink-faint">
                    Joined {day(member.createdAt)} ·{' '}
                    {member.lastSeenAt
                      ? `last here ${day(member.lastSeenAt)}`
                      : 'not here since this was counted'}
                    {marks.length > 0 ? (
                      <span className="text-ink-soft"> · {marks.join(' · ')}</span>
                    ) : null}
                  </p>
                </div>
                <Button
                  size="sm"
                  className="shrink-0"
                  onClick={() => onOpen(member.username ?? member.email)}
                >
                  Open the account
                </Button>
              </li>
            )
          })}
        </ul>
      )}

      {list.hasNextPage ? (
        <div className="mt-6">
          <Button
            size="sm"
            disabled={list.isFetchingNextPage}
            onClick={() => void list.fetchNextPage()}
          >
            {list.isFetchingNextPage ? 'Reading' : `Show ${String(more)} more`}
          </Button>
        </div>
      ) : null}
    </section>
  )
}
