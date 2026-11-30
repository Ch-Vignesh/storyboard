import type { Metadata } from 'next'

import { requireSession } from '@/auth/require-session'
import { HydrateClient, prefetch, trpc } from '@/trpc/server'

import { StartSwitch } from '../start-switch'
import { CreateStoryboardForm } from './create-storyboard-form'

/**
 * Rendered per request: it reads the session and prefetches through tRPC, both
 * of which need the incoming request. Without this Next tries to prerender it
 * at build time and fails.
 */
export const dynamic = 'force-dynamic'

export const metadata: Metadata = { title: 'Start a story' }

/**
 * FR-2.1 — title, type, one to three genres, visibility. Everything else
 * later. Drawn as the NewStory board (phase 16, item C.10): the way in beside
 * bringing a manuscript, the form in a card, and the cover drawn as you type.
 */
export default async function NewStoryboardPage() {
  await requireSession()
  prefetch(trpc.user.genres.queryOptions())
  // Item 3.15 — the form starts on the visibility settings chose.
  prefetch(trpc.user.me.queryOptions())

  return (
    <HydrateClient>
      <main
        id="main"
        tabIndex={-1}
        className="mx-auto w-full max-w-[1120px] px-4 pt-8 pb-16 outline-none sm:px-6"
      >
        <h1 className="font-display text-[clamp(2rem,4vw,2.5rem)] leading-tight font-semibold tracking-[-0.015em] text-ink">
          Start a story
        </h1>
        <p className="mt-2 text-[16px] leading-relaxed text-ink-soft">
          Write it here from the first line, or bring a manuscript you already have.
        </p>
        <StartSwitch current="new" />
        <CreateStoryboardForm />
      </main>
    </HydrateClient>
  )
}
