'use client'

import { Button, buttonVariants } from '@storyboard/ui/components/button'
import { Notice } from '@storyboard/ui/components/notice'
import { BrandMark } from '@storyboard/ui/components/wordmark'
import { cn } from '@storyboard/ui/cn'
import { useMutation } from '@tanstack/react-query'
import { TRPCClientError } from '@trpc/client'
import { EditorContent, useEditor } from '@tiptap/react'
import { useRouter } from 'next/navigation'
import { useCallback, useEffect, useRef, useState, useSyncExternalStore } from 'react'

import type { DocFlavour } from '@/lib/doc/schema'
import { ElementPicker } from '@/components/element-picker'
import { HeaderMenu } from '@/components/header-menu'
import { Icon } from '@/components/icons'
import { extensionsFor } from '@/lib/doc/tiptap'
import {
  DRAFT_IDLE_SECONDS,
  REVISION_INTERVAL_MINUTES,
  SAVE_RETRY,
  SECTION_WORDS,
} from '@/lib/schemas/constants'
import {
  couldNotReach,
  forgetLocalCopy,
  KEPT_ON_DEVICE,
  keepLocalCopy,
  readLocalCopy,
  type LocalCopy,
} from '@/lib/unsaved'
import { useTRPC } from '@/trpc/client'

const DRAFT_IDLE_MS = DRAFT_IDLE_SECONDS * 1000
const REVISION_INTERVAL_MS = REVISION_INTERVAL_MINUTES * 60 * 1000

/** Another section to go to, with what to call it. */
type Neighbour = { href: string; label: string }

/** Phase 16, item C.11 — a chapter in the editor's contents rail. */
export type OutlineChapter = {
  number: number
  title: string
  sections: Array<{ id: string; href: string; label: string; open: boolean }>
}

type Props = {
  sectionId: string
  flavour: DocFlavour
  initialContent: unknown
  baseRevisionId: string | null
  /** False when this is someone else's section: drafts only, no revisions (FR-4.5). */
  canCommit: boolean
  /**
   * The editor opens on a draft, not on the saved text, so what is on screen
   * is already unsaved. Without this, nothing counted as changed until a
   * keystroke, and Save now, blur and leaving all skipped it: the draft was
   * never saved and the story went on showing the older text (2026-10-16).
   */
  startsUnsaved?: boolean
  /** Item 8.1 — where "Back to the story" goes: this section's own address. */
  returnHref: string
  /** Item 8.1 — the sections before and after this one, across chapters. */
  previous?: Neighbour | null
  next?: Neighbour | null
  /** Item 8.6 — where to go when this section has left the story. */
  contentsHref: string
  /** FR-8.3 — every version of this section. */
  historyHref?: string | null
  /** Item 8.5 — the person writing, so the device keeps each person's words apart. */
  writerId: string
  /** Phase 16, item C.11 — the Editor board's header: where this is. */
  storyTitle: string
  place: { chapter: string; section: string }
  /** Over the page: "Chapter 1 · The lane", and the section's own name. */
  kicker: string
  heading: string
  /** Ask for help with this section, when that can be done from here. */
  askHref?: string | null
  /** The contents rail: every chapter of this version, and its sections. */
  outline?: OutlineChapter[]
  /** Where sections are added: the story's contents. */
  addSectionHref?: string | null
  /** Under the header: a pending deletion. */
  notice?: React.ReactNode
  /** Over the toolbar: what the page knows about the draft this opened on. */
  notes?: React.ReactNode
}

type SaveState =
  | 'idle'
  | 'draft-saving'
  | 'draft-saved'
  | 'saving'
  | 'saved'
  | 'error'
  /** Item 8.5 — the server could not be reached; trying again. */
  | 'waiting'

/** True when `target` is a node inside `container`. */
function within(container: Element | null, target: EventTarget | null): boolean {
  return container !== null && target instanceof Node && container.contains(target)
}

/** Item 8.11 — ⌘ on a Mac, Ctrl everywhere else. Only ever drawn in the browser. */
function modifierKey(): '⌘' | 'Ctrl' {
  return /Mac|iPhone|iPad/u.test(navigator.platform) ? '⌘' : 'Ctrl'
}

/**
 * FR-4.4, FR-4.5, FR-4.6 and FR-2.5.
 *
 * Two kinds of save, deliberately different:
 *
 * - A **draft** after 3 seconds of inactivity. Private to you, per section, and
 *   available to anyone who can read the storyboard — opening the editor on
 *   someone else's section never touches their text (FR-4.5).
 * - A **revision** on blur, on navigation, or every 5 minutes of continuous
 *   editing. Durable, immutable and attributed. Only for people who may edit.
 *
 * Phase 14, item 8.5 — and neither is lost to a bad connection: the words are
 * kept on this device until a save has them all, a save that could not reach
 * the server is tried again, and a page that opens on older text offers the
 * kept words back.
 */
export function SectionEditor({
  sectionId,
  flavour,
  initialContent,
  baseRevisionId,
  canCommit,
  returnHref,
  previous = null,
  next = null,
  contentsHref,
  historyHref = null,
  writerId,
  startsUnsaved = false,
  storyTitle,
  place,
  kicker,
  heading,
  askHref = null,
  outline = [],
  addSectionHref = null,
  notice,
  notes,
}: Props) {
  const trpc = useTRPC()
  const router = useRouter()
  const localKey = `${writerId}:${sectionId}`
  const [state, setState] = useState<SaveState>('idle')
  const wide = useWide()
  const [error, setError] = useState<string | null>(null)
  // Item 8.6 — the section was removed or joined away while this was open.
  const [gone, setGone] = useState(false)
  // Item 8.5 — words kept on this device that the saved text does not have.
  const [recovered, setRecovered] = useState<LocalCopy | null>(null)
  // Item 8.6 — the same section open in another tab of this browser.
  const [otherTab, setOtherTab] = useState(false)
  const [words, setWords] = useState(0)
  // The revision this editor's text is written on. A ref, not state: two saves
  // in a row must each see the head the one before it made, not the value from
  // the last render.
  const head = useRef(baseRevisionId)

  const draftTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const revisionTimer = useRef<ReturnType<typeof setInterval> | null>(null)
  const retryTimer = useRef<ReturnType<typeof setTimeout> | null>(null)
  const failures = useRef(0)
  // A count of changes, and the count each kind of save last captured. A
  // single "dirty" flag, cleared when a save came back, also cleared whatever
  // was typed while that save was on its way: the last edit before leaving
  // (an Italic click, which blurs the editor and so starts a save first) was
  // reported as saved and never was (phase 12 audit).
  const edits = useRef(startsUnsaved ? 1 : 0)
  const committed = useRef(0)
  // A draft it opened on is already drafted; only the revision is owed.
  const drafted = useRef(startsUnsaved ? 1 : 0)
  const unsaved = () => edits.current !== committed.current
  // Everything typed is on the server, as a version or as a draft.
  const allKept = () => edits.current === (canCommit ? committed.current : drafted.current)
  // Two saves of the same section at once open two transactions on one row and
  // deadlock, so one runs at a time. A second caller waits for the first and
  // then saves whatever is still unsaved, rather than being dropped.
  const inFlight = useRef<Promise<boolean> | null>(null)
  // Nor does a draft save overlap a save of the text. A draft records the
  // revision it is written on; one sent while a save was moving the head
  // recorded the revision before it, or landed after the save had cleared the
  // draft away, and the writer's own draft then looked overtaken.
  const draftInFlight = useRef<Promise<void> | null>(null)

  // Set once the draft this editor opened on is being thrown away: no save of
  // any kind may run after that, or the draft would be kept as a version.
  const discarded = useRef(false)
  const discardDraft = useMutation(trpc.section.discardDraft.mutationOptions())

  // Item 8.5 — sent even while the browser says it is offline: the query
  // library would otherwise hold them, silently, until it came back, and the
  // writer would watch "Saving" for as long as that took.
  const saveDraft = useMutation(trpc.section.saveDraft.mutationOptions({ networkMode: 'always' }))
  const splitSection = useMutation(trpc.section.split.mutationOptions())
  const commitRevision = useMutation(
    trpc.section.commitRevision.mutationOptions({ networkMode: 'always' }),
  )
  // `useMutation` hands back a new object every render, and the two save
  // callbacks below used to depend on those objects. So every re-render (a
  // word count, a save status) remade them, the effects that own the timers
  // re-ran, and their clean-up cleared a pending draft save or the five-minute
  // revision: a save whose status arrived after the last keystroke cancelled
  // the draft that keystroke had scheduled. The functions on them are stable,
  // so the callbacks depend on those instead (phase 14, item 1.4).
  const { mutateAsync: writeDraftNow } = saveDraft
  const { mutateAsync: commitRevisionNow } = commitRevision
  // The formatting toolbar. Focus moving into it is not leaving the editor.
  const toolbar = useRef<HTMLDivElement>(null)
  // Item 8.5 — whatever saves everything, for the retry and the `online`
  // event, which outlive any one render.
  const saveEverything = useRef<() => Promise<boolean>>(async () => true)

  const editor = useEditor({
    extensions: extensionsFor(flavour),
    content: initialContent ?? undefined,
    // Next.js renders this on the server first; TipTap must not.
    immediatelyRender: false,
    editorProps: { attributes: { 'aria-label': 'Section text', role: 'textbox' } },
    // The count of what is there when it opens, not 0 until the first
    // keystroke: FR-2.5's over-2000 note has to show on a long section at once.
    onCreate: ({ editor: instance }) => {
      setWords(countWordsIn(instance.getText()))
      // Item 8.5 — words kept on this device that differ from the text this
      // opened on are offered back; the writer chooses. A save clears the
      // copy, so one that differs was never saved. It was offered only if
      // newer than the server's save, by this device's clock against the
      // server's, and deleted otherwise: a slow clock lost offline words
      // (2026-10-26 final pass).
      const kept = readLocalCopy(localKey)
      if (!kept) return
      const differs = JSON.stringify(kept.contentJson) !== JSON.stringify(instance.getJSON())
      if (differs) setRecovered(kept)
      else forgetLocalCopy(localKey)
    },
    onUpdate: ({ editor: instance }) => {
      edits.current += 1
      setWords(countWordsIn(instance.getText()))
      // Item 8.5 — on this device until a save has it.
      keepLocalCopy(localKey, instance.getJSON())
    },
  })

  /** Item 8.5 — a save went through: the device's copy can go once nothing is owed. */
  const succeeded = useCallback(() => {
    failures.current = 0
    if (retryTimer.current) {
      clearTimeout(retryTimer.current)
      retryTimer.current = null
    }
    if (allKept()) forgetLocalCopy(localKey)
    // `allKept` reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [localKey])

  /**
   * Item 8.5 — what a failed save tells the writer. The server unreachable:
   * the words are on this device and it tries again, sooner at first. A
   * refusal: the server's own sentence; and a section that has left the story
   * leads to the contents rather than to a position that now means another
   * section (item 8.6).
   */
  const failed = useCallback((caught: unknown) => {
    if (couldNotReach(caught)) {
      setState('waiting')
      setError(null)
      if (!retryTimer.current) {
        const delay = Math.min(SAVE_RETRY.maxMs, SAVE_RETRY.firstMs * 2 ** failures.current)
        failures.current += 1
        retryTimer.current = setTimeout(() => {
          retryTimer.current = null
          void saveEverything.current()
        }, delay)
      }
      return
    }
    setState('error')
    const code =
      caught instanceof TRPCClientError
        ? (caught.data as { code?: string } | undefined)?.code
        : undefined
    if (code === 'NOT_FOUND') setGone(true)
    setError(caught instanceof Error ? caught.message : 'Could not save.')
  }, [])

  /** Write the draft. Cheap, frequent, private. */
  const writeDraft = useCallback(async () => {
    if (discarded.current) return
    if (!editor || edits.current === drafted.current || draftInFlight.current) return
    const run = (async () => {
      while (inFlight.current) await inFlight.current
      // The save just waited for may have taken everything there was.
      if (edits.current === drafted.current) return
      const at = edits.current
      setState('draft-saving')
      try {
        await writeDraftNow({
          sectionId,
          contentJson: editor.getJSON(),
          baseRevisionId: head.current,
        })
        drafted.current = Math.max(drafted.current, at)
        setState('draft-saved')
        setError(null)
        succeeded()
      } catch (caught) {
        failed(caught)
      }
    })()
    draftInFlight.current = run
    try {
      await run
    } finally {
      draftInFlight.current = null
    }
  }, [editor, failed, sectionId, succeeded, writeDraftNow])

  /**
   * Cut a durable revision of whatever is unsaved. True when, afterwards,
   * nothing is: either it saved, or there was nothing to save.
   */
  const commit = useCallback(
    async (asked = false): Promise<boolean> => {
      if (!editor || !canCommit || discarded.current) return false
      // Until neither kind of save is on its way. Checked again after every
      // wait, and nothing awaited between the last check and claiming
      // `inFlight` below, so two saves can never both get through.
      for (;;) {
        if (inFlight.current) {
          if (!(await inFlight.current)) return false
        } else if (draftInFlight.current) {
          await draftInFlight.current
        } else {
          break
        }
      }
      if (!unsaved()) {
        // "Save now" with everything saved says so, rather than whatever the
        // last draft save said.
        if (asked) setState('saved')
        return true
      }

      const at = edits.current
      const run = (async () => {
        setState('saving')
        try {
          const result = await commitRevisionNow({
            sectionId,
            contentJson: editor.getJSON(),
            baseRevisionId: head.current,
          })
          if (result.revisionId) head.current = result.revisionId
          // What this save captured, not whatever has been typed since.
          committed.current = at
          drafted.current = Math.max(drafted.current, at)
          setState(unsaved() ? 'idle' : 'saved')
          setError(null)
          succeeded()
          return true
        } catch (caught) {
          failed(caught)
          return false
        }
      })()
      inFlight.current = run
      try {
        return await run
      } finally {
        inFlight.current = null
      }
    },
    [canCommit, commitRevisionNow, editor, failed, sectionId, succeeded],
  )

  useEffect(() => {
    saveEverything.current = async () => {
      if (canCommit) return commit()
      await writeDraft()
      return edits.current === drafted.current
    }
  }, [canCommit, commit, writeDraft])

  /**
   * Item 8.1 (FR-4.4) — a link inside the editor saves first, then goes. A
   * refusal keeps the writer here to read it; a save that could not reach the
   * server goes anyway, since the words are kept on this device and offered
   * back next time.
   */
  const leave = useCallback(
    async (href: string) => {
      const saved = await saveEverything.current()
      // Refused, not merely unreachable: stay, with the server's sentence.
      const waiting = retryTimer.current !== null
      if (!saved && !waiting) return
      router.push(href)
    },
    [router],
  )

  /**
   * FR-2.4 — split at the cursor. The text has to be durable before it can be
   * divided, so this commits first and then asks the server to cut the document
   * at the top-level block the caret sits in. If it could not be saved, there
   * is nothing safe to split: the server would cut the last saved text and
   * leave this person's latest words out of both halves (phase 12 audit).
   */
  const splitHere = useCallback(async () => {
    if (!editor || !canCommit) return
    if (!(await commit())) return
    const { $from } = editor.state.selection
    // depth 1 is the top-level block; its index is the cut point.
    const atBlockIndex = $from.index(0)
    if (atBlockIndex < 1) {
      setState('error')
      setError('Put the cursor where the new section should start.')
      return
    }
    try {
      await splitSection.mutateAsync({ sectionId, atBlockIndex })
      // Item 8.1 — back to this section's own address, not chapter one.
      window.location.href = returnHref
    } catch (caught) {
      setState('error')
      setError(caught instanceof Error ? caught.message : 'Could not split the section.')
    }
  }, [canCommit, commit, editor, returnHref, sectionId, splitSection])

  /**
   * Back to the saved text. Every save is stood down first, and nothing is
   * left counted as unsaved, so neither a timer, a blur nor leaving the page
   * can keep the draft as a version on its way out.
   */
  const throwDraftAway = useCallback(async () => {
    discarded.current = true
    if (draftTimer.current) clearTimeout(draftTimer.current)
    if (revisionTimer.current) clearInterval(revisionTimer.current)
    if (retryTimer.current) clearTimeout(retryTimer.current)
    committed.current = edits.current
    drafted.current = edits.current
    forgetLocalCopy(localKey)
    try {
      // Whatever was already on its way finishes first.
      if (inFlight.current) await inFlight.current
      if (draftInFlight.current) await draftInFlight.current
      await discardDraft.mutateAsync({ sectionId })
      window.location.reload()
    } catch (caught) {
      discarded.current = false
      setState('error')
      setError(caught instanceof Error ? caught.message : 'Could not throw the draft away.')
    }
  }, [discardDraft, localKey, sectionId])

  // FR-4.4 — a draft after 3 seconds of inactivity.
  useEffect(() => {
    if (!editor) return
    const onUpdate = () => {
      if (draftTimer.current) clearTimeout(draftTimer.current)
      draftTimer.current = setTimeout(() => void writeDraft(), DRAFT_IDLE_MS)
    }
    editor.on('update', onUpdate)
    return () => {
      editor.off('update', onUpdate)
      if (draftTimer.current) clearTimeout(draftTimer.current)
    }
  }, [editor, writeDraft])

  // FR-4.4 — a revision on blur, and every 5 minutes of continuous editing.
  useEffect(() => {
    if (!editor || !canCommit) return
    // Focus moving into the toolbar is not leaving the editor. Its buttons
    // never take focus (see ToolbarButton), but a script's Element control is
    // a <select>, which must, and choosing an element saved a version each
    // time (phase 14, item 1.4). The toolbar's own blur saves instead, once
    // focus has gone somewhere else altogether.
    const onBlur = ({ event }: { event: FocusEvent }) => {
      if (within(toolbar.current, event.relatedTarget)) return
      void commit()
    }
    editor.on('blur', onBlur)
    revisionTimer.current = setInterval(() => void commit(), REVISION_INTERVAL_MS)
    return () => {
      editor.off('blur', onBlur)
      if (revisionTimer.current) clearInterval(revisionTimer.current)
    }
  }, [canCommit, commit, editor])

  // Item 8.5 — back online, try at once rather than waiting out the backoff.
  useEffect(() => {
    const onOnline = () => {
      if (retryTimer.current) {
        clearTimeout(retryTimer.current)
        retryTimer.current = null
      }
      if (!allKept()) void saveEverything.current()
    }
    window.addEventListener('online', onOnline)
    return () => {
      window.removeEventListener('online', onOnline)
      if (retryTimer.current) clearTimeout(retryTimer.current)
    }
    // `allKept` reads refs only.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  const putBack = useCallback(() => {
    if (!editor || !recovered) return
    editor.commands.setContent(
      recovered.contentJson as Parameters<typeof editor.commands.setContent>[0],
    )
    // Unsaved now, whether or not setting it counted as an edit.
    edits.current += 1
    keepLocalCopy(localKey, editor.getJSON())
    setWords(countWordsIn(editor.getText()))
    setRecovered(null)
    void saveEverything.current()
  }, [editor, localKey, recovered])

  // Item 8.6 — the same section open in another tab of this browser: both
  // say so, since a save in one can make the other's refuse.
  useEffect(() => {
    if (typeof BroadcastChannel === 'undefined') return
    const channel = new BroadcastChannel(`draftboard:section:${sectionId}`)
    const me = Math.random().toString(36).slice(2)
    channel.onmessage = (event: MessageEvent<{ kind: string; from: string }>) => {
      if (event.data.from === me) return
      if (event.data.kind === 'open') {
        setOtherTab(true)
        channel.postMessage({ kind: 'here', from: me })
      } else if (event.data.kind === 'here') {
        setOtherTab(true)
      } else if (event.data.kind === 'closed') {
        setOtherTab(false)
      }
    }
    channel.postMessage({ kind: 'open', from: me })
    return () => {
      channel.postMessage({ kind: 'closed', from: me })
      channel.close()
    }
  }, [sectionId])

  // FR-4.4 — and on navigation away. With anything unsaved, the browser also
  // asks before the tab closes: the beacon below is a best effort, and a
  // refused save (somebody else changed the section) cannot be shown to a
  // page that has gone. Item 8.5 — the beacon also goes when the editor is
  // left by a link outside it (the site header), which unmounts it without a
  // `pagehide`.
  useEffect(() => {
    const sendBeacon = () => {
      if (!unsaved() || !editor || !canCommit || discarded.current) return
      // A keepalive beacon: the page may be gone before a promise settles.
      navigator.sendBeacon?.(
        '/api/section/save-beacon',
        new Blob(
          [
            JSON.stringify({
              sectionId,
              contentJson: editor.getJSON(),
              baseRevisionId: head.current,
            }),
          ],
          { type: 'application/json' },
        ),
      )
    }
    const onLeave = (event: BeforeUnloadEvent) => {
      if (unsaved() && edits.current !== drafted.current) event.preventDefault()
    }
    window.addEventListener('pagehide', sendBeacon)
    window.addEventListener('beforeunload', onLeave)
    return () => {
      window.removeEventListener('pagehide', sendBeacon)
      window.removeEventListener('beforeunload', onLeave)
      // Left by a link outside the editor, with words not even drafted yet.
      // (Not merely undrafted-as-a-version: a page opened on a draft, left
      // at once, keeps it as the draft it was.)
      if (edits.current !== drafted.current) sendBeacon()
    }
  }, [canCommit, editor, sectionId])

  // The page is drawn whole from the first byte, the header, the contents,
  // the notices and `main` included; only the toolbar and the words wait for
  // the editor, which starts in the browser (`immediatelyRender: false`). It
  // drew nothing but "Loading the editor…" until then (2026-12-05 audit).
  const over = words > SECTION_WORDS.softMax
  // The platform is the browser's to say, and the toolbar that shows it only
  // exists once the editor does.
  const mod = editor ? modifierKey() : 'Ctrl'
  const shortcuts = {
    italic: `${mod} I`,
    bold: `${mod} B`,
    quote: `${mod} Shift B`,
    sceneBreak: `${mod} Enter`,
  }

  // The story's sections, for the rail and for the phone's disclosure alike.
  const contents = (
    <>
      <ol className="space-y-3">
        {outline.map((chapter) => (
          <li key={chapter.number}>
            <p className="px-3 text-[12.5px] font-bold text-ink-soft">
              {chapter.number}. {chapter.title}
            </p>
            <ol className="mt-1 space-y-0.5">
              {chapter.sections.map((entry) => (
                <li key={entry.id}>
                  <LeaveLink
                    href={entry.href}
                    onLeave={leave}
                    current={entry.id === sectionId}
                    className={cn(
                      'flex items-center justify-between gap-2 rounded-[9px] px-3 py-2 text-[13.5px] no-underline',
                      entry.id === sectionId
                        ? 'bg-cobalt-wash font-semibold text-cobalt-ink hover:text-cobalt-ink'
                        : 'text-ink-soft hover:bg-mist hover:text-ink',
                    )}
                  >
                    <span className="truncate">
                      {entry.label}
                      {entry.open ? <span className="sr-only">, open for help</span> : null}
                    </span>
                    {entry.open ? (
                      <span aria-hidden className="size-[7px] shrink-0 rounded-full bg-marigold" />
                    ) : null}
                  </LeaveLink>
                </li>
              ))}
            </ol>
          </li>
        ))}
      </ol>
      {addSectionHref ? (
        <LeaveLink
          href={addSectionHref}
          onLeave={leave}
          className="mx-3 mt-3 flex items-center gap-1.5 border-t border-rule-soft pt-3 pb-1 text-[13.5px] font-semibold text-cobalt no-underline hover:underline"
        >
          <Icon name="plus" className="size-4" />
          Add a section
        </LeaveLink>
      ) : null}
    </>
  )

  return (
    <div className="flex min-h-screen flex-col">
      {/* Phase 16, item C.11 — the Editor board's header: the mark, where this
          is, the save as it stands, and the ways out. Every one of them saves
          before it goes (item 8.1). */}
      <header className="border-b border-rule bg-card/95 backdrop-blur lg:sticky lg:top-0 lg:z-20 print:hidden">
        <div className="mx-auto flex max-w-[1440px] flex-wrap items-center gap-x-3 gap-y-2 px-3 py-2.5 sm:px-6">
          <LeaveLink href="/" onLeave={leave} label="Home" className="shrink-0 rounded-control">
            <BrandMark />
          </LeaveLink>
          <nav
            aria-label="Breadcrumb"
            className="flex min-w-0 flex-wrap items-center gap-x-2 text-[14px] text-ink-faint"
          >
            <LeaveLink
              href={returnHref}
              onLeave={leave}
              className="max-w-[16rem] truncate font-semibold text-ink no-underline hover:underline"
            >
              {storyTitle}
            </LeaveLink>
            <span aria-hidden>/</span>
            <span className="max-w-[12rem] truncate">{place.chapter}</span>
            <span aria-hidden className="hidden md:inline">
              /
            </span>
            <span className="hidden max-w-[12rem] truncate md:inline">{place.section}</span>
          </nav>
          <div className="flex-1" />
          {wide ? <SaveStatePill state={state} canCommit={canCommit} /> : null}
          {askHref ? (
            <LeaveLink
              href={askHref}
              onLeave={leave}
              className={cn(
                buttonVariants({ variant: 'marigold-soft', size: 'sm' }),
                'min-h-10 no-underline',
              )}
            >
              <Icon name="flag" className="size-4" />
              Ask for help here
            </LeaveLink>
          ) : null}
          <LeaveLink
            href={returnHref}
            onLeave={leave}
            className={cn(
              buttonVariants({ variant: 'primary', size: 'sm' }),
              'min-h-10 no-underline',
            )}
          >
            Done
          </LeaveLink>
        </div>
      </header>
      {notice}

      <div
        className={cn(
          'mx-auto grid w-full max-w-[1440px] flex-1 gap-6 px-4 pt-5 pb-16 sm:px-6',
          outline.length > 0 && 'lg:grid-cols-[220px_minmax(0,1fr)]',
        )}
      >
        {/* The Editor board's contents: every section of this version, the
            ones open for help marked, and where sections are added. In a card
            from 1024 px up; below that, behind "Contents" at the top of the
            page, where there was nothing at all (phase 16, item D.5). */}
        {outline.length > 0 ? (
          <aside
            aria-label="Contents"
            className="hidden self-start rounded-card border border-rule bg-card p-2 shadow-card lg:sticky lg:top-24 lg:block print:hidden"
          >
            <p className="px-3 pt-1.5 pb-2.5 text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase">
              Contents
            </p>
            {contents}
          </aside>
        ) : null}

        <main id="main" tabIndex={-1} className="min-w-0 outline-none">
          {outline.length > 0 ? (
            <div className="mb-4 lg:hidden print:hidden">
              <HeaderMenu
                label="Contents"
                from="lg"
                panel="inline"
                wide="hidden"
                buttonClassName={cn(buttonVariants({ variant: 'secondary', size: 'sm' }))}
              >
                {contents}
              </HeaderMenu>
            </div>
          ) : null}

          {notes}

          {/* Item 8.6 */}
          {otherTab ? (
            <Notice tone="warning" role="status" className="mb-4">
              This section is open in another tab. Write in one of them: a save in one can make the
              other&rsquo;s refuse.
            </Notice>
          ) : null}

          {/* Item 8.5 */}
          {recovered ? (
            <Notice tone="info" className="mb-4">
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
                <Button size="sm" variant="primary" onClick={putBack}>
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

          {/* FR-4.6 — italic, bold, quote, scene break. Nothing else. This is a
              manuscript, not a document. A script also names its elements
              (FR-4.2, decision 0040). */}
          {editor ? (
            <div
              ref={toolbar}
              role="toolbar"
              aria-label="Formatting"
              className="sticky top-0 z-10 flex flex-wrap items-center gap-1 rounded-[14px] border border-rule bg-card/95 px-2 py-1.5 shadow-card backdrop-blur lg:top-[72px]"
              onBlur={(event) => {
                // Focus leaving the toolbar for anywhere but the editor is leaving
                // the editor: the save its own blur stood down (above) runs now.
                const target = event.relatedTarget
                if (within(toolbar.current, target) || within(editor.view.dom, target)) return
                if (canCommit) void commit()
              }}
            >
              {flavour === 'screenplay' ? (
                <span className="mr-2">
                  <ElementPicker editor={editor} />
                </span>
              ) : null}
              <ToolbarButton
                label="Italic"
                shortcut={shortcuts.italic}
                active={editor.isActive('em')}
                onClick={() => editor.chain().focus().toggleMark('em').run()}
              >
                <span className="font-manuscript italic">I</span>
              </ToolbarButton>
              <ToolbarButton
                label="Bold"
                shortcut={shortcuts.bold}
                active={editor.isActive('strong')}
                onClick={() => editor.chain().focus().toggleMark('strong').run()}
              >
                <span className="font-manuscript font-semibold">B</span>
              </ToolbarButton>
              {flavour !== 'screenplay' ? (
                <ToolbarButton
                  label="Quote"
                  shortcut={shortcuts.quote}
                  active={editor.isActive('blockquote')}
                  onClick={() => editor.chain().focus().toggleWrap('blockquote').run()}
                >
                  <span className="font-manuscript">&rdquo;</span>
                </ToolbarButton>
              ) : null}
              <ToolbarButton
                label="Scene break"
                shortcut={shortcuts.sceneBreak}
                active={false}
                onClick={() => editor.chain().focus().insertContent({ type: 'scene_break' }).run()}
              >
                <span className="tracking-widest">***</span>
              </ToolbarButton>

              {canCommit ? (
                <>
                  <span aria-hidden className="mx-1 h-6 w-px bg-rule" />
                  <Button
                    size="sm"
                    variant="ghost"
                    onClick={() => void splitHere()}
                    title="Everything from the cursor down becomes a new section"
                  >
                    Split here
                  </Button>
                </>
              ) : null}

              <div className="ml-auto flex items-center gap-2">
                {/* Below 1024 px the header scrolls away with the page, so the
                  save as it stands rides here instead, where the writer is
                  (item 8.5; the 2026-12-05 audit). */}
                {wide ? null : <SaveStatePill state={state} canCommit={canCommit} />}
                {canCommit ? (
                  <Button size="sm" variant="secondary" onClick={() => void commit(true)}>
                    Save now
                  </Button>
                ) : null}
              </div>
            </div>
          ) : null}

          {!canCommit ? (
            // FR-4.5, stated plainly rather than discovered.
            <Notice tone="warning" className="mt-4">
              This is not your section. What you write here is a private draft that only you can see
              — the author&rsquo;s text is untouched.
            </Notice>
          ) : null}

          <div className="mt-4 rounded-page bg-paper px-[clamp(20px,4vw,56px)] py-[clamp(24px,4vw,48px)] shadow-page">
            <p className="text-[12px] font-bold tracking-[0.12em] text-ink-faint uppercase">
              {kicker}
            </p>
            <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2rem)] leading-tight font-semibold [overflow-wrap:anywhere] text-ink">
              {heading}
            </h1>
            <div className="manuscript mt-6">
              {editor ? (
                <EditorContent editor={editor} />
              ) : (
                <p className="text-[13.5px] text-ink-faint">Loading the editor…</p>
              )}
            </div>
          </div>

          <footer className="mt-5 flex flex-wrap items-center justify-between gap-3 text-[13px]">
            <p className={over ? 'text-marigold-ink' : 'text-ink-faint'}>
              <span className="tabular-nums">{words.toLocaleString('en-GB')}</span> words
              {/* FR-2.5 — warn above 2000, never block. */}
              {over ? (
                <span className="ml-2">
                  Long sections are harder for someone to help with. Splitting it is often easier.
                </span>
              ) : null}
            </p>
            <span className="flex items-center gap-4">
              {/* FR-4.5 — the draft this opened on can be thrown away, back to
                  the saved text. `section.discardDraft` had no caller until the
                  2026-10-16 spec review. */}
              {startsUnsaved && !discarded.current ? (
                <button
                  type="button"
                  className="text-ink-faint underline-offset-2 hover:text-ink hover:underline"
                  // Keeps the editor focused: its blur would save the draft as a
                  // version a moment before it was thrown away.
                  onMouseDown={(event) => event.preventDefault()}
                  disabled={discardDraft.isPending}
                  onClick={() => void throwDraftAway()}
                >
                  {discardDraft.isPending ? 'Throwing it away' : 'Throw this draft away'}
                </button>
              ) : null}
              {historyHref ? (
                <LeaveLink href={historyHref} onLeave={leave}>
                  History
                </LeaveLink>
              ) : null}
              <LeaveLink href={returnHref} onLeave={leave}>
                Back to the story
              </LeaveLink>
            </span>
          </footer>

          {/* Item 8.1 — on through the story, a section at a time, saving first. */}
          {previous || next ? (
            <nav
              aria-label="Sections"
              className="mt-4 flex flex-wrap items-center justify-between gap-4 border-t border-rule pt-4 text-[14px]"
            >
              {previous ? (
                <LeaveLink href={previous.href} onLeave={leave}>
                  ← Previous section: {previous.label}
                </LeaveLink>
              ) : (
                <span />
              )}
              {next ? (
                <LeaveLink href={next.href} onLeave={leave}>
                  Next section: {next.label} →
                </LeaveLink>
              ) : (
                <span />
              )}
            </nav>
          ) : null}

          {error ? (
            <p role="alert" className="mt-3 text-[13.5px] text-vermilion-ink">
              {error}
              {/* Item 8.6 — a position address now names another section. */}
              {gone ? (
                <>
                  {' '}
                  <a href={contentsHref} className="font-semibold text-cobalt underline">
                    Go to the story&rsquo;s contents
                  </a>
                </>
              ) : null}
            </p>
          ) : null}

          {/* Item 8.11 */}
          <details className="mt-8 text-[13px] text-ink-faint">
            <summary className="cursor-pointer hover:text-ink">Keyboard shortcuts</summary>
            <dl className="mt-2 grid max-w-xs grid-cols-[1fr_auto] gap-x-6 gap-y-1">
              <dt>Italic</dt>
              <dd className="tabular-nums">{shortcuts.italic}</dd>
              <dt>Bold</dt>
              <dd className="tabular-nums">{shortcuts.bold}</dd>
              {flavour !== 'screenplay' ? (
                <>
                  <dt>Quote</dt>
                  <dd className="tabular-nums">{shortcuts.quote}</dd>
                </>
              ) : null}
              <dt>Scene break</dt>
              <dd className="tabular-nums">{shortcuts.sceneBreak}</dd>
            </dl>
          </details>
        </main>
      </div>
    </div>
  )
}

/**
 * Item 8.1 — a link out of the editor that saves before it goes. A plain
 * `<a>` underneath, so a middle click or "open in new tab" still works.
 */
function LeaveLink({
  href,
  onLeave,
  children,
  className = 'font-semibold text-cobalt hover:underline',
  label,
  current = false,
}: {
  href: string
  onLeave: (href: string) => Promise<void>
  children: React.ReactNode
  className?: string
  /** A name for a link whose content is a picture. */
  label?: string
  current?: boolean
}) {
  return (
    <a
      href={href}
      aria-label={label}
      aria-current={current ? 'page' : undefined}
      className={className}
      onClick={(event) => {
        if (event.metaKey || event.ctrlKey || event.shiftKey || event.button !== 0) return
        event.preventDefault()
        void onLeave(href)
      }}
    >
      {children}
    </a>
  )
}

function ToolbarButton({
  label,
  shortcut,
  active,
  onClick,
  children,
}: {
  label: string
  shortcut: string
  active: boolean
  onClick: () => void
  children: React.ReactNode
}) {
  return (
    <button
      type="button"
      title={`${label} (${shortcut})`}
      aria-label={label}
      aria-keyshortcuts={shortcut
        .replace('⌘', 'Meta')
        .replace('Ctrl', 'Control')
        .replaceAll(' ', '+')}
      aria-pressed={active}
      // Keeps the editor focused. A click that blurred it saved a version
      // first, so typing and then pressing Italic put two near-identical
      // versions in History (phase 14, item 1.4). The discard button in the
      // footer does the same.
      onMouseDown={(event) => event.preventDefault()}
      onClick={onClick}
      className={
        active
          ? 'flex size-10 items-center justify-center rounded-control border border-cobalt bg-cobalt-wash text-[14px] text-cobalt'
          : 'flex size-10 items-center justify-center rounded-control border border-transparent text-[14px] text-ink-soft hover:border-rule hover:text-ink'
      }
    >
      {children}
    </button>
  )
}

/**
 * Whether the page is at the width (Tailwind's `lg`) where the editor's header
 * stays on screen. Taken as wide on the server, where the header's pill is
 * drawn; a phone moves it to the toolbar once it is running.
 */
const WIDE = '(min-width: 64rem)'
function subscribeToWidth(onChange: () => void): () => void {
  const query = window.matchMedia(WIDE)
  query.addEventListener('change', onChange)
  return () => query.removeEventListener('change', onChange)
}
function useWide(): boolean {
  return useSyncExternalStore(
    subscribeToWidth,
    () => window.matchMedia(WIDE).matches,
    () => true,
  )
}

/**
 * The save as it stands, as a pill, and what a screen reader hears of it.
 * There is one on the page at a time, wherever the writer can see it.
 */
function SaveStatePill({ state, canCommit }: { state: SaveState; canCommit: boolean }) {
  return (
    <span
      aria-live="polite"
      className={cn(
        'inline-flex items-center gap-1.5 rounded-full text-[13px] font-semibold',
        state === 'idle' ? null : 'px-2.5 py-1',
        state === 'waiting' || state === 'error'
          ? 'bg-marigold-wash text-marigold-ink'
          : state === 'idle'
            ? null
            : 'bg-leaf-wash text-leaf-ink',
      )}
    >
      {state === 'saved' || state === 'draft-saved' ? (
        <span aria-hidden className="size-2 rounded-full bg-leaf" />
      ) : null}
      {describe(state, canCommit)}
    </span>
  )
}

function describe(state: SaveState, canCommit: boolean): string {
  switch (state) {
    case 'draft-saving':
      return 'Saving'
    case 'draft-saved':
      return canCommit ? 'Draft saved' : 'Private draft saved'
    case 'saving':
      return 'Saving'
    case 'saved':
      return 'Saved'
    case 'error':
      return 'Not saved'
    case 'waiting':
      return KEPT_ON_DEVICE
    case 'idle':
      return ''
  }
}

/**
 * The live counter only. The stored count comes from `derive()` on the server,
 * which is the number of record; this is the same rule applied to the editor's
 * plain text so the two agree while typing.
 */
function countWordsIn(text: string): number {
  if (text.trim().length === 0) return 0
  let count = 0
  for (const token of text.split(/\s+/)) {
    if (/[\p{L}\p{N}]/u.test(token)) count += 1
  }
  return count
}
