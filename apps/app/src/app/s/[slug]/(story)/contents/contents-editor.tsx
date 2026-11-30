'use client'

import {
  DndContext,
  KeyboardSensor,
  PointerSensor,
  closestCenter,
  useSensor,
  useSensors,
  type DragEndEvent,
} from '@dnd-kit/core'
import { restrictToParentElement, restrictToVerticalAxis } from '@dnd-kit/modifiers'
import {
  SortableContext,
  arrayMove,
  sortableKeyboardCoordinates,
  useSortable,
  verticalListSortingStrategy,
} from '@dnd-kit/sortable'
import { CSS } from '@dnd-kit/utilities'
import { Button } from '@storyboard/ui/components/button'
import { Chip } from '@storyboard/ui/components/chip'
import { Input } from '@storyboard/ui/components/input'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from '@/components/link'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'

import { ConfirmDialog } from '@/components/confirm-dialog'
import { Icon } from '@/components/icons'
import { requestsSentence } from '@/lib/impact-words'
import { SOFT_DELETE_GRACE_DAYS, TITLE_MAX_CHARS } from '@/lib/schemas/constants'
import type { Person } from '@/lib/people'
import { useTRPC } from '@/trpc/client'

type Section = {
  id: string
  order: number
  title: string | null
  wordCount: number
}

type Chapter = {
  id: string
  order: number
  title: string
  sections: Section[]
}

export function ContentsEditor({
  slug,
  versionId,
  versionQuery,
  chapters: initialChapters,
  openSectionIds = [],
}: {
  slug: string
  versionId: string
  /** `?version=…` while rearranging an alternate, so links out stay in it; else empty. */
  versionQuery: string
  chapters: Chapter[]
  /** Sections with a request open on them, chipped as the StoryTools board chips them. */
  openSectionIds?: string[]
}) {
  const trpc = useTRPC()
  const router = useRouter()
  const [chapters, setChapters] = useState(initialChapters)
  // `router.refresh()` brings the server's new list as a new prop, and state
  // seeded from a prop never looks at it again. So after a join, an added
  // section or a new chapter the screen showed nothing new, and people did it
  // again: a second "Join with the one above" put the same text in twice
  // (phase 12 audit). Take the server's list whenever it changes.
  const [shown, setShown] = useState(initialChapters)
  if (initialChapters !== shown) {
    setShown(initialChapters)
    setChapters(initialChapters)
  }
  const [newChapterTitle, setNewChapterTitle] = useState('')
  // Item 5.2 — what is about to be removed or joined, while the dialog asks.
  const [pending, setPending] = useState<{
    kind: 'chapter' | 'section' | 'join'
    id: string
    name: string
  } | null>(null)

  const sensors = useSensors(
    useSensor(PointerSensor, { activationConstraint: { distance: 4 } }),
    // NFR-4 — reordering has to work from the keyboard, not only a mouse.
    useSensor(KeyboardSensor, { coordinateGetter: sortableKeyboardCoordinates }),
  )

  const queryClient = useQueryClient()
  // The page's own list comes back with the refresh; the Removed list below is
  // a query of its own, cached, so a removal the dialog said would be "below"
  // was not there until a reload (2026-10-26 final pass).
  const refresh = () => {
    void queryClient.invalidateQueries(trpc.chapter.removed.queryFilter())
    router.refresh()
  }

  const reorderChapters = useMutation(trpc.chapter.reorder.mutationOptions({ onSuccess: refresh }))
  const reorderSections = useMutation(trpc.section.reorder.mutationOptions({ onSuccess: refresh }))
  const createChapter = useMutation(
    trpc.chapter.create.mutationOptions({
      onSuccess: () => {
        setNewChapterTitle('')
        refresh()
      },
    }),
  )
  const renameChapter = useMutation(trpc.chapter.rename.mutationOptions({ onSuccess: refresh }))
  const deleteChapter = useMutation(
    trpc.chapter.delete.mutationOptions({
      onSuccess: () => {
        setPending(null)
        refresh()
      },
    }),
  )
  const createSection = useMutation(trpc.section.create.mutationOptions({ onSuccess: refresh }))
  // Item 8.3 (FR-2.3) — a section to another chapter, or another place in its
  // own, by a form as well as by dragging, which is also the keyboard's way.
  const [moving, setMoving] = useState<{
    sectionId: string
    toChapterId: string
    position: number
  } | null>(null)
  const moveSection = useMutation(
    trpc.section.move.mutationOptions({
      onSuccess: () => {
        setMoving(null)
        refresh()
      },
    }),
  )
  const renameSection = useMutation(trpc.section.rename.mutationOptions({ onSuccess: refresh }))
  const deleteSection = useMutation(
    trpc.section.delete.mutationOptions({
      onSuccess: () => {
        setPending(null)
        refresh()
      },
    }),
  )
  const joinSection = useMutation(
    trpc.section.joinWithPrevious.mutationOptions({
      onSuccess: () => {
        setPending(null)
        refresh()
      },
    }),
  )
  // The consequences, from the server, for the dialog (item 5.2).
  const chapterImpact = useQuery({
    ...trpc.chapter.removalImpact.queryOptions({ chapterId: pending?.id ?? '' }),
    enabled: pending?.kind === 'chapter',
  })
  const sectionImpact = useQuery({
    ...trpc.section.removalImpact.queryOptions({ sectionId: pending?.id ?? '' }),
    enabled: pending?.kind === 'section' || pending?.kind === 'join',
  })
  const impact = pending?.kind === 'chapter' ? chapterImpact.data : sectionImpact.data
  const impactLoading =
    pending?.kind === 'chapter'
      ? chapterImpact.isLoading
      : pending
        ? sectionImpact.isLoading
        : false
  const confirmLabel =
    pending?.kind === 'join'
      ? 'Join them'
      : pending?.kind === 'chapter'
        ? chapterImpact.data
          ? `Remove the chapter and ${String(chapterImpact.data.sections)} ${chapterImpact.data.sections === 1 ? 'section' : 'sections'}`
          : 'Remove the chapter'
        : 'Remove the section'

  // Every action's failure, not most of them: renaming a chapter and adding a
  // section used to fail without a word (phase 12 audit).
  const error =
    reorderChapters.error ??
    reorderSections.error ??
    createChapter.error ??
    renameChapter.error ??
    deleteChapter.error ??
    createSection.error ??
    renameSection.error ??
    deleteSection.error ??
    joinSection.error ??
    moveSection.error

  function onChapterDragEnd(event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const from = chapters.findIndex((chapter) => chapter.id === active.id)
    const to = chapters.findIndex((chapter) => chapter.id === over.id)
    // Move locally first so the list does not jump back while the write runs.
    const next = arrayMove(chapters, from, to)
    setChapters(next)
    reorderChapters.mutate({ versionId, chapterIds: next.map((chapter) => chapter.id) })
  }

  function onSectionDragEnd(chapterId: string, event: DragEndEvent) {
    const { active, over } = event
    if (!over || active.id === over.id) return
    const chapter = chapters.find((entry) => entry.id === chapterId)
    if (!chapter) return
    const from = chapter.sections.findIndex((section) => section.id === active.id)
    const to = chapter.sections.findIndex((section) => section.id === over.id)
    const sections = arrayMove(chapter.sections, from, to)
    setChapters((current) =>
      current.map((entry) => (entry.id === chapterId ? { ...entry, sections } : entry)),
    )
    reorderSections.mutate({ chapterId, sectionIds: sections.map((section) => section.id) })
  }

  return (
    <div className="mt-8">
      {/* Item 5.2 (FR-2.4) — removing and joining ask first, and say what follows. */}
      <ConfirmDialog
        open={pending !== null}
        title={
          pending?.kind === 'join'
            ? `Join “${pending.name}” into the one above?`
            : `Remove “${pending?.name ?? ''}”?`
        }
        confirmLabel={confirmLabel}
        destructive={pending?.kind !== 'join'}
        busy={
          deleteChapter.isPending ||
          deleteSection.isPending ||
          joinSection.isPending ||
          impactLoading
        }
        error={
          deleteChapter.error ??
          deleteSection.error ??
          joinSection.error ??
          (pending?.kind === 'chapter' ? chapterImpact.error : sectionImpact.error)
        }
        onCancel={() => setPending(null)}
        onConfirm={() => {
          if (!pending) return
          if (pending.kind === 'chapter') deleteChapter.mutate({ chapterId: pending.id })
          else if (pending.kind === 'section') deleteSection.mutate({ sectionId: pending.id })
          else joinSection.mutate({ sectionId: pending.id })
        }}
      >
        <Consequences kind={pending?.kind ?? 'section'} impact={impact} />
      </ConfirmDialog>
      {error ? (
        <p role="alert" className="mb-4 text-[13px] text-vermilion-ink">
          {error.message}
        </p>
      ) : null}

      <DndContext
        // A fixed id: the one dnd-kit makes up differs between the server's
        // render and the browser's, and the page failed to hydrate cleanly.
        id="contents-chapters"
        sensors={sensors}
        collisionDetection={closestCenter}
        modifiers={[restrictToVerticalAxis, restrictToParentElement]}
        onDragEnd={onChapterDragEnd}
      >
        <SortableContext
          items={chapters.map((chapter) => chapter.id)}
          strategy={verticalListSortingStrategy}
        >
          {/* Phase 16, item C.13 — the StoryTools board: one card, each
              chapter a bold row with its words and "Add a section", its
              sections set in under it. */}
          <ul className="divide-y divide-rule-soft rounded-card border border-rule bg-card p-1.5 shadow-card sm:p-2">
            {chapters.map((chapter, chapterIndex) => (
              <SortableRow
                key={chapter.id}
                id={chapter.id}
                label={`Move chapter ‘${chapter.title}’`}
              >
                {(handle) => (
                  <div className="px-1 pt-1 pb-3 sm:px-2 sm:pt-2">
                    <div className="flex flex-wrap items-center gap-x-2 gap-y-1 px-1 py-1.5 sm:px-2">
                      {handle}
                      {/* The StoryTools board numbers the chapters, as the reader counts them. */}
                      <span
                        aria-hidden
                        className="shrink-0 pl-1 text-[15px] font-bold text-ink-faint tabular-nums"
                      >
                        {chapterIndex + 1}.
                      </span>
                      {/* A real width before the buttons: with none, a phone
                          squeezed the name to nothing rather than wrap them. */}
                      <Input
                        aria-label={`Chapter ${chapterIndex + 1} name`}
                        defaultValue={chapter.title}
                        className="h-9 min-w-0 flex-[1_1_12rem] border-transparent bg-transparent text-[15px] font-bold hover:border-rule"
                        onBlur={(event) => {
                          const title = event.target.value.trim()
                          if (title && title !== chapter.title) {
                            renameChapter.mutate({ chapterId: chapter.id, title })
                          }
                        }}
                      />
                      <span className="shrink-0 text-[13px] text-ink-soft tabular-nums">
                        {wordsIn(chapter.sections)}
                      </span>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={createSection.isPending}
                        onClick={() => createSection.mutate({ chapterId: chapter.id })}
                      >
                        Add a section
                      </Button>
                      <Button
                        size="sm"
                        variant="ghost"
                        disabled={chapters.length <= 1 || deleteChapter.isPending}
                        title={
                          chapters.length <= 1 ? 'A story keeps at least one chapter.' : undefined
                        }
                        onClick={() =>
                          setPending({ kind: 'chapter', id: chapter.id, name: chapter.title })
                        }
                      >
                        Remove
                      </Button>
                    </div>

                    <DndContext
                      id={`contents-sections-${chapter.id}`}
                      sensors={sensors}
                      collisionDetection={closestCenter}
                      modifiers={[restrictToVerticalAxis, restrictToParentElement]}
                      onDragEnd={(event) => onSectionDragEnd(chapter.id, event)}
                    >
                      <SortableContext
                        items={chapter.sections.map((section) => section.id)}
                        strategy={verticalListSortingStrategy}
                      >
                        <ul className="sm:ml-[34px]">
                          {chapter.sections.map((section, sectionIndex) => (
                            <SortableRow
                              key={section.id}
                              id={section.id}
                              label={`Move section ‘${section.title ?? `Section ${String(sectionIndex + 1)}`}’`}
                            >
                              {(sectionHandle) => (
                                <>
                                  <div className="flex flex-wrap items-center gap-x-2 gap-y-1 rounded-[12px] px-1 py-1 hover:bg-mist/60 sm:px-2">
                                    {sectionHandle}
                                    {/* FR-2.3 — sections are named here, as
                                      chapters are. `section.rename` had no
                                      caller until the 2026-10-16 spec review. */}
                                    <Input
                                      aria-label={`Chapter ${chapterIndex + 1}, section ${sectionIndex + 1} name`}
                                      defaultValue={section.title ?? ''}
                                      placeholder={`Section ${sectionIndex + 1}`}
                                      className="h-9 min-w-0 flex-[1_1_10rem] border-transparent bg-transparent text-[14.5px] hover:border-rule"
                                      onBlur={(event) => {
                                        const title = event.target.value.trim()
                                        if (title !== (section.title ?? '')) {
                                          renameSection.mutate({ sectionId: section.id, title })
                                        }
                                      }}
                                    />
                                    <span className="shrink-0 text-[12.5px] text-ink-faint tabular-nums">
                                      {wordsIn([section])}
                                    </span>
                                    {openSectionIds.includes(section.id) ? (
                                      <Chip tone="marigold" size="sm">
                                        open for help
                                      </Chip>
                                    ) : null}
                                    <Button asChild size="sm" variant="secondary">
                                      <Link
                                        href={`/s/${slug}/c/${chapterIndex + 1}/${sectionIndex + 1}/edit${versionQuery}`}
                                      >
                                        Write
                                      </Link>
                                    </Button>
                                    {/* FR-2.4 — never called "merge" in the interface. */}
                                    {sectionIndex > 0 ? (
                                      <Button
                                        size="sm"
                                        variant="ghost"
                                        disabled={joinSection.isPending}
                                        onClick={() =>
                                          setPending({
                                            kind: 'join',
                                            id: section.id,
                                            name:
                                              section.title ??
                                              `Section ${String(sectionIndex + 1)}`,
                                          })
                                        }
                                      >
                                        Join with the one above
                                      </Button>
                                    ) : null}
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      disabled={
                                        chapter.sections.length <= 1 || deleteSection.isPending
                                      }
                                      onClick={() =>
                                        setPending({
                                          kind: 'section',
                                          id: section.id,
                                          name:
                                            section.title ?? `Section ${String(sectionIndex + 1)}`,
                                        })
                                      }
                                    >
                                      Remove
                                    </Button>
                                    {/* Item 8.3 — the keyboard's way, and the only way across chapters. */}
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      aria-expanded={moving?.sectionId === section.id}
                                      onClick={() =>
                                        setMoving(
                                          moving?.sectionId === section.id
                                            ? null
                                            : {
                                                sectionId: section.id,
                                                toChapterId: chapter.id,
                                                position: sectionIndex,
                                              },
                                        )
                                      }
                                    >
                                      Move to…
                                    </Button>
                                    <Button
                                      size="sm"
                                      variant="ghost"
                                      disabled={createSection.isPending}
                                      onClick={() =>
                                        createSection.mutate({
                                          chapterId: chapter.id,
                                          afterSectionId: section.id,
                                        })
                                      }
                                    >
                                      Add one after
                                    </Button>
                                  </div>
                                  {moving?.sectionId === section.id ? (
                                    <MoveForm
                                      chapters={chapters}
                                      moving={moving}
                                      fromChapterId={chapter.id}
                                      busy={moveSection.isPending}
                                      onChange={setMoving}
                                      onCancel={() => setMoving(null)}
                                      onMove={() => moveSection.mutate(moving)}
                                    />
                                  ) : null}
                                </>
                              )}
                            </SortableRow>
                          ))}
                        </ul>
                      </SortableContext>
                    </DndContext>
                  </div>
                )}
              </SortableRow>
            ))}
          </ul>
        </SortableContext>
      </DndContext>

      <form
        className="mt-4 flex flex-wrap gap-2"
        onSubmit={(event) => {
          event.preventDefault()
          const title = newChapterTitle.trim()
          if (title) createChapter.mutate({ versionId, title })
        }}
      >
        <Input
          aria-label="New chapter name"
          placeholder="Chapter five"
          maxLength={TITLE_MAX_CHARS}
          value={newChapterTitle}
          onChange={(event) => setNewChapterTitle(event.target.value)}
          className="min-w-0 flex-[1_1_14rem]"
        />
        <Button type="submit" disabled={!newChapterTitle.trim() || createChapter.isPending}>
          <Icon name="plus" />
          Add a chapter
        </Button>
      </form>
    </div>
  )
}

/**
 * Item 8.3 (FR-2.3) — where to move a section: a chapter, and a place in it.
 * The places are counted as the reader counts them, from 1; "at the end" is
 * one past the last.
 */
function MoveForm({
  chapters,
  moving,
  fromChapterId,
  busy,
  onChange,
  onCancel,
  onMove,
}: {
  chapters: ReadonlyArray<{ id: string; title: string; sections: ReadonlyArray<{ id: string }> }>
  moving: { sectionId: string; toChapterId: string; position: number }
  fromChapterId: string
  busy: boolean
  onChange: (next: { sectionId: string; toChapterId: string; position: number }) => void
  onCancel: () => void
  onMove: () => void
}) {
  const id = useId()
  const target = chapters.find((chapter) => chapter.id === moving.toChapterId)
  // In its own chapter the section is not one of the places it can go to.
  const others = (target?.sections ?? []).filter((section) => section.id !== moving.sectionId)
  const places = others.length + 1
  return (
    <form
      className="mx-1 mt-1 mb-2 flex flex-wrap items-end gap-3 rounded-[12px] bg-mist px-3 py-2.5 text-[13px] sm:mx-2"
      onSubmit={(event) => {
        event.preventDefault()
        onMove()
      }}
    >
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-chapter`} className="text-[12px] text-ink-faint">
          Chapter
        </label>
        <select
          id={`${id}-chapter`}
          className="h-9 rounded-control border border-rule bg-card px-2"
          value={moving.toChapterId}
          onChange={(event) => {
            const next = chapters.find((chapter) => chapter.id === event.target.value)
            const count = (next?.sections ?? []).filter(
              (section) => section.id !== moving.sectionId,
            ).length
            onChange({ ...moving, toChapterId: event.target.value, position: count })
          }}
        >
          {chapters.map((chapter, index) => (
            <option key={chapter.id} value={chapter.id}>
              {index + 1}. {chapter.title}
            </option>
          ))}
        </select>
      </div>
      <div className="flex flex-col gap-1">
        <label htmlFor={`${id}-place`} className="text-[12px] text-ink-faint">
          Place
        </label>
        <select
          id={`${id}-place`}
          className="h-9 rounded-control border border-rule bg-card px-2"
          value={Math.min(moving.position, places - 1)}
          onChange={(event) => onChange({ ...moving, position: Number(event.target.value) })}
        >
          {Array.from({ length: places }, (_, index) => (
            <option key={index} value={index}>
              {index === places - 1 ? `${String(index + 1)} — at the end` : String(index + 1)}
            </option>
          ))}
        </select>
      </div>
      <Button type="submit" size="sm" variant="primary" disabled={busy}>
        {busy
          ? 'Moving…'
          : moving.toChapterId === fromChapterId
            ? 'Move it there'
            : 'Move it to that chapter'}
      </Button>
      <Button type="button" size="sm" variant="ghost" onClick={onCancel}>
        Cancel
      </Button>
    </form>
  )
}

/** "3,920 words": what a chapter's sections hold, or one section's. */
function wordsIn(sections: Section[]): string {
  const words = sections.reduce((sum, section) => sum + section.wordCount, 0)
  return `${words.toLocaleString('en-GB')} ${words === 1 ? 'word' : 'words'}`
}

/** The dialog's plain words about what a removal or a join does (item 5.2). */
function Consequences({
  kind,
  impact,
}: {
  kind: 'chapter' | 'section' | 'join'
  impact: { sections?: number; words: number; openRequests: number; told: Person[] } | undefined
}) {
  if (!impact) return <p>Working out what this would do…</p>
  const words = `${impact.words.toLocaleString('en-GB')} ${impact.words === 1 ? 'word' : 'words'}`
  const sections = impact.sections ?? 0
  return (
    <>
      <p>
        {kind === 'chapter'
          ? `Its ${String(sections)} ${sections === 1 ? 'section' : 'sections'} and ${words} leave the story.`
          : kind === 'section'
            ? `Its ${words} leave the story.`
            : `Its ${words} move into the section above, as the end of it.`}
      </p>
      <p>{requestsSentence(impact)}</p>
      {kind === 'join' ? null : (
        <p>
          You can bring it back from Removed, below, within {SOFT_DELETE_GRACE_DAYS} days. Requests
          closed by this stay closed.
        </p>
      )}
    </>
  )
}

/** One draggable row, with a handle that is reachable from the keyboard (NFR-4). */
function SortableRow({
  id,
  label,
  children,
}: {
  id: string
  /** Item 8.11 — what the handle moves: "Move section ‘Vessel’". */
  label: string
  children: (handle: React.ReactNode) => React.ReactNode
}) {
  const { attributes, listeners, setNodeRef, transform, transition, isDragging } = useSortable({
    id,
  })

  const handle = (
    <button
      type="button"
      aria-label={label}
      title={label}
      className="inline-flex h-8 w-6 shrink-0 cursor-grab items-center justify-center rounded-[8px] text-ink-faint hover:bg-mist hover:text-ink active:cursor-grabbing"
      {...attributes}
      {...listeners}
    >
      <span aria-hidden>⠿</span>
    </button>
  )

  return (
    <li
      ref={setNodeRef}
      style={{ transform: CSS.Transform.toString(transform), transition }}
      className={isDragging ? 'relative z-10 opacity-90 shadow-lift' : undefined}
    >
      {children(handle)}
    </li>
  )
}
