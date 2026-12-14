'use client'

import { usePathname } from 'next/navigation'
import { useCallback, useState } from 'react'

type SetOpen = (next: boolean | ((was: boolean) => boolean)) => void

/**
 * Whether a menu is open, kept for the page it was opened on: a new address
 * closes it, whatever led there. The phone bars' menus stayed open over the
 * next page when the bell, the mark or the browser's Back was used, because
 * only the links inside them closed them (2026-12-05 audit).
 *
 * Held as the address it was opened at rather than as a flag reset by an
 * effect, so the menu is already closed in the render that shows the new
 * page, not one render later.
 */
export function useOpenOnThisPage(): [boolean, SetOpen] {
  const pathname = usePathname()
  const [openAt, setOpenAt] = useState<string | null>(null)
  const open = openAt !== null && openAt === pathname
  const setOpen = useCallback<SetOpen>(
    (next) => {
      const value = typeof next === 'function' ? next(open) : next
      setOpenAt(value ? pathname : null)
    },
    [open, pathname],
  )
  return [open, setOpen]
}
