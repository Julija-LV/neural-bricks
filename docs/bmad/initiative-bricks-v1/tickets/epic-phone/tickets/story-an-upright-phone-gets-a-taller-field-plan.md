---
title: 'An upright phone gets a taller field'
type: feature
ticket: '3'
created: '2026-12-12'
status: built
baseline_revision: '7aa333f'
route: 'oneshot'
route_source: 'auto'
risk: 'medium'
review: thorough
review_source: owner
lenses_ran: []
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** On a phone held upright the original 320 x 200 screen used a third of the height; the owner found it too small to read and play.

**Approach:** A second rules set `uprightRules` (224 x 360, 12 columns, 8 rows, paddle 4 px thick and 300 px/s, ball 140 px/s), chosen when the pointer is coarse and the element is taller than wide; render takes its size from the rules.

</frozen-after-approval>

## Implementation Notes

- Owner tuning 2026-12-12 on the phone: faster ball (140) and thicker paddle on this field; more rows wanted. Not in the original game.
- Owner tuning 2026-12-11 on the PC: original-field ball 100 px/s instead of the measured 132.
- Turning the phone switches field only between games.

## Verification

- `npm test` -- 40 pass (after review fixes)
- Checked at 375 x 812 in the browser: fills the screen, text readable; PC view unchanged.

## Code Review

### 2026-12-12

Review of the whole epic-phone diff (9fb1bf2..0cb2bbe; stories 3.1-3.3 and the slower ball): 0 decision-needed, 9 patch, 2 defer, 19 rejected. Lenses: blind hunter, edge case hunter, verification gap, intent alignment (Sonnet), plus a game critic and a scripted autopilot play test.

- [x] [Review][Patch] Turning the phone resets a game in progress (between balls, at game over) and misses the switch after a game ends [src/app/mount.ts:48]
- [x] [Review][Patch] Upright test asserts the original field's bottom, so it proves nothing [src/core/game.test.ts:233]
- [x] [Review][Patch] Render geometry (screen size, text row, colour rows) untested [src/render/render.ts]
- [x] [Review][Patch] Field choice and touch x conversion untested [src/app/mount.ts]
- [x] [Review][Patch] #game 100dvh has no fallback height [index.html:12]
- [x] [Review][Patch] Right-click menu blocked for the mouse on PC [src/input/touch.ts]
- [x] [Review][Patch] README: `npm run phone` is plain HTTP on the home network, so install and offline do not work that way [README.md:12]
- [x] [Review][Patch] icon-512 declared maskable without a checked safe zone [vite.config.ts:22]
- [x] [Review][Patch] make-icons.py writes relative to the current folder [tools/make-icons.py]
- [x] [Review][Defer] A cleared wall is not rebuilt; the game runs on with an empty field [src/core/game.ts] — deferred: pre-existing; endless walls are in epic-faithful-game
- [x] [Review][Defer] Any key serves (F12 too); serve always up-right; paddle catches only from above; corner hits flip one axis [src/input/keyboard.ts:19, src/core/game.ts] — deferred: pre-existing; epic 2 or a rules recheck against the video

Rejected:
- Ball 132 -> 100 on the original field: the owner's request; rules.md says 132 is Expert, so it belongs in epic 2 difficulty levels.
- NEAR_ENOUGH tied to the step by assumption: the step is fixed by the architecture.
- No Apple web-app meta: iOS reads the manifest.
- vite-plugin-pwa with Vite 8 unverified: the build produced manifest and service worker.
- Icon PNGs missing from the diff: committed, left out of the diff file.
- Unused import in keyboard.ts: tsc passes.
- touchFirst read once (hybrid devices): rare, fix not direct.
- Colour spread changes the original rows: 4 rows and 4 colours give the same colours.
- matchMedia missing: all target browsers have it.
- Canvas width 0 gives NaN: the canvas keeps a size; a hidden canvas gets no touches.
- 0 x 0 element at first mount: the resize observer picks again while the game is fresh.
- Finger held through a blur: rare.
- Lost pointer capture: rare.
- Mouse ignored on hybrid devices: by design, the PC plays by keyboard.
- Text over bricks for other rules: not true for either rule set.
- Upright field only on touch devices, not a narrow PC window: intended.
