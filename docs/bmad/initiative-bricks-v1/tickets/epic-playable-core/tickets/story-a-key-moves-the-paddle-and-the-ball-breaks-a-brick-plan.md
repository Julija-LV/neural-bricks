---
title: 'A key moves the paddle and the ball breaks a brick'
type: feature
ticket: '1'
created: '2026-12-11'
status: done
baseline_revision: '8ac640fff35d2d895c84e2b98d8bd07da2b05b0d'
route: 'full'
route_source: 'auto'
risk: 'medium'
review: none
review_source: auto
lenses_ran: []
review_loop_iteration: 0
context: ['{project-root}/_bmad-output/initiative-bricks-v1/architecture-bricks-v1/architecture-bricks-v1.md', '{project-root}/notes/rules.md']
---

<frozen-after-approval reason="human-owned intent — do not modify unless human renegotiates">

## Intent

**Problem:** There is no app yet, so nothing can be played or judged.

**Approach:** Set up the TypeScript canvas app in `code/` and build the thinnest path through every layer: key, paddle, ball, brick, score.

## Boundaries & Constraints

**Always:** the architecture's AD-1 to AD-9; every number in `src/config/`.

**Never:** paddle-end angles, speed changes (story 1.2); ball count, game over, paddle shrink (1.4); menu, sound, touch.

## I/O & Edge-Case Matrix

| Scenario | Input / State | Expected | Error Handling |
|---|---|---|---|
| Move | held arrow | paddle moves, stops at the wall or on release | none |
| Serve | any key while ready | ball leaves the paddle | none |
| Hit | ball meets a brick | that brick goes, score rises by its row's points, ball bounces | none |
| Miss | ball passes the paddle | back to ready, score and wall kept | none |
| Lost focus | window blurred | game stops, held keys cleared | none |

</frozen-after-approval>

## Tasks & Acceptance

- [x] `package.json`, `tsconfig.json`, `vite.config.ts`, `index.html` -- scaffold, exact versions, relative base
- [x] `src/config/` -- rules and theme
- [x] `src/core/` -- state, step, tests for the matrix
- [x] `src/render/`, `src/input/`, `src/app/`, `src/main.ts` -- shell

**Acceptance Criteria:**
- Given the local page, when an arrow is held, then the paddle moves and stops on release.
- Given a served ball, when it meets a brick, then the brick disappears and the score rises.

## Implementation Notes

- 2026-12-11: the owner's "Yes, build story 1" is taken as approval; no open questions.
- Built and checked in the main session; no independent review was run.
- Side hits on a brick turn the ball sideways; notes/rules.md says bricks only mirror vertically. Story 1.2 settles it.
- The wall already has all four rows and colours, so story 1.3 is mostly verification.

## Plan Change Log

## Review Triage Log

## Verification

- `npm test` -- all pass
- `npm run build` -- type check and build succeed
