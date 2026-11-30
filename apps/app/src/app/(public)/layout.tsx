import { SiteFrame } from '@/components/shell/site-frame'

/**
 * The pages anyone may read without an account: the rules, contact, privacy,
 * terms, unsubscribe and a proof of authorship. A member who lands on one keeps
 * their sidebar; a guest gets the top bar and the ways in (phase 14, item
 * 4.1; phase 16, item B.4).
 */
export default function PublicPagesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SiteFrame>{children}</SiteFrame>
}
