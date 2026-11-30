import { prisma } from '@storyboard/db'

import { adminHome } from '@/lib/admin-screens'
import type { Person } from '@/lib/people'
import { loadAdminActor } from '@/server/admin-actor'
import { caller } from '@/trpc/server'

/** Everything the member frame shows, read once per page. */
export type MemberFrame = {
  person: NonNullable<Person> & { username: string | null }
  unread: number
  invitations: number
  /** Where the admin panel opens for this person, or null: decision 0043. */
  adminHref: string | null
  stories: Array<{ id: string; slug: string; title: string; type: string }>
  moreStories: boolean
}

/**
 * Phase 16, item B.1 — what the sidebar says: who is signed in, the unread
 * count (FR-12.1), invitations waiting, the admin panel's door, and the
 * stories they write. As the old header did, a refused or failed read shows
 * nothing rather than failing the page: none of it is worth a blank screen.
 * Whether the admin link shows is cosmetic; every admin screen refuses on its
 * own (NFR-6).
 */
export async function loadMemberFrame(
  userId: string,
  username: string | null,
): Promise<MemberFrame> {
  const [me, unread, invitations, adminHref, recent] = await Promise.all([
    caller.user.frame().catch(() => null),
    caller.notification.unreadCount().catch(() => 0),
    caller.coauthor
      .invitations()
      .then((rows) => rows.length)
      .catch(() => 0),
    loadAdminActor(prisma, userId)
      .then(adminHome)
      .catch(() => null),
    caller.storyboard.recentMine().catch(() => ({ stories: [], more: false })),
  ])

  return {
    person: {
      username: me?.username ?? username,
      displayName: me?.displayName ?? null,
      avatar: me?.avatar ?? null,
    },
    unread,
    invitations,
    adminHref,
    stories: recent.stories,
    moreStories: recent.more,
  }
}
