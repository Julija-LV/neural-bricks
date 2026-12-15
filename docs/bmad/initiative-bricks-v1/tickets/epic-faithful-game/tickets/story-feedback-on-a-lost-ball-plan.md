---
title: 'Feedback on a lost ball'
type: feature
ticket: '8'
created: '2026-12-12'
status: built
baseline_revision: '0303eb5433001a029c3b6d2a15c0493b8e73a046'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: ['_bmad-output/initiative-bricks-v1/architecture-bricks-v1/architecture-bricks-v1.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** A lost ball is easy to miss: the game just jumps to READY (improvement idea; epic story 8).

**Approach:** When a ball is lost (not the last one), the field flashes briefly and the READY screen that follows shows which ball comes next: retro `Ball 2 of 3` under `READY n ?`, own look `Ball 2 of 3` under `Ready`. On a phone the device vibrates briefly (about 150 ms) where the browser supports it. The last lost ball goes to game over as today (flash too, no ball line).

## Boundaries & Constraints

**Always:** The flash is drawn from state: the core sets `flash` (seconds, from `rules.lostBallFlashSeconds: 0.4`) on `ballLost` and counts it down each step; render tints the field while `flash > 0` (retro: the field turns red `#aa0000` for the flash; own look: a translucent coral layer `#e8735a` at about 35 % over the field). The ball line text is a theme text with placeholders (`ballOf: 'Ball {n} of {total}'` in both looks). Vibration is shell work: `mount` calls `navigator.vibrate?.(150)` on a `ballLost` event when the screen is touch-first and sound or not (it is not a sound); failures ignored. Text contrast at least 4.5:1 on every level background (use `readableOn` in retro as elsewhere).

**Never:** No vibration on a PC; no extra pause added to the existing post-loss wait; no change to scoring or ball count.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Ball lost | playing, ball 1 of 3 falls out | `ballLost`; `flash` = 0.4; READY shows `Ball 2 of 3` | No error expected |
| Flash ends | steps pass | `flash` reaches 0 and stays 0 | No error expected |
| Last ball | ball 3 lost | game over, flash set, no ball line | No error expected |
| First ball | READY of a new game or a new level | ball line shows the current ball (`Ball 1 of 3` on a new game) | No error expected |
| Phone | `ballLost` on a touch-first screen | `navigator.vibrate(150)` once | Missing API ignored |
| PC | `ballLost`, not touch-first | no vibrate call | No error expected |

</frozen-after-approval>

## Code Map

- `code/src/config/rules.ts` -- `lostBallFlashSeconds: 0.4`.
- `code/src/core/game.ts` -- `GameState.flash: number` (0 on `createGame`); set on `ballLost` (both branches); counted down by `STEP_SECONDS` every step on every screen, never below 0.
- `code/src/config/theme.ts` -- `ballOf` text in both looks.
- `code/src/render/render.ts` -- both looks: field tint while `flash > 0`; READY draws the ball line under the hint (or between title and hint; must stay above the paddle and not overlap).
- `code/src/app/mount.ts` -- vibrate on `ballLost` when touch-first.
- Tests: `core/game.test.ts` (flash set and counted down, last ball), `render/render.test.ts` (ball line on READY in both looks and fields, tint while flashing), `app/look.test.ts` (pin text).

## Tasks & Acceptance

**Execution:**
- [x] `code/src/config/rules.ts`, `code/src/core/game.ts` -- flash state -- AD-3, AD-6
- [x] `code/src/config/theme.ts`, `code/src/render/render.ts` -- tint and ball line in both looks -- AD-6
- [x] `code/src/app/mount.ts` -- vibration on phones -- AD-8
- [x] tests listed in the Code Map -- one test per matrix row -- matrix coverage

**Acceptance Criteria:**
- Given a ball in play, when it is lost, then the field flashes, a phone vibrates, and READY shows the next ball as `Ball n of 3`, in both looks.

## Implementation Notes

Built by a Sonnet subagent. The step body is wrapped in an internal `advance` so `flash` counts down on every screen. The ball line sits right under `READY n ?` / `Ready`. 126 tests, build ok. Browser: READY with and without the flash rendered in both looks via the dev server's modules; vibration not checked (needs a phone).

## Plan Change Log

## Review Triage Log

### 2026-12-12, quick lens: 2 patched (1 medium), 3 low rejected

- medium, patch -- own-look muted text on the coral flash layer was about 3.9:1. While flashing, own-look text now uses the light paddle colour; a test checks at least 4.5:1 over the flash on every level background.
- low, patch -- the 35 % flash opacity was a constant in render.ts (AD-6). Now `theme.flashOpacity` (retro 1, own 0.35).
- low, rejected -- no test for vibration on phone and PC: DOM code with a feature check; needs a phone.
- low, rejected -- tint test is weak: the tint was checked on screen.
- low, rejected -- `flash` means fill in retro and layer in own: `flashOpacity` now states the difference.

## Verification

**Commands:**
- `npm test` (in `code/`) -- expected: all tests pass
- `npm run build` (in `code/`) -- expected: success

**Manual checks (if no CLI):**
- Dev server 5180: lose a ball in both looks; flash and ball line visible.
