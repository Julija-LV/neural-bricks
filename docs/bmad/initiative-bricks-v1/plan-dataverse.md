# Plan and result - Bricks in Power Platform (Dataverse)

2026-12-13. Owner request: use the game at work; a nickname per Entra ID user, every game stored in
new Dataverse tables, top players shown in the game; a guide and a folder to take along.

## Approach (assistant's choice, not yet confirmed by the owner)

Web resource in a model-driven app. Sign-in comes with the environment, no tooling is needed at work.
Alternative not taken: a Power Apps code app (needs Node, the pac CLI and code apps enabled).

- Code: `code/src/dataverse/`, `code/dataverse/` (page, setup page, guide); the game core is unchanged,
  `mount` got an `onEvents` hook.
- Build: `npm run dataverse` writes `output/power-platform/`.
- Local try: launch config `bricks-dataverse-mock` (simulated Web API).
- No retro look or speed panel in this build (same speeds for every score).
- Top list = best score per player; game history readable only by its owner and administrators.

## Checked

132 tests pass. Against the simulated API: nickname taken and accepted, one game saved, top list and
phone layout. The setup page ran its whole sequence against stubbed answers.

**Not checked:** anything against a real Dataverse environment.

## Transfer to work (procedures/reviewed-transfer.md)

| Field | Value |
|---|---|
| Transfer ID/date | BRICKS-PP-1, 2026-12-13 |
| Source and exact revision | `output/bricks-power-platform.zip`, sha256 `e5d4670c716fa429a367006de7bc9e91e4db00f6c3d20122ec9f26cf8d153f74` (code commit `996d9ab`, not pushed) |
| Destination/account and purpose | Owner's work Power Platform environment; team game |
| Classification after review | PUBLIC-GENERIC required |
| Reviewer and approval evidence | open (owner) |
| Files included | `README.md`, `bricks-setup.html`, `web-resources/index.html`, `web-resources/app.js` |
| Content/metadata checked | searched for owner name, e-mail, site name and local paths: none found |
| Result | Proposed |
