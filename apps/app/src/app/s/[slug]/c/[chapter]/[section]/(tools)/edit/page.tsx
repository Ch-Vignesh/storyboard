import { Notice } from '@storyboard/ui/components/notice'
import type { Metadata } from 'next'
import { notFound } from 'next/navigation'

import { currentSession } from '@/auth/require-session'
import { DeletionBanner } from '@/components/deletion-banner'
import { type OutlineChapter, SectionEditor } from '@/components/section-editor'
import { flavourForStoryType, parseDoc } from '@/lib/doc/schema'
import { derive } from '@/lib/doc/text'
import { readTimeZone } from '@/lib/dates'
import { formatInZone } from '@/lib/time-zone'
import { caller } from '@/trpc/server'

import { locate } from '../../locate'
import { DiscardDraftButton } from './discard-draft-button'

type Params = {
  params: Promise<{ slug: string; chapter: string; section: string }>
  searchParams?: Promise<{ version?: string }>
}

export const metadata: Metadata = { title: 'Editing' }

/**
 * Screen 6 — the section editor, drawn as the Editor board (phase 16, item
 * C.11): a focused page with a header of its own (where this is, the save as
 * it stands, Ask for help here, Done), the story's contents on the left, and
 * the manuscript on its page with the four-item toolbar FR-4.6 allows. The
 * language half of the board waits for phase 15.
 */
export default async function EditSectionPage({ params, searchParams }: Params) {
  const timeZone = await readTimeZone()
  const { slug, chapter: chapterNo, section: sectionNo } = await params
  const { version } = (await searchParams) ?? {}
  const located = await locate(slug, chapterNo, sectionNo, version)

  // Carried on every link out of here, so a writer stays in the draft they
  // opened rather than being returned to the main one.
  const suffix = located.version.isMain ? '' : `?version=${encodeURIComponent(located.version.id)}`

  const [detail, session, requests] = await Promise.all([
    caller.section.get({ sectionId: located.section.id }),
    currentSession(),
    // The rail marks the sections open for help, as the reader's does. Asked
    // of the main draft only; a refusal leaves the rail without marks.
    located.version.isMain
      ? caller.request.listForStoryboard({ storyboardId: located.storyboard.id }).catch(() => [])
      : [],
  ])
  if (!detail.permissions.canEdit && !detail.permissions.canSubmitSuggestion) notFound()

  // Item 8.1 — back to this section's own address, which opens its chapter
  // and scrolls to it, not to chapter one.
  const returnHref = `/s/${slug}/c/${chapterNo}/${sectionNo}${suffix}`
  const openSections = new Set(requests.map((request) => request.sectionId))
  const sectionLabel = (title: string | null, sectionIndex: number) =>
    title ?? `Section ${String(sectionIndex + 1)}`
  // And on through the story, a section at a time, across chapters.
  const order = located.data.chapters.flatMap((chapter, chapterIndex) =>
    chapter.sections.map((section, sectionIndex) => ({
      href: `/s/${slug}/c/${String(chapterIndex + 1)}/${String(sectionIndex + 1)}/edit${suffix}`,
      label:
        section.title ?? `chapter ${String(chapterIndex + 1)}, section ${String(sectionIndex + 1)}`,
      id: section.id,
    })),
  )
  const here = order.findIndex((entry) => entry.id === located.section.id)
  const previous = here > 0 ? order[here - 1] : undefined
  const next = here >= 0 ? order[here + 1] : undefined
  // Phase 16, item C.11 — the board's contents rail.
  const outline: OutlineChapter[] = located.data.chapters.map((chapter, chapterIndex) => ({
    number: chapterIndex + 1,
    title: chapter.title,
    sections: chapter.sections.map((section, sectionIndex) => ({
      id: section.id,
      href: `/s/${slug}/c/${String(chapterIndex + 1)}/${String(sectionIndex + 1)}/edit${suffix}`,
      label: sectionLabel(section.title, sectionIndex),
      open: openSections.has(section.id),
    })),
  }))
  const flavour = flavourForStoryType(located.storyboard.type)
  const head = detail.section.currentRevision
  // A draft overtaken by somebody else's save (section.get decides). Opening
  // it over their text and saving would replace their words without a word
  // of warning: the save checks against the text it was opened on, and that
  // was theirs (phase 12 audit). So the editor opens on their version, and
  // the draft is shown beside it, kept, for this person to take from.
  const draftIsBehind = detail.draft?.behind ?? false
  // FR-4.4 — otherwise a draft outranks the saved text: it is what this person
  // was last writing, and losing it on reload is what autosave exists to prevent.
  const initialContent = draftIsBehind
    ? head?.contentJson
    : (detail.draft?.contentJson ?? head?.contentJson)
  const draftText =
    draftIsBehind && detail.draft
      ? derive(parseDoc(detail.draft.contentJson, flavour)).contentText
      : null
  // Asking for help with this section, from here, where the reader offers it:
  // the main draft, a story still being written, nothing open on it already.
  const askHref =
    located.permissions.canOpenRequest &&
    located.version.isMain &&
    located.storyboard.state !== 'FINISHED' &&
    !openSections.has(located.section.id)
      ? `/s/${slug}/help/new?section=${located.section.id}`
      : null
  const sectionName = located.section.title ?? `Section ${String(located.sectionNumber)}`

  return (
    <SectionEditor
      sectionId={located.section.id}
      flavour={flavour}
      initialContent={initialContent}
      baseRevisionId={detail.section.currentRevision?.id ?? null}
      canCommit={detail.permissions.canEdit}
      startsUnsaved={Boolean(detail.draft) && !draftIsBehind}
      returnHref={returnHref}
      previous={previous ? { href: previous.href, label: previous.label } : null}
      next={next ? { href: next.href, label: next.label } : null}
      contentsHref={`/s/${slug}/contents${suffix}`}
      historyHref={`/s/${slug}/c/${chapterNo}/${sectionNo}/history${suffix}`}
      // Item 8.5 — whose words the device keeps: on a shared computer the
      // next person to sign in is not offered them.
      writerId={session?.user?.id ?? 'guest'}
      storyTitle={located.storyboard.title}
      place={{
        chapter: `${String(located.chapterNumber)}. ${located.chapter.title}`,
        section: sectionName,
      }}
      kicker={`Chapter ${String(located.chapterNumber)} · ${located.chapter.title}`}
      heading={sectionName}
      askHref={askHref}
      outline={outline}
      addSectionHref={located.permissions.canStructure ? `/s/${slug}/contents${suffix}` : null}
      notice={<DeletionBanner key="deletion" />}
      notes={
        draftText !== null && detail.draft ? (
          <Notice key="behind" tone="warning" className="mb-4">
            <p>
              This section was changed after the draft you left on{' '}
              {formatInZone(detail.draft.updatedAt, 'dayMonth', timeZone)}. The editor shows the
              current text, so nothing of theirs is lost. Your draft is kept here to copy from.
            </p>
            <details className="mt-2">
              <summary className="cursor-pointer font-semibold underline">Show your draft</summary>
              <p className="mt-2 font-manuscript text-[15px] leading-relaxed whitespace-pre-wrap">
                {draftText}
              </p>
            </details>
            <DiscardDraftButton sectionId={located.section.id} />
          </Notice>
        ) : detail.draft ? (
          <Notice key="draft" tone="info" className="mb-4">
            Picking up the draft you left on{' '}
            {formatInZone(detail.draft.updatedAt, 'dayMonth', timeZone)}.
          </Notice>
        ) : null
      }
    />
  )
}
