import { describe, expect, it } from 'vitest'

import { isWithin } from './paths'

describe('isWithin', () => {
  it('holds the page itself and the pages under it', () => {
    expect(isWithin('/s/rain', '/s/rain')).toBe(true)
    expect(isWithin('/s/rain/contents', '/s/rain')).toBe(true)
  })

  // Phase 16, item D.5 — a story whose address begins with another's was
  // marked current in the sidebar while the other was being read.
  it('does not hold a page whose address only begins the same way', () => {
    expect(isWithin('/s/rain-on-tin/contents', '/s/rain')).toBe(false)
    expect(isWithin('/settingsx', '/settings')).toBe(false)
  })

  it('holds only itself at the root', () => {
    expect(isWithin('/', '/')).toBe(true)
    expect(isWithin('/browse', '/')).toBe(false)
  })
})
