import { Slot } from '@radix-ui/react-slot'
import type { ComponentProps } from 'react'

import { cn } from '../lib/cn'

/**
 * A white card on the desk (Inkwell, decision 0054): a 16 px radius, a
 * hairline and one soft shadow. `interactive` is for a card that is entirely
 * a link: it lifts three pixels when pointed at, unless the person asked for
 * less motion. `asChild` puts the card's look on the child, a link or a list
 * item, instead of a `div`.
 */
export const cardClass = 'rounded-card border border-rule bg-card shadow-card'

export const interactiveCardClass =
  'transition-[transform,box-shadow] duration-200 ease-out hover:shadow-lift motion-safe:hover:-translate-y-[3px]'

export function Card({
  asChild = false,
  interactive = false,
  className,
  ...props
}: ComponentProps<'div'> & { asChild?: boolean; interactive?: boolean }) {
  const Comp = asChild ? Slot : 'div'
  return (
    <Comp
      data-slot="card"
      className={cn(cardClass, interactive && interactiveCardClass, className)}
      {...props}
    />
  )
}
