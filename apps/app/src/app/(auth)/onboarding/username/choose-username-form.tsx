'use client'

import { Button } from '@storyboard/ui/components/button'
import { Input } from '@storyboard/ui/components/input'
import { Label } from '@storyboard/ui/components/label'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useSession } from 'next-auth/react'
import { useRouter } from 'next/navigation'
import { useDeferredValue, useState } from 'react'

import { withNext } from '@/lib/safe-next'
import { usernameSchema } from '@/lib/schemas/auth'
import { USERNAME_CHARS } from '@/lib/schemas/constants'
import { USERNAME_PERMANENCE_WARNING } from '@/lib/schemas/onboarding'
import { useTRPC } from '@/trpc/client'

/**
 * FR-1.3 step 3. Item 3.7: a refused name says why, under the field, instead
 * of only greying out the button; the browser's own pattern check is gone
 * (its hyphen was invalid in `v` mode, so it never ran); and password
 * managers are not invited to fill the address in, which `autoComplete=
 * "username"` did.
 */
export function ChooseUsernameForm({ next = '/' }: { next?: string }) {
  const trpc = useTRPC()
  const router = useRouter()
  const { update } = useSession()
  const [username, setUsername] = useState('')
  const [acknowledged, setAcknowledged] = useState(false)

  // Deferred so a fast typist does not fire a query per keystroke.
  const candidate = useDeferredValue(username.trim().toLowerCase())
  const parsed = usernameSchema.safeParse(candidate)
  const wellFormed = parsed.success
  // The first thing wrong with it, in the schema's words; nothing while empty.
  const problem = candidate && !parsed.success ? (parsed.error.issues[0]?.message ?? null) : null

  const availability = useQuery({
    ...trpc.user.usernameAvailable.queryOptions({ username: candidate }),
    enabled: wellFormed,
    staleTime: 30_000,
  })

  const chooseUsername = useMutation(
    trpc.user.chooseUsername.mutationOptions({
      onSuccess: async (result) => {
        // Refresh the token so the proxy stops sending us back here.
        await update({ username: result.username })
        router.replace(withNext('/onboarding/genres', next))
      },
    }),
  )

  const taken = wellFormed && availability.data?.available === false
  const canSubmit = wellFormed && acknowledged && !taken && !chooseUsername.isPending

  return (
    <form
      className="mt-7 space-y-6"
      onSubmit={(event) => {
        event.preventDefault()
        if (canSubmit) chooseUsername.mutate({ username: candidate })
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="username">Username</Label>
        <div className="relative">
          <span
            aria-hidden
            className="pointer-events-none absolute top-1/2 left-4 -translate-y-1/2 text-[17px] font-bold text-ink-faint"
          >
            @
          </span>
          <Input
            className="h-[54px] pl-10 text-[17px] font-semibold sm:text-[17px]"
            id="username"
            name="username"
            autoComplete="off"
            autoCapitalize="none"
            spellCheck={false}
            maxLength={USERNAME_CHARS.max}
            required
            value={username}
            onChange={(event) => setUsername(event.target.value)}
            aria-invalid={Boolean(problem) || taken || chooseUsername.isError || undefined}
            aria-describedby="username-hint username-status"
          />
        </div>
        <p id="username-hint" className="text-[13px] text-ink-faint">
          Lowercase letters, numbers and hyphens. {USERNAME_CHARS.min} to {USERNAME_CHARS.max}{' '}
          characters.
        </p>
        <p
          id="username-status"
          role="status"
          aria-live="polite"
          className="text-[14px] font-semibold"
        >
          {problem ? (
            <span className="text-vermilion-ink">{problem}</span>
          ) : taken ? (
            <span className="text-vermilion-ink">That name is taken.</span>
          ) : wellFormed && availability.data?.available === true ? (
            <span className="text-leaf-ink">@{candidate} is available.</span>
          ) : null}
        </p>
      </div>

      {/* FR-1.3: warn at the point of choosing, and make the warning cost a click. */}
      <div className="rounded-[14px] border border-marigold-edge bg-marigold-tint px-[18px] py-4">
        <p className="text-[14.5px] leading-relaxed font-semibold text-marigold-ink">
          {USERNAME_PERMANENCE_WARNING}
        </p>
        <label className="mt-3.5 flex cursor-pointer items-start gap-3 text-[15px] text-ink">
          <input
            type="checkbox"
            className="mt-0.5 size-5 shrink-0 accent-cobalt"
            checked={acknowledged}
            onChange={(event) => setAcknowledged(event.target.checked)}
          />
          <span>I understand this name is permanent.</span>
        </label>
      </div>

      {chooseUsername.isError ? (
        <p
          role="alert"
          className="rounded-field bg-vermilion-wash px-3.5 py-2.5 text-[14px] leading-relaxed text-vermilion-ink"
        >
          {chooseUsername.error.message}
        </p>
      ) : null}

      <div className="flex justify-end border-t border-rule-soft pt-6">
        <Button
          type="submit"
          variant="primary"
          size="lg"
          disabled={!canSubmit && !chooseUsername.isPending}
          busy={chooseUsername.isPending}
        >
          Take this name permanently
        </Button>
      </div>
    </form>
  )
}
