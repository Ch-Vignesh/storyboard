import { Notice } from '@storyboard/ui/components/notice'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { auth } from '@/auth'
import { googleConfigured } from '@/auth/google'
import { safeNext } from '@/lib/safe-next'
import { signInErrorMessage } from '@/lib/sign-in-error'
import { contactAddress } from '@/lib/site'

import { AuthSwitch, DoorHeading } from '../auth-switch'
import { ContinueWithGoogle } from '../continue-with-google'
import { SignInForm } from './sign-in-form'

export const metadata: Metadata = { title: 'Sign in' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function SignInPage({ searchParams }: Props) {
  const { error, code, next, reset, ended } = await searchParams
  // proxy.ts puts the page they were trying to reach here. Validated, because
  // a sign-in page that redirects wherever a URL says is an open redirect.
  const destination = safeNext(next)

  // Item 3.11 — somebody already signed in has nothing to do here.
  if ((await auth())?.user) redirect(destination)

  // A Google sign-in Auth.js refused comes back by the address bar; the form's
  // own failures come back through its action (item 3.4).
  const errorMessage = signInErrorMessage(error, code, contactAddress())

  return (
    <div>
      {/* Phase 16, item C.2 — the way to create an account is the switch at
          the top, as the SignIn board draws it. */}
      <AuthSwitch current="signin" next={destination} />
      <DoorHeading title="Welcome back">Pick up where you left off.</DoorHeading>
      {reset === '1' ? (
        // FR-1.7 — the end of a reset. Every session was signed out by it.
        <Notice tone="success" role="status" className="mb-6">
          Your password has been changed. Sign in with the new one.
        </Notice>
      ) : ended === '1' ? (
        <Notice tone="neutral" role="status" className="mb-6">
          You have been signed out. Sign in again to carry on.
        </Notice>
      ) : null}

      <SignInForm next={destination} initialMessage={errorMessage} google={googleConfigured()} />

      <ContinueWithGoogle next={next} />
    </div>
  )
}
