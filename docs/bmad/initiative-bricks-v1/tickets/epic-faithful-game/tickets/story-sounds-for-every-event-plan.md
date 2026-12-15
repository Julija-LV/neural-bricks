---
title: 'Sounds for every event'
type: feature
ticket: '4'
created: '2026-12-12'
status: built
baseline_revision: '98639266e6b4d54c5af473de6f61a964c6ab5992'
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

**Problem:** The game is silent. Every game event should play its sound, and sound can be turned off in the menu (epic R3; rules: Sound).

**Approach:** A new `audio/` module synthesises tones with Web Audio from the core's events (AD-4: it plays from events and `state.soundOn`, never feeds back). Retro plays square waves per notes/rules.md: paddle 180 Hz 25 ms; wall 500 Hz 20 ms; brick 800-1200 Hz 25 ms, higher for higher rows; lost ball a slide 300 to 80 Hz over 0.5 s; wall build rising chirps, one per `rowBuilt`. The own look has its own softer set (sine/triangle tones, a pentatonic step per brick row, a gentle falling glide for a lost ball, rising chimes per built row). Sound starts only after the first key or touch (AD-8). The menu has a sound switch: retro adds the line `2  Sound on` / `2  Sound off` (key 2 or S toggles); the own look shows a small pill `Sound on` / `Sound off` under the Start button (key S toggles; click or tap toggles). The choice carries over to the next game in the same visit.

## Boundaries & Constraints

**Always:** `soundOn` lives in `state` (AD-3 lists it); a new command `toggleSound` changes it, only on the menu. Every tone (wave, frequency or frequencies, length, volume, slide) lives in `config/theme.ts` as `sounds` (AD-6); `audio/` holds no tone numbers. The pure part (`tonesFor(events, theme)`: events to tone list) is separate from the Web Audio player so it can be unit-tested. `mount` collects the events of every step it runs and hands them to the player with the current state. The player creates or resumes its `AudioContext` on the first keydown or pointerdown inside the element, and `destroy()` closes it. A tap or click on the sound switch toggles sound and does not start the game; elsewhere on the menu it still confirms. Volume modest: retro square gain about 0.08, own about 0.15.

**Never:** No recorded sound files. No sound on `ballServed`, `paddleShrunk` or `gameOver` beyond what the rules name (gameOver follows the lost-ball slide). No music. No volume slider. No saved sound setting between visits.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected Output / Behavior | Error Handling |
|----------|--------------|---------------------------|----------------|
| Paddle / wall / brick | events in one step | one tone each per theme; brick frequency by row (retro top row highest, 1200 Hz; bottom 800 Hz) | No error expected |
| Lost ball | `ballLost` | slide 300 to 80 Hz over 0.5 s (retro) | No error expected |
| Wall build | `rowBuilt` row r | one rising chirp per row, higher for later rows | No error expected |
| Sound off | `soundOn: false` | no tones | No error expected |
| Toggle by key | menu + S (or 2 in retro) | `soundOn` flips; screen stays menu | No error expected |
| Toggle by tap/click | menu + tap on the switch | `toggleSound`, not `confirm` | No error expected |
| Next game | game over → menu | `soundOn` kept | No error expected |
| No Web Audio / blocked | no AudioContext | game runs silent | Caught, silent |

</frozen-after-approval>

## Code Map

- `code/src/core/game.ts` -- `GameState.soundOn: boolean` (true on `createGame`); `Command` adds `toggleSound`; menu branch flips `soundOn` on `toggleSound` (before confirm handling); gameOver confirm keeps `soundOn` (`{ ...createGame(...), soundOn: state.soundOn }`).
- `code/src/config/theme.ts` -- `Tone = { wave: OscillatorType; frequency: number; to?: number; seconds: number; volume: number }`; `sounds: { paddle: Tone; wall: Tone; brick: readonly Tone[] /* per row, top first */; lost: Tone; rowBuilt: readonly Tone[] /* per row */ }`; retro and own values per the Intent. Texts: retro `soundOn: '2  Sound on'`, `soundOff: '2  Sound off'`; own `'Sound on'`, `'Sound off'`. Brick tones per row are given for 4 rows; the upright field has 8 rows: map row → tone by the same share as `colourOfRow` does for colours.
- `code/src/audio/sound.ts` (new) -- `tonesFor(events, theme, rows)` pure; `createPlayer(element)` → `{ play(tones), destroy() }` using Web Audio (oscillator + gain envelope, linear ramp for `to`); unlocks on first keydown/pointerdown on the element; all failures silent.
- `code/src/app/mount.ts` -- keep the `events` from each `step`; after the step loop, if `state.soundOn`, play `tonesFor(events, theme, rows)`; destroy the player in `destroy()`.
- `code/src/input/keyboard.ts` -- on the menu, `KeyS` (and `Digit2`/`Numpad2` in either look) → `toggleSound`; other keys still confirm.
- `code/src/render/render.ts` -- `soundBox(rules, theme)` (shared with input, like `choiceBoxes`); draw the switch on the menu in both looks (retro: text line under `1  Start game`; own: small outlined pill under the Start button, rail colour outline, text colour label).
- `code/src/input/touch.ts` + `mount.ts` -- on the menu, a tap/click inside `soundBox` pushes `toggleSound` instead of `confirm`.
- Tests: `core/game.test.ts` (toggle, kept after game over), `audio/sound.test.ts` (tonesFor: each event, row mapping both fields, sound off handled by mount → test via tonesFor and a mount-free helper), `input/keyboard.test.ts` (S and 2 on menu), `input/touch.test.ts` (tap on switch), `render/render.test.ts` (switch drawn in both looks), `app/look.test.ts` (pin retro tone numbers from the rules).

## Tasks & Acceptance

**Execution:**
- [x] `code/src/core/game.ts`, `code/src/config/theme.ts` -- soundOn, toggleSound, tones and texts -- AD-3, AD-6
- [x] `code/src/audio/sound.ts`, `code/src/app/mount.ts` -- tones from events, Web Audio player, unlock and destroy -- AD-4, AD-8
- [x] `code/src/input/keyboard.ts`, `code/src/input/touch.ts`, `code/src/render/render.ts` -- the menu sound switch by key, tap, click; drawn in both looks -- AD-7
- [x] tests listed in the Code Map -- one test per matrix row -- matrix coverage

**Acceptance Criteria:**
- Given sound on, when a ball is played, then paddle, wall, brick, lost-ball and wall-build sounds play in each look; given sound switched off in the menu, then the next ball is silent.

## Implementation Notes

Built by a Sonnet subagent. Retro wall-build chirps 400 to 700 Hz and all own-look tones are the agent's choice (the rules give none). Rows map to tones like `colourOfRow`, inlined because `audio` may not import `render`. Beyond the plan: the own menu hint moved down for the sound pill; the old keyboard test using Digit2 on the menu now uses Digit1; a field switch keeps `soundOn`. 91 tests, build ok. Browser: S and a click on the switch toggle `Sound on/off` without starting; retro shows `2  Sound on`. Sound itself not heard by the agent; the owner listens.

## Plan Change Log

## Review Triage Log

### 2026-12-12, quick lens: 2 patched (1 medium), 5 low rejected

- medium, patch -- phones count a touch as a gesture at its end; unlocking only on pointerdown could leave the first visit silent, and an 'interrupted' context never retried. Unlock now also on pointerup and touchend, and resumes any non-running context.
- low, patch -- no test for the player without Web Audio. Added (silent, no throw, destroy cleans up).
- low, rejected -- fade length in `audio/` is an envelope detail, not a tone value.
- low, rejected -- retro sound row is the full field width: matches the plan; the row is clear of Start.
- low, rejected -- toggle ignores the menu pause: harmless; a toggle never starts a game.
- low, rejected -- key 2 toggles in the own look too: the plan says either look; S is the hint shown.
- low, rejected -- own volume pinned at 0.15 exactly: change the test when tuning.

## Verification

**Commands:**
- `npm test` (in `code/`) -- expected: all tests pass
- `npm run build` (in `code/`) -- expected: success

**Manual checks (if no CLI):**
- Dev server 5180: both looks, sound switch by key and click; the owner listens (sound cannot be checked by the agent).
