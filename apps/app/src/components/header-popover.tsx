'use client'

import { cn } from '@storyboard/ui/cn'
import { useEffect, useId, useRef, useState } from 'react'

/** A row in a header popover's list: a link, or a button, the width of the panel. */
export const popoverItemClass =
  'flex min-h-10 w-full items-center gap-2.5 rounded-[10px] px-3 text-left text-[14px] font-semibold text-ink-soft no-underline transition-colors hover:bg-mist hover:text-ink'

/**
 * Phase 16, item C.6 — a panel that opens from a button in a focused page's
 * header: the reader's Reading settings, its More and its account. A
 * disclosure, not a dialog, as `HeaderMenu` is: `aria-expanded` and
 * `aria-controls` on the button; Escape closes it and gives the button its
 * focus back; a press outside it closes it, and so does following a link or
 * submitting a form inside it, because the page is about to change.
 *
 * The panel hangs from the header's right edge rather than from its button,
 * as the Reader board draws it, so on a phone it never runs off the screen;
 * the header must be positioned (`sticky` is). It stays mounted while
 * closed, so a slider keeps its place and "Link copied" can still be heard.
 */
export function HeaderPopover({
  label,
  title,
  className,
  buttonClassName,
  openClassName,
  panelClassName,
  children,
}: {
  /** What the button shows; its words are its name. */
  label: React.ReactNode
  /** What the panel is called, for a screen reader. */
  title: string
  className?: string
  buttonClassName?: string
  /** Added to the button while the panel is open. */
  openClassName?: string
  panelClassName?: string
  children: React.ReactNode
}) {
  const [open, setOpen] = useState(false)
  const root = useRef<HTMLDivElement>(null)
  const button = useRef<HTMLButtonElement>(null)
  const panelId = useId()

  useEffect(() => {
    if (!open) return
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return
      setOpen(false)
      button.current?.focus()
    }
    const onPointer = (event: PointerEvent) => {
      if (!root.current?.contains(event.target as Node)) setOpen(false)
    }
    document.addEventListener('keydown', onKey)
    document.addEventListener('pointerdown', onPointer)
    return () => {
      document.removeEventListener('keydown', onKey)
      document.removeEventListener('pointerdown', onPointer)
    }
  }, [open])

  return (
    <div ref={root} className={className}>
      <button
        ref={button}
        type="button"
        aria-expanded={open}
        aria-controls={panelId}
        onClick={() => setOpen((was) => !was)}
        className={cn(buttonClassName, open && openClassName)}
      >
        {label}
      </button>
      <div
        id={panelId}
        role="group"
        aria-label={title}
        hidden={!open}
        className={cn(
          'absolute top-full right-3 z-40 mt-2 w-[min(320px,calc(100vw-1.5rem))] rounded-card border border-rule bg-card p-2 shadow-pop sm:right-6',
          panelClassName,
        )}
        onClick={(event) => {
          if ((event.target as HTMLElement).closest('a, button[type="submit"]')) setOpen(false)
        }}
      >
        {children}
      </div>
    </div>
  )
}
