---
title: 'The menu starts a game and game over returns to it'
type: feature
ticket: '1'
created: '2026-12-12'
status: built
baseline_revision: '6fa44fcac5ea6f1e5b8387fcbd9f5f2786ba05ab'
route: full
route_source: auto
risk: medium
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The game opens straight on the READY screen and restarts at once after game over; there is no menu and the final score is not shown as such (epic R1, rules: Menu and flow).

**Approach:** Add a `menu` screen to the core state machine. The game opens on the menu; Start (any key, or a tap) goes to READY. After the last ball, the game over screen shows the final score; a key or tap after the pause returns to the menu. Drawn in both looks.

## Boundaries & Constraints

**Always:** `state.screen` stays the one state machine (AD-5); the core stays pure (AD-1). Texts live in `config/theme.ts` (AD-6). Retro texts: title `*** BRICKS ***`, item `1  Start game`, hint `Press a key` (touch: `Touch to start`), final score `Final score: ` plus the 5-digit score. Own texts: title `Neural Bricks` (owner's design idea 2026-12-12, not a final name), item `Start game`, hint `Press a key to start` (touch: `Tap to start`), final score `Final score ` plus the plain score. A turned phone may switch field on the menu as it does on the first READY.

**Never:** No other menu items (Instructions, Sound, About and difficulties are later stories). No choose1-4 key mapping yet. No change to ball, paddle or scoring rules.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Open | `createGame` | `screen: 'menu'`, score 0, ball 1 | No error expected |
| Start | menu + `confirm` | `screen: 'ready'`, same fresh game | No error expected |
| Idle menu | menu, no command, axis held | stays on menu, paddle does not move | No error expected |
| Last ball lost | playing, ball 3 lost | `gameOver`, score kept, pause set | No error expected |
| Early key | gameOver within the pause + `confirm` | stays on gameOver | Ignored |
| Back to menu | gameOver after the pause + `confirm` | equals `createGame(rules, seed)` (menu) | No error expected |
| Field switch | menu, phone turned | field may switch (`mayChangeField` true) | No error expected |

</frozen-after-approval>

## Code Map

- `code/src/core/game.ts:25` -- `GameState.screen` union; add `'menu'`. `createGame` (l.38) returns `screen: 'menu'`. `step` (l.59): menu returns on `confirm` with `screen: 'ready'`, otherwise only lowers `pause` (no paddle move); gameOver branch (l.67) already returns `createGame` = now the menu.
- `code/src/app/field.ts` -- `mayChangeField` allows `menu` as well as the fresh `ready`.
- `code/src/config/theme.ts` -- add texts `title`, `start`, `menuKey`, `menuTap`, `finalScore` to the interface and both themes (values in Boundaries).
- `code/src/app/mount.ts:29` -- touch swap also maps `menuKey` → `menuTap`.
- `code/src/render/render.ts` -- `render` (retro) and `renderOwn`: on `menu` draw field, frame or rails, status, no bricks, paddle or ball; title and start item centred around `messageRow`, hint two rows below when `pause === 0`. On `gameOver` add the final-score line between the game over text and the hint. Keep everything else as is.
- `code/src/input/keyboard.ts`, `touch.ts` -- already push `confirm` on any screen but `playing`; no change expected.
- Tests: `code/src/core/game.test.ts` (l.36-37, 86, 161-172, 228 start from `createGame` and expect `ready`: serve from the menu first or step past it), `code/src/app/field.test.ts`, `code/src/app/look.test.ts` (pin new retro texts), `code/src/render/render.test.ts` (stub-context render of `menu` and `gameOver` in both looks).

## Tasks & Acceptance

**Execution:**
- [ ] `code/src/core/game.ts` -- menu screen and transitions -- AD-5
- [ ] `code/src/app/field.ts`, `code/src/app/mount.ts` -- field switch on the menu; touch text swap -- phone parity
- [ ] `code/src/config/theme.ts` -- new texts in both themes -- AD-6
- [ ] `code/src/render/render.ts` -- menu and final score in both looks -- visible flow
- [ ] tests above -- one test per matrix row; existing tests adapted, not weakened -- matrix coverage

**Acceptance Criteria:**
- Given the page opens, when it shows, then the menu with the title and Start is on screen in either look.
- Given a game over, when a key is pressed after the pause, then the menu shows again and Start begins a fresh game with score 0 and 3 balls.

## Implementation Notes

## Plan Change Log

## Review Triage Log

### 2026-12-12, quick lens (pass 1): 1 medium, 2 low patched, 1 low rejected

- medium, patch -- `app/mount.ts` resize: a turned phone on READY went back to the menu, because `createGame` now opens on the menu. Fixed: a reset from READY stays on READY.
- low, patch -- own look game over hint said "play again" but a key now leads to the menu. Changed to "Press a key for the menu" / "Tap for the menu".
- low, patch -- own-look texts were not pinned by a test. Added to `look.test.ts`.
- low, rejected -- the touch swap `menuKey` to `menuTap` in `mount` has no unit test; a test needs a DOM mount, more than a direct fix. Checked in the browser on the mobile preset ("Tap to start").
- Lead's own check (low, patch): the own-look title sat right on top of "Start game"; moved one row higher.

## Verification

**Commands:**
- `npm test` (in `code/`) -- expected: all tests pass
- `npm run build` (in `code/`) -- expected: success

**Manual checks (if no CLI):**
- Dev server `bricks-game` (5180): default and `?mode=retro`, desktop and mobile preset: menu, Start, game over with final score, back to the menu.
