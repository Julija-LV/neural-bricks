---
title: 'The full wall scores correctly'
type: feature
ticket: '3'
created: '2026-12-11'
status: done
baseline_revision: 'db19215b082c59bc862e64594cdc2b0cae5ef013'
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

**Problem:** Nothing proves that a whole wall gives the right score.

**Approach:** Test every brick: each row gives its own points, 5100 in all.

</frozen-after-approval>

## Implementation Notes

- The wall itself came with story 1.1; this adds the test.
- No independent review was run.

## Verification

- `npm test` -- 22 pass
