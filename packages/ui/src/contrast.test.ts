import { readFileSync } from 'node:fs'

import { describe, expect, it } from 'vitest'

/**
 * Phase 16, item A.1 (NFR-4, decision 0054) — every pair of colours Inkwell
 * puts text on, at WCAG 2.2 AA: 4.5:1 for text, 3:1 for the focus ring. The
 * pairs are read from the theme itself, so a token changed in the stylesheet
 * is checked here before any page draws it.
 */
const THEME = readFileSync(new URL('./styles/globals.css', import.meta.url), 'utf8')

type Rgba = { r: number; g: number; b: number; a: number }

function token(name: string): Rgba {
  const hex = new RegExp(`--color-${name}:\\s*#([0-9a-f]{6})\\s*;`, 'iu').exec(THEME)?.[1]
  if (hex) {
    return {
      r: Number.parseInt(hex.slice(0, 2), 16),
      g: Number.parseInt(hex.slice(2, 4), 16),
      b: Number.parseInt(hex.slice(4, 6), 16),
      a: 1,
    }
  }
  const rgb = new RegExp(
    `--color-${name}:\\s*rgb\\((\\d+) (\\d+) (\\d+) / ([\\d.]+)\\)\\s*;`,
    'iu',
  ).exec(THEME)
  if (!rgb) throw new Error(`--color-${name} is not in the theme`)
  return { r: Number(rgb[1]), g: Number(rgb[2]), b: Number(rgb[3]), a: Number(rgb[4]) }
}

/** A see-through colour as it is drawn over an opaque one. */
function over(top: Rgba, ground: Rgba): Rgba {
  return {
    r: top.r * top.a + ground.r * (1 - top.a),
    g: top.g * top.a + ground.g * (1 - top.a),
    b: top.b * top.a + ground.b * (1 - top.a),
    a: 1,
  }
}

function luminance({ r, g, b }: Rgba): number {
  const channel = (value: number) => {
    const c = value / 255
    return c <= 0.040_45 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4
  }
  return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b)
}

function contrast(text: string, ground: string): number {
  const back = token(ground)
  const [a, b] = [luminance(over(token(text), back)), luminance(back)]
  return (Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)
}

/** [text, the grounds it is set on]. */
const TEXT: Array<[string, string[]]> = [
  ['ink', ['card', 'desk', 'paper', 'well', 'mist', 'cobalt-wash', 'marigold', 'marigold-deep']],
  ['ink-soft', ['card', 'desk', 'paper', 'well', 'mist']],
  ['ink-faint', ['card', 'desk', 'paper', 'well', 'mist']],
  ['cobalt', ['card', 'desk', 'paper', 'well']],
  ['cobalt-deep', ['card', 'desk', 'cobalt-wash']],
  ['cobalt-ink', ['cobalt-wash', 'cobalt-tint', 'card']],
  ['marigold-ink', ['marigold-wash', 'marigold-tint', 'card', 'desk', 'paper']],
  ['plum-ink', ['plum-wash', 'card']],
  ['leaf-ink', ['leaf-wash', 'leaf-tint', 'card', 'desk']],
  ['vermilion-ink', ['vermilion-wash', 'card', 'desk']],
  [
    'white',
    [
      'ink',
      'cobalt',
      'cobalt-deep',
      'plum',
      'leaf',
      'leaf-deep',
      'vermilion-deep',
      'rose',
      'teal',
      'amber',
      'dusk',
    ],
  ],
  ['frame-ink', ['ink', 'frame-raised', 'frame-active']],
  ['frame-faint', ['ink']],
  ['frame-soft', ['ink']],
  ['marigold', ['ink']],
  ['leaf-glow', ['ink']],
]

/**
 * Phase 16, item C.6 (R-2) — the reader's three pages, each read in its own
 * inks: the text, the secondary and the faint line, a link, a request's mark
 * and a warning (`.reading-page` in the application's globals.css).
 */
const PAGES: Record<
  string,
  Record<'ink' | 'soft' | 'faint' | 'link' | 'mark' | 'danger', string>
> = {
  paper: {
    ink: 'ink',
    soft: 'ink-soft',
    faint: 'ink-faint',
    link: 'cobalt-ink',
    mark: 'marigold-ink',
    danger: 'vermilion-ink',
  },
  sepia: {
    ink: 'sepia-ink',
    soft: 'sepia-soft',
    faint: 'sepia-faint',
    link: 'cobalt-ink',
    mark: 'marigold-ink',
    danger: 'vermilion-ink',
  },
  night: {
    ink: 'night-ink',
    soft: 'night-soft',
    faint: 'night-faint',
    link: 'night-link',
    mark: 'marigold',
    danger: 'night-danger',
  },
}

/** A passage lit by its margin card: the kind's fill, see-through, over the page (`lib/tones.ts`). */
const HIGHLIGHTS: Array<[string, number]> = [
  ['cobalt', 0.12],
  ['plum', 0.12],
  ['marigold', 0.18],
]

describe('Inkwell’s text contrast (4.5:1)', () => {
  for (const [text, grounds] of TEXT) {
    it.each(grounds)(`${text} on %s`, (ground) => {
      expect(contrast(text, ground)).toBeGreaterThanOrEqual(4.5)
    })
  }
})

describe('the reader’s pages (4.5:1)', () => {
  for (const [page, inks] of Object.entries(PAGES)) {
    it.each(Object.entries(inks))(`${page}: %s`, (_, ink) => {
      expect(contrast(ink, page)).toBeGreaterThanOrEqual(4.5)
    })

    it.each(HIGHLIGHTS)(`${page}: its text on a passage lit %s`, (fill, alpha) => {
      const lit = over({ ...token(fill), a: alpha }, token(page))
      const [a, b] = [luminance(token(inks.ink)), luminance(lit)]
      expect((Math.max(a, b) + 0.05) / (Math.min(a, b) + 0.05)).toBeGreaterThanOrEqual(4.5)
    })
  }
})

describe('why the inks exist', () => {
  it('marigold and vermilion fills would fail as text on a card', () => {
    expect(contrast('marigold', 'card')).toBeLessThan(4.5)
    expect(contrast('vermilion', 'card')).toBeLessThan(4.5)
  })
})

describe('the focus ring (3:1)', () => {
  it.each(['card', 'desk', 'paper', 'mist'])('cobalt focus on %s', (ground) => {
    expect(contrast('focus', ground)).toBeGreaterThanOrEqual(3)
  })

  it('marigold focus on the ink frame', () => {
    expect(contrast('marigold', 'ink')).toBeGreaterThanOrEqual(3)
  })
})
