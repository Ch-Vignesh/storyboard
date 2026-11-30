import { ExampleNotice } from '@/components/example-notice'
import { SiteFrame } from '@/components/shell/site-frame'

/**
 * The help pages that keep the viewer's frame (phase 16, item B.4): a request
 * and changing it. Asking for help (C.12), the composer (C.8) and deciding on
 * a suggestion (C.9) have headers of their own, so they are not under this.
 */
export function HelpFrame({ slug, children }: { slug: string; children: React.ReactNode }) {
  return (
    <SiteFrame>
      {/* FR-15.3 (item 7.7) — where browse sends helpers, above all. */}
      <ExampleNotice slug={slug} />
      {children}
    </SiteFrame>
  )
}

type LayoutProps = Readonly<{ children: React.ReactNode; params: Promise<{ slug: string }> }>

/** The layout each framed group of help pages exports. */
export async function HelpFrameLayout({ children, params }: LayoutProps) {
  const { slug } = await params
  return <HelpFrame slug={slug}>{children}</HelpFrame>
}
