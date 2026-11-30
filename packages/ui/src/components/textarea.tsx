import type { ComponentProps } from 'react'

import { cn } from '../lib/cn'
import { fieldClass } from './input'

function Textarea({ className, ...props }: ComponentProps<'textarea'>) {
  return (
    <textarea
      data-slot="textarea"
      className={cn(
        fieldClass,
        'field-sizing-content min-h-24 resize-y px-3.5 py-3 leading-relaxed',
        className,
      )}
      {...props}
    />
  )
}

export { Textarea }
