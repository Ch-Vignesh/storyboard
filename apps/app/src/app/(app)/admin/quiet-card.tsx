import { cn } from '@storyboard/ui/cn'

import { Icon } from '@/components/icons'

/**
 * The Admin board's quiet card for a screen with nothing on it: a title in the
 * display face and a line under it, with the leaf tick where nothing is the
 * good news (no reports waiting, no errors). The report queue drew it alone
 * until phase 16's final pass gave it to Names, Events and Errors.
 */
export function QuietCard({
  title,
  children,
  good = false,
  className,
}: {
  title: string
  children?: React.ReactNode
  good?: boolean
  className?: string
}) {
  return (
    <div
      className={cn(
        'rounded-card border border-rule bg-card px-6 py-10 text-center shadow-card',
        className,
      )}
    >
      {good ? (
        <span
          aria-hidden
          className="mb-3.5 inline-flex size-14 items-center justify-center rounded-full bg-leaf-wash text-leaf-ink"
        >
          <Icon name="check" className="size-6" />
        </span>
      ) : null}
      <p className="font-display text-[22px] font-semibold text-ink">{title}</p>
      {children ? <p className="mt-1.5 text-[14px] text-ink-soft">{children}</p> : null}
    </div>
  )
}
