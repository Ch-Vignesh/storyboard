import { MARK, PALETTE, PENCIL_TRANSFORM } from '../brand'
import { cn } from '../lib/cn'

/**
 * Phase 16 (decision 0054) — the mark beside the name in every header of both
 * apps: a marigold pencil on an ink square, or, on the ink frame itself, an
 * ink pencil on a marigold square. The same drawing as the icons (`../brand`),
 * hidden from assistive technology: the name beside it is the link's text.
 */
export function BrandMark({ onInk = false, className }: { onInk?: boolean; className?: string }) {
  return (
    <svg
      aria-hidden
      viewBox={MARK.viewBox}
      className={cn('size-8 shrink-0', className)}
      xmlns="http://www.w3.org/2000/svg"
    >
      <rect width="32" height="32" rx={MARK.radius} fill={onInk ? PALETTE.marigold : PALETTE.ink} />
      <g
        transform={PENCIL_TRANSFORM}
        fill="none"
        stroke={onInk ? PALETTE.ink : PALETTE.marigold}
        strokeWidth="2.6"
        strokeLinecap="round"
        strokeLinejoin="round"
      >
        <path d={MARK.pencil} />
        <path d={MARK.ferrule} />
      </g>
    </svg>
  )
}

/** The mark and the name, as the start of a header. */
export function Wordmark({ onInk = false, className }: { onInk?: boolean; className?: string }) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <BrandMark onInk={onInk} />
      <span
        className={cn(
          'font-display text-[20px] leading-none font-semibold tracking-[-0.015em]',
          onInk ? 'text-white' : 'text-ink',
        )}
      >
        Draftboard
      </span>
    </span>
  )
}
