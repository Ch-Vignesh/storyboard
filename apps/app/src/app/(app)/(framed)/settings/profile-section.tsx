'use client'

import { Button } from '@storyboard/ui/components/button'
import { Input } from '@storyboard/ui/components/input'
import { Label } from '@storyboard/ui/components/label'
import { Textarea } from '@storyboard/ui/components/textarea'
import { useMutation, useQueryClient, useSuspenseQuery } from '@tanstack/react-query'
import { useRouter } from 'next/navigation'
import { useState } from 'react'

import { PROFILE_CHARS } from '@/lib/schemas/constants'
import { useTRPC } from '@/trpc/client'

import { ProfilePicture } from './profile-picture'
import { SettingsCard } from './settings-card'

/** Screen 16 — what others see of you: the picture, the name to show, and about you. */
export function ProfileSection() {
  const trpc = useTRPC()
  const queryClient = useQueryClient()
  const { data: settings } = useSuspenseQuery(trpc.settings.get.queryOptions())
  const [displayName, setDisplayName] = useState(settings.user.displayName ?? '')
  const [bio, setBio] = useState(settings.user.bio ?? '')

  const router = useRouter()
  const updateProfile = useMutation(
    trpc.settings.updateProfile.mutationOptions({
      onSuccess: async () => {
        await queryClient.invalidateQueries({ queryKey: trpc.settings.get.queryKey() })
        // The frame names its member, drawn on the server: without this the
        // sidebar kept the old name until a reload (2026-12-05 audit).
        router.refresh()
      },
    }),
  )

  return (
    <SettingsCard id="profile" title="Profile">
      {/* Item 3.13 (D-5) — the picture, beside the name it goes with. */}
      <ProfilePicture
        person={{
          username: settings.user.username,
          displayName: settings.user.displayName,
          avatar: settings.user.avatar,
        }}
      />

      <form
        className="mt-6 space-y-5"
        onSubmit={(event) => {
          event.preventDefault()
          updateProfile.mutate({ displayName: displayName.trim(), bio: bio.trim() || null })
        }}
      >
        <div className="space-y-1.5">
          <Label htmlFor="display-name">Name to show</Label>
          <Input
            id="display-name"
            required
            maxLength={PROFILE_CHARS.displayName.max}
            value={displayName}
            onChange={(event) => setDisplayName(event.target.value)}
            aria-describedby="display-name-hint"
          />
          <p id="display-name-hint" className="text-[12.5px] text-ink-faint">
            What people see. Changing it changes every credit line at once.
          </p>
        </div>

        <div className="space-y-1.5">
          <Label htmlFor="bio">About you</Label>
          <Textarea
            id="bio"
            rows={3}
            maxLength={PROFILE_CHARS.bio.max}
            value={bio}
            onChange={(event) => setBio(event.target.value)}
          />
          <p className="text-[12.5px] text-ink-faint">
            <span className="tabular-nums">{bio.length}</span> of {PROFILE_CHARS.bio.max} characters
          </p>
        </div>

        {updateProfile.isError ? (
          <p role="alert" className="text-[13px] text-vermilion-ink">
            {updateProfile.error.message}
          </p>
        ) : null}

        <div className="flex flex-wrap items-center justify-end gap-3">
          <span role="status" aria-live="polite" className="text-[13px] text-leaf-ink">
            {updateProfile.isSuccess ? 'Saved.' : ''}
          </span>
          <Button type="submit" variant="primary" disabled={updateProfile.isPending}>
            {updateProfile.isPending ? 'Saving' : 'Save'}
          </Button>
        </div>
      </form>
    </SettingsCard>
  )
}
