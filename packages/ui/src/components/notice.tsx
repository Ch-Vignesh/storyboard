import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'

import { cn } from '../lib/cn'

/**
 * A boxed sentence the reader should not miss (Inkwell, decision 0054): an
 * account being deleted, an example story, a private draft, a story hidden
 * after a report. A tint, a border of the same hue, and its ink.
 */
const noticeVariants = cva('rounded-[14px] border px-4 py-3.5 text-[14px] leading-relaxed', {
  variants: {
    tone: {
      warning: 'border-marigold-edge bg-marigold-tint text-marigold-ink',
      success: 'border-leaf-edge bg-leaf-tint text-leaf-ink',
      info: 'border-cobalt-wash bg-cobalt-tint text-cobalt-ink',
      danger: 'border-vermilion-edge bg-vermilion-wash text-vermilion-ink',
      neutral: 'border-rule bg-well text-ink-soft',
    },
  },
  defaultVariants: { tone: 'neutral' },
})

/**
 * A link inside a notice: the notice's own ink, underlined, a little heavier.
 * Never colour alone (WCAG 1.4.1), and never a blue that fights the tint.
 */
export const noticeLinkClass =
  'font-semibold text-current underline underline-offset-2 hover:text-current hover:no-underline'

export function Notice({
  tone,
  className,
  ...props
}: ComponentProps<'div'> & VariantProps<typeof noticeVariants>) {
  return <div className={cn(noticeVariants({ tone }), className)} {...props} />
}
