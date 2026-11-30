'use client'

import { Button } from '@storyboard/ui/components/button'
import { Input } from '@storyboard/ui/components/input'
import { Label } from '@storyboard/ui/components/label'
import { useMutation } from '@tanstack/react-query'
import { useActionState, useState } from 'react'

import Link from '@/components/link'
import { PasswordInput } from '@/components/password-input'
import { useTRPC } from '@/trpc/client'

import { signInAction, type SignInState } from './actions'

const EMPTY: SignInState = { message: null }

/**
 * FR-1.6, phase 14 item 3.4 — the sign-in form. On failure the address stays
 * (the field is controlled, so the form reset that follows an action leaves
 * it alone), and the two ways a right password still fails are named under
 * the form: an address that was never confirmed, and an account that signs
 * in with Google. The second only where Continue with Google is on the page
 * (phase 16, item C.2): pointing at a button a deployment without Google does
 * not draw sent people looking for it.
 */
export function SignInForm({
  next,
  initialMessage,
  google,
}: {
  next: string
  /** A message from the address bar: a Google sign-in Auth.js refused. */
  initialMessage: string | null
  /** Whether Continue with Google is drawn under the form. */
  google: boolean
}) {
  const [state, formAction, pending] = useActionState(signInAction, EMPTY)
  const [email, setEmail] = useState('')
  const trpc = useTRPC()
  const resend = useMutation(trpc.auth.resendVerification.mutationOptions())
  const [resendNote, setResendNote] = useState<string | null>(null)
  const message = state.message ?? initialMessage

  return (
    <>
      <form action={formAction} className="space-y-5">
        <input type="hidden" name="next" value={next} />
        <div className="space-y-2">
          <Label htmlFor="email">Email</Label>
          <Input
            id="email"
            className="h-12"
            placeholder="you@example.com"
            name="email"
            type="email"
            autoComplete="email"
            required
            value={email}
            onChange={(event) => setEmail(event.target.value)}
          />
        </div>
        <div className="space-y-2">
          <div className="flex items-baseline justify-between gap-3">
            <Label htmlFor="password">Password</Label>
            <Link href="/forgot-password" className="text-[14px] font-semibold hover:underline">
              Forgot your password?
            </Link>
          </div>
          <PasswordInput
            id="password"
            name="password"
            autoComplete="current-password"
            required
            className="h-12"
          />
        </div>
        {message ? (
          <p
            role="alert"
            className="rounded-field bg-vermilion-wash px-3.5 py-2.5 text-[14px] leading-relaxed text-vermilion-ink"
          >
            {message}
          </p>
        ) : null}
        <Button type="submit" variant="primary" size="lg" className="mt-1 w-full" busy={pending}>
          Sign in
        </Button>
      </form>

      <div className="mt-5 space-y-1.5 text-[13.5px] leading-relaxed text-ink-faint">
        <p>
          Never got the confirmation email?{' '}
          <button
            type="button"
            className="font-semibold text-cobalt hover:underline disabled:text-ink-faint"
            disabled={resend.isPending}
            onClick={() => {
              const address = email.trim()
              if (!address) {
                setResendNote('Type your email address above first.')
                return
              }
              setResendNote(null)
              // The same answer whatever the address (FR-1.3): nothing said
              // about who has an account.
              resend.mutate(
                { email: address, next },
                {
                  onSuccess: () =>
                    setResendNote(
                      `If ${address} has an account that is not yet confirmed, a new link is on its way. Look in spam too.`,
                    ),
                  onError: (error) => setResendNote(error.message),
                },
              )
            }}
          >
            Send it again
          </button>
          {resendNote ? <span role="status"> {resendNote}</span> : null}
        </p>
        {google ? <p>Signed up with Google? Use Continue with Google below.</p> : null}
      </div>
    </>
  )
}
