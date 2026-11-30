import { existsSync, readFileSync } from 'node:fs'

import { MARK, PALETTE, PENCIL_TRANSFORM } from '@storyboard/ui/brand'
import { describe, expect, it } from 'vitest'

import { contentSecurityPolicy } from '@/lib/csp'

import manifest from './manifest'

/**
 * Phase 14, item 9.7 — the files a tab, a home screen and a link preview
 * fetch: the icon is the mark, drawn in paths (no type to load, nothing to
 * fetch), the manifest names what exists, and the policy every document
 * carries lets the page use them.
 */
const here = (name: string) => new URL(`./${name}`, import.meta.url)

describe('the icon', () => {
  const svg = readFileSync(here('icon.svg'), 'utf8')

  it('is the mark: a marigold pencil in a rounded square of ink', () => {
    expect(svg).toContain(`d="${MARK.pencil}"`)
    expect(svg).toContain(`d="${MARK.ferrule}"`)
    expect(svg).toContain(`rx="${String(MARK.radius)}"`)
    expect(svg).toContain(`transform="${PENCIL_TRANSFORM}"`)
    expect(svg).toContain(`fill="${PALETTE.ink}"`)
    expect(svg).toContain(`stroke="${PALETTE.marigold}"`)
  })

  it('is drawn, not written: no text, no fonts, nothing fetched', () => {
    expect(svg).not.toMatch(/<text|<image|<style|font|href=/iu)
  })
})

describe('the manifest', () => {
  const written = manifest()

  it('names the product and its colours', () => {
    expect(written.name).toBe('Draftboard')
    expect(written.short_name).toBe('Draftboard')
    expect(written.background_color).toBe(PALETTE.desk)
    expect(written.theme_color).toBe(PALETTE.ink)
  })

  it('lists only icons that exist', () => {
    const files: Record<string, string> = {
      '/icon.svg': 'icon.svg',
      '/apple-icon': 'apple-icon.tsx',
    }
    for (const icon of written.icons ?? []) {
      const file = files[icon.src]
      expect(file, icon.src).toBeDefined()
      expect(existsSync(here(file ?? '')), icon.src).toBe(true)
    }
  })
})

describe('the policy on every document', () => {
  const policy = contentSecurityPolicy('nonce', { isDev: false })

  it('lets a page show its own icons and pictures, and read its own manifest', () => {
    expect(policy).toMatch(/img-src 'self'/u)
    expect(policy).toMatch(/manifest-src 'self'/u)
  })
})
