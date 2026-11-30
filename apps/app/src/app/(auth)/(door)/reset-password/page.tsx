import { TRPCError } from '@trpc/server'
import type { Metadata } from 'next'
import Link from '@/components/link'

import { DoorHeading } from '../auth-switch'

import { RESET_LINK_LIFETIME } from '@/lib/password-reset'
import { caller } from '@/trpc/server'

import { ResetPasswordForm } from './reset-password-form'

export const metadata: Metadata = { title: 'Choose a new password' }

type Props = { searchParams: Promise<Record<string, string | string[] | undefined>> }

/** FR-1.7 step two, from the emailed link. */
export default async function ResetPasswordPage({ searchParams }: Props) {
  const { token } = await searchParams
  const tokenValue = typeof token === 'string' ? token : ''

  let email: string | null = null
  if (tokenValue) {
    try {
      email = (await caller.auth.checkPasswordReset({ token: tokenValue })).email
    } catch (caught) {
      if (!(caught instanceof TRPCError)) throw caught
    }
  }

  if (!email) {
    return (
      <div>
        <DoorHeading title="This link has expired" />
        <p className="text-[15px] leading-relaxed text-ink-soft">
          A reset link works for {RESET_LINK_LIFETIME} and can be used once.{' '}
          <Link href="/forgot-password">Ask for a new one</Link>.
        </p>
      </div>
    )
  }

  return (
    <div>
      <DoorHeading title="Choose a new password">
        For {email}. Every device signed in to this account will be signed out, and you will sign in
        again with the new password.
      </DoorHeading>
      <ResetPasswordForm token={tokenValue} email={email} />
    </div>
  )
}
