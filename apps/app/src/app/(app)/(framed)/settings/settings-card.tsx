import { cn } from '@storyboard/ui/cn'

/**
 * Phase 16, item C.16 — the Settings board's pieces. A section is a card with
 * its heading, at an anchor the list on the left leads to; a block is one
 * thing inside it, ruled off from the one before.
 */
export function SettingsCard({
  id,
  title,
  children,
  className,
}: {
  /** The anchor: `/settings#email` opens the page at the section. */
  id: string
  title: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <section
      id={id}
      aria-labelledby={`${id}-title`}
      className={cn(
        'scroll-mt-20 rounded-card border border-rule bg-card px-5 py-5 shadow-card sm:px-6 sm:py-[22px] lg:scroll-mt-6',
        className,
      )}
    >
      <h2
        id={`${id}-title`}
        className="font-display text-[22px] leading-tight font-semibold tracking-[-0.015em] text-ink"
      >
        {title}
      </h2>
      {children}
    </section>
  )
}

/**
 * The Settings board's last card, after "Your data and leaving": deleting the
 * account, edged and titled in vermilion, or, once a deletion is under way,
 * in the warning's marigold. A card of its own, where it was a ruled block
 * inside the data card (phase 16, item D.5).
 */
export function LeavingCard({
  title,
  tone,
  children,
}: {
  title: string
  tone: 'danger' | 'warning'
  children: React.ReactNode
}) {
  return (
    <section
      aria-labelledby="leaving-title"
      className={cn(
        'scroll-mt-20 rounded-card border bg-card px-5 py-5 shadow-card sm:px-6 sm:py-[22px] lg:scroll-mt-6',
        tone === 'danger' ? 'border-vermilion-edge' : 'border-marigold-edge',
      )}
    >
      <h2
        id="leaving-title"
        className={cn(
          'font-display text-[22px] leading-tight font-semibold tracking-[-0.015em]',
          tone === 'danger' ? 'text-vermilion-ink' : 'text-ink',
        )}
      >
        {title}
      </h2>
      {children}
    </section>
  )
}

export function SettingBlock({
  title,
  children,
  className,
}: {
  title: string
  children: React.ReactNode
  className?: string
}) {
  return (
    <div className={cn('mt-5 border-t border-rule-soft pt-5', className)}>
      <h3 className="text-[15px] font-bold text-ink">{title}</h3>
      {children}
    </div>
  )
}
