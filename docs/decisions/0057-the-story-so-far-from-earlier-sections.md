# 0057 — The story so far, taken from earlier sections

**Date:** 2026-10-31
**Status:** accepted; asked for by the owner on 2026-10-31, built the same day
**Amends:** `01-srs.md` FR-5.4 (who writes the story so far, and how), and the
row "AI summaries of prior chapters" in section 8, which cites it

## Why

FR-5.4 asks the author of a `rewrite` or `continue` request for 100 to 500
words of the story so far, written by them, so that a helper can work from it
alone. Most of the time those words are already in the story: the section or
two before the one the author is stuck on. Copying them across meant opening
the earlier sections in another tab and pasting. The final pass of phase 16
(`08-redesign-checklist.md`, 16.E) asked whether the form should fill itself
from the section before. The owner answered: let the author choose between
taking it from earlier sections and writing it, and let them pick the
sections, up to three.

## Decision

- "The story so far" on the Ask for help form offers two ways, **Take it from
  earlier sections** and **Write it myself**. Taking is the first choice
  whenever the section asked about has sections before it. A story's first
  section has nothing to take, and changing a request that is already open
  starts from the words it has, so both start on writing.
- Taking lists the main draft's sections before the one asked about, in
  reading order, with their word counts, and ticks the one just before. At
  most `REQUEST_CONTEXT_SECTIONS` (3) can be ticked: at the limit the others
  are disabled and the count says "3 of 3".
- The ticked sections' current text comes from the server
  (`request.storySoFar`) in reading order, whatever order they were ticked in,
  a paragraph apart. Longer than `REQUEST_PRE_CONTEXT_WORDS.max` (500), it
  keeps the last 500 words, the ones nearest the passage, starts with "…", and
  the form says it was cut.
- The words land in the same box and can be changed before the request opens.
  Ticking again replaces them, changes included, and the form says so; an
  answer that arrives after the author has started typing does not write over
  what they typed. Each way keeps its own words, so switching to Write it
  myself and back loses nothing.
- What the request keeps is the box's text, as before. It stores words, not a
  pointer to sections: a later change to a section does not change a request
  already open, and the 100 to 500 word bound is checked as it always was.
- Only someone who may open a request on the story can take its words this
  way (`loadSection(…, 'request:open')`), only from the main draft, only from
  one story at a time, and never from a section that was removed or joined
  into another.

## Consequences

- Principle 1.3.1 holds. Nothing reads, summarises or chooses the words for the
  author: they are the author's own sentences, picked by the author, and can
  be rewritten before they go out. Section 8 still defers AI summaries of prior
  chapters.
- The passage the request is about is not offered: the request page already
  shows it, under the story so far, as "the passage as it stands".
- Suggested reading (FR-5.5) is separate and unchanged. It shows whole sections
  on the request page; the story so far is a passage the author chose and may
  have trimmed.
- The limit is a number in `constants.ts`, imported by the procedure, the form
  and the tests.
- Tests: `lastWords` in `lib/schemas/help.test.ts`; the procedure (reading
  order, the 500-word cut, the limit, who may, one story) in
  `server/trpc/routers/story-so-far.test.ts`; the form end to end in
  `e2e/story-so-far.spec.ts`.
