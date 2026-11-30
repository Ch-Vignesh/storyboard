import { Prisma } from '@storyboard/db'
import { describe, expect, it } from 'vitest'

import { runQuietNudge } from './digests'
import type { Mail, Mailer } from './mailer'

/**
 * FR-12.4 — the nudge for a request nobody has answered goes on past one
 * whose author's row went between the run's read and its write. A test
 * cleaning up its accounts beside a run made the whole run throw (the local
 * CI run of 2026-10-31), so every request after it went unnudged.
 *
 * No database: the run is given a stand-in that answers the three questions
 * it asks, and refuses the write for the author who is gone as Postgres
 * does, with a foreign-key violation.
 */
describe('the quiet-request nudge', () => {
  it('skips a request whose author is gone, and nudges the rest', async () => {
    const person = (id: string) => ({
      id,
      email: `${id}@example.test`,
      status: 'ACTIVE',
      deletionRequestedAt: null,
      emailVerifiedAt: new Date(),
    })
    const quiet = ['gone', 'here'].map((id) => ({
      id: `request-${id}`,
      publicId: id,
      title: `A ${id} request`,
      kind: 'REWRITE' as const,
      openedById: id,
      storyboard: { slug: 'a-story' },
      openedBy: person(id),
    }))
    const written: string[] = []
    const db = {
      contributionRequest: { findMany: async () => quiet },
      notification: {
        findFirst: async () => null,
        create: async ({ data }: { data: { userId: string } }) => {
          if (data.userId === 'gone') {
            throw new Prisma.PrismaClientKnownRequestError('Foreign key constraint violated', {
              code: 'P2003',
              clientVersion: 'test',
            })
          }
          written.push(data.userId)
          return {}
        },
      },
      notificationPreference: { findUnique: async () => null },
    }
    const sent: Mail[] = []
    const mailer: Mailer = {
      send: async (mail) => {
        sent.push(mail)
      },
    }

    const result = await runQuietNudge(db as never, new Date(), { mailer })

    expect(written).toEqual(['here'])
    expect(sent.map((mail) => mail.to)).toEqual(['here@example.test'])
    expect(result).toEqual({ considered: 2, sent: 1, skipped: 1 })
  })
})
