'use client'

import { cn } from '@storyboard/ui/cn'
import { Button, buttonVariants } from '@storyboard/ui/components/button'
import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useId, useState } from 'react'

import { UserAvatar } from '@/components/user-avatar'
import type { Person } from '@/lib/people'
import { AVATAR } from '@/lib/schemas/constants'
import { useTRPC } from '@/trpc/client'

const MEGABYTES = String(AVATAR.maxUploadBytes / (1024 * 1024))

/**
 * Phase 14, item 3.13 (D-5) — the picture, in settings. The file goes to
 * `/api/avatar`, which shrinks it to the icon; removing goes through
 * `settings.removeAvatar`. Either way the header is refreshed, because it is
 * the one place the picture is on every page.
 */
export function ProfilePicture({ person }: { person: Person }) {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const router = useRouter()
  const inputId = useId()
  const [note, setNote] = useState<string | null>(null)
  const [uploading, setUploading] = useState(false)

  const refresh = async () => {
    await queryClient.invalidateQueries(trpc.settings.get.queryFilter())
    router.refresh()
  }

  const remove = useMutation(
    trpc.settings.removeAvatar.mutationOptions({
      onSuccess: async () => {
        setNote('Your picture has been removed.')
        await refresh()
      },
      onError: (error) => setNote(error.message),
    }),
  )

  async function upload(file: File) {
    if (file.size > AVATAR.maxUploadBytes) {
      setNote(`That file is too big. Choose a picture under ${MEGABYTES} MB.`)
      return
    }
    setUploading(true)
    setNote(null)
    try {
      const body = new FormData()
      body.set('picture', file)
      const response = await fetch('/api/avatar', { method: 'POST', body })
      const result = (await response.json().catch(() => ({}))) as { error?: string }
      if (!response.ok) {
        setNote(result.error ?? 'That did not work. Try again in a moment.')
        return
      }
      setNote('Your picture is set.')
      await refresh()
    } catch {
      setNote('That did not work. Check your connection and try again.')
    } finally {
      setUploading(false)
    }
  }

  return (
    <div className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-3">
      <UserAvatar person={person} size="xl" className="size-[76px] text-[28px]" />
      <div className="min-w-0 flex-[1_1_16rem] space-y-2">
        <div className="flex flex-wrap gap-2">
          <label
            htmlFor={inputId}
            className={cn(
              buttonVariants(),
              'cursor-pointer has-focus-visible:ring-3 has-focus-visible:ring-(--color-focus)',
              uploading && 'pointer-events-none opacity-45',
            )}
          >
            {uploading ? 'Uploading' : 'Change picture'}
            <input
              id={inputId}
              type="file"
              accept={AVATAR.types.join(',')}
              className="sr-only"
              disabled={uploading}
              onChange={(event) => {
                const file = event.target.files?.[0]
                // Let the same file be chosen again after a refusal.
                event.target.value = ''
                if (file) void upload(file)
              }}
            />
          </label>
          {person?.avatar ? (
            <Button variant="ghost" disabled={remove.isPending} onClick={() => remove.mutate()}>
              Remove picture
            </Button>
          ) : null}
        </div>
        <p className="text-[12.5px] leading-relaxed text-ink-faint">
          A JPEG, PNG or WebP up to {MEGABYTES} MB. It is cut square and shrunk to a small icon;
          nothing larger is kept.
        </p>
        {/* Always present, so what is put in it is read out. */}
        <p role="status" className="text-[13px] text-ink-soft">
          {note}
        </p>
      </div>
    </div>
  )
}
