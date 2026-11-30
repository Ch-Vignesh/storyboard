'use client'

import { Button } from '@storyboard/ui/components/button'
import { cn } from '@storyboard/ui/cn'
import { useState } from 'react'

import { copyText } from '@/lib/copy-text'

/**
 * FR-9.6 — the text, set as a manuscript page sets it (the Profile board),
 * and one button that puts it on the clipboard: through the clipboard API or
 * the way before it, and saying so when neither could (phase 16, item D.5).
 */
export function CopyableCredits({ text, lines }: { text: string; lines: string[] }) {
  const [copied, setCopied] = useState<'idle' | 'copied' | 'failed'>('idle')

  return (
    <div className="mt-5">
      <pre className="max-w-full overflow-x-auto rounded-[12px] border border-rule bg-paper px-5 py-4 font-manuscript text-[16px] leading-[1.9] whitespace-pre-wrap text-ink">
        {text}
      </pre>

      <div className="mt-4 flex flex-wrap items-center gap-3">
        <Button
          onClick={() => {
            void copyText(text).then((done) => {
              setCopied(done ? 'copied' : 'failed')
              setTimeout(() => setCopied('idle'), 2500)
            })
          }}
        >
          Copy all {lines.length} lines
        </Button>
        {/* Announced, not just shown: a status change with no text is invisible
            to a screen reader (NFR-4). */}
        <span
          role="status"
          aria-live="polite"
          className={cn('text-[13px]', copied === 'failed' ? 'text-ink-soft' : 'text-leaf-ink')}
        >
          {copied === 'copied'
            ? 'Copied to the clipboard.'
            : copied === 'failed'
              ? 'It could not be copied here. Select the text above instead.'
              : ''}
        </span>
      </div>
    </div>
  )
}
