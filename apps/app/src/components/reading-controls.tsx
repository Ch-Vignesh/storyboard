'use client'

import { cn } from '@storyboard/ui/cn'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useEffect, useId, useState } from 'react'

import { HeaderPopover } from '@/components/header-popover'
import {
  applyReading,
  READING_THEME_LABELS,
  READING_THEMES,
  type Reading,
  type ReadingTheme,
} from '@/lib/reading'
import { READING_LINE_HEIGHT, READING_TYPE_SCALE } from '@/lib/schemas/constants'
import { useTRPC } from '@/trpc/client'

/** Each page's swatch, drawn in that page's own ground and ink. */
const SWATCH: Record<ReadingTheme, string> = {
  paper: 'bg-paper text-ink',
  sepia: 'bg-sepia text-sepia-ink',
  night: 'bg-night text-night-ink',
}

/**
 * Phase 16, item C.6 (R-2) — paper, sepia or night, as three swatches. Used
 * by the reader's Reading panel and by settings, so the two never drift.
 */
export function PageChoice({
  value,
  onChange,
  labelledBy,
}: {
  value: ReadingTheme
  onChange: (theme: ReadingTheme) => void
  /** The id of the words that name the choice ("Page"). */
  labelledBy: string
}) {
  return (
    <div role="group" aria-labelledby={labelledBy} className="flex gap-2.5">
      {READING_THEMES.map((theme) => (
        <button
          key={theme}
          type="button"
          aria-pressed={value === theme}
          onClick={() => onChange(theme)}
          className="group flex flex-col items-center gap-1.5 rounded-[12px] text-[12px] font-semibold text-ink-soft"
        >
          <span
            aria-hidden
            className={cn(
              'flex size-11 items-center justify-center rounded-[12px] border-2 font-manuscript text-[15px] font-bold transition-colors',
              SWATCH[theme],
              // Chosen: a cobalt ring outside a white one, which shows on the
              // night swatch too (cobalt on it alone is 2.6:1).
              value === theme
                ? 'border-card shadow-[0_0_0_2px_var(--color-cobalt)]'
                : 'border-rule-strong group-hover:border-ink-faint',
            )}
          >
            Aa
          </span>
          <span className={value === theme ? 'text-ink' : undefined}>
            {READING_THEME_LABELS[theme]}
          </span>
        </button>
      ))}
    </div>
  )
}

/**
 * NFR-5 — adjustable type size and line height, persisted per user so they
 * follow the reader between devices (decision 0009); and, since phase 16
 * (item C.6, R-2), the page they read on.
 *
 * The values are custom properties and an attribute on the document root,
 * which the `.manuscript` and `.reading-page` rules in globals.css read, so
 * the reader re-renders nothing when they change: the browser repaints, and
 * that is all.
 *
 * Phase 14, item 7.5 — the page arrives already set, from the `reading` cookie
 * the root layout reads, and `initial` is that same value, so nothing is
 * applied on load and the text no longer jumps. A guest gets the controls
 * too, kept on this device; a signed-in reader's account is the record, and a
 * device that has not seen their setting yet takes it once, when it arrives.
 */
export function ReadingControls({ initial, signedIn }: { initial: Reading; signedIn: boolean }) {
  const trpc = useTRPC()
  const pageLabel = useId()
  // What this person chose on this page, if anything; until then, their
  // account's setting once it arrives, and the page's own before that.
  const [chosen, setChosen] = useState<Reading | null>(null)

  const saved = useQuery({
    ...trpc.user.readingPreferences.queryOptions(),
    enabled: signedIn,
  })
  const queryClient = useQueryClient()
  const save = useMutation(trpc.user.setReadingPreferences.mutationOptions())
  const account = saved.data ?? null
  const reading = chosen ?? account ?? initial

  const accountScale = account?.typeScale
  const accountHeight = account?.lineHeight
  const accountTheme = account?.theme
  useEffect(() => {
    if (chosen || accountScale === undefined || accountHeight === undefined || !accountTheme) {
      return
    }
    // Only when this device's copy differs: otherwise there is nothing to do.
    if (
      accountScale === initial.typeScale &&
      accountHeight === initial.lineHeight &&
      accountTheme === initial.theme
    ) {
      return
    }
    applyReading({ typeScale: accountScale, lineHeight: accountHeight, theme: accountTheme })
  }, [
    chosen,
    accountScale,
    accountHeight,
    accountTheme,
    initial.typeScale,
    initial.lineHeight,
    initial.theme,
  ])

  function change(next: Partial<Reading>) {
    const value = { ...reading, ...next }
    setChosen(value)
    // Applied at once; a reading control that waits for a round trip feels
    // broken. A save that fails leaves this device set, which is still right.
    applyReading(value)
    if (signedIn) {
      // The account's copy here as well, at once. Left as it was, the next
      // chapter (a fresh shell, nothing chosen yet) read the old value, put
      // the old page back and wrote it into the cookie (2026-12-05 audit).
      queryClient.setQueryData(trpc.user.readingPreferences.queryKey(), value)
      save.mutate(next)
    }
  }

  return (
    <HeaderPopover
      title="Reading settings"
      label={
        <>
          <span aria-hidden className="font-display text-[17px] leading-none font-semibold">
            Aa
          </span>
          <span className="max-sm:sr-only">Reading</span>
        </>
      }
      buttonClassName="inline-flex min-h-10 items-center gap-2 rounded-control px-3 text-[14px] font-semibold text-ink-soft transition-colors hover:bg-mist hover:text-ink"
      openClassName="bg-mist text-ink"
      panelClassName="p-[18px]"
    >
      <p className="text-[15px] font-bold text-ink">Reading</p>
      <div className="mt-4">
        <label
          htmlFor="type-scale"
          className="flex items-baseline justify-between text-[13px] text-ink-soft"
        >
          Type size
          <span className="font-bold text-ink tabular-nums">{reading.typeScale}%</span>
        </label>
        <input
          id="type-scale"
          type="range"
          className="mt-1.5 w-full accent-cobalt"
          min={READING_TYPE_SCALE.min}
          max={READING_TYPE_SCALE.max}
          step={READING_TYPE_SCALE.step}
          value={reading.typeScale}
          onChange={(event) => {
            change({ typeScale: Number(event.target.value) })
          }}
        />
      </div>

      <div className="mt-3">
        <label
          htmlFor="line-height"
          className="flex items-baseline justify-between text-[13px] text-ink-soft"
        >
          Line spacing
          <span className="font-bold text-ink tabular-nums">
            {(reading.lineHeight / 100).toFixed(2)}
          </span>
        </label>
        <input
          id="line-height"
          type="range"
          className="mt-1.5 w-full accent-cobalt"
          min={READING_LINE_HEIGHT.min}
          max={READING_LINE_HEIGHT.max}
          step={READING_LINE_HEIGHT.step}
          value={reading.lineHeight}
          onChange={(event) => {
            change({ lineHeight: Number(event.target.value) })
          }}
        />
      </div>

      <p id={pageLabel} className="mt-3.5 text-[13px] text-ink-soft">
        Page
      </p>
      <div className="mt-2">
        <PageChoice
          value={reading.theme}
          labelledBy={pageLabel}
          onChange={(theme) => {
            change({ theme })
          }}
        />
      </div>

      <p className="mt-3.5 text-[12px] leading-relaxed text-ink-faint">
        {signedIn
          ? 'Saved to your account, so it follows you to any device you read on.'
          : 'Kept on this device. Sign in and it follows you to any device you read on.'}
      </p>
    </HeaderPopover>
  )
}
