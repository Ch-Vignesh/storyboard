'use client'

import { cardClass, interactiveCardClass } from '@storyboard/ui/components/card'
import { Chip } from '@storyboard/ui/components/chip'
import { cn } from '@storyboard/ui/cn'
import { Button } from '@storyboard/ui/components/button'
import { Input } from '@storyboard/ui/components/input'
import { Label } from '@storyboard/ui/components/label'
import { Select } from '@storyboard/ui/components/select'
import { segmentClass, segmentedClass } from '@storyboard/ui/components/tabs'
import { Textarea } from '@storyboard/ui/components/textarea'
import { useMutation, useQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useState, type ReactNode } from 'react'

import Link from '@/components/link'
import {
  REQUEST_ASK_WORDS,
  REQUEST_CONTEXT_SECTIONS,
  REQUEST_EXTRAS,
  REQUEST_PRE_CONTEXT_WORDS,
  REQUEST_TITLE_MAX_CHARS,
  SUGGESTION_WORDS,
} from '@/lib/schemas/constants'
import {
  PROSE_KINDS,
  REQUEST_KINDS,
  WORD_BOUNDS_SENTENCE,
  countWords,
  type RequestKind,
} from '@/lib/schemas/help'
import { REQUEST_KIND_TONE, REQUEST_KIND_TOP } from '@/lib/tones'
import { useTRPC } from '@/trpc/client'

type SectionOption = { id: string; lineageId: string; wordCount: number; label: string }

/** Item 6.1 — the request being changed, when the form is the edit page. */
export type RequestEdit = {
  requestId: string
  kind: RequestKind
  sectionId: string
  initial: {
    title: string
    ask: string
    preContext: string
    toneNotes: string
    characterNotes: string
    constraints: string[]
    readingList: string[]
    minWords: number
    maxWords: number
  }
}

export function OpenRequestForm({
  slug,
  sections,
  initialSectionId,
  edit,
  aside,
}: {
  slug: string
  sections: SectionOption[]
  initialSectionId?: string
  /** Item 6.1 — set, the form changes this request instead of opening one. */
  edit?: RequestEdit
  /** Phase 16 (the AskForHelp board) — what happens next, beside the form once a kind is chosen. */
  aside?: ReactNode
}) {
  const trpc = useTRPC()
  const router = useRouter()

  const [kind, setKind] = useState<RequestKind | null>(edit?.kind ?? null)
  const [sectionId, setSectionId] = useState(
    edit?.sectionId ?? initialSectionId ?? sections[0]?.id ?? '',
  )
  const [title, setTitle] = useState(edit?.initial.title ?? '')
  const [ask, setAsk] = useState(edit?.initial.ask ?? '')

  // FR-5.4, amended by decision 0057 — the story so far, written here or taken
  // from up to REQUEST_CONTEXT_SECTIONS of the sections before the one asked
  // about, the nearest ticked to begin with. Changing a request starts from
  // the words it has.
  const at = sections.findIndex((section) => section.id === sectionId)
  const earlier = at > 0 ? sections.slice(0, at) : []
  const [picked, setPicked] = useState<string[]>(
    edit ? [] : earlier.slice(-1).map((section) => section.id),
  )
  const [written, setWritten] = useState(edit?.initial.preContext ?? '')
  // The author's own choice between the two, once they make one. Until then
  // it follows the section: taken from earlier sections where there are some
  // and nothing has been written here yet. It was decided once, on arrival,
  // and most ways in arrive on the first section, with nothing before it, so
  // the form stayed on "Write it myself" (2026-12-05 audit).
  const [contextChoice, setContextChoice] = useState<'sections' | 'written' | null>(
    edit ? 'written' : null,
  )
  const contextFrom =
    contextChoice ?? (earlier.length > 0 && written.trim() === '' ? 'sections' : 'written')
  const [taken, setTaken] = useState('')
  // Typed into since the sections' words last came: a late answer must not
  // write over what the author has typed.
  const [typedOver, setTypedOver] = useState(false)
  const fromSections = contextFrom === 'sections' && earlier.length > 0
  const usable = picked.filter((id) => earlier.some((section) => section.id === id))
  const storySoFar = useQuery(
    trpc.request.storySoFar.queryOptions(
      { sectionIds: usable },
      { enabled: fromSections && usable.length > 0 },
    ),
  )
  const fillFor = storySoFar.data ? `${usable.join(',')}\n${storySoFar.data.text}` : null
  const [filledFor, setFilledFor] = useState<string | null>(null)
  if (storySoFar.data && fillFor !== filledFor && !typedOver) {
    setFilledFor(fillFor)
    setTaken(storySoFar.data.text)
  }
  // Choosing again replaces the words, even with the sections they came from
  // last time; choosing none leaves nothing taken.
  function choose(next: string[]) {
    setPicked(next)
    setTypedOver(false)
    setFilledFor(null)
    if (next.length === 0) setTaken('')
  }
  const preContext = fromSections ? taken : written
  const [toneNotes, setToneNotes] = useState(edit?.initial.toneNotes ?? '')
  const [characterNotes, setCharacterNotes] = useState(edit?.initial.characterNotes ?? '')
  const [constraints, setConstraints] = useState<string[]>(edit?.initial.constraints ?? [])
  const [constraintDraft, setConstraintDraft] = useState('')
  const [readingList, setReadingList] = useState<string[]>(edit?.initial.readingList ?? [])
  const [minWords, setMinWords] = useState<number>(
    edit?.initial.minWords ?? SUGGESTION_WORDS.defaultMin,
  )
  const [maxWords, setMaxWords] = useState<number>(
    edit?.initial.maxWords ?? SUGGESTION_WORDS.defaultMax,
  )

  const create = useMutation(
    trpc.request.create.mutationOptions({
      onSuccess: (request) => router.push(`/s/${slug}/help/${request.publicId}`),
    }),
  )
  const update = useMutation(
    trpc.request.update.mutationOptions({
      onSuccess: (request) => {
        router.push(`/s/${slug}/help/${request.publicId}`)
        router.refresh()
      },
    }),
  )
  const busy = create.isPending || update.isPending
  const failure = create.error ?? update.error

  const wantsProse = kind !== null && PROSE_KINDS.includes(kind)
  const askWords = countWords(ask)
  const preContextWords = countWords(preContext)

  const ready =
    kind !== null &&
    sectionId !== '' &&
    title.trim().length > 0 &&
    askWords >= REQUEST_ASK_WORDS.min &&
    askWords <= REQUEST_ASK_WORDS.max &&
    (!wantsProse ||
      (preContextWords >= REQUEST_PRE_CONTEXT_WORDS.min &&
        preContextWords <= REQUEST_PRE_CONTEXT_WORDS.max)) &&
    (!wantsProse || (withinBounds(minWords) && withinBounds(maxWords) && minWords <= maxWords))

  // FR-5.2 — the kind picker comes first and the form changes behind it.
  if (kind === null) {
    return (
      <div className="mt-8 grid gap-3 md:grid-cols-3">
        {REQUEST_KINDS.map((option) => (
          <button
            key={option.value}
            type="button"
            onClick={() => setKind(option.value)}
            className={cn(
              cardClass,
              interactiveCardClass,
              'flex flex-col border-t-[5px] px-5 py-4 text-left',
              REQUEST_KIND_TOP[option.value],
            )}
          >
            <span className="block font-display text-[21px] leading-snug font-semibold text-ink">
              {option.label}
            </span>
            <span className="mt-1.5 block text-[14px] leading-relaxed text-ink-soft">
              {option.blurb}
            </span>
            <span className="mt-auto block pt-3 text-[12.5px] text-ink-faint">
              {option.returns === 'prose'
                ? 'People send you prose you can accept into the draft.'
                : 'People send you ideas. Nothing gets written into your draft.'}
            </span>
          </button>
        ))}
      </div>
    )
  }

  const chosen = REQUEST_KINDS.find((option) => option.value === kind)!

  const form = (
    <form
      className={cn(cardClass, 'space-y-7 px-5 py-6 sm:px-7 sm:py-7', aside ? null : 'mt-8')}
      onSubmit={(event) => {
        event.preventDefault()
        if (!ready) return
        const fields = {
          title: title.trim(),
          ask: ask.trim(),
          preContext: wantsProse ? preContext.trim() : undefined,
          toneNotes: toneNotes.trim() || undefined,
          characterNotes: characterNotes.trim() || undefined,
          constraints: constraints.length > 0 ? constraints : undefined,
          readingList: readingList.length > 0 ? readingList : undefined,
          minWords,
          maxWords,
        }
        if (edit) update.mutate({ requestId: edit.requestId, ...fields })
        else create.mutate({ sectionId, kind, ...fields })
      }}
    >
      <div className="flex flex-wrap items-center justify-between gap-3 border-b border-rule-soft pb-4">
        <Chip tone={REQUEST_KIND_TONE[chosen.value]}>{chosen.label}</Chip>
        {/* Item 6.1 — the kind and the section are what a request is; a change keeps them. */}
        {edit ? null : (
          <button
            type="button"
            onClick={() => setKind(null)}
            className="text-[14px] font-semibold text-cobalt hover:underline"
          >
            Change
          </button>
        )}
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="section">Which section?</Label>
        <Select
          id="section"
          value={sectionId}
          disabled={edit !== undefined}
          onChange={(event) => {
            const next = event.target.value
            setSectionId(next)
            // Words the author typed over what was taken are theirs now: kept,
            // as written by them, never replaced by the new section's
            // (2026-12-05 audit). With words already written, nothing moves.
            if (fromSections && typedOver) {
              if (written.trim() === '') {
                setWritten(taken)
                setContextChoice('written')
              }
              return
            }
            // The story so far follows: the section before the new one, ticked.
            const index = sections.findIndex((section) => section.id === next)
            const before = index > 0 ? sections[index - 1] : undefined
            choose(before ? [before.id] : [])
          }}
        >
          {sections.map((section) => (
            <option key={section.id} value={section.id}>
              {section.label} — {section.wordCount} words
            </option>
          ))}
        </Select>
      </div>

      <div className="space-y-1.5">
        <Label htmlFor="title">Title</Label>
        <Input
          id="title"
          required
          maxLength={REQUEST_TITLE_MAX_CHARS}
          aria-describedby="title-count"
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="Chapter four will not start"
        />
        <CharCounter id="title-count" count={title.length} max={REQUEST_TITLE_MAX_CHARS} />
      </div>

      {/* FR-5.3 */}
      <div className="space-y-1.5">
        <Label htmlFor="ask">What is wrong, and what do you need?</Label>
        <Textarea
          id="ask"
          rows={5}
          value={ask}
          onChange={(event) => setAsk(event.target.value)}
          placeholder="Be specific. What have you tried? What is the scene supposed to do?"
        />
        <WordCounter count={askWords} min={REQUEST_ASK_WORDS.min} max={REQUEST_ASK_WORDS.max} />
      </div>

      {/* FR-5.4 — required for the prose kinds, and the point of it is that
          nobody should have to read chapters one to three first. */}
      {wantsProse ? (
        <div className="space-y-3">
          <div className="space-y-1">
            <Label htmlFor="pre-context">The story so far</Label>
            <p className="text-[12.5px] leading-relaxed text-ink-faint">
              This is the answer to &ldquo;do I have to read everything first?&rdquo;. Someone
              should be able to help from this alone.
            </p>
          </div>

          {/* Decision 0057 — taken from earlier sections, or written. Named
              apart from "the story so far", which is the words' own label. */}
          {earlier.length > 0 ? (
            <div className={segmentedClass} role="group" aria-label="How to fill it in">
              <button
                type="button"
                aria-pressed={fromSections}
                className={segmentClass(fromSections)}
                onClick={() => setContextChoice('sections')}
              >
                Take it from earlier sections
              </button>
              <button
                type="button"
                aria-pressed={!fromSections}
                className={segmentClass(!fromSections)}
                onClick={() => setContextChoice('written')}
              >
                Write it myself
              </button>
            </div>
          ) : null}

          {fromSections ? (
            <fieldset className="space-y-2">
              <legend className="w-full text-[13.5px] font-medium text-ink">
                Which sections
                <span className="float-right text-[12.5px] font-normal text-ink-faint tabular-nums">
                  {usable.length} of {REQUEST_CONTEXT_SECTIONS}
                </span>
              </legend>
              <ul className="max-h-60 space-y-1 overflow-y-auto rounded-field border border-rule p-2.5">
                {earlier.map((section) => {
                  const on = usable.includes(section.id)
                  return (
                    <li key={section.id}>
                      <label className="flex items-center gap-2 text-[13.5px] text-ink-soft">
                        <input
                          type="checkbox"
                          className="size-4 shrink-0 accent-cobalt"
                          checked={on}
                          disabled={!on && usable.length >= REQUEST_CONTEXT_SECTIONS}
                          onChange={(event) =>
                            choose(
                              event.target.checked
                                ? [...usable, section.id]
                                : usable.filter((id) => id !== section.id),
                            )
                          }
                        />
                        <span className="min-w-0 [overflow-wrap:anywhere]">{section.label}</span>
                        <span className="ml-auto shrink-0 text-ink-faint tabular-nums">
                          {section.wordCount.toLocaleString('en-GB')} words
                        </span>
                      </label>
                    </li>
                  )
                })}
              </ul>
            </fieldset>
          ) : null}

          <Textarea
            id="pre-context"
            rows={7}
            value={preContext}
            onChange={(event) => {
              if (fromSections) {
                setTaken(event.target.value)
                setTypedOver(true)
              } else {
                setWritten(event.target.value)
              }
            }}
            placeholder={
              fromSections
                ? 'Choose a section above and its words come here.'
                : 'Enough that someone can write this passage without reading the earlier chapters.'
            }
          />
          <WordCounter
            count={preContextWords}
            min={REQUEST_PRE_CONTEXT_WORDS.min}
            max={REQUEST_PRE_CONTEXT_WORDS.max}
          />
          {fromSections ? (
            <p role="status" className="text-[12.5px] leading-relaxed text-ink-faint">
              {storySoFar.isFetching
                ? 'Taking the words from those sections…'
                : storySoFar.isError
                  ? 'Those sections’ words did not arrive. Choose again, or write it yourself.'
                  : storySoFar.data?.trimmed
                    ? `The last ${String(REQUEST_PRE_CONTEXT_WORDS.max)} words of those sections, to keep within the length. Change them if you like.`
                    : usable.length > 0
                      ? 'Taken from the sections you chose. Change them if you like; choosing again replaces them.'
                      : ''}
            </p>
          ) : null}
        </div>
      ) : null}

      {/* Side by side, and named as the request page and the composer name
          them (the AskForHelp board). Item 6.2 (FR-5.6) — the people, in their
          own box. */}
      <div className="grid gap-x-4 gap-y-7 sm:grid-cols-2">
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="tone">Tone</Label>
          <Textarea
            id="tone"
            rows={3}
            maxLength={REQUEST_EXTRAS.toneNotesMaxChars}
            aria-describedby="tone-count"
            value={toneNotes}
            onChange={(event) => setToneNotes(event.target.value)}
            placeholder="Optional. Close third person, dry, no dialogue tags beyond said."
          />
          <CharCounter
            id="tone-count"
            count={toneNotes.length}
            max={REQUEST_EXTRAS.toneNotesMaxChars}
          />
        </div>
        <div className="min-w-0 space-y-1.5">
          <Label htmlFor="characters">Characters</Label>
          <Textarea
            id="characters"
            rows={3}
            maxLength={REQUEST_EXTRAS.toneNotesMaxChars}
            aria-describedby="characters-count"
            value={characterNotes}
            onChange={(event) => setCharacterNotes(event.target.value)}
            placeholder="Optional. Ruth never explains herself; the harbourmaster before her cut pages out of the log."
          />
          <CharCounter
            id="characters-count"
            count={characterNotes.length}
            max={REQUEST_EXTRAS.toneNotesMaxChars}
          />
        </div>
      </div>

      {/* FR-5.6 — the rules render as a checklist on the composer, so the
          helper can tick them off while writing. "Must hold" is what the
          request page and the composer call them. */}
      <fieldset className="space-y-2">
        <legend className="w-full text-[13.5px] font-medium text-ink">
          Must hold
          <span className="float-right text-[12.5px] font-normal text-ink-faint tabular-nums">
            {constraints.length} of {REQUEST_EXTRAS.constraintsMax}
          </span>
        </legend>
        <p className="text-[12.5px] text-ink-faint">
          Rules a suggestion has to keep, each under {REQUEST_EXTRAS.constraintMaxChars} characters:
          &ldquo;She does not die.&rdquo; &ldquo;Stay in first person.&rdquo; Helpers tick them off
          as they write.
        </p>
        {constraints.length > 0 ? (
          <ul className="grid gap-2">
            {constraints.map((constraint, index) => (
              <li
                key={index}
                className="flex items-center gap-3 rounded-field border border-rule bg-desk px-3 py-2 text-[14px] text-ink"
              >
                <span
                  aria-hidden
                  className="inline-flex size-5 shrink-0 items-center justify-center rounded-full bg-cobalt-wash text-[12px] font-bold text-cobalt-ink"
                >
                  ✓
                </span>
                <span className="min-w-0 flex-1 [overflow-wrap:anywhere]">{constraint}</span>
                <button
                  type="button"
                  className="shrink-0 text-[12.5px] font-semibold text-ink-faint hover:text-vermilion-ink"
                  onClick={() => setConstraints((c) => c.filter((_, i) => i !== index))}
                >
                  Remove<span className="sr-only"> “{constraint}”</span>
                </button>
              </li>
            ))}
          </ul>
        ) : null}
        <div className="flex gap-2">
          <Input
            aria-label="Add a rule"
            value={constraintDraft}
            maxLength={REQUEST_EXTRAS.constraintMaxChars}
            onChange={(event) => setConstraintDraft(event.target.value)}
            onKeyDown={(event) => {
              if (event.key === 'Enter') {
                event.preventDefault()
                const value = constraintDraft.trim()
                if (value && constraints.length < REQUEST_EXTRAS.constraintsMax) {
                  setConstraints((c) => [...c, value])
                  setConstraintDraft('')
                }
              }
            }}
            placeholder="She cannot die"
          />
          <Button
            type="button"
            disabled={
              !constraintDraft.trim() || constraints.length >= REQUEST_EXTRAS.constraintsMax
            }
            onClick={() => {
              setConstraints((c) => [...c, constraintDraft.trim()])
              setConstraintDraft('')
            }}
          >
            Add
          </Button>
        </div>
      </fieldset>

      {/* FR-5.5 — suggested reading, rendered inline on the request page. */}
      <fieldset className="space-y-2">
        <legend className="text-[13.5px] font-medium text-ink">Worth reading first</legend>
        <p className="text-[12.5px] text-ink-faint">
          Optional. These appear on the request itself, in order, so nobody has to go hunting.{' '}
          <span className="tabular-nums">
            {readingList.length} of {REQUEST_EXTRAS.readingListMax}
          </span>
          {readingList.length >= REQUEST_EXTRAS.readingListMax ? ' — that is the most.' : '.'}
        </p>
        <ul className="space-y-1">
          {sections.map((section) => (
            <li key={section.lineageId}>
              <label className="flex items-center gap-2 text-[13.5px] text-ink-soft">
                <input
                  type="checkbox"
                  className="size-4 accent-cobalt"
                  checked={readingList.includes(section.lineageId)}
                  disabled={
                    !readingList.includes(section.lineageId) &&
                    readingList.length >= REQUEST_EXTRAS.readingListMax
                  }
                  onChange={(event) =>
                    setReadingList((current) =>
                      event.target.checked
                        ? [...current, section.lineageId]
                        : current.filter((id) => id !== section.lineageId),
                    )
                  }
                />
                {section.label}
              </label>
            </li>
          ))}
        </ul>
      </fieldset>

      {/* FR-5.8 — only meaningful when prose is coming back. */}
      {wantsProse ? (
        <fieldset className="space-y-2">
          <legend className="text-[13.5px] font-medium text-ink">How long should it be?</legend>
          <div className="flex items-end gap-4">
            <div className="space-y-1.5">
              <Label htmlFor="min-words">At least</Label>
              <Input
                id="min-words"
                type="number"
                className="w-28"
                min={SUGGESTION_WORDS.floor}
                max={SUGGESTION_WORDS.ceiling}
                value={minWords}
                onChange={(event) => setMinWords(Number(event.target.value))}
              />
            </div>
            <div className="space-y-1.5">
              <Label htmlFor="max-words">At most</Label>
              <Input
                id="max-words"
                type="number"
                className="w-28"
                min={SUGGESTION_WORDS.floor}
                max={SUGGESTION_WORDS.ceiling}
                value={maxWords}
                onChange={(event) => setMaxWords(Number(event.target.value))}
              />
            </div>
            <p className="pb-2 text-[12.5px] text-ink-faint">{WORD_BOUNDS_SENTENCE}</p>
          </div>
          {/* Item 6.12 — the server's words, before the server has to say them. */}
          {!withinBounds(minWords) || !withinBounds(maxWords) ? (
            <p role="status" className="text-[13px] text-vermilion-ink">
              {WORD_BOUNDS_SENTENCE}
            </p>
          ) : minWords > maxWords ? (
            <p role="status" className="text-[13px] text-vermilion-ink">
              The smallest number has to be smaller than the largest.
            </p>
          ) : null}
        </fieldset>
      ) : null}

      {failure ? (
        <p role="alert" className="text-[13.5px] text-vermilion-ink">
          {failure.message}
        </p>
      ) : null}

      <div className="flex flex-wrap items-center justify-end gap-3 border-t border-rule-soft pt-5">
        {/* The board's way out beside the way on; changing a request has its own. */}
        {edit ? null : (
          <Button asChild variant="ghost" size="lg">
            <Link href={`/s/${slug}`}>Not now</Link>
          </Button>
        )}
        <Button type="submit" variant="primary" size="lg" disabled={!ready || busy}>
          {edit ? (busy ? 'Saving' : 'Save the changes') : busy ? 'Opening' : 'Open this for help'}
        </Button>
      </div>
    </form>
  )

  if (!aside) return form
  // The AskForHelp board: the form, and beside it (under it on a phone) what
  // happens next.
  return (
    <div className="mt-8 flex flex-wrap items-start gap-[18px]">
      <div className="min-w-0 flex-[999_1_560px]">{form}</div>
      <aside aria-label="About asking for help" className="grid min-w-0 flex-[1_1_280px] gap-3.5">
        {aside}
      </aside>
    </div>
  )
}

/** FR-5.8 — a word bound the server would take (item 6.12). */
function withinBounds(value: number): boolean {
  return (
    Number.isInteger(value) && value >= SUGGESTION_WORDS.floor && value <= SUGGESTION_WORDS.ceiling
  )
}

/** Item 6.12 — how much of a character limit is used; the field names it through `aria-describedby`. */
function CharCounter({ id, count, max }: { id: string; count: number; max: number }) {
  return (
    <p id={id} className="text-[12.5px] text-ink-faint">
      <span className="tabular-nums">{count.toLocaleString('en-GB')}</span> of{' '}
      {max.toLocaleString('en-GB')} characters
    </p>
  )
}

function WordCounter({ count, min, max }: { count: number; min: number; max: number }) {
  const short = count < min
  const long = count > max
  return (
    <p
      role="status"
      className={short || long ? 'text-[12.5px] text-marigold-ink' : 'text-[12.5px] text-ink-faint'}
    >
      <span className="tabular-nums">{count}</span> words
      {short ? ` — ${String(min - count)} more to go` : null}
      {long ? ` — ${String(count - max)} over` : null}
      {!short && !long ? ` (${String(min)} to ${String(max)})` : null}
    </p>
  )
}
