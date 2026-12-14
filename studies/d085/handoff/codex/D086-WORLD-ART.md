# D086 handoff to Codex

Branch: `dsh/d086-world-art` (from integration content baseline `2580c8e`; see DSH D086-WORLD-ART for fetch note).

## DSH owns / changed

- **T04 membrane**: new pure spatial module `studies/d085/integration/membrane.js`.
  - `stageParams(t)` continuous 0–1 across flat/roll/wrap/unfold.
  - `createMembrane(THREE, params, {fibers})` returns group; `buildMembraneGeometry`, `buildMembraneFibers` are also exported.
  - Runtime candidate replaces `sections[14]/[15]` old loop bundles and places one membrane at `14–15`; B-004 moved to studio per WIP (still collectible). Current runtime is a **candidate placement**, not a global schedule.
  - Local interface `window.__dshMembrane.get()/set(t)` for review. Codex should own the actual time/position schedule.
- **T01/A-001/T03**: inherited selected WIP `fc918c5`; see DSH D086-WORLD-ART.
- **T04 prototype**: `studies/d085/handoff/dsh/experience/prototypes/membrane/` (2D + 3D + README).
- **Audit**: `D086-AUDIT.md` on DSH side.

## Codex owns / needs to integrate

- Global timing and event windows for T02/T04; `artRules.t02.morph` plus current `sections[14]/[15].clear()` and membrane visibility are DSH candidate hooks.
- Collection state and paper works (卷纸/描图纸/蓝晒图/底片) around the membrane; DSH has not moved/changed their collectible state.
- Any change to observation/holding/braking; DSH smoke preserved existing Codex core tests.

## Tests run

- `node integration/build.cjs`
- `node smoke.cjs`: preserved manuscript, valley finds, manual ending/reset, overlapping directions/blur, braking/reversal 12/30/60/120 Hz
- `node contracts/check.cjs 71`: 68 works / 71 parts
- Full continuous forward 17.86 and reverse to <1 at 3× speed (see DSH flight evidence); only favicon 404.

## Known open

- Paper works still float beside the membrane; route near 15.4 has large blank membrane surfaces. Not final art.
- T02 `morph` is implemented as a layered parameter (default 0 / pure line); grid-level interpolation was not done.
- B-004 is the desk coil model at studio; collectible button at 17.0–17.5; D087 keeps it as the fibreworld comparison.
