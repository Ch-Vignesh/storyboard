import type { ComponentProps } from 'react'

import { cn } from '../lib/cn'

/**
 * An on-or-off choice (Inkwell, decision 0054), drawn as a switch and built on
 * a checkbox with `role="switch"`: it submits with its form, belongs to its
 * label, and a screen reader says "switch, on". The knob slides unless the
 * person asked for less motion.
 */
function Switch({ className, ...props }: Omit<ComponentProps<'input'>, 'type' | 'role'>) {
  return (
    <input
      type="checkbox"
      role="switch"
      data-slot="switch"
      className={cn(
        'relative h-7 w-12 shrink-0 cursor-pointer appearance-none rounded-full bg-track transition-colors duration-150',
        "before:absolute before:top-[3px] before:left-[3px] before:size-[22px] before:rounded-full before:bg-white before:shadow-[0_1px_3px_rgb(0_0_0/0.25)] before:transition-transform before:duration-150 before:content-['']",
        'checked:bg-cobalt checked:before:translate-x-5',
        'disabled:cursor-not-allowed disabled:opacity-50',
        'motion-reduce:before:transition-none',
        className,
      )}
      {...props}
    />
  )
}

export { Switch }
