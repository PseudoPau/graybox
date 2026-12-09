# WI02 / D1 targeted stabilisation — evidence

2026-12-09 · World Integration Agent · branch `codex/world-building-system` · base `1808edf`
Check: [check-composite-space.cjs](../../../../scripts/check-composite-space.cjs) ·
Runtime: [studies/composite-space](../../../../graybox-mvp/public/final/studies/composite-space/index.html) ·
Layout: [layout.json](../../../../graybox-mvp/public/final/studies/composite-space/layout.json)

Scope: D1 only (stabilise the existing lab; no framework expansion). This is
still a TEST arrangement; ChatGPT C1 will author the real layout.

## Fixes and checks

| D1 item | fix | check result |
| --- | --- | --- |
| 1 config export | click handler now **awaits** the async config, shows errors; real UI click is exercised, the textarea JSON parsed and its hashes compared with the files | export JSON valid; `layoutSha256` matches the file; 3 objects / 3 connections; GLB hash matches |
| 2 reload lifecycle | UI/listeners bound once; one RAF owner; `loadLayout` fetches+parses+stages **before** swapping, so a failed load keeps the old scene; overlapping reloads cancelled by token; travel input cleared | 3 real UI reloads: objects still 3; movement rate before/after = **0.242 → 0.283 (ratio 1.17)**, so one movement owner; no console errors |
| 3 evidence capture | every capture explicitly selects its camera immediately before the shot and asserts mode, position, FOV and the UI selection | `01-near`/`02-mid`/`03-far` each asserted; historical D051 stills preserved in `../legacy-d051/` with a correction note |
| 4 anchors | explicit **named local anchors** per object, transformed through the full object matrix (rotation/scale); synthetic top anchor kept and marked; missing/duplicate references reported; legacy string connections resolve to the synthetic anchor and are marked `source: synthetic` | named anchors resolve; a +0.75 Y move moves `crown`/`edge-east` by exactly +0.75; missing anchor → `null`; legacy connection reported as synthetic; connection distances recomputed after the move |
| 5 resource ownership | object meshes, materials, texture maps, floor/water, connection lines and light shadow maps are tracked and disposed once; GLB textures owned by the loaded asset are freed on reload | 3 reloads: geometries **41 → 41**, textures **3 → 3** (formerly 41 → 158 / 3 → 12) |
| 6 travel | real W advance, release, **stable stop**, then S reverse **from that exact state without a setter**; full rail samples for clearance | stop held within 0.002; S reversed below the stop; rail clearance **min 2.42** over 61 AABB samples (`at t=0`), documented as an approximation, not a swept-volume proof |
| 7 hashes | full **SHA-256 over all positions + indices** per kernel object (not a sample); GLB path resolved against the layout URL, HTTP checked and the layout `sha256` validated; unsupported object types reported instead of defaulting to G01 | kernel `geometrySha256` are 64-hex; GLB hash matches; no unsupported types |
| 8 frame timing | actual elapsed frame intervals recorded separately from the clamped simulation dt; fps/p95 derived from intervals; HUD shows `—` until real frames are measured | `frameTiming {samples 60, mean 58.6 ms, p95 83.3 ms}` in the export |

```
PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright node scripts/check-composite-space.cjs
# PASS: D1 export/reload/camera/anchor/travel/clearance/hash/timing checks
```

## Evidence files

`01-near.png`, `02-mid.png`, `03-far.png`, `04-travel-stop-reverse.png` (actual
captures, each camera-asserted), `manifest.json` (hashes, movement ratio,
resource counts, rail clearance, frame timing).

## Limits

- Test layout only; no composition or art judgement.
- Rail clearance is an AABB-to-point sampling approximation, not a
  collision-free proof.
- Headless frame timing is diagnostic, not a hardware performance promise.
- C1 authored layout not loaded yet (not committed at this base); D2 waits.
