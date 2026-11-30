'use client'

import { Button } from '@storyboard/ui/components/button'
import { cardClass } from '@storyboard/ui/components/card'
import { cn } from '@storyboard/ui/cn'
import { useState } from 'react'

import { copyText } from '@/lib/copy-text'

/**
 * FR-9.6 — the credit lines as plain text, for a manuscript's front matter.
 *
 * The requirement names four things each line must carry — name, role, chapter,
 * date and the permanent URL — and the reason is that this text is going into a
 * book. Somebody typesetting an acknowledgements page needs to paste it and be
 * done, not retype twelve lines out of a table and introduce a typo into
 * somebody's name.
 *
 * Plain text rather than a download: the destination is a word processor, and a
 * file would be one more step between here and the page it belongs on. It is
 * shown as well as copied, because a copy button that gives no evidence of what
 * it copied is a button people press twice.
 */
export type CreditLine = {
  name: string
  role: string
  chapter: string | null
  date: string
  url: string | null
}

/** One line, with the parts that resolved and none of the ones that did not. */
function render(line: CreditLine): string {
  const parts = [`${line.name} — ${line.role}`]
  // A lineage that is no longer in the main draft has no address. The
  // contribution still stands (principle 1.3.3), so the line is written without
  // a chapter rather than dropped or given a wrong one.
  if (line.chapter) parts.push(line.chapter)
  parts.push(line.date)
  if (line.url) parts.push(line.url)
  return parts.join(' · ')
}

export function CreditLines({ title, lines }: { title: string; lines: CreditLine[] }) {
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  if (lines.length === 0) return null

  const text = [`Contributors to ${title}`, '', ...lines.map(render)].join('\n')

  return (
    // The StoryTools board's card beside the people.
    <section aria-labelledby="front-matter" className={cn(cardClass, 'p-5')}>
      <h2 id="front-matter" className="text-[15px] font-bold text-ink">
        For your front matter
      </h2>

      <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-soft">
        Every contribution, as plain text. Paste it into your acknowledgements. The addresses are
        permanent, so a reader can check any line of it.
      </p>

      <pre className="mt-3 overflow-x-auto rounded-[10px] border border-rule-soft bg-paper p-3.5 font-manuscript text-[14.5px] leading-[1.7] [overflow-wrap:anywhere] whitespace-pre-wrap text-ink-soft">
        {text}
      </pre>

      <Button
        variant="secondary"
        size="sm"
        className="mt-3.5"
        onClick={() => {
          void copyText(text).then((done) => {
            setCopied(done ? 'copied' : 'failed')
            setTimeout(() => setCopied('idle'), 2500)
          })
        }}
      >
        {copied === 'copied' ? 'Copied' : 'Copy'}
      </Button>
      {/* Neither way could copy: the text above is on the screen to select. */}
      <p role="status" className="mt-2 text-[12.5px] text-ink-faint empty:hidden">
        {copied === 'failed' ? 'It could not be copied here. Select the text above instead.' : ''}
      </p>
    </section>
  )
}
