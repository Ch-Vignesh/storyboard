import { SiteFrame } from '@/components/shell/site-frame'

/**
 * Phase 16, item B.4 (R-3) — Home, Browse, the inbox (notifications, your
 * suggestions, invitations) and settings: the member's sidebar, or a guest's
 * top bar where a guest may come (Browse, and confirming a new address).
 */
export default function FramedLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SiteFrame>{children}</SiteFrame>
}
