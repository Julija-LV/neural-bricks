---
title: 'About page with credit'
type: feature
ticket: '6'
created: '2026-12-12'
status: built
baseline_revision: '2b08cc86b56600be3be63da3907f4a01db9e0f36'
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

**Problem:** The game must credit the original author and say it is an unofficial recreation (epic R4; project rule; copyright research 2026-12-12).

**Approach:** The menu gets an About entry that opens an `about` screen, built exactly like the instructions page from story 2.5 (same layout function, same back behaviour: any key, click, tap or Escape returns to the menu). Retro menu adds `4  About` (keys 4 or A); the own look adds a third pill `About` after `How to play` and `Sound on/off` (keys A or 4). The page shows a title and a short text, no picture.

## Boundaries & Constraints

**Always:** `about` is a screen in the one state machine (AD-5); new command `openAbout` acts only on the menu; on `about`, `confirm` or `back` return to the menu; Escape on `about` is `back` (as on instructions). Texts in `config/theme.ts` (AD-6). The About item joins `menuBoxes`/`menuItemAt` (returns `'about'`), so drawing and tapping agree (AD-7). The three own pills fit side by side on the upright field (200 px wide inside); shrink pill width or gap if needed, never below about 52 px each. All lines fit inside the field on both fields and both looks, above the paddle row; text contrast at least 4.5:1. `mayChangeField` true on `about`; a turned phone keeps the page open, like instructions.

**Never:** No links, no e-mail or address of the author, no logos, no text from the original. Never the word "Breakout".

**Text:**
- Title: retro `ABOUT`, own `About`.
- Retro lines: `An unofficial recreation of BRICKS,` / `written by Vince Bly in 1984.` / (blank) / `Made from scratch: no code, graphics` / `or sound of the original are used.` / `Not made or endorsed by Vince Bly.`
- Own lines: `Neural Bricks is an unofficial recreation` / `of Bricks, written by Vince Bly in 1984.` / (blank) / `Made from scratch: no code, graphics` / `or sound of the original are used.` / `Not made or endorsed by Vince Bly.`
- Hint: same as the instructions page (PC and touch versions).
- A blank line here is a plain gap, not a picture.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Open by key | menu + A / 4 | `screen: 'about'` | No error expected |
| Open by click/tap | menu + click/tap on About | `openAbout`, not `confirm` | No error expected |
| Back | about + any key, Escape, click, tap | `screen: 'menu'`, soundOn kept | No error expected |
| Other items | menu + I/2, S/3, other key | instructions, sound, start as before | No error expected |
| Fits | about on wide and upright field, both looks; own menu pills on upright | inside the field, above the paddle; pills do not overlap | No error expected |
| Credit | about page text | names Vince Bly and 1984 and says unofficial | No error expected |

</frozen-after-approval>

## Code Map

- `code/src/core/game.ts` -- `screen` adds `'about'`; `Command` adds `openAbout`; menu handles it; `about` handled like `instructions`.
- `code/src/input/keyboard.ts` -- menu: KeyA, Digit4/Numpad4 → `openAbout`; Escape → `back` on `about` too.
- `code/src/input/touch.ts`, `code/src/app/mount.ts` -- `menuItemAt` result `'about'` → `openAbout`; tap/click on `about` → `confirm`; keep list for a turned phone includes `about`; touch hint swap as for instructions.
- `code/src/config/theme.ts` -- texts above; retro menu label `4  About`, own `About`.
- `code/src/render/render.ts` -- About item in `menuBoxes` (retro: fourth text row; own: third pill, row re-centred); draw the about page with `instructionsLayout`-style layout (generalise it to take the lines, or a sibling using the same code; no picture).
- `code/src/app/field.ts` -- `mayChangeField` on `about`.
- Tests: `core/game.test.ts`, `input/keyboard.test.ts`, `input/touch.test.ts`, `render/render.test.ts` (about page fits both fields and looks; three own pills fit the upright field without overlap; menu rows), `app/look.test.ts` (pin texts, including "Vince Bly", "1984", "unofficial"; no "Breakout").

## Tasks & Acceptance

**Execution:**
- [x] `code/src/core/game.ts`, `code/src/app/field.ts` -- about screen and command -- AD-3, AD-5
- [x] `code/src/input/keyboard.ts`, `code/src/input/touch.ts`, `code/src/app/mount.ts` -- open and close -- AD-3, AD-7
- [x] `code/src/config/theme.ts`, `code/src/render/render.ts` -- texts, menu item, page -- AD-6, AD-7
- [x] tests listed in the Code Map -- one test per matrix row -- matrix coverage

**Acceptance Criteria:**
- Given the menu, when About is chosen by key, click or tap, then a page credits Vince Bly (1984) and says this is an unofficial recreation made from scratch, in both looks and both fields, and any key, click or tap returns to the menu.

## Implementation Notes

Built by a Sonnet subagent. `instructionsLayout` and `aboutLayout` share one `pageLayout`. Own pills are now 56 px with a 4 px gap. The keyboard test that used A as "any key" now uses Q. 110 tests, build ok. Browser: own menu with three pills on the mobile preset (labels fit); About in own (A) and retro (4) on desktop; text fits.

## Plan Change Log

## Review Triage Log

### 2026-12-12, quick lens: 1 low patched, 2 low rejected

- low, patch -- own pills were ordered How to play, About, Sound; the plan and the retro menu have About last. Reordered; test pins the order.
- low, rejected -- no test for the turned-phone keep list in `mount`: DOM code, correct by reading; `mayChangeField` is tested.
- low, rejected -- the own first line wraps under the stub font in the test but not in the real font: the test checks the text is all drawn and fits; checked on screen.

## Verification

**Commands:**
- `npm test` (in `code/`) -- expected: all tests pass
- `npm run build` (in `code/`) -- expected: success

**Manual checks (if no CLI):**
- Dev server 5180: open and close About in both looks, desktop and mobile preset; menu pills fit.
