---
title: '?mode=config sets the speed of each difficulty without a rebuild'
type: feature
ticket: ''
created: '2026-12-12'
status: built
baseline_revision: '7f3b2bada44bec529f8b0fdc55e89564327cb1c7'
route: oneshot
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

**Problem:** Owner, 2026-12-12: the speed of each level should be changeable without rebuilding, through a `?mode=config` page parameter.

**Approach:** `?mode=config` shows a small settings panel over the game (own look): ball speed in px/s for Easy, Normal and Fast, on the PC field and on the upright phone field. Save stores the six values in this browser (localStorage) and restarts the game with them; Reset returns to the built-in values. Stored speeds apply in every mode on that device, so the owner can tune in config mode and then play normally. Values outside 20-480 px/s (480 = the 4 px/step limit) are refused. The game stays playable under the panel to try a speed.

</frozen-after-approval>

## Implementation Notes

`app/speeds.ts` (read, check, apply speeds; `isConfigMode`), `app/speedPanel.ts` (DOM panel, foldable so it does not hide the game on a small screen), `main.ts` (reads stored speeds, passes `fields` to `mount`, shows the panel in config mode, Save/Reset store and reload), `field.ts` `pickRules` takes the fields, `mount.ts` `options.fields`. Browser: Save stored 60 for Easy PC and kept it after reload; Reset removed the stored value and showed 100 again; no console errors. The game pauses while the panel has focus (existing blur pause); a click on the game continues it.

## Review Triage Log

### 2026-12-12, quick lens: 4 low patched, 3 low rejected

- low, patch -- the panel's `stopPropagation` handlers were dead code (game listeners sit on `#game`, not the document). Removed.
- low, patch -- panel accepts whole numbers only, storage accepted decimals. Validator now requires whole numbers; test added.
- low, patch -- two stacked JSDoc blocks above `mount`. Merged.
- low, patch -- Reset relied on object identity to remove the stored value. Now compares values.
- low, rejected -- the game pauses while a panel field has focus: the existing blur pause, by design; a click on the game resumes, and Save reloads anyway.
- low, rejected -- `pickRules` default duplicates `fieldsWith()`: importing it into `field.ts` would tie the field module to the speed store for no gain.
- low, rejected -- no DOM test for the panel and `main.ts`: checked in the browser (Save, reload, Reset).

## Verification

**Commands:**
- `npm test` (in `code/`) -- expected: all tests pass
- `npm run build` (in `code/`) -- expected: success

**Manual checks (if no CLI):**
- `?mode=config`: change a speed, Save, choose that level, ball runs at the new speed; plain URL keeps it; Reset restores 100/132/165.
