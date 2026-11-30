import type { ComponentProps } from 'react'

import { cn } from '../lib/cn'

function Label({ className, ...props }: ComponentProps<'label'>) {
  return (
    <label
      data-slot="label"
      className={cn('block text-[14px] font-semibold text-ink select-none', className)}
      {...props}
    />
  )
}

export { Label }
