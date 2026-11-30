import type { ComponentProps } from 'react'

import { cn } from '../lib/cn'

/**
 * A text field (Inkwell, decision 0054): 44 px tall, a 12 px radius, and a
 * cobalt border with a soft ring while focused. 16 px type below `sm`, so a
 * phone does not zoom in when it is tapped.
 */
export const fieldClass = cn(
  'w-full min-w-0 rounded-field border border-rule-strong bg-card text-[16px] font-medium text-ink sm:text-[15px]',
  'placeholder:font-normal placeholder:text-ink-faint',
  'transition-[border-color,box-shadow] duration-150',
  'focus-visible:border-cobalt focus-visible:shadow-[0_0_0_4px_rgb(42_75_215/0.15)] focus-visible:outline-none',
  'disabled:cursor-not-allowed disabled:bg-well disabled:opacity-60',
  'aria-invalid:border-vermilion-ink aria-invalid:focus-visible:shadow-[0_0_0_4px_rgb(214_64_69/0.15)]',
)

function Input({ className, type = 'text', ...props }: ComponentProps<'input'>) {
  return (
    <input
      type={type}
      data-slot="input"
      className={cn(fieldClass, 'h-11 px-3.5', className)}
      {...props}
    />
  )
}

export { Input }
