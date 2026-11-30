# 0054 — Inkwell: the second look

**Date:** 2026-10-31
**Status:** accepted (R-1, owner 2026-10-31: "The design was good"); built by
phase 16, `08-redesign-checklist.md`
**Amends:** `02-architecture.md` section 9 (tokens, typefaces, radius,
shadow); `07-languages-and-redesign-plan.md`'s order of phases 15 and 16

## Why

The first look was paper, ink and blue pencil: a 3 px radius, no rounded
paper, one shadow, Archivo for the interface. It was quiet on purpose, and
it read as a tool for editing rather than a place people come back to. On
2026-10-31 the owner asked for a redesign of every screen, saw it drawn as a
clickable prototype ("Inkwell", eighteen boards), and accepted it.

## Decision

- **Colour.** Deep ink (`#161A33`) for the frame and the text; a cool desk
  (`#F3F4F8`) behind everything; white cards; a warm white page
  (`#FFFEFB`) for the manuscript. Cobalt (`#2A4BD7`) for what can be done,
  marigold (`#F2A22C`) where someone is stuck, plum (`#7A4BC2`) for "write
  what comes next", leaf for what was kept, vermilion for removals and
  deleting only. Each has a fill, an ink dark enough to be read as text and a
  wash. A fill is never used as text where it fails 4.5:1; a unit test holds
  every pair the system uses to WCAG AA.
- **Type.** Fraunces for headings, Plus Jakarta Sans for the interface,
  Newsreader kept for the manuscript and Courier Prime for screenplays. All
  served from this site, as decided in phase 12; Archivo is removed.
- **Shape.** Controls 11 px, fields 12 px, cards 16 px; the manuscript page
  only 6 px, because paper does not round much. One soft shadow for cards,
  a deeper one for the page and dialogs; a card lifts 3 px when pointed at,
  and nothing moves for someone who asked for less motion.
- **The leader rule stays.** It was the one element section 9 called
  memorable: a rule from each margin card to its passage, pale at rest,
  cobalt and thicker while the card is pointed at or focused.
- **Navigation (R-3).** A member sees an ink sidebar on every page that is not
  a focused task, and a top bar with a menu below 1024 px. A guest sees a
  white top bar. The focused tasks keep a header of their own: the reader and
  its editions, the editor, the composer, deciding on a suggestion, asking
  for help, starting or bringing in a story, onboarding, signing in, and the
  admin panel, which has its own sidebar. The prototype draws Browse, a
  request and a profile with a top bar even for a member; here they take the
  sidebar, so following "Browse" from the sidebar never takes the sidebar
  away.
- **Reading themes (R-2).** Paper, sepia and night, in the reader only. A dark
  theme for the whole application is not part of this. The choice is kept
  where decision 0009 keeps the type size and line height: on the account
  (`User.readingTheme`, migration `20261031100000_reading_theme`) and in the
  `reading` cookie, which gains a third part (`110-175-sepia`; a cookie written
  before reads as paper). The root layout puts it on `<html>` as
  `data-reading-theme`, and only the reader's `.reading-page` follows it.
- **The marketing site (R-4)** stays a Next.js app in `apps/web`, rebuilt in
  the same look.
- **Phase 16 before phase 15.** The plan put the languages first so their
  screens would be drawn once. The owner asked for the redesign now, so phase
  15 will draw them once instead, in this look. Until it ships, no screen
  offers a language: the prototype's language picker, onboarding step,
  spelling strip, "Written in" filter and the landing page's languages
  section wait for it.
- **Nothing invented.** The prototype's people, quotes and numbers are
  illustrations. The sign-in page quotes the public-domain library, and a
  number is shown on Home only where the data behind it exists.

## Consequences

Every class name that carries the old palette (`pencil`, `ochre`, `moss`,
`crimson`, `paper-sunk`) is renamed in one change to the Inkwell name for the
same role, so the code never speaks both vocabularies. The browser flows
locate by role and name, so most of them should survive a restyle; the header
and phone specs describe the old frame, and are rewritten with the new one.

The decision record for the languages is 0055, not 0054 as
`07-languages-and-redesign-plan.md` first said.

## Amended 2026-10-31, by the final pass (item D.5)

The boards were compared with the built screens once more, every board by a
reader who had not built it, and what was left out was built. Two addresses
are new, where the plan had said a story's tools would keep the routes they
had:

- **`/s/{slug}/publish`.** The StoryTools board gives publishing a tab of its
  own; decision 0044's editions had been a card at the foot of Versions. The
  tab is for the story's authors, as Versions is, and only the owner
  publishes, as before. Versions says how many editions there are and leads
  there.
- **`/s/{slug}/continue`.** "Continue writing", on Home and in a story's
  header, opened chapter one, section one, wherever the writing had got to.
  It now opens the editor at the section of the main draft this person last
  wrote in, or that anyone last wrote in (`storyboard.continueAt`); anyone
  who may not write there is sent to read the story.
