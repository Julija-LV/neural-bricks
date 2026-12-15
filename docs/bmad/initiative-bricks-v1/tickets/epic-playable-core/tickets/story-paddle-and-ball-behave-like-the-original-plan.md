---
title: 'Paddle and ball behave like the original'
type: feature
ticket: '2'
created: '2026-12-11'
status: done
baseline_revision: '2de3fc58f98572c731a42b73b699966bde506d99'
route: 'oneshot'
route_source: 'auto'
risk: 'high'
review: none
review_source: auto
lenses_ran: []
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The ball only ever moves at 45 degrees, so the player cannot aim it.

**Approach:** Follow the measured behaviour in notes/rules.md: constant speed, flat bounce from the paddle ends, 45 degrees from the middle.

</frozen-after-approval>

## Implementation Notes

- Small change, so built directly; no independent review was run. The owner still has to accept the feel.
- Speed rise dropped: the measured video reading found none.

## Verification

- `npm test` -- 15 pass
- Live in the browser: slope 0.5 from an end, 1 from the middle, 132 pixels per second
