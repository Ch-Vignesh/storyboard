'use client'

import { Button } from '@storyboard/ui/components/button'
import { Switch } from '@storyboard/ui/components/switch'
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'

import { NOTIFICATIONS, NOTIFICATION_TYPES } from '@/lib/schemas/notifications'
import { useTRPC } from '@/trpc/client'

import { SettingsCard } from './settings-card'

const DELIVERY = {
  immediate: 'Sent straight away',
  hourly: 'Batched, at most once an hour',
  weekly: 'Sunday only',
} as const

/**
 * FR-12.1 — which notifications also reach your inbox, one switch each, as
 * the Settings board draws them; the application always shows them all.
 */
export function EmailSection() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const { data: settings } = useSuspenseQuery(trpc.settings.get.queryOptions())
  const refetch = () => queryClient.invalidateQueries({ queryKey: trpc.settings.get.queryKey() })
  const setEmailPreference = useMutation(
    trpc.settings.setEmailPreference.mutationOptions({ onSuccess: refetch }),
  )
  const setAllEmail = useMutation(trpc.settings.setAllEmail.mutationOptions({ onSuccess: refetch }))
  const error = setEmailPreference.error ?? setAllEmail.error

  return (
    <SettingsCard id="email" title="Email">
      <div className="mt-1.5 flex flex-wrap items-center justify-between gap-x-4 gap-y-2">
        <p className="max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
          Notifications always appear in the application. These switches control which ones also
          reach your inbox.
        </p>
        <div className="flex gap-1">
          <Button
            size="sm"
            variant="ghost"
            disabled={setAllEmail.isPending}
            onClick={() => setAllEmail.mutate({ email: true })}
          >
            All on
          </Button>
          <Button
            size="sm"
            variant="ghost"
            disabled={setAllEmail.isPending}
            onClick={() => setAllEmail.mutate({ email: false })}
          >
            All off
          </Button>
        </div>
      </div>

      {error ? (
        <p role="alert" className="mt-2 text-[13px] text-vermilion-ink">
          {error.message}
        </p>
      ) : null}

      <ul className="mt-3">
        {NOTIFICATION_TYPES.map((type) => {
          const definition = NOTIFICATIONS[type]
          const id = `email-${type.toLowerCase()}`
          return (
            <li
              key={type}
              className="flex items-center justify-between gap-4 border-t border-rule-soft py-3.5"
            >
              <div className="min-w-0">
                <label htmlFor={id} className="block text-[14.5px] font-bold text-ink">
                  {definition.label}
                </label>
                <p id={`${id}-about`} className="mt-0.5 text-[13px] leading-relaxed text-ink-soft">
                  {definition.sentence}{' '}
                  <span className="text-ink-faint">{DELIVERY[definition.delivery]}.</span>
                </p>
              </div>
              <Switch
                id={id}
                aria-describedby={`${id}-about`}
                checked={settings.emailByType[type]}
                onChange={(event) =>
                  setEmailPreference.mutate({ type, email: event.target.checked })
                }
              />
            </li>
          )
        })}
      </ul>
    </SettingsCard>
  )
}
