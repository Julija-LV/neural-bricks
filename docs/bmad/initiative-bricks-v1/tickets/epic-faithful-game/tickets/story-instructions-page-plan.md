---
title: 'Instructions page'
type: feature
ticket: '5'
created: '2026-12-12'
status: built
baseline_revision: 'c313c70ce3f1e195a19ef5ec75d457688c8808bc'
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

**Problem:** A new player does not know the controls or that the paddle aims the ball (epic R5; owner design idea 2026-12-11: explain aiming, ends flat and outward, middle back to 45 degrees, with a picture of the three zones, in our own words).

**Approach:** The menu gets an Instructions entry that opens an `instructions` screen; any key, click or tap (or Escape) goes back to the menu. Retro menu becomes `1  Start game`, `2  Instructions`, `3  Sound on/off` (keys 2 or I open it, 3 or S toggle sound; the original menu had Instructions second). The own look shows a row of small pills under Start: `How to play` and `Sound on/off` (keys H, I or 2 open it; S or 3 toggle sound). The page, in both looks, has a title, a short text in our own words, and a picture: a large paddle split into its three zones with an arrow from each showing where the ball goes (left end: flat to the left, middle: back at 45 degrees, right end: flat to the right). Texts for touch replace the key words (as the other touch texts do).

## Boundaries & Constraints

**Always:** `instructions` is a screen in the one state machine (AD-5); new command `openInstructions` acts only on the menu; on `instructions`, `confirm` or `back` return to the menu (respecting nothing else). All texts are in `config/theme.ts` (AD-6), as line arrays: `instructionsTitle`, `instructionsKeys` (PC) and `instructionsTouch` (phone), plus the menu labels; `mount` swaps in the touch lines like the other touch texts. Menu item hit areas come from one function in `render/render.ts` shared with input (replace `soundBox`/`onSoundSwitch` by a general `menuItemAt(rules, theme, x, y)` returning `'instructions' | 'sound' | undefined`, built on `menuBoxes(rules, theme)`), so 2.6 can add About. All lines fit inside the field on the wide (272 px) and the upright (200 px) field, in both looks, and stay above the paddle. Text contrast at least 4.5:1.

**Never:** No text copied from the original game. No scrolling or multiple pages. No About entry yet (story 2.6). No change to gameplay.

**Text (own words; PC version, touch version in brackets):**
- Title: retro `INSTRUCTIONS`, own `How to play`.
- `Break every brick with the ball.`
- `Move the paddle with the arrow keys.` (`Touch where the paddle should go.`)
- `Where the ball lands on the paddle aims it:`
- (picture)
- `Ends send it out flat, the middle sends it up.`
- `Top rows score most. Three balls per game.`
- `A cleared wall is built again.`
- hint: retro `Press a key` (`Touch to go back`), own `Press a key to go back` (`Tap to go back`).

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Open by key | menu + I / 2 (retro) or H / I / 2 (own) | `screen: 'instructions'` | No error expected |
| Open by click/tap | menu + click/tap on the Instructions item | `openInstructions`, not `confirm` | No error expected |
| Back | instructions + any key, click, tap, Escape | `screen: 'menu'`; soundOn and difficulty kept | No error expected |
| Sound moved | retro menu + 3 or S | `toggleSound` | No error expected |
| Start still | menu + other key / click elsewhere | `confirm` → difficulty | No error expected |
| Fits | instructions on wide and upright field, both looks | every line and the picture inside the field, above the paddle row | No error expected |

</frozen-after-approval>

## Code Map

- `code/src/core/game.ts` -- `screen` adds `'instructions'`; `Command` adds `openInstructions`; menu: `openInstructions` → instructions (toggleSound handling stays); instructions: `confirm` or `back` (with pause 0) → menu.
- `code/src/input/keyboard.ts` -- menu: KeyI, KeyH (own and retro both fine), Digit2/Numpad2 → `openInstructions`; KeyS, Digit3/Numpad3 → `toggleSound`; Escape → `back` anywhere off the playing screen; instructions: any key → `confirm`.
- `code/src/input/touch.ts`, `code/src/app/mount.ts` -- replace the sound-switch callback by `menuItemAt`; on the menu an item tap pushes its command, elsewhere `confirm`; instructions: tap/click → `confirm`. `mount` swaps `instructionsKeys` for `instructionsTouch` and the hint on touch screens.
- `code/src/config/theme.ts` -- texts above; retro menu labels `2  Instructions`, `3  Sound on`, `3  Sound off`; own `How to play`, `Sound on`, `Sound off`.
- `code/src/render/render.ts` -- `menuBoxes`/`menuItemAt` (retro: text rows under Start, own: pills side by side under the Start button); draw the menu items; draw the instructions screen in both looks with the paddle-zone picture (zones: ends in one brick colour, middle in another; three short arrows; retro uses the CGA colours of the theme).
- `code/src/app/field.ts` -- `mayChangeField` true on `instructions` too.
- Tests: `core/game.test.ts`, `input/keyboard.test.ts`, `input/touch.test.ts` (item tap), `render/render.test.ts` (instructions screen in both looks and both fields: all text drawn within the field and above the paddle; menu items), `app/look.test.ts` (pin texts).

## Tasks & Acceptance

**Execution:**
- [x] `code/src/core/game.ts`, `code/src/app/field.ts` -- instructions screen and command -- AD-3, AD-5
- [x] `code/src/input/keyboard.ts`, `code/src/input/touch.ts`, `code/src/app/mount.ts` -- open and close by key, click, tap -- AD-3, AD-7
- [x] `code/src/config/theme.ts`, `code/src/render/render.ts` -- texts, menu items, page and picture in both looks -- AD-6, AD-7
- [x] tests listed in the Code Map -- one test per matrix row -- matrix coverage

**Acceptance Criteria:**
- Given the menu, when Instructions is chosen by key, click or tap, then a page in our own words explains the controls and the three paddle zones with a picture, in both looks and both fields, and any key, click or tap returns to the menu.

## Implementation Notes

Built by a Sonnet subagent. `instructionsLayout` (exported for tests) wraps lines to the field width and centres the block between field top and paddle row; an empty line in the text array marks the picture; zone widths and arrow slopes come from the rules. A turned phone keeps the page open. Tests stub `measureText` at 5 px per character. 102 tests, build ok. Browser: own (H) and retro (2) pages open and fit on desktop; the agent also checked Escape, tap and the mobile preset (retro wraps some lines on the upright field).

## Plan Change Log

## Review Triage Log

### 2026-12-12, quick lens: 1 low patched, 4 low rejected

- low, patch -- Escape became a dead key on READY, difficulty and game over (it used to count as any key). Escape now goes back only on the instructions page and is any key elsewhere; test updated.
- low, rejected -- the middle arrow points right only: the middle keeps the ball's direction; the text says "the middle sends it up"; one arrow keeps the picture simple.
- low, rejected -- zone colours have no contrast test: graphics, and checked on screen (brick colours on the level-1 background).
- low, rejected -- render test name promises more than it asserts; retro menu bound is loose: cosmetic test detail.
- low, rejected -- wrapping tested with a stub width: real fonts are narrower; checked on screen.

## Verification

**Commands:**
- `npm test` (in `code/`) -- expected: all tests pass
- `npm run build` (in `code/`) -- expected: success

**Manual checks (if no CLI):**
- Dev server 5180: open and close the page in both looks, desktop and mobile preset; text fits and is readable.
