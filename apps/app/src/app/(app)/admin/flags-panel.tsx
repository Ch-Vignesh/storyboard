'use client'

import { Switch } from '@storyboard/ui/components/switch'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'

import { FEATURE_FLAG_LABELS, FLAG_CACHE_SECONDS } from '@/lib/schemas/constants'
import { formatInZone } from '@/lib/time-zone'
import { useTRPC } from '@/trpc/client'

/**
 * FR-15.5 with D-18 (phase 14, item 9.4) — the kill switches.
 *
 * Three, each pausing one way in, and each read by the code it names: the
 * list is `FEATURE_FLAG_KEYS`, and this screen switches those and nothing
 * else. It used to make flags of any name, which nothing read: a switch that
 * does nothing is worse than none, because whoever throws it in a hurry
 * believes it worked.
 */
export function FlagsPanel({ timeZone }: { timeZone: string }) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const { data: flags, isPending, isError } = useQuery(trpc.admin.flags.queryOptions())

  const setFlag = useMutation(
    trpc.admin.setFlag.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: trpc.admin.flags.queryKey() })
      },
    }),
  )

  return (
    <section className="mt-8">
      <h2 className="text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase">
        Kill switches
      </h2>
      <p className="mt-2 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
        On means paused. A switch takes hold at once on the server that answers you, and everywhere
        else within {FLAG_CACHE_SECONDS} seconds.
      </p>

      {isPending ? (
        <p className="mt-4 text-[13.5px] text-ink-faint">Reading…</p>
      ) : isError ? (
        // A failed read is not an empty card (phase 16, item D.5).
        <p role="alert" className="mt-4 text-[13.5px] text-vermilion-ink">
          The switches did not arrive. Reload the page to try again.
        </p>
      ) : (
        // Phase 16, item C.17 — the Admin board's switches: one per flag, its
        // name the label, on meaning paused.
        <ul className="mt-4 divide-y divide-rule-soft rounded-card border border-rule bg-card shadow-card [&>li]:px-4 sm:[&>li]:px-[22px]">
          {flags?.map((flag) => (
            <li key={flag.key} className="flex items-center justify-between gap-4 py-4">
              <div className="min-w-0">
                {/* Its name in words, as the Admin board names it; the key the
                    code reads stays beside it, small, for whoever runs it. */}
                <label htmlFor={`flag-${flag.key}`} className="text-[15px] font-bold text-ink">
                  {FEATURE_FLAG_LABELS[flag.key]}
                </label>
                <span className="ml-2 font-mono text-[12px] text-ink-faint">{flag.key}</span>
                <p
                  id={`flag-${flag.key}-about`}
                  className="mt-0.5 text-[13.5px] leading-relaxed text-ink-soft"
                >
                  {flag.enabled ? 'On, so paused. ' : 'Off. '}
                  {flag.description}
                </p>
                {flag.changedAt && flag.changedBy ? (
                  <p className="mt-0.5 text-[12px] text-ink-faint">
                    {flag.enabled ? 'Switched on' : 'Switched off'} by {flag.changedBy},{' '}
                    {formatInZone(flag.changedAt, 'dateTime', timeZone)}
                  </p>
                ) : null}
              </div>
              {/* Switching on stops people doing something; switching off is the undo. */}
              {/* On is a pause: the board draws it vermilion, not cobalt. */}
              <Switch
                id={`flag-${flag.key}`}
                aria-describedby={`flag-${flag.key}-about`}
                className="checked:bg-vermilion"
                checked={flag.enabled}
                disabled={setFlag.isPending}
                onChange={(event) =>
                  setFlag.mutate({ key: flag.key, enabled: event.target.checked })
                }
              />
            </li>
          ))}
        </ul>
      )}

      {setFlag.error ? (
        <p role="alert" className="mt-2 text-[12.5px] text-vermilion-ink">
          {setFlag.error.message}
        </p>
      ) : null}
    </section>
  )
}
