import { Wordmark } from '@storyboard/ui/components/wordmark'

import { currentSession } from '@/auth/require-session'
import { SignedInAs } from '@/components/signed-in-as'

/**
 * Phase 16, item C.3 (decision 0054) — onboarding, as the Onboarding board
 * draws it: the mark, who is signed in with "Not now: sign out" (phase 14,
 * item 3.6: someone signed in with the wrong account can leave before taking
 * a permanent name), and each step in a card under the step bar its page
 * draws. The name is not a link: every other page sends a person back here
 * until they have finished.
 */
export default async function OnboardingLayout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  const session = await currentSession()

  return (
    <div className="flex min-h-screen flex-col bg-desk">
      <header className="flex flex-wrap items-center justify-between gap-x-4 gap-y-2 px-5 py-5 sm:px-12">
        <Wordmark />
        {session?.user ? <SignedInAs email={session.user.email} label="Not now: sign out" /> : null}
      </header>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-[760px] flex-1 px-5 pt-2 pb-14 outline-none"
      >
        {children}
      </main>
    </div>
  )
}
