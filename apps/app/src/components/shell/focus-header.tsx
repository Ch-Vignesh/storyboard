import { Button } from '@storyboard/ui/components/button'
import { cn } from '@storyboard/ui/cn'

import { DeletionBanner } from '@/components/deletion-banner'
import { Icon } from '@/components/icons'
import Link from '@/components/link'

/**
 * Phase 16, item B.3 (decision 0054, R-3) — the header of a focused task:
 * starting a story, writing a suggestion, deciding on one, asking for help.
 * No sidebar to wander off into; a way back, where you are, and the task's own
 * actions on the right, as the prototype's boards draw them.
 *
 * Signed-in pages say a pending deletion on every one of them (decision
 * 0024), so the banner comes with the header.
 */
export function FocusHeader({
  back,
  place,
  actions,
  width = 'max-w-[1360px]',
}: {
  back: { href: string; label: string }
  /** Where this is: a story's title, a request's. */
  place?: React.ReactNode
  actions?: React.ReactNode
  /** The page's own width, so the way back starts on the page's edge (phase 16, item D.5). */
  width?: string
}) {
  return (
    <>
      <header className="sticky top-0 z-20 border-b border-rule bg-card/95 backdrop-blur print:hidden">
        <div
          className={cn(
            'mx-auto flex flex-wrap items-center gap-x-3 gap-y-2 px-4 py-2.5 sm:px-6',
            width,
          )}
        >
          <Button asChild variant="ghost" className="-ml-1 px-3">
            <Link href={back.href}>
              <Icon name="arrow-left" className="size-4" />
              {back.label}
            </Link>
          </Button>
          {place ? (
            <span className="min-w-0 truncate text-[14px] text-ink-faint">{place}</span>
          ) : null}
          <div className="flex-1" />
          {actions ? <div className="flex flex-wrap items-center gap-2">{actions}</div> : null}
        </div>
      </header>
      <DeletionBanner />
    </>
  )
}
