import { segmentClass, segmentedClass } from '@storyboard/ui/components/tabs'
import { cn } from '@storyboard/ui/cn'

import Link from '@/components/link'
import { withNext } from '@/lib/safe-next'

/**
 * Phase 16, item C.2 — "Sign in" and "Create an account" side by side, as the
 * SignIn board draws them. Each is its own address, so this is a pair of
 * links with the current one marked, not tabs; where the person was going
 * rides along on both (item 3.5).
 */
export function AuthSwitch({ current, next }: { current: 'signin' | 'signup'; next: string }) {
  return (
    <nav aria-label="Account" className={cn(segmentedClass, 'mb-8 flex w-full')}>
      <Link
        href={withNext('/signin', next)}
        aria-current={current === 'signin' ? 'page' : undefined}
        className={cn(segmentClass(current === 'signin'), 'no-underline')}
      >
        Sign in
      </Link>
      <Link
        href={withNext('/signup', next)}
        aria-current={current === 'signup' ? 'page' : undefined}
        className={cn(segmentClass(current === 'signup'), 'no-underline')}
      >
        Create an account
      </Link>
    </nav>
  )
}

/** The heading and the line under it, at the top of every page of the way in. */
export function DoorHeading({ title, children }: { title: string; children?: React.ReactNode }) {
  return (
    <div className="mb-7">
      <h1 className="font-display text-[clamp(2rem,4vw,2.4rem)] leading-tight font-semibold tracking-[-0.015em] text-ink">
        {title}
      </h1>
      {children ? (
        <div className="mt-2 text-[15px] leading-relaxed text-ink-soft">{children}</div>
      ) : null}
    </div>
  )
}
