'use client'

import { Button } from '@storyboard/ui/components/button'
import { Input } from '@storyboard/ui/components/input'
import { Label } from '@storyboard/ui/components/label'
import { useMutation } from '@tanstack/react-query'
import { useEffect, useRef, useState } from 'react'

import { Icon } from '@/components/icons'
import Link from '@/components/link'
import { VERIFICATION_TOKEN_TTL_HOURS } from '@/lib/schemas/constants'
import { useTRPC } from '@/trpc/client'

import { AuthSwitch, DoorHeading } from '../auth-switch'

/**
 * FR-1.3 step 1 — an address, and a link sent to it. Drawn as the SignIn
 * board draws it (phase 16, item C.2): the switch, "Start writing" and the
 * form; once the link is on its way, the whole view becomes "Check your
 * inbox", and focus moves to that heading so a screen reader hears the change.
 * `google` is the server's Continue with Google, shown with the form only.
 */
export function SignUpForm({ next = '/', google }: { next?: string; google?: React.ReactNode }) {
  const trpc = useTRPC()
  const [email, setEmail] = useState('')
  const signUp = useMutation(trpc.auth.signUp.mutationOptions())
  // A message that never came could only be asked for again by signing up
  // again; `resendVerification` had no caller until the 2026-10-16 spec
  // review. Same answers, same cooldown, nothing said about the address.
  const resend = useMutation(trpc.auth.resendVerification.mutationOptions())
  const sentHeading = useRef<HTMLHeadingElement>(null)

  useEffect(() => {
    if (signUp.isSuccess) sentHeading.current?.focus()
  }, [signUp.isSuccess])

  if (signUp.isSuccess) {
    const status = resend.data?.status ?? signUp.data.status
    return (
      <div>
        <span className="flex size-16 items-center justify-center rounded-[18px] bg-leaf-wash text-leaf-ink">
          <Icon name="mail" className="size-7" />
        </span>
        <h1
          ref={sentHeading}
          tabIndex={-1}
          className="mt-6 font-display text-[clamp(2rem,4vw,2.25rem)] leading-tight font-semibold tracking-[-0.015em] text-ink outline-none"
        >
          Check your inbox
        </h1>
        <p role="status" className="mt-2 text-[15px] leading-relaxed text-ink-soft">
          {status === 'cooldown'
            ? 'We sent a message a moment ago. Look in your spam folder too, and wait a minute before asking for another.'
            : // The same words whether or not the address has an account (FR-1.3).
              // Spam is named because, until the sender has a reputation of its
              // own, that is where a first message often lands.
              `If ${email} can receive email, a message from Draftboard is on its way: a confirmation link, or a note if the address already has an account. A confirmation link works for ${String(VERIFICATION_TOKEN_TTL_HOURS)} hours. Give it a couple of minutes, and look in spam too.`}
        </p>
        <p className="mt-6 text-[14px] text-ink-soft">
          Nothing after a few minutes?{' '}
          <button
            type="button"
            className="font-semibold text-cobalt underline-offset-2 hover:underline disabled:text-ink-faint"
            disabled={resend.isPending}
            onClick={() => resend.mutate({ email, next })}
          >
            {resend.isPending ? 'Sending' : 'Send it again'}
          </button>
          {' · '}
          {/* Item 3.10 — a typo in the address is the commonest reason nothing comes. */}
          <button
            type="button"
            className="font-semibold text-cobalt underline-offset-2 hover:underline"
            onClick={() => {
              resend.reset()
              signUp.reset()
            }}
          >
            Use a different address
          </button>
        </p>
        {resend.isError ? (
          <p role="alert" className="mt-3 text-[14px] text-vermilion-ink">
            {resend.error.message}
          </p>
        ) : null}
      </div>
    )
  }

  return (
    <div>
      <AuthSwitch current="signup" next={next} />
      <DoorHeading title="Start writing">
        We will email you a link to confirm your address. Then you choose a password.
      </DoorHeading>
      <form
        className="space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          signUp.mutate({ email, next })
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
            aria-invalid={signUp.isError || undefined}
          />
        </div>
        {signUp.isError ? (
          <p
            role="alert"
            className="rounded-field bg-vermilion-wash px-3.5 py-2.5 text-[14px] leading-relaxed text-vermilion-ink"
          >
            {signUp.error.message}
          </p>
        ) : null}
        <Button
          type="submit"
          variant="primary"
          size="lg"
          className="w-full"
          busy={signUp.isPending}
        >
          Email me a link
        </Button>
        {/* Item 2.3 — what the button means, where the button is; "continuing"
            covers Continue with Google below it as well, which says nothing
            again on this page. */}
        <p className="text-[13px] leading-relaxed text-ink-faint">
          By continuing you agree to the{' '}
          <Link href="/terms" className="font-semibold text-cobalt hover:underline">
            terms
          </Link>{' '}
          and the{' '}
          <Link href="/privacy" className="font-semibold text-cobalt hover:underline">
            privacy policy
          </Link>
          .
        </p>
        {/* FR-13.4 — the rules, once, where somebody joining will see them. */}
        <p className="text-[13px] leading-relaxed text-ink-faint">
          Most of what is here is a draft nobody has published. Before you help with one, read{' '}
          <Link href="/rules" className="font-semibold text-cobalt hover:underline">
            how this place works
          </Link>{' '}
          — six short things, and they are the ones that matter.
        </p>
        {/* Decision 0020 — the whole of the privacy promise, said where somebody joining reads it. */}
        <p className="text-[13px] leading-relaxed text-ink-faint">
          There are no private messages here and there never will be. Everything anyone writes to
          anyone is attached to a piece of work and visible to whoever can read it.
        </p>
      </form>
      {google}
    </div>
  )
}
