'use client'

import { usePathname } from 'next/navigation'
import type { ComponentProps } from 'react'

import Link from '@/components/link'

/**
 * A link that knows when it points at the page being shown: `aria-current`
 * for a screen reader, and `data-current` for the style. For server-drawn
 * headers, which cannot read the address themselves.
 */
export function CurrentLink({ href, ...props }: ComponentProps<typeof Link> & { href: string }) {
  const pathname = usePathname()
  const current = pathname === href || pathname.startsWith(`${href}/`)
  return (
    <Link
      href={href}
      aria-current={current ? 'page' : undefined}
      data-current={current || undefined}
      {...props}
    />
  )
}
