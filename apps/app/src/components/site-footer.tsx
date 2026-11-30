import Link from '@/components/link'

import { FOOTER_LINKS, SOURCE_URL } from './shell/footer-links'

/**
 * Phase 14, item 2.6, drawn as Inkwell's landing page draws it (phase 16,
 * item B.2): the name and the links on the ink frame. On every page a guest
 * sees, and under the reader; the member frame has its own quieter one
 * (`shell/app-footer.tsx`), and the editor has none, its chrome being the
 * page's own.
 */
export function SiteFooter() {
  return (
    <footer data-surface="ink" className="bg-ink text-frame-faint print:hidden">
      <div className="mx-auto flex max-w-[1200px] flex-wrap items-center justify-between gap-5 px-5 py-10 text-[14px] sm:px-8">
        <span className="font-display text-[18px] font-semibold text-white">Draftboard</span>
        <nav aria-label="Footer" className="flex flex-wrap gap-x-6 gap-y-2">
          {FOOTER_LINKS.map((link) => (
            <Link
              key={link.href}
              href={link.href}
              className="text-frame-ink no-underline hover:text-white"
            >
              {link.label}
            </Link>
          ))}
          <a href={SOURCE_URL} className="text-frame-ink no-underline hover:text-white">
            Source code
          </a>
        </nav>
      </div>
    </footer>
  )
}
