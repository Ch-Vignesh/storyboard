'use client'

import { Button } from '@storyboard/ui/components/button'
import { cn } from '@storyboard/ui/cn'
import { useId, useState } from 'react'

import type { Example } from './example'

/**
 * FR-1.1 — the hero's working example, as the prototype's landing page draws
 * it: three kinds of stuck, each a real passage from the seed library with the
 * author's own words about it, and the version that was accepted for it.
 * "See the one that was kept" turns the stuck passage into the kept one, and
 * the note beside it from the author's ask into the helper's.
 *
 * Tabs are a `tablist` with arrow keys between them; the passage and the note
 * are a live region, so a screen reader hears what changed when it changes.
 */
export function Demo({ examples }: { examples: readonly Example[] }) {
  const [index, setIndex] = useState(0)
  const [kept, setKept] = useState(false)
  const id = useId()
  const example = examples[index] ?? examples[0]
  if (!example) return null

  const choose = (next: number) => {
    setIndex((next + examples.length) % examples.length)
    setKept(false)
  }

  return (
    <div className="rounded-[18px] border border-rule bg-card p-5 shadow-card sm:p-6">
      <div
        role="tablist"
        aria-label="Three kinds of stuck"
        className="flex flex-wrap gap-2"
        onKeyDown={(event) => {
          if (event.key !== 'ArrowRight' && event.key !== 'ArrowLeft') return
          event.preventDefault()
          const next = index + (event.key === 'ArrowRight' ? 1 : -1)
          choose(next)
          const tabs = event.currentTarget.querySelectorAll<HTMLButtonElement>('[role="tab"]')
          tabs[(next + examples.length) % examples.length]?.focus()
        }}
      >
        {examples.map((entry, position) => (
          <button
            key={entry.id}
            type="button"
            role="tab"
            id={`${id}-tab-${entry.id}`}
            aria-selected={position === index}
            aria-controls={`${id}-panel`}
            tabIndex={position === index ? 0 : -1}
            onClick={() => choose(position)}
            className={cn(
              'inline-flex min-h-10 items-center rounded-full border px-4 text-[14px] font-semibold transition-colors',
              position === index
                ? 'border-ink bg-ink text-white'
                : 'border-rule-strong bg-card text-ink-soft hover:border-ink-faint/50 hover:text-ink',
            )}
          >
            {entry.label}
          </button>
        ))}
      </div>

      <div
        id={`${id}-panel`}
        role="tabpanel"
        aria-labelledby={`${id}-tab-${example.id}`}
        aria-live="polite"
        className="mt-5 grid items-start gap-0 sm:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)]"
      >
        <figure className="m-0 min-h-[230px] rounded-xl border border-rule bg-paper px-5 py-6 sm:px-6">
          <figcaption className="text-[12px] font-semibold tracking-[0.04em] text-ink-faint uppercase">
            {example.source}
          </figcaption>
          <p
            className={cn(
              '-mx-2 mt-3.5 rounded-md px-2 py-1.5 font-manuscript text-[17.5px] leading-[1.7] text-ink transition-colors duration-200',
              kept
                ? 'bg-leaf-wash shadow-[inset_0_-2px_0_var(--color-leaf)]'
                : 'bg-marigold-wash shadow-[inset_0_-2px_0_var(--color-marigold)]',
            )}
          >
            {kept ? example.after : example.before}
          </p>
        </figure>

        <div className="flex items-start pt-4 sm:pt-20">
          <div
            aria-hidden
            className={cn(
              'relative mt-6 hidden h-0.5 w-6 shrink-0 sm:block',
              kept ? 'bg-leaf' : 'bg-marigold',
            )}
          >
            <span
              className={cn(
                'absolute -top-[3px] -left-1 size-2 rounded-full',
                kept ? 'bg-leaf' : 'bg-marigold',
              )}
            />
          </div>
          <div
            className={cn(
              'flex-1 rounded-[14px] border px-4 pt-4 pb-3.5',
              kept ? 'border-leaf-edge bg-leaf-tint' : 'border-marigold-edge bg-marigold-tint',
            )}
          >
            <p
              className={cn(
                'text-[11px] font-extrabold tracking-[0.12em] uppercase',
                kept ? 'text-leaf-ink' : 'text-marigold-ink',
              )}
            >
              {kept ? 'Accepted · credited for good' : `Stuck · ${example.kind}`}
            </p>
            <p className="mt-2 text-[14px] leading-relaxed text-ink">
              {kept ? example.note : example.said}
            </p>
            <p className="mt-3 text-[12.5px] text-ink-soft">
              {kept
                ? 'An example contributor, accepted into the main draft'
                : 'The author, asking for help'}
            </p>
          </div>
        </div>
      </div>

      <div className="mt-5 flex flex-wrap items-center justify-between gap-3 border-t border-rule-soft pt-4">
        <p className="text-[13px] text-ink-faint">
          {kept
            ? 'The writer is credited in the story and in every export.'
            : 'Another writer sent their own version of exactly this passage.'}
        </p>
        <Button
          variant={kept ? 'secondary' : 'primary'}
          size="sm"
          onClick={() => setKept((was) => !was)}
        >
          {kept ? 'Show the stuck version' : 'See the one that was kept'}
        </Button>
      </div>
    </div>
  )
}
