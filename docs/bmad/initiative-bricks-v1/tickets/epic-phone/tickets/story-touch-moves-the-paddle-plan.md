---
title: 'Touch moves the paddle'
type: feature
ticket: '1'
created: '2026-12-11'
status: built
baseline_revision: '9fb1bf2eb12f07ffaee9daebe9674511f8c09e53'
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

**Problem:** The game cannot be used on a phone.

**Approach:** Holding the left or right half of the screen moves the paddle; a tap starts the ball. The page fits a phone.

</frozen-after-approval>

## Implementation Notes

- Hold the left or right half; a tap starts the ball; a mouse click only focuses. The picture fills a phone, at a whole-number scale on a PC.
- Checked at 375 x 812: no scrolling. Simulated touches played to game over. Not tried on a real phone; not reviewed independently.

## Verification

- `npm test` -- 32 pass

## Change 2026-12-12

- The owner found holding a screen half hard to stop: the paddle now runs to the finger (game x from the canvas box) and stops within 3 px; the last finger put down leads; pointer capture keeps a finger that slides off. Checked in the browser with simulated touches.
