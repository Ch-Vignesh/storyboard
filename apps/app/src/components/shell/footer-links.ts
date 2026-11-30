/**
 * Phase 14, item 2.6 — the links a stranger or a lawyer looks for: the rules,
 * the two legal pages, a person to write to, and the source, since writers
 * being asked to trust the place with unpublished work may read it. Both
 * footers draw these.
 */
export const FOOTER_LINKS = [
  { href: '/rules', label: 'Rules' },
  { href: '/privacy', label: 'Privacy' },
  { href: '/terms', label: 'Terms' },
  { href: '/contact', label: 'Contact' },
] as const

// vocabulary-ok: the repository's address, not words on a screen
export const SOURCE_URL = 'https://github.com/Ch-Vignesh/storyboard'
