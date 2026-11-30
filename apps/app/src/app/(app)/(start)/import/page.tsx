import { cardClass } from '@storyboard/ui/components/card'
import { cn } from '@storyboard/ui/cn'
import type { Metadata } from 'next'
import { redirect } from 'next/navigation'

import { currentSession } from '@/auth/require-session'
import { Icon } from '@/components/icons'
import { caller } from '@/trpc/server'

import { StartSwitch } from '../start-switch'
import { ImportFlow } from './import-flow'

export const dynamic = 'force-dynamic'
export const metadata: Metadata = { title: 'Bring a manuscript in' }

/** FR-3.7 — what survives, said before the file is chosen and not after. */
const SURVIVES = [
  ['Paragraphs, italic, bold, blockquote', 'Fonts, sizes, colours, line spacing'],
  ['Headings 1 to 3', 'Tables, text boxes, embedded images'],
  ['Scene breaks', 'Headers, footers, page numbers'],
  ['Screenplay element types', 'Comments, tracked changes, revision colours'],
  ['Footnote text, at the end of its section', 'Footnote numbering and links'],
] as const

/**
 * Screen 15 — import (FR-3), drawn as the NewStory board's second way in
 * (phase 16, item C.10): the file on the left, what comes across beside it.
 */
export default async function ImportPage({
  searchParams,
}: {
  searchParams?: Promise<{ job?: string }>
}) {
  const session = await currentSession()
  if (!session?.user) redirect('/signin?next=/import')

  const genres = await caller.user.genres()
  // Item 3.15 — the visibility the import starts on.
  const { defaultVisibility } = await caller.user.me()

  // FR-3.2 — a file already read is reviewed where it was left: the job is in
  // the address once its proposal exists. A reload threw the proposal away,
  // and the upload with it, until the 2026-10-16 spec review; `getProposal`
  // had no caller. A job that is not this person's, is gone, or was not read
  // is simply not resumed.
  const { job } = (await searchParams) ?? {}
  const found = job ? await caller.import.getProposal({ jobId: job }).catch(() => null) : null
  const resume =
    found?.state === 'ANALYSED' && found.proposal
      ? { jobId: found.id, fileName: found.fileName, proposal: found.proposal }
      : undefined

  return (
    <main
      id="main"
      tabIndex={-1}
      className="mx-auto w-full max-w-[1120px] px-4 pt-8 pb-16 outline-none sm:px-6"
    >
      {/* The NewStory board: one heading over both ways in, so the switch
          stays where it is when pressed. The page's own words come under it. */}
      <h1 className="font-display text-[clamp(2rem,4vw,2.5rem)] leading-tight font-semibold tracking-[-0.015em] text-ink">
        Start a story
      </h1>
      <p className="mt-2 text-[16px] leading-relaxed text-ink-soft">
        Write it here from the first line, or bring a manuscript you already have.
      </p>
      <StartSwitch current="import" />
      <p className="mt-6 max-w-measure text-[15px] leading-relaxed text-ink-soft">
        Choose a file and this will propose where the chapters and sections are. You see that
        proposal and correct it before anything is saved — nothing is written until you say so.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_340px]">
        <div className="min-w-0">
          <ImportFlow genres={genres} resume={resume} defaultVisibility={defaultVisibility} />
        </div>

        {/* FR-3.7 — what survives, beside the file, before it is chosen. */}
        <section
          aria-labelledby="comes-across"
          className={cn(cardClass, 'self-start px-5 py-5 lg:sticky lg:top-24')}
        >
          <h2 id="comes-across" className="text-[15px] font-bold text-ink">
            What comes across
          </h2>
          <table className="mt-3 w-full text-[13.5px]">
            <thead className="sr-only">
              <tr>
                <th>Kept</th>
                <th>Dropped</th>
              </tr>
            </thead>
            <tbody>
              {SURVIVES.map(([kept, lost]) => (
                <tr key={kept} className="align-top">
                  <td className="py-1.5 pr-3">
                    <span className="flex gap-2 text-ink">
                      <Icon name="check" className="mt-0.5 size-4 text-leaf" />
                      {kept}
                    </span>
                  </td>
                  <td className="py-1.5">
                    <span className="flex gap-2 text-ink-faint">
                      <Icon name="close" className="mt-0.5 size-4 text-vermilion" />
                      {lost}
                    </span>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
          <p className="mt-3 text-[12.5px] leading-relaxed text-ink-faint">
            Nothing here uses a language model. The chapter detection is a list of rules, it will
            sometimes be wrong, and the review screen is how you fix it.
          </p>
        </section>
      </div>
    </main>
  )
}
