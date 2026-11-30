'use client'

import { useEffect, useId, useRef, useState } from 'react'

/**
 * The front page's top bar below 640 px (phase 16, the Main board): the
 * section links and Sign in fold behind Menu, where before a phone showed
 * none of them. The application's `HeaderMenu` does the same for its own
 * bar; this site cannot import from it, so this is that one's dropdown alone.
 *
 * A disclosure, not a dialog: `aria-expanded` and `aria-controls` on the
 * button, Escape closes it and puts focus back on the button, and following a
 * link closes it. From 640 px up the wrapper is `contents`, so the links sit
 * in the bar's own row as if it were not there.
 */
export function SiteMenu({ children }: { children: React.ReactNode }) {
  const [open, setOpen] = useState(false)
  const button = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    document.addEventListener('keydown', onKey)
    return () => document.removeEventListener('keydown', onKey)
  }, [open])

  return (
    <>
      <button
        ref={button}
        type="button"
        className="inline-flex min-h-11 items-center rounded-[10px] px-3.5 text-[14px] font-semibold text-ink-soft hover:bg-mist hover:text-ink sm:hidden"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((was) => !was)}
      >
        Menu
      </button>
      <div
        id={panelId}
        className={
          open
            ? 'absolute inset-x-0 top-full z-20 flex flex-col items-stretch gap-1 border-y border-rule bg-card px-4 py-3 shadow-pop sm:contents'
            : 'hidden sm:contents'
        }
        onClick={(event) => {
          // A link followed: the page moves on, to a section or away.
          if ((event.target as HTMLElement).closest('a')) setOpen(false)
        }}
      >
        {children}
      </div>
    </>
  )
}
