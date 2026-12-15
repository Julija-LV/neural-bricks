---
title: 'The game can be installed'
type: feature
ticket: '2'
created: '2026-12-11'
status: built
baseline_revision: '9fb1bf2eb12f07ffaee9daebe9674511f8c09e53'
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

**Problem:** The game cannot be used on a phone.

**Approach:** Manifest, icon and service worker, so a phone can install the game once it is hosted on HTTPS.

</frozen-after-approval>

## Implementation Notes

- vite-plugin-pwa 2.0.0: npm audit lists 4 moderate advisories in its build-time file search; none of that code ships in the game.
- Checked on localhost: the service worker is active and the game loads with the server stopped. Installing needs HTTPS hosting.

## Verification

- `npm test` -- 32 pass
