import type { Prisma, PrismaClient } from '@storyboard/db'

import { OVERVIEW_WINDOW_DAYS } from '@/lib/schemas/constants'

type Db = PrismaClient | Prisma.TransactionClient

const DAY_MS = 24 * 60 * 60 * 1000

/**
 * Decision 0043 (phase 14, item 2b.4) — what the admin sees first. Counts of
 * real activity: erased accounts, seeded stories and the help written on them
 * are left out, so the numbers say how the place is doing rather than how the
 * seed is. Counts, never pages; seventeen of them, in parallel. Phase 16 (the
 * Admin board) added who finished onboarding, who is suspended, the versions
 * written, the server errors kept, what is hidden after a report and the
 * banned names.
 */
export async function overviewCounts(db: Db, now: Date) {
  const since = (days: number) => new Date(now.getTime() - days * DAY_MS)
  const recent = since(OVERVIEW_WINDOW_DAYS.recent)
  const month = since(OVERVIEW_WINDOW_DAYS.month)
  const member = { status: { not: 'DELETED' as const } }
  const real = { isSeed: false, deletedAt: null }
  const onReal = { request: { storyboard: real } }
  const hidden = { hiddenAt: { not: null } }

  const [
    total,
    newRecent,
    newMonth,
    seenRecent,
    seenMonth,
    onboarded,
    suspended,
    stories,
    openRequests,
    sent,
    accepted,
    ideasHelped,
    revisions,
    openReports,
    serverErrors,
    hiddenStories,
    hiddenSuggestions,
    hiddenIdeas,
    bannedNames,
  ] = await Promise.all([
    db.user.count({ where: member }),
    db.user.count({ where: { ...member, createdAt: { gte: recent } } }),
    db.user.count({ where: { ...member, createdAt: { gte: month } } }),
    db.user.count({ where: { ...member, lastSeenAt: { gte: recent } } }),
    db.user.count({ where: { ...member, lastSeenAt: { gte: month } } }),
    db.user.count({ where: { ...member, onboardedAt: { not: null } } }),
    db.user.count({ where: { status: 'SUSPENDED' } }),
    db.storyboard.count({ where: real }),
    db.contributionRequest.count({
      where: { state: { in: ['OPEN', 'ANSWERED'] }, storyboard: real },
    }),
    db.suggestion.count({ where: { state: { not: 'DRAFT' }, ...onReal } }),
    db.suggestion.count({ where: { state: 'ACCEPTED', ...onReal } }),
    db.idea.count({ where: { markedHelpful: true, ...onReal } }),
    db.revision.count({ where: { section: { chapter: { version: { storyboard: real } } } } }),
    db.report.count({ where: { state: 'OPEN' } }),
    db.serverError.count(),
    db.storyboard.count({ where: hidden }),
    db.suggestion.count({ where: hidden }),
    db.idea.count({ where: hidden }),
    db.retiredUsername.count({ where: { reason: 'BANNED' } }),
  ])

  return {
    at: now,
    windows: OVERVIEW_WINDOW_DAYS,
    members: { total, newRecent, newMonth, seenRecent, seenMonth, onboarded, suspended },
    stories,
    openRequests,
    suggestions: { sent, accepted },
    ideasHelped,
    revisions,
    openReports,
    serverErrors,
    hidden: hiddenStories + hiddenSuggestions + hiddenIdeas,
    bannedNames,
  }
}

export type Overview = Awaited<ReturnType<typeof overviewCounts>>
