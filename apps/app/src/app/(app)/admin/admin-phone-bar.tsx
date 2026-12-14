'use client'

import { BrandMark } from '@storyboard/ui/components/wordmark'
import { useEffect, useId, useRef } from 'react'

import { Icon } from '@/components/icons'
import Link from '@/components/link'
import { useOpenOnThisPage } from '@/components/use-open-on-this-page'

import { AdminNav } from './admin-nav'

/**
 * Phase 16, item C.17 — below 1024 px the panel's sidebar becomes this ink
 * bar, as the member's does (`shell/phone-bar.tsx`): the mark, and Menu,
 * which opens the same list of screens over the page. A disclosure:
 * `aria-expanded`, Escape closes it and hands the focus back, and following a
 * link inside closes it.
 */
export function AdminPhoneBar({
  screens,
  waiting,
}: {
  screens: ReadonlyArray<{ href: string; label: string }>
  waiting: number | null
}) {
  // Closed by a new address too, however it was reached (2026-12-05 audit).
  const [open, setOpen] = useOpenOnThisPage()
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
  }, [open, setOpen])

  return (
    <header
      data-surface="ink"
      className="sticky top-0 z-30 bg-ink text-white lg:hidden print:hidden"
    >
      <div className="flex items-center gap-2 px-4 py-2.5">
        <Link
          href={screens[0]?.href ?? '/admin'}
          className="flex min-h-11 items-center gap-2.5 no-underline"
        >
          <BrandMark onInk />
          <span className="font-display text-[20px] leading-none font-semibold tracking-[-0.015em] text-white">
            Admin
          </span>
        </Link>
        <div className="flex-1" />
        <button
          ref={button}
          type="button"
          aria-expanded={open}
          aria-controls={panelId}
          onClick={() => setOpen((was) => !was)}
          className="inline-flex min-h-11 items-center gap-2 rounded-[10px] px-3 text-[14px] font-semibold text-frame-ink hover:bg-frame-raised hover:text-white"
        >
          <Icon name={open ? 'close' : 'menu'} />
          Menu
          {waiting ? (
            <span className="text-[12px] font-bold text-marigold tabular-nums">
              {waiting}
              <span className="sr-only"> reports waiting</span>
            </span>
          ) : null}
        </button>
      </div>
      <div
        id={panelId}
        hidden={!open}
        className="fixed inset-x-0 top-16 bottom-0 overflow-y-auto border-t border-frame-rule bg-ink px-3.5 py-4"
      >
        {open ? (
          <nav aria-label="Admin screens">
            <AdminNav screens={screens} waiting={waiting} onNavigate={() => setOpen(false)} />
            <Link
              href="/"
              onClick={() => setOpen(false)}
              className="mt-4 flex min-h-[42px] items-center gap-2 rounded-[10px] px-3 text-[14px] text-frame-ink no-underline hover:bg-frame-raised hover:text-white"
            >
              <Icon name="arrow-left" className="size-4" />
              Back to Draftboard
            </Link>
          </nav>
        ) : null}
      </div>
    </header>
  )
}
