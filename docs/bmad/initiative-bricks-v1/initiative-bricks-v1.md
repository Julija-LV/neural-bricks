---
type: initiative
title: "Bricks version 1 is playable in the browser on PC and phone"
sources: [notes/rules.md, notes/research.md, CLAUDE.md]
companions: [_bmad-output/initiative-bricks-v1/architecture-bricks-v1/architecture-bricks-v1.md]
after: []
risk: medium
---

# Bricks version 1 is playable in the browser on PC and phone

## Description

A from-scratch replica of the 1984 DOS game *Bricks* runs in a web browser and looks, plays and sounds
close to the original, following [notes/rules.md](../../notes/rules.md). It proves what has to be built
and how before any store release.

## Outcome

The owner plays a whole game on a PC and on a phone and recognises the original.

## Requirements

- R1 (rules: Paddle, Ball, Wall and score): One wall is playable by keyboard on PC with paddle, ball, bricks, score and 3 balls; shown by playing from serve to the last lost ball.
- R2 (rules: Screen, Menu and flow, Wall and score): Screens, menu, three difficulties, colours, game over and endless walls follow the rules; shown by a rule-by-rule walkthrough.
- R3 (rules: Sound): Every game event plays its square-wave sound, and sound can be turned off.
- R4 (rules: Paddle): The game is playable by touch on a phone.
- R5 (owner 2026-12-11): The game is packaged as an installable web app; installing on a phone is shown once it is on HTTPS hosting.
- R6 (CLAUDE.md): The game credits Vince Bly and says it is an unofficial recreation.

## Constraints

- No code, graphics or recorded sounds of the original are used.
- The game core has no UI framework, so it can later be embedded in Dynamics 365.
- Every rule number and colour sits in one config file, because the rules are assumptions.
- The name and texts never use "Breakout" (Atari trademark).

## Done when

- A full game on a PC browser follows every rule in notes/rules.md.
- A full game on a phone on the home Wi-Fi is played by touch.
- The version the owner tests is the production build served from this PC.

## Boundaries

- Out: app stores, app name, pricing and ads.
- Out: public hosting; later a subfolder of foxincontext.com.
- Out: Dynamics 365 embedding.
- Out: modern mode, saved high scores.
- Tracer path: a key press moves the paddle, the ball breaks a brick, the score changes, on the locally served page.

## References

- rules — notes/rules.md
- research — notes/research.md
- architecture — _bmad-output/initiative-bricks-v1/architecture-bricks-v1/architecture-bricks-v1.md

## Notes

- Decision: 2026-12-11 version 1 runs locally; later a subfolder of foxincontext.com. That makes it public, so settle the Vince Bly permission question first.
- Decision: 2026-12-11 version 1 is the browser game; stores and Dynamics 365 later.
