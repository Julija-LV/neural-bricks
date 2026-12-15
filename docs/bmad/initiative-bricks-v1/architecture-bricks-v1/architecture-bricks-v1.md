---
name: 'Bricks version 1'
type: architecture-spine
purpose: build-substrate
altitude: initiative
paradigm: 'functional core, imperative shell'
scope: 'The browser game of initiative-bricks-v1; shaped so a website subfolder, an app wrapper and Dynamics 365 can host the same build'
status: final
created: '2026-12-11'
updated: '2026-12-11'
binds: [R1, R2, R3, R4, R5, R6]
sources: [_bmad-output/initiative-bricks-v1/initiative-bricks-v1.md, notes/rules.md, notes/research.md]
---

# Architecture Spine — Bricks version 1

## Design Paradigm

Functional core, imperative shell. `core/` holds all game rules as pure functions on plain data. The
shell (`render/`, `audio/`, `input/`, `app/`) does everything that touches a browser.

## Invariants & Rules

```mermaid
graph TD
  page[web page entry] --> app[app: mount and loop]
  app --> core
  app --> render
  app --> audio
  app --> input
  app --> config[config: rules and theme]
  render -->|types only| core
  audio -->|types only| core
  input -->|types only| core
  core -->|types only| config
  render -->|types only| config
  audio -->|types only| config
```

### AD-1 — The core is pure

- **Binds:** R1, R2
- **Prevents:** rules leaking into drawing or input code, where tests and other hosts cannot reach them
- **Rule:** `core/` uses no DOM, clock, `Math.random` or network; randomness comes from a seed in the state. Imports follow the diagram only. Core tests run in plain Node.

### AD-2 — Fixed time step

- **Binds:** R1, R2
- **Prevents:** ball speed depending on screen refresh rate; the ball passing through bricks
- **Rule:** the core advances only in steps of 1/120 s. `app` accumulates real time, runs at most 12 steps per frame and drops the rest. Config speeds are in pixels per second. No speed may move the ball more than 4 pixels per step.

### AD-3 — One state, one way to change it

- **Binds:** R1, R2, R4
- **Prevents:** two owners of score, balls or the current screen
- **Rule:** `step(state, input, rules) -> { state, events }` is the only change to game state, and `createGame(rules, seed)` the only start. `input` is `{ axis: -1 | 0 | 1, commands: Command[] }`, with `Command` = `confirm`, `back`, `choose1` to `choose4`. `input/` turns keys and touch into these; nothing else names a key. Any key counts as `confirm` while `ready`. `app` hands each command to exactly one step and gives `input/` the current state, so touch zones can differ per screen; those zones are in `config/theme.ts`. Score, balls, level, difficulty, sound on/off and the current screen all live in `state`.

### AD-4 — Events flow one way

- **Binds:** R2, R3
- **Prevents:** sound or drawing code deciding what happened in the game
- **Rule:** the core defines the event list and emits each event once, in the step it happens. `audio/` plays from events and `state.soundOn`; `render/` draws from `state` alone. Neither feeds back. The core never waits for a sound: timed pauses are durations in `rules`.

### AD-5 — Screens are one state machine in the core

- **Binds:** R2, R6
- **Prevents:** screen flow split between stories
- **Rule:** `state.screen` is one of `menu`, `instructions`, `about`, `difficulty`, `building`, `ready`, `playing`, `gameOver`. Every screen is drawn on the canvas. A story adds a screen by extending this list.

### AD-6 — Rules and theme are data

- **Binds:** R1, R2, R3
- **Prevents:** rule numbers scattered in code while they are still assumptions
- **Rule:** `config/rules.ts` holds every gameplay number, with one profile per difficulty; `config/theme.ts` every colour, sound and text. Both are read-only and passed in. No such value is written anywhere else. The modern mode will be another pair.

### AD-7 — One coordinate system

- **Binds:** R1, R2, R4
- **Prevents:** collision and drawing disagreeing about position
- **Rule:** all positions are in a 320 x 200 pixel space, origin top left; 8 x 8 pixels make one character. Ball and paddle positions are their top left corner. Brick row 0 is the top row, column 0 the leftmost; `state.bricks[row][column]` is true while the brick stands. `render/` alone scales, by whole numbers where the screen allows, and converts touch points back for `input/`.

### AD-8 — One mount contract

- **Binds:** R4, R5
- **Prevents:** a different build for each host
- **Rule:** `app/` exports `mount(element, options?) -> { destroy() }`. It creates its own canvas, listens for keys only on its focusable element, sets no globals, and `destroy()` removes everything. It clears held input and stops stepping while hidden or unfocused. Sound starts only after the first key or touch.

### AD-9 — The build runs from any folder

- **Binds:** R5
- **Prevents:** breakage in a website subfolder or Dynamics 365
- **Rule:** asset paths are relative, and the game makes no network request at run time. The web page entry, never `mount`, registers the service worker, scoped to its own folder.

## Consistency Conventions

| Concern | Convention |
| --- | --- |
| Naming | Files `kebab-case.ts`; types `PascalCase`; events past tense, such as `brickBroken` |
| Units | Pixels, seconds, pixels per second, hertz |
| Errors | The core throws on invalid config at `createGame`; it has no other error path |
| Tests | Each rule in notes/rules.md that the core implements has a Vitest test beside its file |
| Originality | Glyphs and sounds are made here; none is extracted from the original or an IBM font file |

## Stack

| Name | Version |
| --- | --- |
| Node.js (build only) | 26.13.1 |
| TypeScript | 7.0.2 |
| Vite | 8.4.2 |
| Vitest | 5.1.2 |
| vite-plugin-pwa (epic-phone only) | 2.0.0 |

## Structural Seed

```text
code/                 # repository bricks-game
  index.html          # web page entry
  src/
    main.ts           # calls mount, registers the service worker
    app/  core/  render/  audio/  input/  config/
```

Environments in version 1: `vite dev` for building, and `vite preview --host` to serve the production
build to this PC and to a phone on the home Wi-Fi. No server, account or stored data.

## Capability → Architecture Map

| Capability | Lives in | Governed by |
| --- | --- | --- |
| R1 playable wall | core, input, render | AD-1, AD-2, AD-3, AD-6, AD-7 |
| R2 faithful game | core, render, config | AD-4, AD-5, AD-6 |
| R3 sounds | audio, config | AD-4, AD-6 |
| R4 touch | input | AD-3, AD-7, AD-8 |
| R5 installable | web page entry | AD-8, AD-9 |
| R6 credit | core (about screen), config | AD-5, AD-6 |

## Deferred

- **Field width:** assumed 34 characters, centred, to fit 17 bricks per row; a full-width field would hold 19. A `rules` value; settle against the original.
- **Pixel shape:** assumed square; a 1984 monitor showed pixels taller. A `theme` value; the owner judges it in epic-faithful-game.
- **Caps Lock and Ins keys:** arrows are primary, because Caps Lock behaves differently between browsers. Checked in epic-faithful-game.
- **foxincontext.com subfolder:** the site runs on Grav; how it serves a static folder is checked before going public.
- **App wrapper and Dynamics 365 packaging:** AD-8 and AD-9 keep both open; chosen in their own initiatives.
- **Saved high scores:** out of version 1; will need a storage option passed to `mount`.
