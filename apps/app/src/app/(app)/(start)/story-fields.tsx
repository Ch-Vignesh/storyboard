'use client'

import { Notice } from '@storyboard/ui/components/notice'
import { cn } from '@storyboard/ui/cn'

import { flavourForStoryType } from '@/lib/doc/schema'
import { STORYBOARD_GENRES } from '@/lib/schemas/constants'
import {
  GENRE_COPY,
  STORY_TYPES,
  VISIBILITY_COPY,
  type StoryTypeValue,
} from '@/lib/schemas/storyboard'

/**
 * Phase 16, item C.10 — what a new story asks, drawn once for starting one
 * and for bringing one in, as the NewStory board draws it: the types as
 * cards with their format, the genres as pills in the order picked, and who
 * can read it as two cards with the warning beside public.
 */

/** A choice drawn as a card: the radio itself is hidden, its focus is not. */
const choiceCard = (on: boolean) =>
  cn(
    'flex cursor-pointer rounded-[12px] border transition-colors has-focus-visible:ring-3 has-focus-visible:ring-(--color-focus)',
    on
      ? 'border-cobalt bg-cobalt-tint shadow-[inset_0_0_0_1px_var(--color-cobalt)]'
      : 'border-rule-strong bg-card hover:border-ink-faint/50',
  )

const legendClass = 'text-[14px] font-semibold text-ink'

/** "What is it?" — one card a type, its format under its name (FR-2.1, decision 0040). */
export function StoryTypeChoice({
  value,
  onChange,
  name,
  children,
}: {
  value: StoryTypeValue
  onChange: (type: StoryTypeValue) => void
  /** The radios' name, unique on the page. */
  name: string
  /** Said under the cards: what a choice would cost (item 8.4). */
  children?: React.ReactNode
}) {
  return (
    <fieldset>
      <legend className={legendClass}>What is it?</legend>
      <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-3">
        {STORY_TYPES.map((type) => {
          const on = value === type.value
          return (
            <label
              key={type.value}
              className={cn(choiceCard(on), 'relative flex-col px-3.5 py-2.5')}
            >
              {/* Transparent, over the whole card: a press anywhere on it is
                  a press on the radio itself, which a screen reader reads. */}
              <input
                type="radio"
                name={name}
                value={type.value}
                checked={on}
                onChange={() => onChange(type.value)}
                className="absolute inset-0 size-full cursor-pointer appearance-none opacity-0"
              />
              <span className="text-[14px] font-semibold text-ink">{type.label}</span>
              <span className={cn('text-[12px]', on ? 'text-cobalt-ink' : 'text-ink-faint')}>
                {flavourForStoryType(type.value) === 'screenplay' ? 'Script formatting' : 'Prose'}
              </span>
            </label>
          )
        })}
      </div>
      {children}
    </fieldset>
  )
}

/** One to three genres (FR-2.1); past three the rest wait until one is taken off. */
export function GenrePicker({
  genres,
  value,
  onToggle,
  describedBy,
}: {
  genres: ReadonlyArray<{ id: string; name: string }>
  value: readonly string[]
  onToggle: (id: string) => void
  /** The id of a sentence about the choice, such as "choose at least one". */
  describedBy?: string
}) {
  return (
    <fieldset aria-describedby={describedBy}>
      <legend className={legendClass}>
        Genres <span className="font-normal text-ink-faint">({GENRE_COPY.hint})</span>
      </legend>
      <ul className="mt-2.5 flex list-none flex-wrap gap-2 p-0">
        {genres.map((genre) => {
          const selected = value.includes(genre.id)
          const full = !selected && value.length >= STORYBOARD_GENRES.max
          return (
            <li key={genre.id}>
              <button
                type="button"
                aria-pressed={selected}
                disabled={full}
                onClick={() => onToggle(genre.id)}
                className={cn(
                  'min-h-10 rounded-full border px-3.5 text-[14px] font-semibold transition-colors',
                  selected
                    ? 'border-ink bg-ink text-white'
                    : 'border-rule-strong bg-card text-ink-soft hover:border-ink-faint/50 hover:text-ink disabled:opacity-45 disabled:hover:border-rule-strong disabled:hover:text-ink-soft',
                )}
              >
                {genre.name}
              </button>
            </li>
          )
        })}
      </ul>
    </fieldset>
  )
}

/** Public or private (FR-2.1), with FR-13.6's warning beside public. */
export function VisibilityChoice({
  value,
  onChange,
  name,
}: {
  value: 'PUBLIC' | 'PRIVATE'
  onChange: (visibility: 'PUBLIC' | 'PRIVATE') => void
  name: string
}) {
  return (
    <fieldset>
      <legend className={legendClass}>Who can read it?</legend>
      <div className="mt-2.5 grid gap-2 sm:grid-cols-2">
        {(['PUBLIC', 'PRIVATE'] as const).map((option) => {
          const copy = option === 'PUBLIC' ? VISIBILITY_COPY.public : VISIBILITY_COPY.private
          const on = value === option
          return (
            <label key={option} className={cn(choiceCard(on), 'items-start gap-3 px-4 py-3')}>
              <input
                type="radio"
                name={name}
                value={option}
                checked={on}
                onChange={() => onChange(option)}
                className="mt-1 size-4 shrink-0 accent-cobalt"
              />
              <span>
                <span className="block text-[14px] font-semibold text-ink">{copy.label}</span>
                <span className="mt-0.5 block text-[13px] leading-relaxed text-ink-soft">
                  {copy.summary}
                </span>
              </span>
            </label>
          )
        })}
      </div>
      {/* FR-13.6 — said plainly, at the moment the choice is made, and not
          tucked behind a link. It is the honest answer to a real risk. */}
      {value === 'PUBLIC' ? (
        <Notice tone="warning" className="mt-3">
          {VISIBILITY_COPY.copyingRisk}
        </Notice>
      ) : null}
    </fieldset>
  )
}
