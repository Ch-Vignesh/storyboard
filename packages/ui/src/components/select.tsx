import type { ComponentProps } from 'react'

import { cn } from '../lib/cn'
import { fieldClass } from './input'

/**
 * A native select. Deliberately not a Radix listbox: the options are short,
 * and the platform control is keyboard- and screen-reader-correct for free
 * (NFR-4). Drawn as a field, with the arrow drawn here rather than by the
 * platform so it sits where the others' edges do.
 */
function Select({ className, ...props }: ComponentProps<'select'>) {
  return (
    <select
      data-slot="select"
      className={cn(
        fieldClass,
        'h-11 appearance-none bg-[url("data:image/svg+xml,%3Csvg%20xmlns%3D%27http%3A%2F%2Fwww.w3.org%2F2000%2Fsvg%27%20viewBox%3D%270%200%2024%2024%27%20fill%3D%27none%27%20stroke%3D%27%235e6488%27%20stroke-width%3D%272%27%20stroke-linecap%3D%27round%27%20stroke-linejoin%3D%27round%27%3E%3Cpath%20d%3D%27m6%209%206%206%206-6%27%2F%3E%3C%2Fsvg%3E")] bg-[length:18px] bg-[right_12px_center] bg-no-repeat pr-10 pl-3.5',
        className,
      )}
      {...props}
    />
  )
}

export { Select }
