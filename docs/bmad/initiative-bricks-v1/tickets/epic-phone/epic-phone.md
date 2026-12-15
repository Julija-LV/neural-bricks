---
type: epic
title: "It plays well on a phone"
parent: initiative-bricks-v1
covers: [R4, R5]
after: [epic-playable-core]
refined: true
risk: medium
---

# It plays well on a phone

## Description

Adds touch play and installability.

## Outcome

A player plays by touch on a phone on the home Wi-Fi.

## Boundaries

- Public hosting and app stores are out.

## References

- parent — _bmad-output/initiative-bricks-v1/initiative-bricks-v1.md, section Requirements
- rules — notes/rules.md
- architecture — _bmad-output/initiative-bricks-v1/architecture-bricks-v1/architecture-bricks-v1.md

## Requirements

- R4 (parent R4): The game is playable by touch on a phone.
- R5 (parent R5): The game is packaged as an installable web app; installing on a phone is shown once it is on HTTPS hosting.

## Done when

- A whole game is played by touch on the owner's phone.
- The production build has a valid manifest and runs offline on localhost.

## Notes

- Decision: 2026-12-11 the owner asked for the phone version before epic 2 and before judging the feel of epic 1.
