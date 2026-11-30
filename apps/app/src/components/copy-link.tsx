'use client'

import { Button } from '@storyboard/ui/components/button'
import { useEffect, useRef, useState } from 'react'

import { copyText } from '@/lib/copy-text'

/**
 * Phase 14, item 6.11 — one control that puts a page's address on the
 * clipboard. The clipboard API where the browser allows it; a selected,
 * off-screen text field and the old copy command where it does not (an
 * insecure origin, an older browser); and a word on where the address is when
 * both fail. What happened is announced through a live region, so a screen
 * reader hears "Link copied" without the focus moving.
 */
export function CopyLink({
  path,
  label = 'Copy link',
  appearance = 'link',
  className,
}: {
  /** The address to copy, relative to this site; the page's own when absent. */
  path?: string
  label?: string
  /**
   * `ghost` is a small ghost button; `link` sits in a line of text; `plain`
   * takes `className` and nothing else, to match the buttons beside it (the
   * reader's header and its More, phase 16 item C.6).
   */
  appearance?: 'link' | 'ghost' | 'plain'
  className?: string
}) {
  const [state, setState] = useState<'idle' | 'copied' | 'failed'>('idle')
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null)
  useEffect(
    () => () => {
      if (timer.current) clearTimeout(timer.current)
    },
    [],
  )

  const settle = (next: 'copied' | 'failed') => {
    setState(next)
    if (timer.current) clearTimeout(timer.current)
    timer.current = setTimeout(() => setState('idle'), 2500)
  }

  const copy = async () => {
    const url = new URL(path ?? window.location.pathname, window.location.origin).toString()
    settle((await copyText(url)) ? 'copied' : 'failed')
  }

  const text = state === 'copied' ? 'Link copied' : label
  return (
    <>
      {appearance === 'ghost' ? (
        <Button type="button" variant="ghost" size="sm" onClick={() => void copy()}>
          {text}
        </Button>
      ) : appearance === 'plain' ? (
        <button type="button" onClick={() => void copy()} className={className}>
          {text}
        </button>
      ) : (
        <button
          type="button"
          onClick={() => void copy()}
          className="text-cobalt underline-offset-4 hover:underline"
        >
          {text}
        </button>
      )}
      {/* Always present, so the announcement has somewhere to land. */}
      <span role="status" aria-live="polite" className="sr-only">
        {state === 'copied'
          ? 'Link copied'
          : state === 'failed'
            ? 'The link could not be copied. The address is in the browser’s bar.'
            : ''}
      </span>
      {state === 'failed' ? (
        <span className="ml-2 text-[12.5px] text-ink-faint">
          Could not copy; the address is in the browser’s bar.
        </span>
      ) : null}
    </>
  )
}
