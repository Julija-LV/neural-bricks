---
title: 'Three difficulties'
type: feature
ticket: '2'
created: '2026-12-12'
status: built
baseline_revision: 'b35ae6446aab92163a60f32563b3215ad54837c6'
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

**Problem:** Every game runs at one ball speed (100 px/s, the owner's 2026-12-11 tuning); the original offers three difficulties, and the measured 132 px/s is Expert (epic R1, rules: Menu and flow, Ball).

**Approach:** Start on the menu leads to a difficulty screen with three choices; the choice sets the ball speed for the whole game and is kept in state. Retro shows `Challenge ?` with `1 Player`, `2 Expert`, `3 Master` and then `READY 1 ?` (the wall level, 1 until story 2.3); the own look shows three pill buttons, then `Ready`. Keys 1-3 choose directly; arrow up/down and Enter also work; a tap on a choice chooses it. After game over the menu leads to the difficulty screen again.

## Boundaries & Constraints

**Always:** Wide-field speeds Player 100, Expert 132, Master 165 px/s (epic constraint). Upright field: the same three scaled by its existing factor 1.4 (140, 185, 231). Speeds live in `config/rules.ts` (AD-6); the core picks them by `state.difficulty` (AD-3); the core checks the fastest against the 4 px/step limit. `difficulty` is a screen in the one state machine (AD-5). Retro texts as above; own texts: title `Choose your speed`, choices `Easy`, `Normal`, `Fast`, hint `Press 1, 2 or 3` (touch: `Tap a speed`). Points stay the same on all levels.

**Never:** No saved choice between visits. No change to paddle speed, bounce angles or scoring. No Back/Escape to the menu yet.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Menu start | menu + confirm | `screen: 'difficulty'`, highlighted choice Expert | No error expected |
| Direct choice | difficulty + choose1/2/3 | `ready`, `difficulty` 0/1/2 | No error expected |
| Move and confirm | difficulty + axis up/down, confirm | highlighted choice moves (clamped 0-2); confirm takes it | Clamped |
| Speed | serve on each difficulty | ball speed 100 / 132 / 165 (upright 140 / 185 / 231) | No error expected |
| Next ball | ball lost, not last | same difficulty kept | No error expected |
| Game over | gameOver + confirm | menu; Start leads to difficulty again | No error expected |
| Too fast | a speed above 480 px/s in rules | `createGame` throws | Throws (config error) |

</frozen-after-approval>

## Code Map

- `code/src/config/rules.ts:22,33,49` -- `ball.speed` becomes `ball.speeds: readonly [number, number, number]` (wide 100/132/165, upright 140/185/231). Keep comments naming the owner's choices.
- `code/src/core/game.ts` -- `GameState` gets `difficulty: 0 | 1 | 2` and `choice: 0 | 1 | 2` (the highlighted row, default 1); `screen` adds `'difficulty'`. Menu confirm → `difficulty`; on `difficulty`, `choose1-3` take that row, `confirm` takes `choice`; vertical movement comes as a new command pair `up`/`down` in `Command` (AD-3 lists the command set; extend it). `upward()` (l.171) and `checkRules` (l.215) use the chosen speed / the fastest. Game over → `createGame` → menu (unchanged).
- `code/src/input/keyboard.ts` -- digits 1-3 (also numpad) → `choose1-3`; ArrowUp/ArrowDown → `up`/`down` on non-playing screens; other keys still `confirm`.
- `code/src/input/touch.ts` + `code/src/app/field.ts`/`mount.ts` -- touch needs the game y as well: pass a `toGame(clientX, clientY)` point; on the difficulty screen a tap inside a choice's rectangle pushes its `chooseN`; elsewhere `confirm`. The choice rectangles come from one pure function in `render/render.ts` (`choiceBoxes(rules, theme)`) used by both drawing and input, so they cannot disagree (AD-7).
- `code/src/config/theme.ts` -- texts `challenge`, `choices: [3]`, `chooseKey`, `chooseTap`, and `ready` formatting: retro `READY 1 ?` (level number inserted), own `Ready`.
- `code/src/render/render.ts` -- draw the difficulty screen in both looks (retro: text lines, highlighted row in `fullMarker` colour; own: three pill buttons like the menu's start button, highlighted one in the first brick colour, others in the rail colour).
- Tests: `core/game.test.ts` (matrix rows; existing tests set `difficulty` where they serve), `input/keyboard.test.ts`, `input/touch.test.ts` (tap on a box), `render/render.test.ts` (stub render of the new screen in both looks), `app/look.test.ts` (pin texts).

## Tasks & Acceptance

**Execution:**
- [x] `code/src/config/rules.ts`, `code/src/core/game.ts` -- speeds per difficulty, difficulty screen and commands -- AD-3, AD-5, AD-6
- [x] `code/src/input/keyboard.ts`, `code/src/input/touch.ts`, `code/src/app/mount.ts`, `code/src/app/field.ts` -- choose by key and by tap -- AD-3, AD-7
- [x] `code/src/config/theme.ts`, `code/src/render/render.ts` -- texts and drawing in both looks, shared `choiceBoxes` -- AD-6, AD-7
- [x] tests listed in the Code Map -- one test per matrix row -- matrix coverage

**Acceptance Criteria:**
- Given the menu, when Start and then a difficulty are chosen by key or by tap, then READY shows and the served ball moves at that difficulty's speed, in both looks, on PC and phone.

## Implementation Notes

Built by a Sonnet subagent: `ball.speeds` per field (upright 185 rounded from 184.8); `difficulty`/`choice` in state, default 1; arrows and digits act only on the difficulty screen, other keys still confirm; retro has no hint line on this screen (the plan gave hint texts for the own look only); `READY {level} ?` with level fixed at 1 until story 2.3. 62 tests, build ok. Browser: both looks on desktop (arrows, key 3 to `READY 1 ?`); a synthetic touch tap does not reach the game in the preview, so the real phone tap is left to the owner's play test.

## Plan Change Log

## Review Triage Log

### 2026-12-12, quick lens: 1 medium patched, 5 low rejected, 1 false

- medium, patch -- retro tap rows are 8 game px (about 13 CSS px on a phone); a near miss fell through to confirm and started Expert. Patched: `choiceAt(rules, theme, x, y)` in `render.ts` takes the nearest row within one row height, across the field width; `mount.ts` uses it; test against the real `choiceBoxes` in both looks and fields (also closes the "stub only" gap).
- low, rejected -- retro has no touch hint on the difficulty screen: matches the plan (hint texts given for the own look only); the rows themselves are tappable.
- low, rejected -- `choose1-3` ignore the pause: no pause can occur on this screen.
- low, rejected -- digits on ready/gameOver untested: gated in code to the difficulty screen; rare.
- low, rejected -- `LEVEL = 1` constant: the plan says so until story 2.3.
- false -- plan checklist/status not updated: that is the lead's step after review, done now.

## Verification

**Commands:**
- `npm test` (in `code/`) -- expected: all tests pass
- `npm run build` (in `code/`) -- expected: success

**Manual checks (if no CLI):**
- Dev server 5180: both looks, desktop (keys 1-3, arrows, Enter) and mobile preset (tap a choice); the owner plays all three speeds (hitl).
