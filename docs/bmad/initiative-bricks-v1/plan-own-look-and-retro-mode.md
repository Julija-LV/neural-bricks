---
title: 'The game has its own look by default; ?mode=retro shows the 1984 look'
type: feature
ticket: ''
created: '2026-12-12'
status: built
baseline_revision: '75437764758f9fe408ceb44a5bc2c25916236694'
route: full
route_source: auto
risk: low
review: quick
review_source: pinned
lenses_ran: [quick]
review_loop_iteration: 0
context: []
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** The copyright research (2026-12-12) found the replica's look is the protected, risky part; the rules are free. A public version needs a look of its own while the replica stays available.

**Approach:** Add a second theme, "own", drawn with its own frame, status bar, shapes and texts, and make it the default. The web page entry picks the retro theme when the URL has `mode=retro`. Rules (columns, rows, speeds, scoring, field sizes) are identical in both looks, on the wide and the upright field.

## Boundaries & Constraints

**Always:** Retro look stays pixel-identical to today. The theme is passed into `mount` (AD-8 `mount(element, options?)`); `mount` never reads the URL. Colours, texts and fonts live only in `config/theme.ts` (AD-6). `render/` draws from state alone (AD-4). Own look colours: field `#141a2e`, rails `#3d4670`, status bar `#0c1020`, bricks `#e8735a`, `#f2b544`, `#3fb8a5`, `#8c7ae6` with a light top edge, ball and paddle `#f2ede4`, muted text `#9aa3c7`, sans font.

**Never:** No change to `core/`, `config/rules.ts` or collision. No drawing that makes paddle or ball look a different size than they collide (paddle keeps its rule height, drawn with rounded ends). No new screens, sounds or menu. No publish or push.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Default | URL without `mode` | Own look | No error expected |
| Retro | `?mode=retro` (any case) | Today's replica look, unchanged | No error expected |
| Unknown | `?mode=foo` or `?mode=` | Own look | Ignored |
| Upright phone | touch, tall screen, own look | Same own look on the 224 x 360 field; status bar fits under the paddle | No error expected |
| Touch texts | touch device | Ready screen: "Tap to serve"; game over: "Tap to play again"; retro keeps "Touch to start" | No error expected |

</frozen-after-approval>

## Code Map

- `code/src/config/theme.ts` -- `Theme` interface and the one `theme` (retro). Add `look: 'retro' | 'own'`, rename export to `retroTheme`, add `ownTheme`. Own reuses fields: `border` = rail colour, `status` = bar colour, `fullMarker` = ball-left dot, `shrunkMarker` = used-ball dot, `bricks[].outline` = brick colour, `bricks[].core` = top-edge colour. Add texts `serveKey`, `serveTap` (retro: 'Press a key', 'Touch to start') shown on the ready screen; `pressKey`/`tap` stay for game over.
- `code/src/render/render.ts` -- `render()` draws retro today (status line on top, white frame via `border` rect, two-colour bricks, outlined ball). Keep that path byte-for-byte; branch on `theme.look === 'own'` into a second drawing function in the same file. Reuse `screenSize`, `messageRow`, `colourOfRow`.
- `code/src/app/mount.ts:12,27-29` -- `mount(element)` imports the theme and swaps `pressKey` for `tap` on touch. Add `options?: { theme?: Theme }`, default `ownTheme`; touch swaps `pressKey→tap` and `serveKey→serveTap`.
- `code/src/main.ts` -- web page entry; pass `{ theme: pickTheme(location.search) }`.
- New `code/src/app/look.ts` -- `pickTheme(search: string): Theme`.
- `code/src/render/render.test.ts`, `code/src/app/field.test.ts` -- tests import `theme`; update to `retroTheme`.
- Do not touch `core/`, `input/`, `config/rules.ts`, `index.html` (page background stays black around the canvas).

## Tasks & Acceptance

**Execution:**
- [ ] `code/src/config/theme.ts` -- add `look`, `serveKey`, `serveTap`; export `retroTheme` (today's values, `look: 'retro'`) and `ownTheme` -- AD-6, two looks as data
- [ ] `code/src/render/render.ts` -- own-look drawing: fill field colour; rails 3 px left of `field.left`, right of `field.right`, above `field.top`; bricks inset 1 px each side as rounded rects (radius 2.5) in `outline`, a 1 px top edge in `core`; filled round ball; paddle as rounded rect (radius = height / 2); then status bar from `paddle.y + paddle.height + 2` to the bottom, with `ballsPerGame` dots (remaining in `fullMarker`, used in `shrunkMarker`), label "balls left" in muted text, score as plain number right-aligned; message texts centred at `messageRow` -- the drawn design
- [ ] `code/src/app/look.ts` -- `pickTheme(search)` returns `retroTheme` when `mode` equals `retro` case-insensitively, else `ownTheme` -- URL rule kept out of `mount`
- [ ] `code/src/app/mount.ts`, `code/src/main.ts` -- options parameter, default own; entry passes the picked theme -- AD-8
- [ ] `code/src/app/look.test.ts`, `code/src/render/render.test.ts` -- unit-test the matrix rows Default, Retro (incl. `?MODE=Retro`), Unknown; a stub-context test that own-look render runs on both fields and draws rounded shapes, and retro render makes no rounded-rect calls -- matrix coverage

**Acceptance Criteria:**
- Given the built game opened without parameters, when it shows the ready screen, then the field is night-navy with rails, rounded bricks and a bottom status bar.
- Given `?mode=retro`, when the game runs, then it looks exactly as before this change.
- Given either look, when a game is played, then score, balls and ball path are the same as before.

## Implementation Notes

## Plan Change Log

## Review Triage Log

### 2026-12-12, quick lens (pass 1): 1 low, 1 low, 1 false

- low, patch -- `render.ts` renderOwn: on game over one ball dot stayed lit, because `core/game.ts:141-146` keeps `ballNumber` at `ballsPerGame`. Fixed: no dot is lit on `gameOver`.
- low, patch -- tests did not pin the retro texts or the touch swap. Added a test that pins all retro texts; the touch swap in `mount.ts` is one line, checked in the browser on the mobile preset ("Tap to serve" own, "Touch to start" retro), no DOM test added.
- false -- title colour `theme.paddle` and dot sizes in render: the colour still comes from the theme (AD-6 holds); dot pitch and radius are geometry, not colour, text or font.

## Design Notes

The status bar sits in the lost-ball zone under the paddle, drawn after the ball so a missed ball slides under it: 12 px high on the wide field, 10 px on the upright one. The band above the top rail stays plain field colour.

## Verification

**Commands:**
- `npm test` (in `code/`) -- expected: all tests pass, including the new ones
- `npm run build` (in `code/`) -- expected: type check and build succeed

**Manual checks (if no CLI):**
- Dev server `bricks-game` (port 5180): screenshot default and `?mode=retro` on desktop and the mobile preset; retro matches today, own matches the approved picture.
