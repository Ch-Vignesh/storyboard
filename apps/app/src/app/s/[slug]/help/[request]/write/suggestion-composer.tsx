'use client'

import { Button, buttonVariants } from '@storyboard/ui/components/button'
import { cardClass } from '@storyboard/ui/components/card'
import { Notice } from '@storyboard/ui/components/notice'
import { Textarea } from '@storyboard/ui/components/textarea'
import { cn } from '@storyboard/ui/cn'
import { useMutation } from '@tanstack/react-query'
import { EditorContent, useEditor } from '@tiptap/react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useId, useRef, useState } from 'react'

import type { DocFlavour } from '@/lib/doc/schema'
import { ElementPicker } from '@/components/element-picker'
import { Icon } from '@/components/icons'
import { extensionsFor } from '@/lib/doc/tiptap'
import {
  DRAFT_IDLE_SECONDS,
  SUGGESTION_NOTE_MAX_CHARS,
  SUGGESTION_NOTE_MAX_WORDS,
} from '@/lib/schemas/constants'
import { countWords, REQUEST_KINDS, type RequestKind } from '@/lib/schemas/help'
import { allowanceLine, quotaFull, quotaFullLine, type Allowance } from '@/lib/allowance-words'
import { ConfirmDialog } from '@/components/confirm-dialog'
import { RevisionComparison } from '@/components/revision-comparison'
import { REQUEST_ASK_PREVIEW_CHARS, SAVE_RETRY } from '@/lib/schemas/constants'
import {
  couldNotReach,
  forgetLocalCopy,
  KEPT_ON_DEVICE,
  keepLocalCopy,
  readLocalCopy,
  type LocalCopy,
} from '@/lib/unsaved'
import { useTRPC } from '@/trpc/client'

const AUTOSAVE_IDLE_MS = DRAFT_IDLE_SECONDS * 1000

/** A label over a side card's contents, as on the request page. */
const cardLabel = 'text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase'

/**
 * The suggestion composer (screen 9, FR-6.1 and FR-6.2), drawn as the
 * Composer board (phase 16, item C.8): a header of its own with the saved
 * state and the two ways out, the private-draft notice, the page with the
 * word meter, the note, and the side column with what the author asked for.
 *
 * The constraints stay pinned beside the prose while it is written, which is
 * the whole reason FR-5.6 asks for them as a checklist rather than a paragraph
 * of notes — a constraint you have scrolled past is a constraint you will break.
 */
export function SuggestionComposer({
  suggestionId,
  flavour,
  initialContent,
  constraints,
  toneNotes,
  characterNotes,
  ask,
  allowance,
  baseRevisionId,
  headRevisionId,
  rewrite,
  change = false,
  minWords,
  maxWords,
  requestTitle,
  storyTitle,
  kind,
  toWhom,
  backHref,
  initialNote,
  notice,
  context,
}: {
  suggestionId: string
  flavour: DocFlavour
  initialContent: unknown
  /** FR-6.2 — the note saved with the draft (item 1.11). */
  initialNote: string
  constraints: string[]
  toneNotes: string | null
  characterNotes: string | null
  /** Item 6.3 — the ask, in view while writing. */
  ask: string
  /** Items 6.3 and 6.4 — what may still be sent; null when it could not be read. */
  allowance: Allowance | null
  /** Item 6.6 — the text this draft was started against, and the text as it is now. */
  baseRevisionId: string | null
  headRevisionId: string | null
  /** A rewrite's words stay the writer's when the base moves; say so. */
  rewrite: boolean
  /** Item 6.7 — a sent suggestion being changed: nothing autosaves, Send saves the change. */
  change?: boolean
  minWords: number
  maxWords: number
  requestTitle: string
  /** Where this is, in the header: the story's title beside the request's. */
  storyTitle: string
  kind: RequestKind
  /** Who is told when it is sent: the author's name, or "the authors". */
  toWhom: string
  backHref: string
  /** Under the header: a pending deletion, an example story. */
  notice?: React.ReactNode
  /** The story so far and the section, drawn on the server, for the side column. */
  context?: React.ReactNode
}) {
  const trpc = useTRPC()
  const [words, setWords] = useState(0)
  const [note, setNote] = useState(initialNote)
  // What `persist` sends, read at save time so the callback stays stable.
  const noteRef = useRef(initialNote)
  // 'waiting': the server could not be reached; tried again (item 8.5). A
  // draft arrives saved: the page opens one only once it is stored (the
  // Composer board's "Draft saved"); a sent one being changed says nothing yet.
  const [saved, setSaved] = useState<'idle' | 'saving' | 'saved' | 'error' | 'waiting'>(
    change ? 'idle' : 'saved',
  )
  // Item 8.5 — words kept on this device that the saved draft does not have.
  const [recovered, setRecovered] = useState<LocalCopy | null>(null)
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const failures = useRef(0)
  const persistRef = useRef<() => Promise<boolean>>(async () => true)
  // The device's copy of this draft, apart from any section's.
  const localKey = `suggestion:${suggestionId}`
  const [error, setError] = useState<string | null>(null)
  const [sent, setSent] = useState(false)
  const [checked, setChecked] = useState<Set<number>>(new Set())
  const noteCounter = useId()
  // Below `lg`, what the author asked for folds; it starts open (item 4.5).
  const [askedOpen, setAskedOpen] = useState(true)
  const askedId = useId()

  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  // A count of changes and the count the last save captured, as in the section
  // editor: a flag cleared when a save came back also cleared what was typed
  // while it was on its way (phase 12 audit).
  const edits = useRef(0)
  const persisted = useRef(0)
  const inFlight = useRef<Promise<boolean> | null>(null)

  // Item 8.5 — sent even while offline, so a failure is told, not held (as in the editor).
  const saveDraft = useMutation(
    trpc.suggestion.saveDraft.mutationOptions({ networkMode: 'always' }),
  )
  // The stable function on it, not the object, which is new every render: the
  // autosave effect below depends on `persist`, and a `persist` remade on each
  // re-render let the effect's clean-up clear the pending save (phase 14,
  // item 1.4; the section editor had the same fault).
  const { mutateAsync: saveNow } = saveDraft
  const submit = useMutation(trpc.suggestion.submit.mutationOptions())
  const edit = useMutation(trpc.suggestion.edit.mutationOptions())

  const editor = useEditor({
    extensions: extensionsFor(flavour, 'Write the passage.'),
    content: initialContent ?? undefined,
    immediatelyRender: false,
    editorProps: { attributes: { 'aria-label': 'Your suggestion', role: 'textbox' } },
    onCreate: ({ editor: instance }) => {
      // The pre-filled text already has a word count; showing 0 until the first
      // keystroke would be wrong.
      setWords(countWords(instance.getText()))
      // Item 8.5 — a newer, different copy kept on this device is offered back.
      if (change) return
      // Offered whenever it differs, not by this device's clock against the
      // server's: a slow clock lost offline words (2026-10-26 final pass).
      const kept = readLocalCopy(localKey)
      if (!kept) return
      const differs = JSON.stringify(kept.contentJson) !== JSON.stringify(instance.getJSON())
      if (differs) setRecovered(kept)
      else forgetLocalCopy(localKey)
    },
    onUpdate: ({ editor: instance }) => {
      edits.current += 1
      setWords(countWords(instance.getText()))
      if (!change) keepLocalCopy(localKey, instance.getJSON())
    },
  })

  /** Saves whatever is unsaved. True when, afterwards, nothing is. */
  const persist = useCallback(async (): Promise<boolean> => {
    if (!editor) return false
    // Item 6.7 — a sent suggestion has no draft to save into; the change
    // goes as one piece when Save is pressed.
    if (change) return true
    while (inFlight.current) {
      if (!(await inFlight.current)) return false
    }
    if (edits.current === persisted.current) return true

    const at = edits.current
    const run = (async () => {
      setSaved('saving')
      try {
        await saveNow({ suggestionId, contentJson: editor.getJSON(), note: noteRef.current })
        persisted.current = at
        setSaved('saved')
        setError(null)
        failures.current = 0
        if (edits.current === persisted.current) forgetLocalCopy(localKey)
        return true
      } catch (caught) {
        // Item 8.5 — unreachable: kept on the device and tried again, sooner
        // at first; a refusal is the server's own sentence.
        if (couldNotReach(caught)) {
          setSaved('waiting')
          setError(null)
          if (!retryTimer.current) {
            const delay = Math.min(SAVE_RETRY.maxMs, SAVE_RETRY.firstMs * 2 ** failures.current)
            failures.current += 1
            retryTimer.current = setTimeout(() => {
              retryTimer.current = null
              void persistRef.current()
            }, delay)
          }
          return false
        }
        setSaved('error')
        setError(caught instanceof Error ? caught.message : 'Could not save.')
        return false
      }
    })()
    inFlight.current = run
    try {
      return await run
    } finally {
      inFlight.current = null
    }
  }, [change, editor, localKey, saveNow, suggestionId])

  useEffect(() => {
    persistRef.current = persist
  }, [persist])

  // With anything unsaved, the browser asks before the page goes: closing the
  // tab, going back, or a save that failed (2026-10-26 final pass). Not when
  // changing a sent suggestion, where leaving without saving is the choice.
  useEffect(() => {
    if (change) return
    const onLeave = (event: BeforeUnloadEvent) => {
      if (edits.current !== persisted.current) event.preventDefault()
    }
    window.addEventListener('beforeunload', onLeave)
    return () => window.removeEventListener('beforeunload', onLeave)
  }, [change])

  // Item 8.5 — back online, try at once.
  useEffect(() => {
    const onOnline = () => {
      if (retryTimer.current) {
        clearTimeout(retryTimer.current)
        retryTimer.current = null
      }
      void persistRef.current()
    }
    window.addEventListener('online', onOnline)
    return () => {
      window.removeEventListener('online', onOnline)
      if (retryTimer.current) clearTimeout(retryTimer.current)
    }
  }, [])

  useEffect(() => {
    if (!editor) return
    const onUpdate = () => {
      if (timer.current) clearTimeout(timer.current)
      timer.current = setTimeout(() => void persist(), AUTOSAVE_IDLE_MS)
    }
    const onBlur = () => void persist()
    editor.on('update', onUpdate)
    editor.on('blur', onBlur)
    return () => {
      editor.off('update', onUpdate)
      editor.off('blur', onBlur)
      if (timer.current) clearTimeout(timer.current)
    }
  }, [editor, persist])

  // Sending is the save of the latest words and then the send: busy, and
  // closed to a second press, for the whole of it. Busy covered the send
  // alone, so a press during the save sent twice (2026-12-05 audit).
  const [sending, setSending] = useState(false)
  const sendingNow = useRef(false)
  // Why a send failed, said in the question that asked for it, beside the
  // button pressed, rather than under the note, out of sight on a long draft.
  const [sendError, setSendError] = useState<{ message: string } | null>(null)
  const noteWords = countWords(note)
  const inBounds = words >= minWords && words <= maxWords
  // Item 6.4 — a full quota writes but does not send; the reason is under the button.
  const full = quotaFull(allowance)
  const canSend =
    inBounds &&
    noteWords <= SUGGESTION_NOTE_MAX_WORDS &&
    !sending &&
    !submit.isPending &&
    !edit.isPending &&
    !sent &&
    (!full || change)
  const [askOpen, setAskOpen] = useState(false)
  // Item 6.6 (FR-6.3, FR-6.7) — a draft started against text that has moved
  // on says so, shows what moved, and can move its base; sending it as it is
  // asks first.
  const behind =
    baseRevisionId !== null && headRevisionId !== null && baseRevisionId !== headRevisionId
  const [showChange, setShowChange] = useState(false)
  const [confirmBehind, setConfirmBehind] = useState(false)
  // Phase 16, item C.8 — the Composer board asks before sending, and says it
  // went; changing a sent one does neither, it saves and goes back.
  const [confirmSend, setConfirmSend] = useState(false)
  const [sentOpen, setSentOpen] = useState(false)
  const router = useRouter()
  const rebase = useMutation(
    trpc.suggestion.rebase.mutationOptions({ onSuccess: () => router.refresh() }),
  )

  /** Sends what is saved, or saves the change. True when it went. */
  async function send(): Promise<boolean> {
    // What is sent is what is saved, so the latest words are saved first, and
    // nothing goes if they could not be. `send` used to start the save and
    // not wait for it, so the last seconds of typing could be missing from
    // what the author read, and the word count checked was the old one
    // (phase 12 audit).
    if (sendingNow.current) return false
    sendingNow.current = true
    setSending(true)
    setSendError(null)
    try {
      return await saveThenSend()
    } finally {
      sendingNow.current = false
      setSending(false)
    }
  }

  async function saveThenSend(): Promise<boolean> {
    if (timer.current) clearTimeout(timer.current)
    if (!(await persist())) {
      setSendError({ message: 'Your latest words could not be saved, so nothing was sent.' })
      return false
    }
    try {
      if (change) {
        // Item 6.7 — the whole of it at once; the server refuses if an author
        // opened it meanwhile.
        if (!editor) return false
        await edit.mutateAsync({
          suggestionId,
          contentJson: editor.getJSON(),
          note: note.trim() || undefined,
        })
        setSent(true)
        window.location.href = backHref
      } else {
        await submit.mutateAsync({ suggestionId, note: note.trim() || undefined })
        setSent(true)
      }
      return true
    } catch (caught) {
      const message = caught instanceof Error ? caught.message : 'Could not send.'
      setError(message)
      setSendError({ message })
      return false
    }
  }

  /** "Leave it as a draft", and the way back: a draft is left once it is saved. */
  function leave(event: React.MouseEvent<HTMLAnchorElement>) {
    if (change || sent) return
    // If the save fails, leaving meets the browser's own question rather than
    // losing the words.
    event.preventDefault()
    void persistRef.current().then(() => window.location.assign(backHref))
  }

  // The page is drawn whole from the first byte; only the words wait for the
  // editor, which starts in the browser (`immediatelyRender: false`). It drew
  // nothing but "Loading the editor…" until then (2026-12-05 audit).

  const kindLabel = REQUEST_KINDS.find((option) => option.value === kind)?.label ?? ''
  const savedWords =
    saved === 'saving'
      ? 'Saving'
      : saved === 'saved'
        ? 'Draft saved'
        : saved === 'waiting'
          ? KEPT_ON_DEVICE
          : ''
  // The meter: how far into the length asked for, and past it.
  const meterShare = Math.min(1, words / Math.max(1, maxWords))

  // FR-5.6 — what must hold, and the tone. Pinned beside the prose from `lg`
  // up; above the editor below it (item 4.5), never under the Send button.
  const asked = (
    <div className="space-y-4">
      {constraints.length > 0 ? (
        <section className={cn(cardClass, 'px-5 py-4')}>
          <h2 className={cardLabel}>Must hold</h2>
          <ul className="mt-3 space-y-2.5">
            {constraints.map((constraint, index) => (
              <li key={index}>
                <label className="flex items-start gap-2.5 text-[14px] leading-snug text-ink">
                  <input
                    type="checkbox"
                    className="mt-0.5 size-4 shrink-0 accent-cobalt"
                    checked={checked.has(index)}
                    onChange={(event) =>
                      setChecked((current) => {
                        const next = new Set(current)
                        if (event.target.checked) next.add(index)
                        else next.delete(index)
                        return next
                      })
                    }
                  />
                  <span className={checked.has(index) ? 'text-ink-faint line-through' : undefined}>
                    {constraint}
                  </span>
                </label>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-[12.5px] leading-relaxed text-ink-faint">
            Ticking these is for you. Nobody else sees it.
          </p>
        </section>
      ) : null}

      {toneNotes || characterNotes ? (
        <section className={cn(cardClass, 'px-5 py-4')}>
          {toneNotes ? (
            <>
              <h2 className={cardLabel}>Tone</h2>
              <p className="mt-2 text-[14.5px] leading-relaxed whitespace-pre-line text-ink-soft">
                {toneNotes}
              </p>
            </>
          ) : null}
          {/* Item 6.2 — the people, under their own heading. */}
          {characterNotes ? (
            <>
              <h2 className={cn(cardLabel, toneNotes ? 'mt-4' : null)}>Characters</h2>
              <p className="mt-2 text-[14.5px] leading-relaxed whitespace-pre-line text-ink-soft">
                {characterNotes}
              </p>
            </>
          ) : null}
        </section>
      ) : null}
    </div>
  )
  const hasAsked = constraints.length > 0 || Boolean(toneNotes) || Boolean(characterNotes)

  return (
    <div className="flex min-h-screen flex-col">
      <header className="sticky top-0 z-20 border-b border-rule bg-card/95 backdrop-blur print:hidden">
        <div className="mx-auto flex max-w-[1360px] flex-wrap items-center gap-x-2 gap-y-2 px-3 py-2.5 sm:px-6">
          <a
            href={backHref}
            onClick={leave}
            className={cn(buttonVariants({ variant: 'ghost' }), '-ml-1 px-3 no-underline')}
          >
            <Icon name="arrow-left" className="size-4" />
            Back to the request
          </a>
          <span className="hidden min-w-0 truncate text-[14px] text-ink-faint lg:block">
            {storyTitle} · {requestTitle}
          </span>
          <div className="flex-1" />
          {/* Item 8.5 — said where it can be seen while writing. */}
          <span
            role="status"
            className={cn(
              'inline-flex items-center gap-1.5 text-[13px] font-semibold',
              saved === 'waiting' ? 'text-marigold-ink' : 'text-leaf-ink',
            )}
          >
            {savedWords ? (
              <>
                {saved === 'saved' ? (
                  <span aria-hidden className="size-2 rounded-full bg-leaf" />
                ) : null}
                {savedWords}
              </>
            ) : null}
          </span>
          {change ? null : (
            <a
              href={backHref}
              onClick={leave}
              className={cn(buttonVariants({ variant: 'ghost' }), 'no-underline')}
            >
              Leave it as a draft
            </a>
          )}
          <Button
            variant="primary"
            disabled={!canSend}
            busy={sending || submit.isPending || edit.isPending}
            onClick={() => {
              if (change) void send()
              else if (behind) setConfirmBehind(true)
              else setConfirmSend(true)
            }}
          >
            {change ? 'Save the change' : 'Send this to the author'}
          </Button>
        </div>
      </header>
      {notice}

      <div className="mx-auto grid w-full max-w-[1360px] flex-1 gap-6 px-4 pt-5 pb-16 sm:px-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <main id="main" tabIndex={-1} className="min-w-0 outline-none">
          {/* FR-6.1 — nothing here is visible to anyone until it is sent. */}
          <Notice tone="warning" className="flex items-center gap-3">
            <Icon name="lock" className="size-[18px]" />
            {change
              ? 'You are changing what you sent. The author has not opened it yet.'
              : 'This is a private draft. Nobody can see it until you send it.'}
          </Notice>

          {/* Item 8.5 — words this device kept that the saved draft does not have. */}
          {recovered ? (
            <Notice tone="info" className="mt-4">
              <p>
                This device kept words you wrote here on{' '}
                {new Date(recovered.at).toLocaleString('en-GB', {
                  day: 'numeric',
                  month: 'long',
                  hour: '2-digit',
                  minute: '2-digit',
                })}{' '}
                that were never saved.
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                <Button
                  size="sm"
                  variant="primary"
                  onClick={() => {
                    if (!editor) return
                    editor.commands.setContent(
                      recovered.contentJson as Parameters<typeof editor.commands.setContent>[0],
                    )
                    edits.current += 1
                    keepLocalCopy(localKey, editor.getJSON())
                    setWords(countWords(editor.getText()))
                    setRecovered(null)
                    void persist()
                  }}
                >
                  Put them back
                </Button>
                <Button
                  size="sm"
                  variant="ghost"
                  onClick={() => {
                    forgetLocalCopy(localKey)
                    setRecovered(null)
                  }}
                >
                  Throw them away
                </Button>
              </div>
            </Notice>
          ) : null}

          {behind && baseRevisionId && headRevisionId ? (
            <Notice tone="warning" className="mt-4">
              <p>
                The section has changed since you started.
                {rewrite
                  ? ' Your words stay as they are; only what they are read against moves.'
                  : ''}
              </p>
              <div className="mt-2.5 flex flex-wrap items-center gap-3">
                <Button
                  size="sm"
                  variant="secondary"
                  aria-expanded={showChange}
                  onClick={() => setShowChange((was) => !was)}
                >
                  {showChange ? 'Hide what changed' : 'What changed'}
                </Button>
                {/* A sent suggestion being changed stays against the text it
                    was sent for: the server moves only drafts, and refused the
                    button this offered (2026-10-24 final pass). */}
                {change ? (
                  <span>Yours stays against the text it was sent for.</span>
                ) : (
                  <Button
                    size="sm"
                    variant="primary"
                    busy={rebase.isPending}
                    onClick={() => rebase.mutate({ suggestionId })}
                  >
                    Update my draft to the new text
                  </Button>
                )}
              </div>
              {rebase.isError ? (
                <p role="alert" className="mt-2 text-[13px] text-vermilion-ink">
                  {rebase.error.message}
                </p>
              ) : null}
              {showChange ? (
                <div className="mt-3 rounded-[12px] bg-card p-3 text-ink">
                  <RevisionComparison
                    baseId={baseRevisionId}
                    targetId={headRevisionId}
                    leftLabel="When you started"
                    rightLabel="Now"
                  />
                </div>
              ) : null}
            </Notice>
          ) : null}

          <div className="mt-4 rounded-page bg-card px-[clamp(20px,4vw,52px)] py-[clamp(24px,4vw,48px)] shadow-page">
            <p className="text-[12px] font-bold tracking-[0.12em] text-cobalt-ink uppercase">
              {change ? 'Your version, sent' : 'Your version'} · {kindLabel}
            </p>
            <h1 className="mt-2.5 font-display text-[clamp(1.6rem,3vw,1.875rem)] leading-tight font-semibold text-ink">
              {requestTitle}
            </h1>
            {/* Item 6.3 (FR-5.6) — the ask, its first lines, then all of it. */}
            <p
              className={cn(
                'mt-2.5 max-w-measure text-[15px] leading-relaxed text-ink-soft',
                askOpen ? 'whitespace-pre-line' : 'line-clamp-3',
              )}
            >
              {ask}
            </p>
            {ask.length > REQUEST_ASK_PREVIEW_CHARS ? (
              <button
                type="button"
                className="mt-1 text-[14px] font-semibold text-cobalt hover:underline"
                aria-expanded={askOpen}
                onClick={() => setAskOpen((was) => !was)}
              >
                {askOpen ? 'Show less' : 'Read all'}
              </button>
            ) : null}

            {/* FR-4.2 — a suggestion for a script is written element by
                element, as the script is (decision 0040). */}
            {flavour === 'screenplay' && editor ? (
              <div className="mt-5">
                <ElementPicker editor={editor} />
              </div>
            ) : null}

            <div className="manuscript mt-6">
              {editor ? (
                <EditorContent editor={editor} />
              ) : (
                <p className="text-[14px] text-ink-faint">Loading the editor…</p>
              )}
            </div>

            {/* The meter: the count, the length asked for, and how far in. */}
            <div className="mt-6">
              <div className="flex flex-wrap justify-between gap-x-4 gap-y-1 text-[13px] font-semibold">
                <span
                  role="status"
                  aria-live="polite"
                  className={inBounds ? 'text-leaf-ink' : 'text-marigold-ink'}
                >
                  <span className="tabular-nums">{words}</span> of {minWords}–{maxWords} words
                </span>
                {inBounds ? (
                  <span className="text-leaf-ink">Within what was asked.</span>
                ) : (
                  <span className="text-marigold-ink">
                    {words < minWords
                      ? `${String(minWords - words)} more words before you can send it.`
                      : `${String(words - maxWords)} words over the limit.`}
                  </span>
                )}
              </div>
              {/* The Composer board: marigold until it is long enough, leaf
                  inside the length asked for, marigold again past it. */}
              <div aria-hidden className="mt-2 h-2 overflow-hidden rounded-full bg-mist">
                <div
                  className={cn(
                    'h-full rounded-full transition-[width] duration-200',
                    inBounds ? 'bg-leaf' : 'bg-marigold',
                  )}
                  style={{ width: `${String(Math.round(meterShare * 100))}%` }}
                />
              </div>
            </div>
          </div>

          <section className={cn(cardClass, 'mt-4 px-5 py-5 sm:px-[22px]')}>
            <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
              <label htmlFor="note" className="text-[15px] font-bold text-ink">
                A note to the author
              </label>
              <span
                id={noteCounter}
                className={cn(
                  'text-[13px]',
                  noteWords > SUGGESTION_NOTE_MAX_WORDS ? 'text-marigold-ink' : 'text-ink-faint',
                )}
              >
                <span className="tabular-nums">{noteWords}</span> of {SUGGESTION_NOTE_MAX_WORDS}{' '}
                words
              </span>
            </div>
            <p className="mt-1 text-[13px] text-ink-faint">
              Optional. What you were going for. Shown above your prose when they read it.
            </p>
            <Textarea
              id="note"
              rows={3}
              className="mt-3"
              aria-describedby={noteCounter}
              maxLength={SUGGESTION_NOTE_MAX_CHARS}
              value={note}
              onChange={(event) => {
                setNote(event.target.value)
                // Saved with the draft, like the prose, so leaving keeps it
                // (item 1.11).
                noteRef.current = event.target.value
                edits.current += 1
                if (timer.current) clearTimeout(timer.current)
                timer.current = setTimeout(() => void persist(), AUTOSAVE_IDLE_MS)
              }}
              // Saved on leaving the box too, as the prose is: the timer alone
              // lost a note typed in the three seconds before "Leave it as a
              // draft" (2026-10-26 final pass).
              onBlur={() => void persist()}
            />
          </section>

          {error ? (
            <p role="alert" className="mt-3 text-[13.5px] text-vermilion-ink">
              {error}
            </p>
          ) : null}
          {allowance ? (
            <p className="mt-3 text-[13px] text-ink-faint">
              {allowanceLine(allowance)}
              {full ? ` ${quotaFullLine(allowance)}` : ''}
            </p>
          ) : null}
        </main>

        {/* FR-5.6 — pinned beside the prose from `lg` up, so they stay in
            view while it is written. Below it (item 4.5) the same column
            comes first, above the editor, behind a toggle that starts open.
            Drawn once, so a checkbox has one state and every heading is said
            once. */}
        {hasAsked || context ? (
          <aside
            aria-label="What the author asked for"
            className="order-first self-start lg:sticky lg:top-20 lg:order-none"
          >
            <button
              type="button"
              aria-expanded={askedOpen}
              aria-controls={askedId}
              onClick={() => setAskedOpen((was) => !was)}
              className="flex w-full items-center justify-between rounded-[12px] bg-well px-4 py-3 text-[14px] font-bold text-ink lg:hidden"
            >
              What the author asked for
              <Icon
                name="chevron-down"
                className={cn('size-4 transition-transform', askedOpen && 'rotate-180')}
              />
            </button>
            <div
              id={askedId}
              className={cn('mt-3 space-y-4 lg:mt-0 lg:block', askedOpen ? 'block' : 'hidden')}
            >
              {asked}
              {context}
            </div>
          </aside>
        ) : null}
      </div>

      <ConfirmDialog
        open={confirmSend}
        title={`Send it to ${toWhom}?`}
        confirmLabel="Send it"
        cancelLabel="Keep writing"
        busy={sending}
        error={sendError}
        onCancel={() => setConfirmSend(false)}
        onConfirm={() => {
          // Open until it went: a refusal is said here, where it was asked.
          void send().then((went) => {
            if (!went) return
            setConfirmSend(false)
            setSentOpen(true)
          })
        }}
      >
        <ul>
          <li>
            {toWhom === 'the authors' ? 'The authors are' : `${toWhom} is`} told, and decide
            {toWhom === 'the authors' ? '' : 's'} whether to accept it.
          </li>
          <li>You can change it until it is opened.</li>
          {allowance ? (
            <li>
              {allowance.quota === null
                ? `It takes one of today's ${String(allowance.sendsLeftToday)} sends.`
                : `It takes one of your ${String(allowance.quota)} places waiting on this story, and one of today's ${String(allowance.sendsLeftToday)} sends.`}
            </li>
          ) : null}
        </ul>
      </ConfirmDialog>
      <ConfirmDialog
        open={confirmBehind}
        title="Send it against the new text?"
        confirmLabel="Send it anyway"
        busy={sending}
        error={sendError}
        onCancel={() => setConfirmBehind(false)}
        onConfirm={() => {
          void send().then((went) => {
            if (!went) return
            setConfirmBehind(false)
            setSentOpen(true)
          })
        }}
      >
        <p>
          The section changed since you started this. The author will read your words against what
          it says now, and may find them out of step with it.
        </p>
        <p>Update my draft to the new text, above, moves it first; your words stay yours.</p>
      </ConfirmDialog>
      <SentDialog open={sentOpen} toWhom={toWhom} backHref={backHref} />
    </div>
  )
}

/**
 * The Composer board's last step: it went, what happens now, and where next.
 * Escape, like the button, goes back to the request, where it is listed as
 * waiting: the draft this page was for is no longer a draft.
 */
function SentDialog({
  open,
  toWhom,
  backHref,
}: {
  open: boolean
  toWhom: string
  backHref: string
}) {
  const dialog = useRef<HTMLDialogElement>(null)
  const primary = useRef<HTMLAnchorElement>(null)
  const titleId = useId()

  useEffect(() => {
    const element = dialog.current
    if (!element || !open || element.open) return
    element.showModal()
    primary.current?.focus()
  }, [open])

  return (
    <dialog
      ref={dialog}
      aria-labelledby={titleId}
      onCancel={(event) => {
        event.preventDefault()
        window.location.assign(backHref)
      }}
      className="m-auto w-[min(92vw,30rem)] rounded-panel border-0 bg-card p-7 text-center text-ink shadow-dialog backdrop:bg-ink/50 sm:p-8"
    >
      {open ? (
        <>
          <span className="inline-flex size-16 items-center justify-center rounded-full bg-leaf-wash text-leaf-ink">
            <Icon name="check" className="size-[30px]" />
          </span>
          <h2 id={titleId} className="mt-4 font-display text-[28px] leading-tight font-semibold">
            Sent to {toWhom}
          </h2>
          <p className="mt-2.5 text-[15px] leading-relaxed text-ink-soft">
            You will hear when they decide. If they accept it, your name goes on the passage for
            good.
          </p>
          <div className="mt-6 flex flex-wrap justify-center gap-3">
            <a
              href="/browse"
              className={cn(buttonVariants({ variant: 'secondary' }), 'no-underline')}
            >
              Find another passage
            </a>
            <a
              ref={primary}
              href={backHref}
              className={cn(buttonVariants({ variant: 'primary' }), 'no-underline')}
            >
              Back to the request
            </a>
          </div>
        </>
      ) : null}
    </dialog>
  )
}
