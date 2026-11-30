import type { Session } from 'next-auth'

import { currentSession } from '@/auth/require-session'
import { SiteFooter } from '@/components/site-footer'

import { GuestHeader } from './guest-header'
import { MemberShell } from './member-shell'

/**
 * Phase 16, item B.4 (decision 0054, R-3) — the frame of a page that is not a
 * focused task is chosen by who is looking: a member gets the sidebar, a
 * guest the top bar and the ink footer. Used by the layouts of Home and the
 * inbox, Browse, settings, profiles, the public pages, a story's tools and a
 * request.
 *
 * `session` may be handed in by a layout that already has it, so the lookup
 * behind `auth()` is not made twice for one page.
 */
export async function SiteFrame({
  session: given,
  children,
}: {
  session?: Session | null
  children: React.ReactNode
}) {
  const session = given === undefined ? await currentSession() : given
  const user = session?.user
  if (session && user) {
    return <MemberShell session={{ ...session, user }}>{children}</MemberShell>
  }
  return (
    <>
      <GuestHeader />
      {children}
      <SiteFooter />
    </>
  )
}
