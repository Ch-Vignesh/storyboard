import { signOut } from '@/auth'

/**
 * Phase 14, item 3.6 — on the pages a person passes through on the way in,
 * who is signed in, and the way out. Before it, someone signed in with the
 * wrong Google account had to take a permanent username before they could
 * leave, because every other page sent them back to onboarding.
 */
export function SignedInAs({
  email,
  label = 'Sign out',
}: {
  email: string | null | undefined
  label?: string
}) {
  return (
    <form
      action={async () => {
        'use server'
        await signOut({ redirectTo: '/signin' })
      }}
      className="text-[13px] text-ink-faint"
    >
      Signed in as {email ?? 'you'} ·{' '}
      <button
        type="submit"
        className="font-semibold text-ink-soft underline-offset-2 hover:text-ink hover:underline"
      >
        {label}
      </button>
    </form>
  )
}
