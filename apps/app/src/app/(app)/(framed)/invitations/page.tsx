import type { Metadata } from 'next'

import { requireSession } from '@/auth/require-session'
import { caller } from '@/trpc/server'

import { INBOX_MAIN, InboxHeader } from '../inbox-header'
import { InvitationList } from './invitation-list'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Invitations' }

/**
 * SRS 3.1 — an invitation to co-author is accepted, by the person invited.
 * The inbox's third tab since phase 16, item C.14.
 */
export default async function InvitationsPage() {
  await requireSession()
  const invitations = await caller.coauthor.invitations()

  return (
    <main id="main" tabIndex={-1} className={INBOX_MAIN}>
      <InboxHeader current="invitations" />
      <InvitationList invitations={invitations} />
    </main>
  )
}
