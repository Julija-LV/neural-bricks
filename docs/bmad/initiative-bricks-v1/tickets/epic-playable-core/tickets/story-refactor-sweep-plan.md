---
title: 'Refactor sweep'
type: refactor
ticket: '5'
created: '2026-12-11'
status: done
baseline_revision: '897eecefd10672a8215818edbf029cd9aaf2ab06'
route: 'oneshot'
route_source: 'auto'
risk: 'low'
review: none
review_source: auto
lenses_ran: []
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Findings from the independent review of epic 1 are open.

**Approach:** Fix the real ones, record the rest.

</frozen-after-approval>

## Implementation Notes

- Fixed: a key still held after the window regains focus was ignored; the ball jumped up to 0.1 s after a hidden tab returned; no redraw on a screen with another pixel density; config types were not read-only; weak tests.
- The fixes themselves had no second review.

## Review Triage Log

One independent reviewer (Sonnet), all of epic 1, 2026-12-11:

- Weak tests: medium, fixed for keyboard, ball height, paddle ends and the speed check. `mount` and `render` still have no automated test; checked in the browser.
- Ball passes the paddle's side: false; its underside is already below the paddle top, so it counts as missed.
- Held key after focus: medium, fixed. Jump after a hidden tab: medium, fixed, not reproduced in a real hidden tab. Pixel density: low, fixed, not tested on two screens.
- Drawing numbers in render.ts, soft ball edge: low, left for epic-faithful-game, which redoes the look.
- READY without the level: belongs to epic-faithful-game. No `options` on mount: false, AD-8 makes it optional.

## Verification

- `npm test` -- 26 pass
