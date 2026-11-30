import { TRPCError } from '@trpc/server'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { caller } from '@/trpc/server'

import { CopyableCredits } from './copyable-credits'

type Params = { params: Promise<{ username: string }> }

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Credit lines' }

/**
 * FR-9.6 — a credit line exportable as plain text for a manuscript's front
 * matter: name, role, chapter, date, and the permanent URL. A profile's third
 * tab since phase 16, item C.15, under the band and the calendar.
 *
 * Plain text on a page rather than a file download, because the destination is
 * somebody's front matter and the action is a paste.
 */
export default async function CreditLinesPage({ params }: Params) {
  const { username } = await params

  let data
  try {
    data = await caller.profile.creditLines({ username })
  } catch (error) {
    if (error instanceof TRPCError && error.code === 'NOT_FOUND') notFound()
    throw error
  }

  return (
    <section
      aria-labelledby="profile-credit-lines"
      className="mt-6 rounded-card border border-rule bg-card p-5 shadow-card sm:p-6"
    >
      <h2 id="profile-credit-lines" className="text-[17px] font-bold text-ink">
        Credit lines
      </h2>
      <p className="mt-1.5 max-w-measure text-[14px] leading-relaxed text-ink-soft">
        For the front matter of a manuscript. Every line carries a permanent address, so the claim
        can be checked by anyone who wants to.
      </p>

      {data.lines.length === 0 ? (
        <p className="mt-5 text-[14px] text-ink-soft">
          Nothing to export yet. Credit lines appear here once a contribution has been accepted.
        </p>
      ) : (
        <CopyableCredits text={data.text} lines={data.lines} />
      )}
    </section>
  )
}
