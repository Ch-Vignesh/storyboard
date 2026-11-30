import { describe, expect, it } from 'vitest'

import { READING_LINE_HEIGHT, READING_TYPE_SCALE } from '@/lib/schemas/constants'

import {
  DEFAULT_READING,
  parseReading,
  READING_THEME_ROWS,
  READING_THEMES,
  readingCookieValue,
  readingVariables,
  themeFrom,
} from './reading'

describe('the reading cookie (item 7.5)', () => {
  it('reads back what it writes', () => {
    for (const theme of READING_THEMES) {
      const reading = { typeScale: 120, lineHeight: 189, theme }
      expect(parseReading(readingCookieValue(reading))).toEqual(reading)
    }
  })

  it('falls back to the default for anything it did not write', () => {
    expect(parseReading(undefined)).toEqual(DEFAULT_READING)
    expect(parseReading('')).toEqual(DEFAULT_READING)
    expect(parseReading('big-tall')).toEqual(DEFAULT_READING)
    expect(parseReading('120;175')).toEqual(DEFAULT_READING)
    expect(parseReading('120-175-')).toEqual(DEFAULT_READING)
  })

  it('keeps each value inside its bounds, one at a time', () => {
    const tooBig = READING_TYPE_SCALE.max + 5
    expect(parseReading(`${String(tooBig)}-175-sepia`)).toEqual({
      typeScale: READING_TYPE_SCALE.default,
      lineHeight: 175,
      theme: 'sepia',
    })
    const tooTight = READING_LINE_HEIGHT.min - 10
    expect(parseReading(`110-${String(tooTight)}-night`)).toEqual({
      typeScale: 110,
      lineHeight: READING_LINE_HEIGHT.default,
      theme: 'night',
    })
  })

  /** Phase 16, item C.6 (R-2) — the page joined the cookie after it was written. */
  it('reads a cookie from before the page could be chosen as paper', () => {
    expect(parseReading('115-180')).toEqual({ typeScale: 115, lineHeight: 180, theme: 'paper' })
  })

  it('reads a page it does not know as paper, and keeps the rest', () => {
    expect(parseReading('115-180-neon')).toEqual({
      typeScale: 115,
      lineHeight: 180,
      theme: 'paper',
    })
  })

  it('becomes the two custom properties the manuscript reads', () => {
    expect(readingVariables({ typeScale: 115, lineHeight: 175, theme: 'night' })).toEqual({
      '--reading-type-scale': '1.15',
      '--reading-line-height': '1.75',
    })
  })
})

describe('the page, as the account spells it (R-2)', () => {
  it('goes to the column and back unchanged', () => {
    for (const theme of READING_THEMES) expect(themeFrom(READING_THEME_ROWS[theme])).toBe(theme)
  })

  it('is paper when there is nothing to read', () => {
    expect(themeFrom(null)).toBe('paper')
    expect(themeFrom(undefined)).toBe('paper')
  })
})
