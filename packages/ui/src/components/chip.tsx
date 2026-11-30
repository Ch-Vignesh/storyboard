import { cva, type VariantProps } from 'class-variance-authority'
import type { ComponentProps } from 'react'

import { cn } from '../lib/cn'

/**
 * A rounded label for a state or a kind (Inkwell, decision 0054): what a
 * request wants, where a suggestion stands, a story's type. Each tone is a
 * wash with its own ink on it, never a fill with white type, so a chip reads
 * as information and never as a button.
 */
const chipVariants = cva(
  'inline-flex shrink-0 items-center gap-1.5 rounded-full font-bold whitespace-nowrap',
  {
    variants: {
      tone: {
        cobalt: 'bg-cobalt-wash text-cobalt-ink',
        plum: 'bg-plum-wash text-plum-ink',
        marigold: 'bg-marigold-wash text-marigold-ink',
        leaf: 'bg-leaf-wash text-leaf-ink',
        vermilion: 'bg-vermilion-wash text-vermilion-ink',
        neutral: 'bg-mist text-ink-soft',
        'on-ink': 'bg-white/16 text-white',
        /* On a story's cover colour: white on a darkened ground clears 4.5:1 on all of them. */
        'on-cover': 'bg-black/20 text-white',
      },
      size: {
        sm: 'h-6 px-2.5 text-[11.5px]',
        md: 'h-[26px] px-2.5 text-[12px]',
      },
    },
    defaultVariants: { tone: 'neutral', size: 'md' },
  },
)

export type ChipTone = NonNullable<VariantProps<typeof chipVariants>['tone']>

export function Chip({
  tone,
  size,
  className,
  ...props
}: ComponentProps<'span'> & VariantProps<typeof chipVariants>) {
  return <span className={cn(chipVariants({ tone, size }), className)} {...props} />
}

/** The coloured dot some chips and filters carry before their words. */
export function Dot({ className }: { className?: string }) {
  return <span aria-hidden className={cn('size-[7px] shrink-0 rounded-full', className)} />
}
