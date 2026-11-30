'use client'

import { cn } from '@storyboard/ui/cn'
import { Button } from '@storyboard/ui/components/button'
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useState } from 'react'

import { PINNED_GENRES_MIN } from '@/lib/schemas/constants'
import { useTRPC } from '@/trpc/client'

import { DefaultVisibility } from './default-visibility'
import { SettingBlock, SettingsCard } from './settings-card'

/**
 * Screen 16 — the genres your Home leads with (FR-11.2), and what a new story
 * starts as (item 3.15). The board's languages wait for phase 15.
 */
export function WritingSection() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const { data: settings } = useSuspenseQuery(trpc.settings.get.queryOptions())
  const { data: allGenres } = useSuspenseQuery(trpc.user.genres.queryOptions())
  const [genreIds, setGenreIds] = useState<string[]>(settings.pinnedGenreIds)

  const updateGenres = useMutation(
    trpc.settings.updateGenres.mutationOptions({
      onSuccess: () => queryClient.invalidateQueries({ queryKey: trpc.settings.get.queryKey() }),
    }),
  )

  const toggleGenre = (id: string) =>
    setGenreIds((current) =>
      current.includes(id) ? current.filter((value) => value !== id) : [...current, id],
    )
  const genresShort = PINNED_GENRES_MIN - genreIds.length

  return (
    <SettingsCard id="writing" title="Writing">
      <div className="mt-4">
        <h3 className="text-[15px] font-bold text-ink">Genres</h3>
        <p className="mt-1 max-w-measure text-[13.5px] leading-relaxed text-ink-soft">
          These decide which stuck passages your dashboard shows you, and nothing else. There is no
          ranking behind them.
        </p>

        <ul className="mt-3.5 flex flex-wrap gap-2">
          {allGenres.map((genre) => {
            const rank = genreIds.indexOf(genre.id)
            const selected = rank !== -1
            return (
              <li key={genre.id}>
                <button
                  type="button"
                  aria-pressed={selected}
                  onClick={() => toggleGenre(genre.id)}
                  className={cn(
                    'flex min-h-9 items-center gap-1.5 rounded-full border px-3.5 text-[13.5px] font-semibold transition-colors',
                    selected
                      ? 'border-cobalt bg-cobalt-wash text-cobalt-ink'
                      : 'border-rule-strong bg-card text-ink-soft hover:border-ink-faint hover:text-ink',
                  )}
                >
                  {selected ? (
                    <span
                      aria-hidden
                      className="flex size-[18px] items-center justify-center rounded-full bg-cobalt text-[10.5px] font-bold text-white"
                    >
                      {rank + 1}
                    </span>
                  ) : null}
                  {genre.name}
                </button>
              </li>
            )
          })}
        </ul>

        <div className="mt-4 flex flex-wrap items-center gap-3">
          <Button
            variant="primary"
            disabled={genresShort > 0 || updateGenres.isPending}
            onClick={() => updateGenres.mutate({ genreIds })}
          >
            {updateGenres.isPending ? 'Saving' : 'Save genres'}
          </Button>
          <span role="status" aria-live="polite" className="text-[13px] text-ink-faint">
            {genresShort > 0
              ? `Pick ${String(genresShort)} more.`
              : updateGenres.isSuccess
                ? 'Saved.'
                : `${String(genreIds.length)} pinned.`}
          </span>
        </div>
      </div>

      {/* Item 3.15 — which option the create form and the import start on. */}
      <SettingBlock title="New stories start as">
        <DefaultVisibility value={settings.user.defaultVisibility} />
      </SettingBlock>
    </SettingsCard>
  )
}
