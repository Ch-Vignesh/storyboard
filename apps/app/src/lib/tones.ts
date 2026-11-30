import type { ChipTone } from '@storyboard/ui/components/chip'

import type { REQUEST_STATE_LABELS, RequestKind, SUGGESTION_STATE_LABELS } from './schemas/help'
import type { NotificationType } from './schemas/notifications'

/**
 * Phase 16, item A.3 (decision 0054) — the colour each kind of request and
 * each state of a suggestion is drawn in, in one place, so a "help me think"
 * card on Browse, in the margin and on Home is the same marigold, and a
 * suggestion waiting on its author is the same cobalt in every list.
 *
 * Tailwind reads class names from source, so the classes are written out in
 * full here, never assembled from parts.
 */

export const REQUEST_KIND_TONE: Record<RequestKind, ChipTone> = {
  REWRITE: 'cobalt',
  CONTINUE: 'plum',
  UNBLOCK: 'marigold',
}

/** The kind's colour along a card's top edge (the Home and Request boards). */
export const REQUEST_KIND_TOP: Record<RequestKind, string> = {
  REWRITE: 'border-t-cobalt',
  CONTINUE: 'border-t-plum',
  UNBLOCK: 'border-t-marigold',
}

/** The fill of a request card's top edge, and of the dot beside a filter. */
export const REQUEST_KIND_FILL: Record<RequestKind, string> = {
  REWRITE: 'bg-cobalt',
  CONTINUE: 'bg-plum',
  UNBLOCK: 'bg-marigold',
}

/** A passage's mark while its margin card is pointed at (the reader). */
export const REQUEST_KIND_HIGHLIGHT: Record<RequestKind, string> = {
  REWRITE: 'bg-cobalt/12 shadow-[inset_3px_0_0_var(--color-cobalt)]',
  CONTINUE: 'bg-plum/12 shadow-[inset_3px_0_0_var(--color-plum)]',
  UNBLOCK: 'bg-marigold/18 shadow-[inset_3px_0_0_var(--color-marigold)]',
}

/** A passage that is open for help, at rest: the same edge, faint (the Reader board). */
export const REQUEST_KIND_EDGE: Record<RequestKind, string> = {
  REWRITE: 'shadow-[inset_3px_0_0_color-mix(in_srgb,var(--color-cobalt)_33%,transparent)]',
  CONTINUE: 'shadow-[inset_3px_0_0_color-mix(in_srgb,var(--color-plum)_33%,transparent)]',
  UNBLOCK: 'shadow-[inset_3px_0_0_color-mix(in_srgb,var(--color-marigold)_33%,transparent)]',
}

/** Words in a kind's colour, dark enough to read on a card: "Read what they need". */
export const REQUEST_KIND_INK: Record<RequestKind, string> = {
  REWRITE: 'text-cobalt-ink',
  CONTINUE: 'text-plum-ink',
  UNBLOCK: 'text-marigold-ink',
}

export const REQUEST_STATE_TONE: Record<keyof typeof REQUEST_STATE_LABELS, ChipTone> = {
  OPEN: 'leaf',
  ANSWERED: 'cobalt',
  RESOLVED: 'neutral',
  CLOSED: 'neutral',
}

export const SUGGESTION_STATE_TONE: Record<keyof typeof SUGGESTION_STATE_LABELS, ChipTone> = {
  DRAFT: 'neutral',
  SUBMITTED: 'cobalt',
  ACCEPTED: 'leaf',
  PASSED: 'neutral',
  STALE: 'marigold',
  WITHDRAWN: 'neutral',
}

/** The tones a notification is drawn in: the five that carry news, never vermilion. */
export type NewsTone = 'cobalt' | 'plum' | 'marigold' | 'leaf' | 'neutral'

/**
 * Phase 16, item C.14 — the Notifications board's mark beside each row: a
 * square in the tone's wash, with its ink on it.
 */
export const NEWS_MARK: Record<NewsTone, string> = {
  cobalt: 'bg-cobalt-wash text-cobalt-ink',
  plum: 'bg-plum-wash text-plum-ink',
  marigold: 'bg-marigold-wash text-marigold-ink',
  leaf: 'bg-leaf-wash text-leaf-ink',
  neutral: 'bg-mist text-ink-soft',
}

/**
 * Each kind of notification's tone, as the board draws its six: what arrived
 * for your passage in cobalt (an idea, or a reply to one, in marigold, the
 * colour of "help me think"); what was accepted or helped in leaf; a spin-off
 * and an invitation in plum; what needs updating in marigold; and the rest,
 * which only tells you something ended or went quiet, in the neutral tone.
 */
export const NOTIFICATION_TONE: Record<NotificationType, NewsTone> = {
  SUGGESTION_RECEIVED: 'cobalt',
  SUGGESTION_ACCEPTED: 'leaf',
  SUGGESTION_PASSED: 'neutral',
  SUGGESTION_STALE: 'marigold',
  SUGGESTION_WITHDRAWN: 'neutral',
  IDEA_RECEIVED: 'marigold',
  IDEA_MARKED_HELPFUL: 'leaf',
  IDEA_REPLY: 'marigold',
  COAUTHOR_INVITED: 'plum',
  COAUTHOR_ACCEPTED: 'leaf',
  SPIN_OFF_CREATED: 'plum',
  CONTRIBUTION_REMOVED: 'neutral',
  REQUEST_QUIET_SEVEN_DAYS: 'neutral',
  REQUEST_CLOSED: 'neutral',
  REQUEST_REOPENED: 'cobalt',
  REQUEST_AUTO_CLOSED: 'neutral',
  SPIN_OFF_PUBLISHED: 'plum',
  WEEKLY_DIGEST: 'cobalt',
}

/**
 * A suggestion's tone where its request is closed: one that was still
 * waiting reads "not accepted" (FR-5.10), quietly.
 */
export function suggestionTone(
  state: keyof typeof SUGGESTION_STATE_LABELS,
  requestState: string,
): ChipTone {
  if (requestState === 'CLOSED' && (state === 'SUBMITTED' || state === 'STALE')) return 'neutral'
  return SUGGESTION_STATE_TONE[state]
}
