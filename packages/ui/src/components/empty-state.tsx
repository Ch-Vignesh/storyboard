import type { ComponentProps } from 'react'

import { cn } from '../lib/cn'

/**
 * Where a list would be, when there is nothing in it yet (Inkwell, decision
 * 0054): a dashed outline, a sentence that says what would be here, and, as
 * the children, the next thing to do (FR-1.5: never an empty state with no
 * way on).
 */
export function EmptyState({ className, ...props }: ComponentProps<'div'>) {
  return (
    <div
      className={cn(
        'rounded-card border-2 border-dashed border-rule-strong px-6 py-10 text-center text-[14.5px] leading-relaxed text-ink-soft',
        className,
      )}
      {...props}
    />
  )
}
