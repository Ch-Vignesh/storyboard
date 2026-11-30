'use client'

import { cn } from '@storyboard/ui/cn'

import { PASSWORD_RULES } from '@/lib/schemas/auth'

/**
 * D-17 (phase 14, item 3.9) — the rule under every new-password field,
 * ticking as the person types, so nobody meets it for the first time as a
 * refusal. The same list the server checks, in the same order.
 */
export function PasswordRules({ value, id }: { value: string; id: string }) {
  return (
    <ul
      id={id}
      aria-live="polite"
      className="mt-3 grid grid-cols-1 gap-x-3 gap-y-2 text-[13.5px] min-[400px]:grid-cols-2"
    >
      {PASSWORD_RULES.map((rule) => {
        const met = rule.met(value)
        return (
          <li
            key={rule.key}
            className={cn('flex items-center gap-2', met ? 'text-leaf-ink' : 'text-ink-faint')}
          >
            <span
              aria-hidden
              className={cn(
                'inline-flex size-5 shrink-0 items-center justify-center rounded-full text-[11px] font-extrabold text-white',
                met ? 'bg-leaf' : 'bg-track',
              )}
            >
              {met ? '✓' : null}
            </span>
            {rule.label}
            <span className="sr-only">{met ? ', done' : ', still needed'}</span>
          </li>
        )
      })}
    </ul>
  )
}
