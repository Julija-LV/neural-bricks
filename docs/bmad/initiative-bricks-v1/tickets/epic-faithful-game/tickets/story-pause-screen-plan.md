---
title: 'Pause screen'
type: feature
ticket: '7'
created: '2026-12-12'
status: built
baseline_revision: '73b0ecfe10cf3821fc94d46cda9f78f88f48af26'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: ['_bmad-output/initiative-bricks-v1/architecture-bricks-v1/architecture-bricks-v1.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** When the game loses focus or the tab is hidden, play silently freezes; on return the ball moves on at once, and a player can lose a ball before they are ready (epic R6, owner 2026-12-12).

**Approach:** While a ball is in play (`playing`), losing focus or hiding the tab puts the game on a `paused` screen: the field stays visible, dimmed, with `PAUSED` / `Press a key` (retro) or `Paused` / `Press a key to continue` (own; touch: `Touch to continue` / `Tap to continue`). Getting focus back alone does not resume: the player presses a key, clicks or taps; then a 3-2-1 countdown (1 s per number, drawn large in the middle) runs, then play continues exactly where it stopped. On every other screen nothing changes (they already wait for a key).

## Boundaries & Constraints

**Always:** `paused` and `countdown` are screens in the one state machine (AD-5; extend its list). The app tells the core through a new command `pause` (pushed by `mount` on blur or `visibilitychange` hidden); the core goes to `paused` only from `playing` and ignores `pause` elsewhere. On `paused`, `confirm` → `countdown` with the length from `rules` (`resumeSeconds: 3`); `countdown` counts down with the existing `pause` counter, ignores input, then returns to `playing` with ball, paddle and speed unchanged. The countdown number shown is `ceil(remaining seconds)`. The mount loop must keep stepping and drawing while the page is visible but unfocused, so the paused screen is drawn; while the tab is hidden it may stop. Held keys and touches are cleared on pause (as today). Texts in `config/theme.ts`. Contrast at least 4.5:1 for the text on the dimmed field.

**Never:** No pause key or button in this story (focus and tab only). No pause on menu, instructions, about, difficulty, ready, building or gameOver. No sound on pause or countdown.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Blur in play | playing + `pause` | `screen: 'paused'`, ball and paddle frozen | No error expected |
| Pause elsewhere | ready/menu/... + `pause` | unchanged | Ignored |
| Focus back | paused, no key | stays paused | No error expected |
| Continue | paused + confirm (key, click, tap) | `countdown`, 3 s | No error expected |
| Countdown | countdown, steps pass | shows 3, 2, 1; input ignored; then `playing`, same ball position and velocity | No error expected |
| Tab hidden | visibilitychange hidden during play | `paused` on return | No error expected |
| Field switch | paused/countdown | no field change (`mayChangeField` false: a game is in progress) | No error expected |

</frozen-after-approval>

## Code Map

- `code/src/config/rules.ts` -- `resumeSeconds: 3`.
- `code/src/core/game.ts` -- `screen` adds `'paused' | 'countdown'`; `Command` adds `pause`; `playing` + `pause` → `paused` (checked before moving the ball); `paused` + confirm (pause counter 0) → `countdown`, `pause = resumeSeconds`; `countdown` counts down and returns to `playing`.
- `code/src/app/mount.ts` -- on blur and on `visibilitychange` hidden: clear controls, then hand `pause` to the core immediately (one `step` with `commands: ['pause']` and axis 0) and render; keep the frame loop stepping while unfocused but visible (today it returns early when unfocused: change that so `paused` is drawn and the countdown runs; keyboard input only arrives with focus anyway). A click or tap on the canvas focuses the element (already), and the touch/mouse handler pushes `confirm` on `paused` (it already confirms on every non-playing screen).
- `code/src/input/touch.ts` -- check `paused` counts as a non-playing screen for confirm; `countdown` must not confirm.
- `code/src/input/keyboard.ts` -- no key acts on `countdown`.
- `code/src/config/theme.ts` -- texts `paused`, `pausedKey`, `pausedTap` per look; `mount` swaps the touch text.
- `code/src/render/render.ts` -- both looks: on `paused` and `countdown` draw the field as in play (bricks, paddle, ball), then a translucent dark layer over the field, then the text (paused) or the big number (countdown: retro 8px font scaled ×3 or plain large text; own `titleFont`).
- Tests: `core/game.test.ts` (matrix rows), `input/touch.test.ts` and `keyboard.test.ts` (countdown ignores input; paused confirms), `render/render.test.ts` (paused and countdown in both looks), `app/look.test.ts` (pin texts).

## Tasks & Acceptance

**Execution:**
- [x] `code/src/config/rules.ts`, `code/src/core/game.ts` -- paused and countdown screens, pause command -- AD-3, AD-5, AD-6
- [x] `code/src/app/mount.ts`, `code/src/input/keyboard.ts`, `code/src/input/touch.ts` -- send pause on blur/hidden, keep drawing, continue by key/click/tap -- AD-8
- [x] `code/src/config/theme.ts`, `code/src/render/render.ts` -- texts and drawing in both looks -- AD-6
- [x] tests listed in the Code Map -- one test per matrix row -- matrix coverage

**Acceptance Criteria:**
- Given a ball in play, when the window loses focus or the tab is hidden, then a pause screen shows; when the player presses a key, clicks or taps, a 3-2-1 countdown runs and play continues where it stopped, in both looks.

## Implementation Notes

Built by a Sonnet subagent. The mount loop no longer stops while unfocused, only while the tab is hidden, so the paused screen is drawn and the countdown runs. Text colour on the dimmed field comes from `readableOn` against `dimmed()`. 120 tests, build ok. Browser (own look): served, blurred the game -> "Paused / Press a key to continue" over the dimmed field; click -> countdown "2" seen -> play went on with the ball where it was.

## Plan Change Log

- 2026-12-12, lead: `pause` is also accepted on `countdown` (goes back to `paused`). Without it, losing focus during the countdown let the ball start while nobody was looking, which defeats the Intent. Test added.

## Review Triage Log

### 2026-12-12, quick lens: 1 low patched, 1 recorded, 4 low rejected

- low, patch -- `mount` ran a full step with `pause` on every screen, advancing a wall build or a post-loss wait by one tick (a `rowBuilt` sound could be lost). Now it steps only on `playing` or `countdown`.
- recorded -- pause accepted on `countdown`: deliberate, see Plan Change Log.
- low, rejected -- contrast test cannot fail: `readableOn` is what guarantees the contrast; the test checks it on every level colour.
- low, rejected -- text may overlap dimmed bricks: the bricks are dimmed to 40 %; checked on screen.
- low, rejected -- no DOM test for blur/visibility in `mount`: checked in the browser.
- low, rejected -- core test imports `mayChangeField` from app: pre-existing.

## Verification

**Commands:**
- `npm test` (in `code/`) -- expected: all tests pass
- `npm run build` (in `code/`) -- expected: success

**Manual checks (if no CLI):**
- Dev server 5180: serve, click outside the game → paused screen; click the game → countdown → play continues; both looks.
