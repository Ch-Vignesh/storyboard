import { segmentClass, segmentedClass } from '@storyboard/ui/components/tabs'
import { cn } from '@storyboard/ui/cn'

import Link from '@/components/link'

/**
 * Phase 16, item C.10 — "Write it here" and "Bring a manuscript in", as the
 * NewStory board draws them: two ways of starting, each at its own address,
 * so this is a pair of links with the current one marked, not tabs.
 */
export function StartSwitch({ current }: { current: 'new' | 'import' }) {
  return (
    <nav
      aria-label="How to start"
      className={cn(segmentedClass, 'mt-6 flex w-full sm:inline-flex sm:w-auto')}
    >
      <Link
        href="/new"
        aria-current={current === 'new' ? 'page' : undefined}
        className={cn(segmentClass(current === 'new'), 'no-underline')}
      >
        Write it here
      </Link>
      <Link
        href="/import"
        aria-current={current === 'import' ? 'page' : undefined}
        className={cn(segmentClass(current === 'import'), 'no-underline')}
      >
        Bring a manuscript in
      </Link>
    </nav>
  )
}
