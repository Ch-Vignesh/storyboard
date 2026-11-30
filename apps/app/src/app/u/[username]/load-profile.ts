import { TRPCError } from '@trpc/server'
import { notFound } from 'next/navigation'
import { cache } from 'react'

import { caller } from '@/trpc/server'

/**
 * A profile, read once per request (phase 16, item C.15): the layout draws
 * the band, the calendar and the tabs from it, and each tab its own part.
 * No such person, or one on their way out, is a 404.
 */
export const loadProfile = cache(async (username: string) => {
  try {
    return await caller.profile.byUsername({ username })
  } catch (error) {
    if (error instanceof TRPCError && error.code === 'NOT_FOUND') notFound()
    throw error
  }
})
