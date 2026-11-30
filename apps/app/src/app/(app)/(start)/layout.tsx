import { FocusHeader } from '@/components/shell/focus-header'

/**
 * Phase 16, item B.4 (R-3) — starting a story and bringing one in are focused
 * tasks: the NewStory board's header, with the way back to Home, and no
 * sidebar beside the form.
 */
export default function StartLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return (
    <>
      <FocusHeader back={{ href: '/', label: 'Home' }} width="max-w-[1120px]" />
      {children}
    </>
  )
}
