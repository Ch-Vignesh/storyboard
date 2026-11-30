import type { Metadata } from 'next'
import Link from '@/components/link'

import { DoorHeading } from '../auth-switch'

import { ForgotPasswordForm } from './forgot-password-form'

export const metadata: Metadata = { title: 'Reset your password' }

/** FR-1.7 step one. */
export default function ForgotPasswordPage() {
  return (
    <div>
      <DoorHeading title="Reset your password">
        Enter the email you signed up with. We will send you a link to choose a new password.
      </DoorHeading>
      <ForgotPasswordForm />
      <p className="mt-7 text-[14px] text-ink-soft">
        Remembered it?{' '}
        <Link href="/signin" className="font-semibold no-underline hover:underline">
          Back to sign in
        </Link>
      </p>
    </div>
  )
}
