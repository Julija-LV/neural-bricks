---
title: 'The own-look start screen has a designed title, brick motif and start button'
type: feature
ticket: ''
created: '2026-12-12'
status: built
baseline_revision: 'e6e09a79f4ca22f06fad71de14ea8bbd1ee3bb9e'
route: oneshot
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** Owner, 2026-12-12, on the phone screenshot of story 2.1: the own-look menu is three small plain lines in an empty field; "I don't like so small blank texts in the middle".

**Approach:** In the own look only, the menu shows a large title "Neural Bricks", a short row of rounded bricks in the four brick colours under it, "Start game" as a filled pill button, and the hint below in smaller muted text, centred in the field on the wide and the upright field. Retro stays as it is. A new `titleFont` in the theme carries the large size (AD-6).

</frozen-after-approval>

## Implementation Notes

Oneshot: about 40 lines in `render/render.ts` (own menu branch) and `config/theme.ts` (`titleFont`). Button colour is the first brick colour, its text the field colour (contrast about 5.7:1).

## Verification

**Commands:**
- `npm test` (in `code/`) -- expected: all tests pass
- `npm run build` (in `code/`) -- expected: success

**Manual checks (if no CLI):**
- Own look menu on desktop and mobile preset; retro menu unchanged.

## Review Triage Log

### 2026-12-12, quick lens: 1 low patched, 2 low rejected

- low, patch -- button label and hint were both 8px; the owner asked for less small text. Button label now `buttonFont` 600 9px; the hint stays 8px in the muted colour (#9aa3c7 on #141a2e, about 7:1).
- low, rejected -- no new test for the own menu branch: `render.test.ts` from story 2.1 already renders the menu in both looks; checked on screen at desktop and mobile size.
- low, rejected -- layout offsets are literals: the block was checked on both fields (wide centre 104, upright 184); deriving it from text width adds code for no seen problem.
