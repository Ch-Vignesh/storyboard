/**
 * Whether `pathname` is the page at `href` or one under it: `/s/rain` and
 * `/s/rain/contents` are within `/s/rain`, and `/s/rain-on-tin` is not. The
 * member's sidebar marked a story current by the bare prefix, so a story whose
 * address began with another's lit both (phase 16, item D.5). Home is the root,
 * and holds only itself.
 */
export function isWithin(pathname: string, href: string): boolean {
  if (href === '/') return pathname === '/'
  return pathname === href || pathname.startsWith(`${href}/`)
}
