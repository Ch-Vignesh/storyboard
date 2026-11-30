'use client'

import { cn } from '@storyboard/ui/cn'
import { useState } from 'react'

import Link from '@/components/link'
import { StoryCover } from '@/components/story-cover'

/**
 * Phase 16, item C.2 — the ink panel beside the way in, as the SignIn board
 * draws it, with one change (decision 0054, "nothing invented"): the board
 * quoted passages accepted from people who do not exist; this quotes the
 * opening lines of the public-domain stories in the library, which anyone can
 * read and help with, and says so.
 *
 * The lines are the seed's own (`packages/db/prisma/seed`), so the link leads
 * to the words quoted. Decorative to a sighted reader and plain text to a
 * screen reader: a landmark of its own, after the form.
 */
const LINES = [
  {
    text: 'It is a truth universally acknowledged, that a single man in possession of a good fortune must be in want of a wife.',
    title: 'Pride and Prejudice',
    author: 'Jane Austen, 1813',
    type: 'NOVEL',
    slug: 'pride-and-prejudice-seedpride01',
  },
  {
    text: 'It is very seldom that mere ordinary people like John and myself secure ancestral halls for the summer.',
    title: 'The Yellow Wallpaper',
    author: 'Charlotte Perkins Gilman, 1892',
    type: 'SHORT_STORY',
    slug: 'the-yellow-wallpaper-seedyellow1',
  },
  {
    text: 'You will rejoice to hear that no disaster has accompanied the commencement of an enterprise which you have regarded with such evil forebodings.',
    title: 'Frankenstein',
    author: 'Mary Shelley, 1818',
    type: 'NOVEL',
    slug: 'frankenstein-seedfrank01',
  },
] as const

export function LibraryPanel() {
  const [shown, setShown] = useState(0)
  const line = LINES[shown] ?? LINES[0]

  return (
    <aside
      aria-label="From the library"
      data-surface="ink"
      className="relative flex flex-col justify-center overflow-hidden bg-ink px-6 py-12 text-white sm:px-12 lg:sticky lg:top-0 lg:h-screen lg:w-[46%] lg:max-w-[640px] lg:px-16 print:hidden"
    >
      <span
        aria-hidden
        className="absolute -top-20 -right-8 font-display text-[420px] leading-none font-bold text-marigold opacity-[0.07]"
      >
        &ldquo;
      </span>
      <div className="relative max-w-[520px]">
        <p className="text-[12px] font-bold tracking-[0.14em] text-marigold uppercase">
          From the library
        </p>
        <blockquote className="m-0 mt-5">
          <p className="font-manuscript text-[clamp(1.4rem,2.4vw,1.85rem)] leading-[1.5] text-white">
            {line.text}
          </p>
        </blockquote>
        <div className="mt-8 flex items-center gap-3.5 rounded-[14px] border border-white/10 bg-white/6 px-4 py-3.5">
          <StoryCover title={line.title} type={line.type} variant="mini" />
          <p className="min-w-0 flex-1 text-[14px] leading-snug text-frame-soft">
            <span className="block font-semibold text-white">{line.title}</span>
            {line.author} · an example story anyone can read and help with
          </p>
          <Link
            href={`/s/${line.slug}`}
            className="shrink-0 text-[14px] font-semibold text-marigold no-underline hover:text-white"
          >
            Read it<span className="sr-only">: {line.title}</span>
          </Link>
        </div>
        <div className="mt-6 -ml-1 flex">
          {LINES.map((entry, index) => (
            // A 24 px target around an 8 px dot (WCAG 2.2, 2.5.8).
            <button
              key={entry.slug}
              type="button"
              aria-label={`Show the opening of ${entry.title}`}
              aria-pressed={index === shown}
              onClick={() => setShown(index)}
              className="group flex h-8 min-w-8 items-center justify-center px-1"
            >
              <span
                className={cn(
                  'block h-2 rounded-full transition-[width,background-color] duration-200',
                  index === shown ? 'w-7 bg-marigold' : 'w-2 bg-white/30 group-hover:bg-white/50',
                )}
              />
            </button>
          ))}
        </div>
      </div>
    </aside>
  )
}
