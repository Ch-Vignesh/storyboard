'use client'

import { cn } from '@storyboard/ui/cn'
import { Button } from '@storyboard/ui/components/button'
import { Chip } from '@storyboard/ui/components/chip'
import { Input } from '@storyboard/ui/components/input'
import { Label } from '@storyboard/ui/components/label'
import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import Link from '@/components/link'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { nameOf } from '@/lib/people'
import { VERSION_NAME_MAX_CHARS } from '@/lib/schemas/constants'
import { formatInZone } from '@/lib/time-zone'
import { useTRPC } from '@/trpc/client'
import type { AppRouter } from '@/server/trpc/routers/_app'
import type { inferRouterOutputs } from '@trpc/server'

type Version = inferRouterOutputs<AppRouter>['version']['list']['versions'][number]
type VersionEvent = inferRouterOutputs<AppRouter>['version']['list']['events'][number]

/**
 * FR-10.1 and FR-10.2 — versions of one storyboard.
 *
 * Promotion is the delicate one. It swaps which draft is the main one and keeps
 * the old main as an alternate (FR-10.2), so nothing is lost, and the interface
 * has to say that clearly enough that nobody hesitates over the button.
 */
export function VersionsPanel({
  slug,
  storyboardId,
  initialVersions,
  initialEvents,
  canEdit,
  timeZone,
}: {
  slug: string
  storyboardId: string
  initialVersions: Version[]
  /** Item 7.10 — the promotions so far, newest first. */
  initialEvents: VersionEvent[]
  canEdit: boolean
  timeZone: string
}) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const listOptions = trpc.version.list.queryOptions({ storyboardId })
  const { data } = useQuery(listOptions)

  // The server already rendered a list; the query replaces it once it lands.
  const versions: Version[] = data?.versions ?? initialVersions
  const events: VersionEvent[] = data?.events ?? initialEvents
  const refresh = () => queryClient.invalidateQueries({ queryKey: listOptions.queryKey })

  const [creatingFrom, setCreatingFrom] = useState<string | null>(null)
  const [newName, setNewName] = useState('')
  const [renaming, setRenaming] = useState<string | null>(null)
  const [renameTo, setRenameTo] = useState('')
  const [confirmPromote, setConfirmPromote] = useState<string | null>(null)
  const [confirmDelete, setConfirmDelete] = useState<string | null>(null)

  const create = useMutation(
    trpc.version.create.mutationOptions({
      onSuccess: async () => {
        setCreatingFrom(null)
        setNewName('')
        await refresh()
      },
    }),
  )
  const rename = useMutation(
    trpc.version.rename.mutationOptions({
      onSuccess: async () => {
        setRenaming(null)
        await refresh()
      },
    }),
  )
  const router = useRouter()
  const promote = useMutation(
    trpc.version.promoteToMain.mutationOptions({
      onSuccess: async () => {
        setConfirmPromote(null)
        await refresh()
        // The story's header counts the main draft's words and chapters,
        // drawn on the server by the tools' layout: it kept the old main
        // draft's until a reload (2026-12-05 audit).
        router.refresh()
      },
    }),
  )
  const remove = useMutation(
    trpc.version.delete.mutationOptions({
      onSuccess: async () => {
        setConfirmDelete(null)
        await refresh()
      },
    }),
  )

  const error =
    create.error?.message ??
    rename.error?.message ??
    promote.error?.message ??
    remove.error?.message ??
    null

  const main = versions.find((version) => version.isMain)

  return (
    <div className="mt-8">
      {error ? (
        <p role="alert" className="mb-4 text-[13px] text-vermilion-ink">
          {error}
        </p>
      ) : null}

      {/* Phase 16, item C.13 — the StoryTools board: a card for each version,
          the main draft's ringed in cobalt. */}
      <ul aria-label="Versions" className="grid gap-4 md:grid-cols-2">
        {versions.map((version) => (
          <li
            key={version.id}
            className={cn(
              'min-w-0 rounded-card border bg-card p-5 shadow-card',
              version.isMain
                ? 'border-cobalt shadow-[0_0_0_3px_rgb(42_75_215/0.12)]'
                : 'border-rule',
            )}
          >
            <div>
              <div className="min-w-0">
                {renaming === version.id ? (
                  <form
                    className="flex flex-wrap items-end gap-2"
                    onSubmit={(event) => {
                      event.preventDefault()
                      const name = renameTo.trim()
                      if (name.length > 0 && !rename.isPending) {
                        rename.mutate({ versionId: version.id, name })
                      }
                    }}
                  >
                    <div className="space-y-1.5">
                      <Label htmlFor={`rename-${version.id}`}>Name</Label>
                      <Input
                        id={`rename-${version.id}`}
                        autoFocus
                        maxLength={VERSION_NAME_MAX_CHARS}
                        value={renameTo}
                        onChange={(event) => setRenameTo(event.target.value)}
                      />
                    </div>
                    <Button type="submit" size="sm" variant="primary" disabled={rename.isPending}>
                      Save
                    </Button>
                    <Button
                      type="button"
                      size="sm"
                      variant="ghost"
                      onClick={() => setRenaming(null)}
                    >
                      Cancel
                    </Button>
                  </form>
                ) : (
                  <>
                    <Chip tone={version.isMain ? 'cobalt' : 'plum'} size="sm">
                      {version.isMain ? 'Main draft' : 'Alternate'}
                    </Chip>
                    <p className="mt-3 font-display text-[22px] leading-tight font-semibold tracking-[-0.015em] break-words">
                      <Link
                        href={
                          version.isMain
                            ? `/s/${slug}`
                            : `/s/${slug}?version=${encodeURIComponent(version.id)}`
                        }
                        className="text-ink no-underline underline-offset-4 hover:text-cobalt hover:underline"
                      >
                        {version.name}
                      </Link>
                    </p>
                    <p className="mt-1.5 text-[13.5px] leading-relaxed text-ink-soft">
                      {version.chapters} {version.chapters === 1 ? 'chapter' : 'chapters'}
                      {' · '}
                      <span className="tabular-nums">
                        {version.wordCount.toLocaleString('en-GB')} words
                      </span>
                      {' · started by '}
                      {nameOf(version.createdBy)} on{' '}
                      {formatInZone(version.createdAt, 'short', timeZone)}
                    </p>
                  </>
                )}
              </div>

              {renaming !== version.id && (canEdit || (!version.isMain && main)) ? (
                <div className="mt-4 flex flex-wrap gap-2">
                  {canEdit && !version.isMain ? (
                    <Button
                      size="sm"
                      variant="primary"
                      onClick={() => setConfirmPromote(version.id)}
                      disabled={promote.isPending}
                    >
                      Make main draft
                    </Button>
                  ) : null}
                  {canEdit ? (
                    <>
                      <Button
                        size="sm"
                        onClick={() => {
                          setRenaming(version.id)
                          setRenameTo(version.name)
                        }}
                      >
                        Rename
                      </Button>
                      <Button
                        size="sm"
                        onClick={() => {
                          setCreatingFrom(version.id)
                          setNewName('')
                        }}
                      >
                        Start another from this
                      </Button>
                    </>
                  ) : null}
                  {/* FR-7.5 — this one against the main draft. */}
                  {!version.isMain && main ? (
                    <Button asChild size="sm">
                      <Link
                        href={`/s/${slug}/compare?a=${encodeURIComponent(main.id)}&b=${encodeURIComponent(version.id)}`}
                      >
                        Compare
                      </Link>
                    </Button>
                  ) : null}
                  {canEdit && !version.isMain ? (
                    <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(version.id)}>
                      Delete
                    </Button>
                  ) : null}
                </div>
              ) : null}
            </div>

            {/* FR-10.2 — promotion keeps the old main. Say so before, not after. */}
            {confirmPromote === version.id ? (
              <div className="mt-4 rounded-[14px] border border-cobalt-wash bg-cobalt-tint px-4 py-3">
                <p className="text-[13.5px] leading-relaxed text-ink">
                  Make {version.name} the main draft? {main ? main.name : 'The current main draft'}{' '}
                  stays here as an alternate — nothing is lost, and you can swap back.
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="primary"
                    disabled={promote.isPending}
                    onClick={() => promote.mutate({ versionId: version.id })}
                  >
                    {promote.isPending ? 'Swapping…' : 'Make it the main draft'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirmPromote(null)}>
                    Cancel
                  </Button>
                </div>
              </div>
            ) : null}

            {confirmDelete === version.id ? (
              <div className="mt-4 rounded-[14px] border border-vermilion-edge bg-vermilion-wash/50 px-4 py-3">
                <p className="text-[13.5px] leading-relaxed text-ink">
                  Delete {version.name}? The writing in it stays in everyone&rsquo;s history and
                  credits, but this draft will no longer be listed.
                </p>
                <div className="mt-2.5 flex flex-wrap items-center gap-2">
                  <Button
                    size="sm"
                    variant="danger"
                    disabled={remove.isPending}
                    onClick={() => remove.mutate({ versionId: version.id })}
                  >
                    {remove.isPending ? 'Deleting…' : 'Delete this version'}
                  </Button>
                  <Button size="sm" variant="ghost" onClick={() => setConfirmDelete(null)}>
                    Keep it
                  </Button>
                </div>
              </div>
            ) : null}

            {creatingFrom === version.id ? (
              <form
                className="mt-4 flex flex-wrap items-end gap-2 rounded-[14px] bg-mist p-3"
                onSubmit={(event) => {
                  event.preventDefault()
                  const name = newName.trim()
                  if (name.length > 0 && !create.isPending) {
                    create.mutate({ baseVersionId: version.id, name })
                  }
                }}
              >
                <div className="space-y-1.5">
                  <Label htmlFor={`new-from-${version.id}`}>
                    A name for the new version, copied from {version.name}
                  </Label>
                  <Input
                    id={`new-from-${version.id}`}
                    autoFocus
                    required
                    maxLength={VERSION_NAME_MAX_CHARS}
                    value={newName}
                    onChange={(event) => setNewName(event.target.value)}
                    placeholder="Chapter 4, the other way"
                  />
                </div>
                <Button type="submit" size="sm" variant="primary" disabled={create.isPending}>
                  {create.isPending ? 'Copying…' : 'Start it'}
                </Button>
                <Button
                  type="button"
                  size="sm"
                  variant="ghost"
                  onClick={() => setCreatingFrom(null)}
                >
                  Cancel
                </Button>
              </form>
            ) : null}
          </li>
        ))}
      </ul>

      {/* FR-10.2 (item 7.10) — "records the swap in storyboard history". */}
      {events.length > 0 ? (
        <section className="mt-4 rounded-card border border-rule bg-card p-5 shadow-card">
          <h2 className="text-[15px] font-bold text-ink">Which draft was the main one</h2>
          <ol aria-label="Which draft was the main one" className="mt-3 space-y-2.5">
            {events.map((event) => (
              <li key={event.id} className="text-[13.5px] leading-relaxed text-ink-soft">
                <time dateTime={event.createdAt.toISOString()} className="text-ink-faint">
                  {formatInZone(event.createdAt, 'dayMonthShort', timeZone)}
                </time>
                {' — '}&lsquo;{event.versionName}&rsquo; became the main draft, by{' '}
                {nameOf(event.actor)}.
                {event.previousName
                  ? ` The previous one is kept as ‘${event.previousName}’.`
                  : null}
              </li>
            ))}
          </ol>
        </section>
      ) : null}

      {/* FR-7.5 — two versions side by side, once there are two. */}
      {versions.length > 1 ? (
        <p className="mt-6 text-[13px] text-ink-faint">
          <Link href={`/s/${slug}/compare`} className="text-cobalt hover:underline">
            Compare two versions
          </Link>{' '}
          to see what changed between them.
        </p>
      ) : null}
    </div>
  )
}
