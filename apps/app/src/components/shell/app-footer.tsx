import Link from '@/components/link'

import { FOOTER_LINKS, SOURCE_URL } from './footer-links'

/**
 * Phase 16, item B.2 — the footer inside the member frame: the same links as
 * the guest's ink footer (phase 14, item 2.6), set quietly at the foot of the
 * page column, so it does not run under the sidebar as a second block of ink.
 */
export function AppFooter() {
  return (
    <footer className="border-t border-rule print:hidden">
      <div className="mx-auto flex max-w-[1120px] flex-wrap items-center gap-x-6 gap-y-2 px-5 py-6 text-[13px] text-ink-faint sm:px-8">
        <span className="font-display text-[15px] font-semibold text-ink">Draftboard</span>
        {FOOTER_LINKS.map((link) => (
          <Link key={link.href} href={link.href} className="text-ink-faint hover:text-ink">
            {link.label}
          </Link>
        ))}
        <a href={SOURCE_URL} className="text-ink-faint hover:text-ink">
          Source code
        </a>
      </div>
    </footer>
  )
}
