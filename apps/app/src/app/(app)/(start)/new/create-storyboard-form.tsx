'use client'

import { Button } from '@storyboard/ui/components/button'
import { cardClass } from '@storyboard/ui/components/card'
import { Input } from '@storyboard/ui/components/input'
import { Label } from '@storyboard/ui/components/label'
import { cn } from '@storyboard/ui/cn'
import { useMutation, useSuspenseQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import Link from '@/components/link'
import { coverColor, coverInitial } from '@/components/story-cover'
import { flavourForStoryType } from '@/lib/doc/schema'
import { nameOf } from '@/lib/people'
import { STORYBOARD_GENRES, TITLE_MAX_CHARS } from '@/lib/schemas/constants'
import { GENRE_COPY, STORY_TYPE_LABELS, type StoryTypeValue } from '@/lib/schemas/storyboard'
import { useTRPC } from '@/trpc/client'

import { GenrePicker, StoryTypeChoice, VisibilityChoice } from '../story-fields'

export function CreateStoryboardForm() {
  const trpc = useTRPC()
  const router = useRouter()
  const { data: genres } = useSuspenseQuery(trpc.user.genres.queryOptions())
  const { data: me } = useSuspenseQuery(trpc.user.me.queryOptions())

  const [title, setTitle] = useState('')
  const [type, setType] = useState<StoryTypeValue>('NOVEL')
  const [genreIds, setGenreIds] = useState<string[]>([])
  // Item 3.15 — starts where settings say; FR-13.6's words still sit beside it.
  const [visibility, setVisibility] = useState<'PUBLIC' | 'PRIVATE'>(me.defaultVisibility)

  const create = useMutation(
    trpc.storyboard.create.mutationOptions({
      // Phase 14, item 8.2 (FR-2.2) — straight to the first word: the editor,
      // open on the section every new story starts with.
      onSuccess: (storyboard) => router.push(`/s/${storyboard.slug}/c/1/1/edit`),
    }),
  )

  const toggleGenre = (id: string) =>
    setGenreIds((current) => {
      if (current.includes(id)) return current.filter((value) => value !== id)
      if (current.length >= STORYBOARD_GENRES.max) return current
      return [...current, id]
    })

  // Item 8.10 — sent without a genre, the form says so rather than sitting
  // disabled with no reason given.
  const [genresMissing, setGenresMissing] = useState(false)
  const tooFewGenres = genreIds.length < STORYBOARD_GENRES.min
  const canSubmit = title.trim().length > 0 && !create.isPending
  const script = flavourForStoryType(type) === 'screenplay'
  const shownTitle = title.trim() || 'Your title'

  return (
    <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,1fr)_300px]">
      <form
        className={cn(cardClass, 'space-y-7 px-5 py-6 sm:px-7 sm:py-7')}
        onSubmit={(event) => {
          event.preventDefault()
          if (!canSubmit) return
          if (tooFewGenres) {
            setGenresMissing(true)
            return
          }
          create.mutate({ title: title.trim(), type, genreIds, visibility })
        }}
      >
        <div>
          <Label htmlFor="title">Title</Label>
          <p id="title-hint" className="mt-0.5 text-[13px] text-ink-faint">
            You can change it later; the address follows it.
          </p>
          <Input
            id="title"
            className="mt-2"
            required
            aria-describedby="title-hint"
            maxLength={TITLE_MAX_CHARS}
            value={title}
            onChange={(event) => setTitle(event.target.value)}
            placeholder="The ship never lands"
          />
        </div>

        <StoryTypeChoice value={type} onChange={setType} name="type">
          {/* Item 8.4 (D-16) — said before the choice is made. */}
          <p className="mt-2.5 text-[13px] text-ink-faint">
            Screenplays and stage plays get script formatting; everything else gets prose. A story
            cannot cross from one to the other later.
          </p>
        </StoryTypeChoice>

        <div>
          <GenrePicker
            genres={genres}
            value={genreIds}
            onToggle={toggleGenre}
            describedBy={genresMissing ? 'genres-missing' : undefined}
          />
          {genresMissing && tooFewGenres ? (
            <p id="genres-missing" role="alert" className="mt-2.5 text-[13.5px] text-vermilion-ink">
              {GENRE_COPY.missing}
            </p>
          ) : null}
        </div>

        <VisibilityChoice value={visibility} onChange={setVisibility} name="visibility" />

        {create.isError ? (
          <p role="alert" className="text-[13.5px] text-vermilion-ink">
            {create.error.message}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-3 border-t border-rule-soft pt-6">
          <Button asChild variant="ghost">
            <Link href="/">Not now</Link>
          </Button>
          <Button
            type="submit"
            variant="primary"
            size="lg"
            busy={create.isPending}
            disabled={!canSubmit}
          >
            Create and start writing
          </Button>
        </div>
      </form>

      {/* The board's cover, drawn as you type, and how the page will look. */}
      <aside aria-label="How it will look" className="self-start lg:sticky lg:top-24">
        <div className="overflow-hidden rounded-card bg-card shadow-card">
          <div
            aria-hidden
            // 4:5 beside the form; under it, the board's 300 px band, where
            // 4:5 of the column grew to 980 px on a tablet (phase 16, item D.5).
            className={cn(
              'relative flex h-[300px] flex-col justify-between overflow-hidden p-5 text-white lg:aspect-[4/5] lg:h-auto',
              coverColor(type),
            )}
          >
            <span className="relative z-10 text-[11.5px] font-bold tracking-[0.14em] uppercase opacity-90">
              {STORY_TYPE_LABELS[type]}
            </span>
            <span className="absolute -right-3 -bottom-14 font-display text-[200px] leading-none font-bold opacity-[0.16]">
              {coverInitial(shownTitle)}
            </span>
            <span className="relative z-10">
              <span className="block font-display text-[24px] leading-tight font-semibold [overflow-wrap:anywhere]">
                {shownTitle}
              </span>
              <span className="mt-1 block text-[13px] opacity-90">{nameOf(me)}</span>
            </span>
          </div>
          <div className="px-5 py-4">
            <p className="text-[11.5px] font-bold tracking-[0.12em] text-ink-faint uppercase">
              How the page will look
            </p>
            <p
              className={cn(
                'mt-2 text-[16px] leading-relaxed text-ink',
                script ? 'font-screenplay uppercase' : 'font-manuscript',
              )}
            >
              {script ? 'INT. Your first scene — day' : 'Your first line will be set like this.'}
            </p>
            <p className="mt-2 text-[12.5px] text-ink-faint">
              Typeface: {script ? 'Courier Prime' : 'Newsreader'}
            </p>
          </div>
        </div>
      </aside>
    </div>
  )
}
