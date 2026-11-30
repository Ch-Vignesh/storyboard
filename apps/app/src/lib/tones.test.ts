import { describe, expect, it } from 'vitest'

import {
  REQUEST_KINDS,
  REQUEST_STATE_LABELS,
  SUGGESTION_STATE_LABELS,
  suggestionStateLabel,
} from './schemas/help'
import { NOTIFICATION_TYPES } from './schemas/notifications'
import {
  NEWS_MARK,
  NOTIFICATION_TONE,
  REQUEST_KIND_EDGE,
  REQUEST_KIND_FILL,
  REQUEST_KIND_HIGHLIGHT,
  REQUEST_KIND_INK,
  REQUEST_KIND_TONE,
  REQUEST_STATE_TONE,
  SUGGESTION_STATE_TONE,
  suggestionTone,
} from './tones'

/**
 * Phase 16, item A.3 — every kind of request and every state of a suggestion
 * has a colour, and the three kinds can be told apart by it.
 */
describe('the tones of help', () => {
  it('gives every kind of request its own tone, fill, highlight, edge and ink', () => {
    const kinds = REQUEST_KINDS.map((kind) => kind.value)
    for (const kind of kinds) {
      expect(REQUEST_KIND_TONE[kind]).toBeDefined()
      expect(REQUEST_KIND_FILL[kind]).toMatch(/^bg-/u)
      expect(REQUEST_KIND_HIGHLIGHT[kind]).toContain('inset_3px')
      expect(REQUEST_KIND_EDGE[kind]).toContain('inset_3px')
      expect(REQUEST_KIND_INK[kind]).toMatch(/^text-[a-z]+-ink$/u)
    }
    expect(new Set(kinds.map((kind) => REQUEST_KIND_INK[kind])).size).toBe(kinds.length)
    expect(new Set(kinds.map((kind) => REQUEST_KIND_TONE[kind])).size).toBe(kinds.length)
  })

  it('gives every request state and every suggestion state a tone', () => {
    for (const state of Object.keys(REQUEST_STATE_LABELS)) {
      expect(REQUEST_STATE_TONE[state as keyof typeof REQUEST_STATE_LABELS]).toBeDefined()
    }
    for (const state of Object.keys(SUGGESTION_STATE_LABELS)) {
      expect(SUGGESTION_STATE_TONE[state as keyof typeof SUGGESTION_STATE_LABELS]).toBeDefined()
    }
  })

  it('draws accepted in leaf, waiting in cobalt and needing an update in marigold', () => {
    expect(SUGGESTION_STATE_TONE.ACCEPTED).toBe('leaf')
    expect(SUGGESTION_STATE_TONE.SUBMITTED).toBe('cobalt')
    expect(SUGGESTION_STATE_TONE.STALE).toBe('marigold')
  })

  // Phase 16, item C.14 — the inbox's marks.
  it('draws every kind of notification in a tone that has a mark, and never in vermilion', () => {
    for (const type of NOTIFICATION_TYPES) {
      expect(NEWS_MARK[NOTIFICATION_TONE[type]]).toMatch(/^bg-\S+ text-\S+$/u)
    }
    expect(Object.values(NOTIFICATION_TONE)).not.toContain('vermilion')
    expect(NOTIFICATION_TONE.SUGGESTION_ACCEPTED).toBe(SUGGESTION_STATE_TONE.ACCEPTED)
    expect(NOTIFICATION_TONE.SUGGESTION_STALE).toBe(SUGGESTION_STATE_TONE.STALE)
  })

  it('quietens a suggestion that waited on a request now closed, as its words do', () => {
    expect(suggestionStateLabel('SUBMITTED', 'CLOSED')).toBe('not accepted')
    expect(suggestionTone('SUBMITTED', 'CLOSED')).toBe('neutral')
    expect(suggestionTone('STALE', 'CLOSED')).toBe('neutral')
    expect(suggestionTone('SUBMITTED', 'OPEN')).toBe('cobalt')
    expect(suggestionTone('ACCEPTED', 'CLOSED')).toBe('leaf')
  })
})
