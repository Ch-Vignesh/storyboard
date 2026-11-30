'use client'

import { Button } from '@storyboard/ui/components/button'
import { Card } from '@storyboard/ui/components/card'
import { Input } from '@storyboard/ui/components/input'
import { cn } from '@storyboard/ui/cn'
import { useSearchParams } from 'next/navigation'
import { useId, useState } from 'react'

import { AGE_FILTERS, BROWSE_SORTS, type BrowseFilters as Filters } from '@/lib/schemas/browse'
import { SUGGESTION_WORDS } from '@/lib/schemas/constants'
import { STORY_TYPES } from '@/lib/schemas/storyboard'

import { activeFilters, toggled, useFilters } from './use-filters'

type Genre = { id: string; slug: string; name: string }

/**
 * FR-11.3 — the filters, in the card beside the cards as the Browse board
 * draws it (phase 16, item C.5), written into the address so a view can be
 * linked, shared and gone back to. A fieldset per concern, every control
 * labelled, and no filter that means anything other than what it says. There
 * is no relevance slider here because there is no relevance model (FR-11.2).
 * The search is in the band above; what a request wants is the row of chips
 * over the cards. Below 1024 px the card folds behind a Filters button that
 * says how many are on, so the passages are not pushed off a phone's screen.
 */
export function BrowseFilters({ genres, filters }: { genres: Genre[]; filters: Filters }) {
  const { apply, clear } = useFilters(filters)
  const search = useSearchParams()
  const active = activeFilters(filters)
  const [open, setOpen] = useState(false)
  const cardId = useId()

  return (
    <aside aria-label="Filters" className="lg:sticky lg:top-6 lg:self-start">
      <Button
        variant="secondary"
        className="w-full justify-between lg:hidden"
        aria-expanded={open}
        aria-controls={cardId}
        onClick={() => setOpen((was) => !was)}
      >
        Filters{active > 0 ? ` (${String(active)} on)` : ''}
        <span aria-hidden>{open ? '−' : '+'}</span>
      </Button>
      <Card
        id={cardId}
        className={cn('mt-3 space-y-6 p-5 lg:mt-0 lg:block', open ? 'block' : 'hidden')}
      >
        <fieldset>
          <legend className={legend}>Order</legend>
          <ul className="mt-2.5 list-none space-y-0.5 p-0">
            {BROWSE_SORTS.map((sort) => (
              <li key={sort.value}>
                <label className="flex cursor-pointer items-start gap-2.5 rounded-[10px] px-2.5 py-2 text-[14px] hover:bg-well">
                  <input
                    type="radio"
                    name="sort"
                    className="mt-0.5 size-[18px] shrink-0 accent-cobalt"
                    checked={filters.sort === sort.value}
                    onChange={() => apply({ sort: sort.value })}
                  />
                  <span>
                    <span className="block font-semibold text-ink">{sort.label}</span>
                    <span className="block text-[12.5px] text-ink-faint">{sort.blurb}</span>
                  </span>
                </label>
              </li>
            ))}
          </ul>
        </fieldset>

        <fieldset>
          <legend className={legend}>Genre</legend>
          <ul className="mt-2.5 flex list-none flex-wrap gap-2 p-0">
            {genres.map((genre) => {
              const selected = filters.genreIds?.includes(genre.id) ?? false
              return (
                <li key={genre.id}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => apply({ genreIds: toggled(filters.genreIds, genre.id) })}
                    className={pill(selected)}
                  >
                    {genre.name}
                  </button>
                </li>
              )
            })}
          </ul>
        </fieldset>

        <fieldset>
          <legend className={legend}>How long</legend>
          <div className="mt-2.5 flex flex-wrap items-end gap-2 text-[13px] text-ink-faint">
            <WordBound
              id="min-words"
              label="From"
              value={filters.minWords}
              onApply={(minWords) => apply({ minWords })}
            />
            <WordBound
              id="max-words"
              label="To"
              value={filters.maxWords}
              onApply={(maxWords) => apply({ maxWords })}
            />
            <span className="pb-2.5">words</span>
          </div>
          <p className="mt-1.5 text-[12.5px] text-ink-faint">What the author is asking for.</p>
        </fieldset>

        <fieldset>
          <legend className={legend}>Opened</legend>
          <ul className="mt-2.5 flex list-none flex-wrap gap-2 p-0">
            {AGE_FILTERS.map((age) => (
              <li key={age.value}>
                <button
                  type="button"
                  aria-pressed={filters.age === age.value}
                  onClick={() => apply({ age: age.value })}
                  className={pill(filters.age === age.value)}
                >
                  {age.label}
                </button>
              </li>
            ))}
          </ul>
        </fieldset>

        <fieldset>
          <legend className={legend}>Kind of story</legend>
          <ul className="mt-2.5 flex list-none flex-wrap gap-2 p-0">
            {STORY_TYPES.map((type) => {
              const selected = filters.types?.includes(type.value) ?? false
              return (
                <li key={type.value}>
                  <button
                    type="button"
                    aria-pressed={selected}
                    onClick={() => apply({ types: toggled(filters.types, type.value) })}
                    className={pill(selected)}
                  >
                    {type.label}
                  </button>
                </li>
              )
            })}
          </ul>
        </fieldset>

        {active > 0 ? (
          <Button variant="ghost" className="w-full" onClick={clear}>
            Clear {active} {active === 1 ? 'filter' : 'filters'}
          </Button>
        ) : null}
      </Card>
      <p className="sr-only" aria-live="polite">
        {search.toString() ? 'Filters applied.' : 'No filters applied.'}
      </p>
    </aside>
  )
}

const legend = 'text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase'

/**
 * One of "How long"'s two boxes. It shows the address's number until the
 * person types, and the address's again when the address changes under it,
 * so "Clear filters" and Back empty it rather than leave a number there for
 * leaving the box to apply again (phase 16, item D.5). Enter applies it, as
 * leaving the box does; an unchanged number goes nowhere. Not keyed by the
 * value, which would take the focus away each time it applied.
 */
function WordBound({
  id,
  label,
  value,
  onApply,
}: {
  id: string
  label: string
  value: number | undefined
  onApply: (next: number | undefined) => void
}) {
  // What was typed, forgotten whenever the address's number changes: after it
  // applies, after "Clear filters", after Back. Keyed on the number alone it
  // came back: cleared to nothing, the address matched the nothing it was
  // typed over, and the old number showed again.
  const [draft, setDraft] = useState<string | null>(null)
  const [seen, setSeen] = useState(value)
  if (seen !== value) {
    setSeen(value)
    setDraft(null)
  }
  const text = draft ?? value?.toString() ?? ''

  function commit() {
    const next = text.trim() === '' ? undefined : Number(text)
    if (next !== undefined && !Number.isFinite(next)) return
    if (next !== value) onApply(next)
  }

  return (
    <div className="space-y-1">
      <label htmlFor={id} className="block text-[12.5px]">
        {label}
      </label>
      <Input
        id={id}
        type="number"
        className="h-10 w-24"
        min={SUGGESTION_WORDS.floor}
        max={SUGGESTION_WORDS.ceiling}
        value={text}
        onChange={(event) => setDraft(event.target.value)}
        onBlur={commit}
        onKeyDown={(event) => {
          if (event.key === 'Enter') {
            event.preventDefault()
            commit()
          }
        }}
      />
    </div>
  )
}

/** A filter that is on or off: the Browse board's pill, ink when on. */
export function pill(on: boolean): string {
  return cn(
    'inline-flex min-h-10 items-center gap-2 rounded-full border px-3.5 text-[13.5px] font-semibold transition-colors',
    on
      ? 'border-ink bg-ink text-white hover:text-white'
      : 'border-rule-strong bg-card text-ink-soft hover:border-ink-faint/50 hover:text-ink',
  )
}
