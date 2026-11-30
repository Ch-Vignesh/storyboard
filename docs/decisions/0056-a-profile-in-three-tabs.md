# 0056 — A profile in three tabs, at three addresses

**Date:** 2026-10-31
**Status:** accepted; built by phase 16, item C.15 (`08-redesign-checklist.md`)
**Amends:** `01-srs.md` section 5, screen 13 (which page of a profile shows the
feed of accepted work)

## Why

The Profile board (decision 0054) draws a profile as an ink band (the
picture, the name, when they joined, the four counts), the calendar, and then
three tabs: stories, contributions, credit lines. Screen 13 gives a profile
one address, `/@{username}`, with everything FR-9.3 lists on it; the credit
lines (FR-9.6) had a page of their own at `/u/{username}/credits`, reached
from a link at the foot of the profile. `/@{username}/credits` answered 404:
the rewrite in `next.config.ts` covered `/@{username}` alone.

## Decision

- The band, the calendar and the tab bar are the profile's layout
  (`app/u/[username]/layout.tsx`), on every tab. Report and Block, on
  somebody else's profile, close every tab.
- Each tab is a page at its own address, so a tab can be linked, kept and read
  without a script: the stories at `/@{username}`; the feed of accepted work,
  erasing your own name from one, and written but not used (FR-9.3, FR-9.4,
  decision 0013) at `/@{username}/contributions`; the credit lines at
  `/@{username}/credits`. A second rewrite maps `/@{username}/…` onto
  `/u/{username}/…`.
- The tabs are links, the current one marked with `aria-current`, as a story's
  tools are (item C.13).
- Nothing FR-9.3 lists is gone: the four counts and the calendar are on every
  tab, the stories on the first, the feed one click away on the second.

## Consequences

The page `/@{username}` answers with no longer carries the feed. A sentence
that sends someone to their profile ("Your version is still on your profile",
FR-6.10; "Your contribution is still on your profile", FR-8.5) lands on the
stories tab, one click from the work it means. Flow 4 follows the tab.
