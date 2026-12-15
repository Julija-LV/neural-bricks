---
type: epic
title: "One wall is playable on PC"
parent: initiative-bricks-v1
covers: [R1]
after: []
refined: true
risk: high
status: done
---

# One wall is playable on PC

## Description

The first playable slice: paddle, ball, wall, score and balls, built as a framework-free core.

## Outcome

On the locally served page a player plays one wall by keyboard, with score and 3 balls.

## Requirements

- R1 (parent R1): One wall is playable by keyboard on PC with paddle, ball, bricks, score and 3 balls; shown by playing from serve to the last lost ball.

## Constraints

- No code, graphics or recorded sounds of the original are used.
- The game core has no UI framework.
- Every rule number and colour sits in one config file.

## Done when

- A game from serve to the last lost ball runs on the production build served from this PC.
- Wall, points, paddle shrink and ball count match notes/rules.md.

## Boundaries

- Menu, difficulty choice, sounds and endless walls belong to epic-faithful-game; touch to epic-phone.
- Code lives in code/ (repository bricks-game).

## References

- parent — _bmad-output/initiative-bricks-v1/initiative-bricks-v1.md, section Requirements
- rules — notes/rules.md
- architecture — _bmad-output/initiative-bricks-v1/architecture-bricks-v1/architecture-bricks-v1.md

## Notes

- Decision: 2026-12-11 tracer bullet is the first story: key moves paddle, ball breaks a brick, score changes.
- Decision: 2026-12-12 owner confirmed epic 1 done after playing it on PC and phone (ball 100 px/s). The wall rebuild after clearing is story 2.3.
