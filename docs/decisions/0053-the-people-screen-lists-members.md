# 0053 — The People screen lists every member

**Date:** 2026-10-31
**Status:** accepted (owner, 2026-10-31); built the same day
**Amends:** decision 0043's People screen, "find an account by exact username
or email"

## Why

Decision 0043 gave the admin counts on the Overview ("Members: in all, new,
here lately") and, on People, one way to reach an account: type its exact
username or address. Both were deliberate. The overview answers "how is the
place doing", and an exact lookup is not a browsing tool.

The first time the owner opened the panel on production, on 2026-10-31, they
could see how many members there were and not who any of them were. Nothing
on any screen named a member the admin did not already know, so the People
screen could only act on a person someone had already reported or written
about.

## Decision

- Under the search, People lists every member, newest first, fifty at a time
  (`MEMBER_LIST_PAGE`), with "Show more" by cursor, as the report queue pages.
  The heading carries the total, the same number as the overview's "In all".
- A row shows the display name, the username, the address, when the account
  joined and when it was last here. It also marks anything unusual:
  administrator or sub-admin; example account; address not confirmed; has not
  finished signing up; suspended or banned; being deleted. "Open the account"
  shows the account's card above the list, where every action already is. The
  list itself changes nothing.
- Erased accounts are left out, as the overview leaves them out of its count.
  The seed's platform account and example helpers are listed and marked
  "Example account". They are told apart as the seed makes them: an address
  under `.invalid`, which no real address can be (RFC 2606); signup finished;
  and no password. Someone who signs up with a `.invalid` address can never
  confirm it, so is shown as "Address not confirmed" instead.
- `admin.members` sits behind `accounts.suspend`, the capability that already
  opens People and shows each card's address. It is checked at the data layer
  (NFR-6) like every admin procedure.

## Consequences

Whoever holds `accounts.suspend` can now read every member's address in one
list, where before they had to know a name to look up. Today that is only
the admin. Give a sub-admin that grant only if they can be trusted with the
member list.

The exact lookup stays, for a name taken from a report or an email. A search
by part of a name is not built. Add it when the list is too long to scroll,
not before.
