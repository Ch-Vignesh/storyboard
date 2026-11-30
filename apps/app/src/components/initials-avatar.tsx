import { cn } from '@storyboard/ui/cn'

import { initialsOf, toneIndexOf, type Person } from '@/lib/people'

/** Drawn at these sizes and no others, so the type inside fits. */
export const AVATAR_SIZES = {
  sm: 'size-7 text-[11px]',
  md: 'size-9 text-[12.5px]',
  lg: 'size-12 text-[16px]',
  xl: 'size-28 font-display text-[40px]',
} as const

export type AvatarSize = keyof typeof AVATAR_SIZES

/**
 * Inkwell's people colours (decision 0054), each with type that clears 4.5:1
 * on it; which one a person gets is decided by their username, so they are
 * the same colour everywhere.
 */
const TONES = [
  'bg-cobalt text-white',
  'bg-leaf text-white',
  'bg-plum text-white',
  'bg-rose text-white',
  'bg-teal text-white',
  'bg-amber text-white',
  'bg-marigold text-ink',
] as const

/**
 * Phase 14, item 3.13 — the picture of somebody who has none: up to two
 * initials on a tone. Decorative, and hidden from assistive technology on
 * purpose: the name is always written beside it, and reading "AL" before
 * "Ada Lovelace" helps nobody. An erased person gets an empty circle.
 */
export function InitialsAvatar({
  person,
  size = 'md',
  className,
}: {
  person: Person
  size?: AvatarSize
  className?: string
}) {
  return (
    <span
      aria-hidden
      className={cn(
        'inline-flex shrink-0 items-center justify-center rounded-full font-bold tracking-tight select-none',
        AVATAR_SIZES[size],
        TONES[toneIndexOf(person, TONES.length)],
        className,
      )}
    >
      {initialsOf(person)}
    </span>
  )
}
