---
type: epic
title: "It looks, sounds and flows like the original"
parent: initiative-bricks-v1
covers: [R2, R3, R6]
after: [epic-playable-core]
refined: true
risk: medium
sources: [_bmad-output/initiative-bricks-v1/initiative-bricks-v1.md, notes/rules.md, notes/improvement-ideas.md]
---

# It looks, sounds and flows like the original

## Description

Turns the playable core into the whole game: menu, difficulties, endless walls, sounds, help and credit, in both looks.

## Outcome

The owner plays from the menu through three difficulties and several walls to game over and back, with sound, in the own look and in `?mode=retro`, and recognises the original in retro.

## Requirements

- R1 (parent R2): Menu, three difficulties, game over with final score and return to the menu follow the rules; shown by a walkthrough of each screen.
- R2 (parent R2): A cleared wall rebuilds row by row, endlessly, with score and balls carried over and the background changing per level; shown by clearing two walls.
- R3 (parent R3): Every game event plays its sound, and sound can be turned off in the menu; shown by playing one ball with sound on, then off.
- R4 (parent R6): An About page credits Vince Bly and says the game is an unofficial recreation; shown on screen.
- R5 (rules: Menu and flow; owner 2026-12-11): An Instructions page explains aiming with the paddle in the game's own words.
- R6 (improvement-ideas 3, owner 2026-12-12): A lost focus shows a pause screen, and play resumes after a short countdown.
- R7 (improvement-ideas 5, owner 2026-12-12): A lost ball is shown clearly (flash and ball count; vibration on phones).
- R8 (rules: Paddle; architecture Deferred): The original Ins and Caps Lock keys work, and the owner has judged the pixel shape.

## Constraints

- Every screen, text and sound exists in both looks: retro follows notes/rules.md; the own look has its own style, sounds and texts (copyright research 2026-12-12).
- Difficulty speeds: Player 100, Expert 132, Master 165 px/s (owner approval 2026-12-12); points are the same on all levels.
- No code, graphics or recorded sounds of the original; sounds are synthesised.

## Done when

- A rule-by-rule walkthrough of notes/rules.md Menu and flow, Wall and score and Sound passes in retro.
- The same walkthrough passes in the own look with its own screens and sounds.
- Both are shown on the PC and on a phone, on the production build.

## Boundaries

- Core play belongs to epic-playable-core; touch to epic-phone.
- Out: aim first then serve, finger offset, saved or separate best scores, varied serve direction (owner 2026-12-12; ideas 2, 4, 7, 8).

## References

- parent — _bmad-output/initiative-bricks-v1/initiative-bricks-v1.md, section Requirements
- rules — notes/rules.md
- ideas — notes/improvement-ideas.md
- architecture — _bmad-output/initiative-bricks-v1/architecture-bricks-v1/architecture-bricks-v1.md

## Notes

- Assumption: current design idea (owner, 2026-12-11): the Instructions page explains aiming with the paddle (ends deflect flat and outward, middle returns to 45 degrees), in our own words, perhaps with a picture of the three zones. No running text at the start.
- Decision: 2026-12-12 owner approved the split into 10 stories; tracer bullet is story 1 (menu starts a game, game over returns), then difficulties as the least certain part.
- Decision: 2026-12-12 refactor sweep closes the epic; no closing end-to-end suite (no test plan in the sources).
- Assumption: current design idea (owner, 2026-12-12): the own look's title is "Neural Bricks"; not a final app name, trademark not checked.
- Decision (owner, 2026-12-12): PC ball speeds are 100 / 135 / 170 px/s (Easy / Normal / Fast), tuned in ?mode=config; phone speeds stay 140 / 185 / 231 for now.
