'use client'

import { Button } from '@storyboard/ui/components/button'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'

import { useTRPC } from '@/trpc/client'

/**
 * FR-12.1 — every notification read at once, from any tab of the inbox
 * (phase 16, item C.14). Then the list is read again, and the route refreshed
 * for the counts the server reads: the inbox's and the sidebar's.
 */
export function MarkAllRead({ nothingUnread = false }: { nothingUnread?: boolean }) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const router = useRouter()
  const markAllRead = useMutation(
    trpc.notification.markAllRead.mutationOptions({
      onSuccess: () => {
        // `pathKey`: the list is an infinite query, which a plain query's key
        // never matched.
        void queryClient.invalidateQueries({ queryKey: trpc.notification.list.pathKey() })
        router.refresh()
      },
    }),
  )

  return (
    <div className="flex flex-col items-end gap-1.5">
      {/* With nothing unread it says so rather than going: `aria-disabled`
          keeps the focus on it, where `disabled` would drop it to the page. */}
      <Button
        disabled={markAllRead.isPending}
        aria-disabled={nothingUnread || undefined}
        className="aria-disabled:cursor-default aria-disabled:opacity-45 aria-disabled:hover:translate-y-0"
        onClick={() => {
          if (!nothingUnread) markAllRead.mutate()
        }}
      >
        Mark all as read
      </Button>
      {/* It failed without a word until the phase 12 audit. */}
      {markAllRead.error ? (
        <p role="alert" className="text-[13px] text-vermilion-ink">
          {markAllRead.error.message}
        </p>
      ) : null}
    </div>
  )
}
