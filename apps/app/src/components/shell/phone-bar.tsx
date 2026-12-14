'use client'

import { useEffect, useId, useRef } from 'react'

import { Wordmark } from '@storyboard/ui/components/wordmark'
import { Icon } from '@/components/icons'
import Link from '@/components/link'
import { useOpenOnThisPage } from '@/components/use-open-on-this-page'
import { BADGE_MAX } from '@/lib/schemas/constants'

import type { MemberFrame } from './frame-data'
import { MemberNav } from './member-nav'

/**
 * Phase 16, item B.1 (R-3) — below 1024 px the sidebar becomes this ink bar:
 * the mark, the unread count, and Menu, which opens the sidebar's own list
 * over the page. A disclosure, not a dialog, as the old header's was (phase
 * 14, item 4.2): `aria-expanded` on the button, Escape closes it and hands
 * focus back, and following a link inside closes it.
 */
export function PhoneBar({ frame }: { frame: MemberFrame }) {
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
        <Link href="/" className="flex min-h-11 items-center no-underline">
          <Wordmark onInk />
        </Link>
        <div className="flex-1" />
        <Link
          href="/notifications"
          className="relative inline-flex size-11 items-center justify-center rounded-[10px] text-frame-ink no-underline hover:bg-frame-raised hover:text-white"
        >
          <Icon name="bell" className="size-5" />
          <span className="sr-only">
            Notifications{frame.unread > 0 ? `, ${String(frame.unread)} unread` : ''}
          </span>
          {frame.unread > 0 ? (
            <span
              aria-hidden
              className="absolute top-1.5 right-1 inline-flex h-[18px] min-w-[18px] items-center justify-center rounded-full bg-marigold px-1 text-[11px] font-bold text-ink tabular-nums"
            >
              {frame.unread > BADGE_MAX ? `${String(BADGE_MAX)}+` : frame.unread}
            </span>
          ) : null}
        </Link>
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
        </button>
      </div>
      <div
        id={panelId}
        hidden={!open}
        className="fixed inset-x-0 top-16 bottom-0 overflow-y-auto border-t border-frame-rule bg-ink px-3.5 py-4"
      >
        {open ? <MemberNav frame={frame} onNavigate={() => setOpen(false)} /> : null}
      </div>
    </header>
  )
}
