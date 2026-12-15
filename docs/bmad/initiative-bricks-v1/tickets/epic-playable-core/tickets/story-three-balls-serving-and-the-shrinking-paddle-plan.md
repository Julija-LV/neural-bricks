---
title: 'Three balls, serving and the shrinking paddle'
type: feature
ticket: '4'
created: '2026-12-11'
status: done
baseline_revision: 'db19215b082c59bc862e64594cdc2b0cae5ef013'
route: 'oneshot'
route_source: 'auto'
risk: 'medium'
review: none
review_source: auto
lenses_ran: []
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A player can miss forever.

**Approach:** Three balls, game over, and a paddle that shrinks when the ball reaches the top wall.

</frozen-after-approval>

## Implementation Notes

- Added: keys are ignored for 0.7 s after a lost ball; a new ball starts with a full paddle in the middle. The shrink was checked by tests and by drawing it in the browser, not reached in live play.
- No independent review was run.

## Verification

- `npm test` -- 22 pass
