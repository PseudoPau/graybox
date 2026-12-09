# Composite Space Lab — P0 evidence

2026-12-09 · World Integration Agent · branch `codex/world-building-system` · base `cdda46b`
Entry: [composite-space/index.html](../../../graybox-mvp/public/final/studies/composite-space/index.html) ·
Layout: [layout.json](../../../graybox-mvp/public/final/studies/composite-space/layout.json) ·
Check: [check-composite-space.cjs](../../../scripts/check-composite-space.cjs)

## What exists

A config-driven assembly lab, reusing only existing capabilities (vendored Three
r180, vendored official GLTFLoader, the G01 paper-geology kernel). It is **not**
an editor and not a second engine.

- `layout.json` defines background, fog, light rig, water, floor, objects
  (type / preset / seed / position / rotation / scale), anchor-to-anchor
  connections, fixed cameras and the travel rail.
- Object types: `paper-geology` (G01 kernel) and `glb` (asset + SHA-256).
- One shared light/fog/water/background for every object.
- Fixed cameras `near` / `mid` / `far` and one travel rail; W/S move along it,
  stop anywhere, reverse exactly.
- Reproducible export: layout SHA-256, kernel geometry hashes, GLB asset hash,
  per-object meta, runtime stats.

The current layout is an explicitly labelled **TEST arrangement**, not the final
composition — ChatGPT WB04 will author that.

## Verified

```
PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright node scripts/check-composite-space.cjs
# PASS: assembly, bound hashes, connections, cameras, travel forward/stop/reverse, no console errors
```

| item | value |
| --- | --- |
| objects | 3 — `geo-a` G01 terraced/20261209, `geo-b` G01 fractured/812, `glb-a` Blender specimen |
| kernel geometry hashes | `0f5865ce`, `9cb1b373` |
| GLB asset SHA-256 | `0335ba9f7633ed49f47205a717688c2feecf3ee5eb3ebcb3b4e918c6fd705f53` (1,892,340 bytes) |
| layout SHA-256 | `6385df56b4caec8bd9932f6bdf4b1ef833313e852aed282c5c0e08980ba38e12` |
| runtime | 41 meshes · 43 geometries · 3 textures · 43 calls · 156,732 triangles · 41 fps (headless) |
| connections | 2 configured anchor-to-anchor lines (`geo-a↔glb-a`, `glb-a↔geo-b`) |
| travel | real W advanced `t`, non-keyframe stop at `t=0.42`, real S reversed |

## Stills

`01-near.png`, `02-mid.png`, `03-far.png`, `04-travel-forward.png`,
`05-travel-stop042.png`, `06-travel-reverse.png`; per-shot camera/stats in
`manifest.json`.

## Limits / not claimed

- The layout is a pipeline test, not an authored composition; no spatial
  judgement is claimed.
- Objects use base-colour kernel materials; ChatGPT's WB03 material v0.2 is not
  integrated yet and v0.1 is untouched.
- G02–G05 generators are not present and must not be re-implemented here.
- Headless fps is diagnostic, not a performance claim. No world integration,
  main merge or publication.


## D1 correction and WI02 (2026-12-09)

The D051 captures above are preserved in `legacy-d051/` with a correction note:
the near still there was taken from the far camera because the check did not
re-select near before capturing. Corrected, camera-asserted captures and the D1
stabilisation evidence are in [`wi02/`](wi02/README.md): awaited config export
through the real UI click, single-owner reload lifecycle, named anchors resolved
through the full object matrix, bounded resources across reloads (41/3
geometries/textures unchanged), continuous W/S stop/reverse with 2.42-unit rail
clearance, full geometry SHA-256, and frame-interval timing.
