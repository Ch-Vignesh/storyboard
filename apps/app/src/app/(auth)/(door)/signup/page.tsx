import { Notice } from '@storyboard/ui/components/notice'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { auth } from '@/auth'
import { isOn } from '@/lib/flags'
import { safeNext } from '@/lib/safe-next'

import { AuthSwitch, DoorHeading } from '../auth-switch'
import { ContinueWithGoogle } from '../continue-with-google'
import { SignUpForm } from './sign-up-form'

export const metadata: Metadata = { title: 'Create an account' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

export default async function SignUpPage({ searchParams }: Props) {
  const { next } = await searchParams
  // Item 3.5 — where they were going; it rides on the confirmation link.
  const destination = safeNext(next)
  // Item 3.11 — somebody already signed in has nothing to do here.
  if ((await auth())?.user) redirect(destination)
  // Item 9.4 (D-18) — while new accounts are paused, said before anyone types
  // an address. The server refuses a sign-up either way, so a switch that
  // cannot be read here shows the form rather than an error page.
  const paused = await isOn('pause-sign-ups').catch(() => false)

  if (paused) {
    return (
      <div>
        <AuthSwitch current="signup" next={destination} />
        <DoorHeading title="Start writing" />
        <Notice tone="warning">
          Draftboard is not taking new accounts just now. Try again later. If you already have an
          account, sign in as usual.
        </Notice>
      </div>
    )
  }

  // One sentence about the terms on this page, the form's, for both ways in.
  return <SignUpForm next={destination} google={<ContinueWithGoogle next={next} terms={false} />} />
}
