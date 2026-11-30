'use client'

import { Button } from '@storyboard/ui/components/button'
import { Input } from '@storyboard/ui/components/input'
import { Label } from '@storyboard/ui/components/label'
import { useMutation } from '@tanstack/react-query'
import { useState } from 'react'

import { RESET_LINK_LIFETIME } from '@/lib/password-reset'
import { useTRPC } from '@/trpc/client'

export function ForgotPasswordForm() {
  const trpc = useTRPC()
  const [email, setEmail] = useState('')
  const request = useMutation(trpc.auth.requestPasswordReset.mutationOptions())

  if (request.isSuccess) {
    return (
      <div className="space-y-4">
        <div
          role="status"
          className="rounded-[14px] border border-leaf-edge bg-leaf-tint px-4 py-3.5 text-[14.5px] leading-relaxed text-leaf-ink"
        >
          {request.data.status === 'cooldown'
            ? 'We sent a link a moment ago. Check your inbox and your spam folder, and wait a minute before asking for another.'
            : // The same words whether or not the address has an account (FR-1.7).
              `If ${email} has a Draftboard account, a link to choose a new password is on its way. It works for ${RESET_LINK_LIFETIME}. Give it a couple of minutes, and look in spam too.`}
        </div>
        {/* Item 3.10 — back to the form, the address still there to correct. */}
        <p className="text-[14px] text-ink-soft">
          Wrong address?{' '}
          <button
            type="button"
            className="font-semibold text-cobalt underline-offset-2 hover:underline"
            onClick={() => request.reset()}
          >
            Use a different address
          </button>
        </p>
      </div>
    )
  }

  return (
    <form
      className="space-y-5"
      onSubmit={(event) => {
        event.preventDefault()
        request.mutate({ email })
      }}
    >
      <div className="space-y-2">
        <Label htmlFor="email">Email</Label>
        <Input
          id="email"
          type="email"
          autoComplete="email"
          placeholder="you@example.com"
          className="h-12"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
          aria-invalid={request.isError || undefined}
        />
      </div>
      {request.isError ? (
        <p
          role="alert"
          className="rounded-field bg-vermilion-wash px-3.5 py-2.5 text-[14px] leading-relaxed text-vermilion-ink"
        >
          {request.error.message}
        </p>
      ) : null}
      <Button type="submit" variant="primary" size="lg" className="w-full" busy={request.isPending}>
        Email me a reset link
      </Button>
    </form>
  )
}
