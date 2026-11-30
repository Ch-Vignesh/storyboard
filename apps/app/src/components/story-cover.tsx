import { cn } from '@storyboard/ui/cn'

/**
 * Phase 16, item A.3 — a story's cover, drawn in type (decision 0054): no
 * picture is ever uploaded for a story, so a cover is its colour, its title and
 * the first letter of the title set very large and faint. The colour follows
 * the kind of story, as the new-story page shows while it is chosen, so a
 * writer's screenplay is the same plum on Home, on their profile and in its
 * own header.
 */
const COVER_BY_TYPE: Record<string, string> = {
  NOVEL: 'bg-cobalt',
  NOVELLA: 'bg-teal',
  SHORT_STORY: 'bg-leaf',
  SCREENPLAY: 'bg-plum',
  STAGE_PLAY: 'bg-rose',
  SERIAL: 'bg-amber',
  POETRY: 'bg-rose',
  NONFICTION: 'bg-dusk',
  OTHER: 'bg-dusk',
}

/** The cover's ground, as a class: for a header or a sidebar dot drawn elsewhere. */
export function coverColor(type: string | null | undefined): string {
  return COVER_BY_TYPE[type ?? ''] ?? 'bg-dusk'
}

const ARTICLE = /^(?:the|a|an)\s+/iu

/** The letter set large on the cover: the title's first, past "The", "A" or "An". */
export function coverInitial(title: string): string {
  const words = title.trim().replace(ARTICLE, '')
  const first = [...(words || title.trim())][0]
  return first ? first.toLocaleUpperCase() : '·'
}

/**
 * - `band`: the top of a story card, full width, with `children` (chips) in
 *   its corner.
 * - `book`: a small upright cover with the title on it, for a profile or a
 *   list of examples.
 * - `mini`: a thumbnail beside a line of text.
 */
export function StoryCover({
  title,
  type,
  variant,
  className,
  children,
}: {
  title: string
  type: string | null | undefined
  variant: 'band' | 'book' | 'mini'
  className?: string
  children?: React.ReactNode
}) {
  const ground = coverColor(type)
  const initial = coverInitial(title)

  if (variant === 'mini') {
    return (
      <span
        aria-hidden
        className={cn(
          'inline-flex h-11 w-[34px] shrink-0 items-center justify-center rounded-[6px] font-display text-[16px] font-bold text-white',
          ground,
          className,
        )}
      >
        {initial}
      </span>
    )
  }

  if (variant === 'book') {
    return (
      <span
        aria-hidden
        className={cn(
          'relative flex h-36 w-[104px] shrink-0 flex-col justify-between overflow-hidden rounded-[10px] p-3 text-white',
          ground,
          className,
        )}
      >
        <span className="block h-0.5 w-7 bg-white/70" />
        <span className="relative z-10 line-clamp-4 font-display text-[15px] leading-[1.15] font-semibold [overflow-wrap:anywhere] hyphens-auto">
          {title}
        </span>
        <span className="absolute -right-2 -bottom-9 font-display text-[120px] leading-none font-bold opacity-[0.16]">
          {initial}
        </span>
      </span>
    )
  }

  return (
    <div className={cn('relative h-[120px] overflow-hidden p-4 text-white', ground, className)}>
      <div className="relative z-10 flex flex-wrap gap-2">{children}</div>
      <span
        aria-hidden
        className="absolute right-2.5 -bottom-9 font-display text-[130px] leading-none font-bold opacity-[0.16]"
      >
        {initial}
      </span>
    </div>
  )
}
