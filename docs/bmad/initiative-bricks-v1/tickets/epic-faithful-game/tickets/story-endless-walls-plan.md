---
title: 'Endless walls'
type: feature
ticket: '3'
created: '2026-12-12'
status: built
baseline_revision: '5204cff3d5cf6dc80ab1c39fcd45d73f1402287d'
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

**Problem:** After the last brick the ball bounces in an empty field forever (deferred-work.md, high). The original rebuilds a cleared wall row by row, endlessly, with score and balls carried over (rules: Wall and score; epic R2).

**Approach:** Breaking the last brick ends that ball's flight without losing it: the game goes to a short `building` screen where the wall reappears row by row (about 1.5 s, the length of the original's build chirps), then to READY with the level number one higher. Score, ball number and difficulty carry over; the paddle comes back full and in the middle, as on a new ball. Each level has its own background: retro cycles blue, green, brown, black; the own look cycles subtle tints of its night navy. Retro READY shows the level (`READY 2 ?`).

## Boundaries & Constraints

**Always:** `building` is a screen in the one state machine (AD-5); the level and the build progress are state, the build length and backgrounds are config (AD-6): build length in `rules` (seconds), backgrounds in `theme` as `levelBackgrounds`. The core emits `wallCleared` once and `rowBuilt` (with the row) as each row appears, for the sounds of story 2.4. Rows appear top row first. Input is ignored while building. Level 1 looks exactly as today in both looks. Text on every level background stays readable (4.5:1 for small text).

**Never:** No speed-up per level, no new brick layouts, no change to points. No saved level between games. The field does not switch (portrait/landscape) after level 1 (the existing `mayChangeField` rule already holds because score > 0).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Last brick | playing, one brick left, ball breaks it | events `brickBroken`, `wallCleared`; `screen: 'building'`; score includes that brick; ballNumber unchanged | No error expected |
| Build | building, steps pass | rows appear one at a time, top first, each with `rowBuilt`; after the build length `screen: 'ready'`, all bricks standing, `level` + 1, paddle fresh | No error expected |
| Keys while building | building + confirm/axis | ignored; build continues | Ignored |
| Second wall | clear wall 2 | level 3; score keeps adding | No error expected |
| Background | level n, both looks | `levelBackgrounds[(n-1) % length]`; level 1 = today's background | No error expected |
| Retro READY | level n | `READY n ?` | No error expected |
| New game | game over, then Start | level 1 again | No error expected |

</frozen-after-approval>

## Code Map

- `code/src/config/rules.ts` -- add `wall.buildSeconds: 1.5` (both fields share it via spread).
- `code/src/core/game.ts` -- `GameState` gets `level: number` (1 on `createGame`) and `screen` adds `'building'`; build progress uses the existing `pause` counter (set to the build length in steps on clear). In `moveBall`, after a brick hit, if no brick stands: push `wallCleared`, go to `building` with `bricks` all false, `ball` parked. New `building` branch in `step`: count down `pause`; rows visible = how much of the length has passed (row i appears when progress passes i/rows); push `rowBuilt` when a row appears; at 0 → `ready`, `level + 1`, `...freshPaddle(rules)`, ball placed as on READY. `GameEvent` gains `wallCleared` and `rowBuilt` (row).
- `code/src/config/theme.ts` -- `levelBackgrounds: readonly string[]`: retro `['#0000aa', '#00aa00', '#aa5500', '#000000']`; own `['#141a2e', '#1c1633', '#0f2329', '#24161f']`. `background` stays the level-1 value.
- `code/src/render/render.ts` -- both looks fill the field background from `levelBackgrounds` by `state.level`; draw only standing bricks (already so); `building` shows no ball and no READY text; retro READY replaces `{level}` with `state.level` (drop the `LEVEL = 1` constant).
- `code/src/app/field.ts` -- `mayChangeField` stays as is (building is never at score 0).
- Tests: `core/game.test.ts` (each matrix row; clearing two walls by setting `bricks` to one standing brick), `render/render.test.ts` (building screen and a level-2 background in both looks; retro READY text with level 2), `app/look.test.ts` (pin `levelBackgrounds`).

## Tasks & Acceptance

**Execution:**
- [x] `code/src/config/rules.ts`, `code/src/core/game.ts` -- level, building screen, events -- AD-3, AD-5, AD-6
- [x] `code/src/config/theme.ts`, `code/src/render/render.ts` -- per-level backgrounds, building screen, READY level -- AD-6, AD-7
- [x] tests listed in the Code Map -- one test per matrix row -- matrix coverage

**Acceptance Criteria:**
- Given a game, when two walls are cleared, then each wall rebuilds row by row, the level shows 2 then 3 (retro READY text), the background changes each level, and score and balls carry over, in both looks.

## Implementation Notes

Built by a Sonnet subagent. `level`, `building` screen, `wallCleared`/`rowBuilt` events, `wall.buildSeconds` 1.5, `levelBackgrounds` in both themes, retro `READY {level} ?`. The paddle resets when the wall clears, not only at READY. Retro field text switches to black where white falls below 4.5:1 (only the green level; `readableOn` in render.ts); paddle and ball stay white (about 3.1:1, meets 3:1 for graphics). The existing side-of-brick test got a second brick so its single brick is not the last. 75 tests, build ok. Browser: levels 2-4 rendered in both looks via the dev server's modules (building and READY); a real wall clear by play was not done.

## Plan Change Log

## Review Triage Log

### 2026-12-12, quick lens: 2 low patched, 4 low rejected, 1 housekeeping done

- low, patch -- rows appeared at 0, 25, 50, 75 % of the build, so the full wall stood 0.375 s and the 2.4 chirps would end early. Rows now land at 25, 50, 75, 100 %; the last row comes with the step that goes to READY (rounding-safe cap); test pins it.
- low, patch -- the clear check ran on every playing step, not only after a brick broke. Guarded by "a brick broke this step".
- low, rejected -- contrast test is partly circular: the renderer's `readableOn` is what guarantees readable text; the test checks that guarantee holds on every level colour.
- low, rejected -- own look text does not go through `readableOn`: own backgrounds all pass 4.5:1 with its text colour today.
- low, rejected -- weak render assertions for the building screen: rows are checked in the core tests; checked on screen.
- low, rejected -- retro text turns black on green: needed for the 4.5:1 rule; noted above.
- housekeeping -- deferred-work.md item "cleared wall is not rebuilt" marked resolved.

## Verification

**Commands:**
- `npm test` (in `code/`) -- expected: all tests pass
- `npm run build` (in `code/`) -- expected: success

**Manual checks (if no CLI):**
- Dev server 5180: both looks; clear a wall (for the check, a temporary state with one brick left), watch the build, READY 2, new background.
