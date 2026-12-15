# D087 Codex handoff · T03/T04 shared field and route-scale membrane

Branch: `dsh/d087-spatial-continuity` (content baseline: D086 remote `65f11de` tree; local base `01b0166`).

## What DSH changed

- Added `studies/d085/integration/deposition.js`: one field `depositionAtPos(pos, inputs?)` with `DEPOSIT_PALETTE`; source at the black cut (`pos≈10.9`), fades toward studio (`pos≈15.55`).
- Added `studies/d085/integration/stream-membrane.js`: one continuous partial tube/sheet at route scale.
  - `streamParams(overrides)` defaults; `createStreamMembrane(T, params, opts)` returns `{group, mesh, get fibers, get roots, get params, rebuild(next)}`.
  - Runtime route placement: world z follows `-14*pos`; group origin, starts at `pos 12.65` and ends at `16.02`; visible window currently `pos 12.45–16.12`.
  - `rebuild(next)` supports parameter/input changes for review; `paperThreads` are created once in `banks.js` and are not auto-rebuilt (see below).
  - Geometry uses `inputs` (optional) from `streamParams`; `disc` and `imprint` multiply the shared field.
- `integration/inside.js` now uses `DEPOSIT_PALETTE` and `depositionAtPos(t/14)` for riverbed color; no collection state read/write.
- `integration/banks.js` clears `sections[14]/[15]` (as in D086), adds the stream sheet, and adds fibre threads from F-001…F-006 paper works to their nearest membrane point. F IDs, labels, catalogue and found checks are unchanged; threads hide when `db.found[id]`.
- `smoke.cjs` renderer stub regex now permits `$` in minified constructor names (`new $d(...)`) so the shared smoke test remains valid after import order changes. No assertion was relaxed.
- T02 unchanged: pure line default; `artRules.t02.morph` remains (default 0); `structure`/`recursive` preserved.

## Inputs / outputs / range

- **Field class**: `depositionAtPos(pos, inputs)` → 0..1.
  - `pos`: route position, 10.9..16.55 relevant.
  - optional `inputs.disc`: 0..1; optional `inputs.imprint`: -1..1; defaults 0. No global event state.
  - Current route uses defaults; static geometry is built at load. For live variation, create/rebuild the stream with those inputs using the exported functions.
- **Stream geometry**: `streamParams` (`posStart 12.65`, `posEnd 16.02`, `radiusStart .95`, `radiusBase 3.65`, `wrapStart .45`, `wrapBase 1.42`, `thetaMid -.13`, `twist .16`, `fold .25`, `fibers 30`). It occupies world z `-177.1..-224.28`, x/y roughly ±3.7 around the route axis; checked route traversal.
- **Dependencies**: `deposition.js` pure math; `stream-membrane.js` is Three.js-agnostic (takes `T`). `inside.js` uses shared palette; `banks.js` uses `berths` (F-001..F-006) and `db.found` read-only for thread visibility.
- **No collection/data contract change**: no `items`, catalogue, works/parts JSON, `db.found` writes, or reset logic changed.
- **Visibility / state**: stream group hidden outside 12.45–16.12; threads hidden when collected and outside their at±window. Forward, reverse, pause and seek are handled by existing Codex state; no timers or state in DSH.

## Coordination with your D086 branch

I read `codex/d086-continuous-world` `764c252` (based on `2580c8e`). It adds `imprint`, `discFrame`, `observeBridge`, underdrawing, and still drives old `fiberRoot`/`sections[15]`:

- DSH D086/D087 removed old T04 loops and `sections[14]/[15]`; please **do not** apply `fiberRoot.scale.y`, `fiberRoot.rotation.z`, or `sections[15].scale.x` to the new stream route — those targets are cleared/absent.
- Wire `imprint` and `discFrame` into `depositionAtPos` inputs (or rebuild `streamRoute` with `{inputs:{disc:discFrame, imprint}}`) if you want the same cross-segment inheritance without a second system. `window.__dshStream.depositionAtPos` is available; the route uses defaults in D087.
- F works are still original berths plus fibre threads; collection/HUD is unchanged. Threads are DSH visual helpers only.
- `sections[14]/[15]` clear, stream visibility, B-004 at 17.25, and paper-thread creation are DSH candidate hooks. Codex owns the actual global timing/window; adjust as needed.
- `t02.morph` is unchanged; bridge observation remains Codex-owned.

## Tests run (D087 local)

- `node integration/build.cjs`
- `node smoke.cjs`: preserved manuscript, valley finds, manual ending/reset, overlapping directions/blur, braking/reversal 12/30/60/120 Hz
- `node contracts/check.cjs 71`: 68 works / 71 parts
- 3× forward to 17.86 / reverse to 0.228 (46.53s / 44.30s); normal-speed 11.4–16.4 recording ends at 16.44 in 37.4s; only favicon 404.
- Pause/resume, reverse, seek-and-resume, visible F work collection (0/36→1/36), B-004 collection and reset verified. Local load 4.16s, 60fps at 14.5 (headless ANGLE Metal).
- Same-view before/after 11.5..16.3 at 1440×900; compare evidence under `handoff/dsh/experience/evidence/d087/`.

## Known open

- Inside 14.4–15.4 is dark / has wide blank shell surfaces; no second membrane added.
- Paper works are tethered, not yet truly embedded; moving them into the shell hid them and was reverted.
- P1 additions are DSH-only layers: `underwater.js` (rail ties/gauges/mooring at 7–8), `life.js` (six paper birds at 2.3–4.35), A-001 long bank stay, and three fibre tethers per F paper work. They add no state, no Catalogue changes, and use fixed visibility windows.
- D087 route currently uses static field defaults; your global time/imprint integration is still needed.
