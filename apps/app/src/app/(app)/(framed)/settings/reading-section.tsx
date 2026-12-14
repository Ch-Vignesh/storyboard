'use client'

import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'

import { PageChoice } from '@/components/reading-controls'
import { applyReading, themeFrom } from '@/lib/reading'
import { READING_LINE_HEIGHT, READING_TYPE_SCALE } from '@/lib/schemas/constants'
import { useTRPC } from '@/trpc/client'

import { SettingsCard } from './settings-card'

/** Screen 16 — how manuscripts are set for you (NFR-5), and the page (R-2). */
export function ReadingSection() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const { data: settings } = useSuspenseQuery(trpc.settings.get.queryOptions())
  const setReading = useMutation(
    trpc.user.setReadingPreferences.mutationOptions({
      onSuccess: (saved) => {
        // Item 7.5 — this device's copy too, so the next page is drawn at it.
        applyReading(saved)
        // And the reader's copy of the account's choice: kept as it was, it
        // put the old page back on the next story opened (2026-12-05 audit).
        queryClient.setQueryData(trpc.user.readingPreferences.queryKey(), saved)
        return queryClient.invalidateQueries({ queryKey: trpc.settings.get.queryKey() })
      },
    }),
  )

  const row =
    'flex flex-wrap items-center justify-between gap-x-6 gap-y-2.5 border-t border-rule-soft py-4'

  return (
    <SettingsCard id="reading" title="Reading">
      <p className="mt-1.5 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
        How manuscripts are set for you. Saved to your account, so it follows you to any device.
      </p>

      <div className="mt-4">
        <div className={row}>
          <label htmlFor="type-scale" className="text-[15px] font-bold text-ink">
            Type size
            <span className="mt-0.5 block text-[13.5px] font-normal text-ink-soft tabular-nums">
              {settings.user.readingTypeScale}%
            </span>
          </label>
          <input
            id="type-scale"
            type="range"
            className="w-full accent-cobalt sm:w-[220px]"
            min={READING_TYPE_SCALE.min}
            max={READING_TYPE_SCALE.max}
            step={READING_TYPE_SCALE.step}
            defaultValue={settings.user.readingTypeScale}
            onChange={(event) => setReading.mutate({ typeScale: Number(event.target.value) })}
          />
        </div>

        <div className={row}>
          <label htmlFor="line-height" className="text-[15px] font-bold text-ink">
            Line spacing
            <span className="mt-0.5 block text-[13.5px] font-normal text-ink-soft tabular-nums">
              {(settings.user.readingLineHeight / 100).toFixed(2)}
            </span>
          </label>
          <input
            id="line-height"
            type="range"
            className="w-full accent-cobalt sm:w-[220px]"
            min={READING_LINE_HEIGHT.min}
            max={READING_LINE_HEIGHT.max}
            step={READING_LINE_HEIGHT.step}
            defaultValue={settings.user.readingLineHeight}
            onChange={(event) => setReading.mutate({ lineHeight: Number(event.target.value) })}
          />
        </div>

        {/* Phase 16, item C.6 (R-2) — the page the reader reads on. */}
        <div className={row}>
          <p id="reading-page" className="text-[15px] font-bold text-ink">
            Page
            <span className="mt-0.5 block text-[13.5px] font-normal text-ink-soft">
              Paper, sepia, or night, in the reader
            </span>
          </p>
          <PageChoice
            labelledBy="reading-page"
            value={themeFrom(settings.user.readingTheme)}
            onChange={(theme) => setReading.mutate({ theme })}
          />
        </div>
      </div>

      {setReading.isError ? (
        <p role="alert" className="mt-2 text-[13px] text-vermilion-ink">
          {setReading.error.message}
        </p>
      ) : null}
    </SettingsCard>
  )
}
