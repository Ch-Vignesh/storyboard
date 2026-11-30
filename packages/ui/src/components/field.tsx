'use client'

import { useId, type ReactNode } from 'react'

import { cn } from '../lib/cn'

/** What a field's control needs to be tied to its label, hint and error. */
export type FieldControlProps = {
  id: string
  'aria-describedby': string | undefined
  'aria-invalid': true | undefined
}

/**
 * A labelled control (Inkwell, decision 0054): the label above, a counter on
 * the label's right, a hint under the control and an error under that. The
 * control is rendered by `children`, which receives the ids that tie the
 * three together, so a screen reader reads the hint and the error with the
 * control and never has to find them.
 *
 *     <Field label="Title" counter="12 of 120 characters" hint="…">
 *       {(control) => <Input {...control} value={title} onChange={…} />}
 *     </Field>
 */
export function Field({
  label,
  counter,
  counterTone = 'faint',
  hint,
  error,
  className,
  children,
}: {
  label: ReactNode
  /** Written beside the label: "12 of 120 characters", "140 of 150–600 words". */
  counter?: ReactNode
  /** `bad` while the count is outside what is allowed, `good` once it is in. */
  counterTone?: 'faint' | 'good' | 'bad'
  hint?: ReactNode
  error?: ReactNode
  className?: string
  children: (control: FieldControlProps) => ReactNode
}) {
  const id = useId()
  const hintId = `${id}-hint`
  const errorId = `${id}-error`
  const describedBy = [hint ? hintId : null, error ? errorId : null].filter(Boolean).join(' ')

  return (
    <div className={cn('space-y-2', className)}>
      <div className="flex items-baseline justify-between gap-3">
        <label htmlFor={id} className="text-[14px] font-semibold text-ink">
          {label}
        </label>
        {counter ? (
          <span
            className={cn(
              'text-[12.5px] font-semibold tabular-nums',
              counterTone === 'good' && 'text-leaf-ink',
              counterTone === 'bad' && 'text-marigold-ink',
              counterTone === 'faint' && 'text-ink-faint',
            )}
          >
            {counter}
          </span>
        ) : null}
      </div>
      {children({
        id,
        'aria-describedby': describedBy || undefined,
        'aria-invalid': error ? true : undefined,
      })}
      {hint ? (
        <p id={hintId} className="text-[13px] leading-relaxed text-ink-faint">
          {hint}
        </p>
      ) : null}
      {error ? (
        <p id={errorId} role="alert" className="text-[13.5px] leading-relaxed text-vermilion-ink">
          {error}
        </p>
      ) : null}
    </div>
  )
}
