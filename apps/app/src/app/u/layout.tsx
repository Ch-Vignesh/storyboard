import { SiteFrame } from '@/components/shell/site-frame'

/** Profiles and credits pages: the viewer's frame (phase 16, item B.4). */
export default function ProfilesLayout({ children }: Readonly<{ children: React.ReactNode }>) {
  return <SiteFrame>{children}</SiteFrame>
}
