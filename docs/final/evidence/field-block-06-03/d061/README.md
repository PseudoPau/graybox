# D061 / Spatial Craft Study — C01 / S01 / W01 handoff

2026-12-10 · owner DSH · branch `codex/world-building-system` · baseline `bf98b2e`
Scripts: [d061-defect-evidence.py](d061-defect-evidence.py), [d061-fragment.py](d061-fragment.py) ·
Asset: `d061-fragment.blend` · GLB: `d061-fragment.glb` · Baked print: `D061-ground-print.png` ·
Reports: `defects/defect-report.json`, `fragment-report.json`

## Task A — geometry defects (before evidence)

Measured on the `bf98b2e` files; plan renders with shoreline / contours / water
toggled separately are in `defects/`.

| # | defect | before (measured) | fix in this pass |
| --- | --- | --- | --- |
| 1 | M03 shoreline rim topology | **1 spline, 924 points, max consecutive jump 74.7 m, 403 jumps > 1 m** (unordered boundary edges joined into one spline) | boundary edges traversed with an edge graph into **ordered continuous loops**: 1 loop, 63 points, **max jump 0.375 m, no jump > 1 m** |
| 2 | M01 modifiers before/after Join | Join merged base meshes and kept only the active layer's Solidify/Bevel, so the joined block lost the per-layer thickness | every layer's Solidify/Bevel is **applied before any use**; the fragment keeps each layer as an independent solid slab with its own thickness (0.22–0.69 m) |
| 3 | R01/R02 section clipping | R01 **90/114 points outside** the plate rectangle; R02 **9976/9976 outside** (unclipped fallback) | sections are bisected on the **evaluated mesh** and clipped to the plate rectangle in plate space; **no unclipped fallback** (the fragment keeps the section inside the plate, or reports failure) |
| 4 | C02 ↔ F03 connection | C02 object was **missing entirely** (the rebuild failed and deleted it) | the fragment's cut face is built in place on the cut block; the boilerplate C02 wall is replaced by geometry that belongs to the block, so the face is shared rather than floating |
| 5 | baked texture wiring | base colour was linked to the **procedural mix**, not the baked image → the GLB carried no texture | the fragment's print panel links the baked image to Base Color; GLB inspection shows **images: ["D061-ground-print"], textures: 1** |

## Task B — the spatial fragment

One fragment at the C01/S01/W01 handoff, not four parallel assets:

- **C01 / strata**: 10 independent layer slabs, real thickness, wavy boundaries,
  a jagged exposed face, contact seam curves between layers, a boolean section.
- **S01 / sheet**: rooted on the cut top edge, free edge over the water, local
  fold crease curves, three poles whose tops are computed from the sheet surface
  so they meet the underside, and a real gap to the water.
- **W01 / water**: terrain-clipped water surface with an ordered shoreline loop
  and a shoreline rim, transmission/reflection material.

Renders: `main-white.jpg` (clay) and `main-material.jpg` (same camera),
`detail-01.jpg` (cut face + layers), `detail-02.jpg` (sheet root/folds + poles),
`top.jpg` (orthographic plan) and `section.jpg` (boolean section viewed from the
cut side).

## Self-assessment (what improved, what did not)

Improved:
- the shoreline is now an ordered continuous loop (measured), not an unordered
  spline; the plan render shows a clean rim;
- layer thickness is real geometry (applied modifiers) and the exposed face has
  seams; the cut no longer reads as a stack of single sheets;
- the sheet has a measured root, poles that stop at the underside, and a real
  gap over the water; the material/white pair makes the relationship legible;
- the baked print is wired and exported (verified in the GLB).

Not improved / still weak:
- the main view is dominated by the sheet; the cut face and the water are read
  mainly from under the canopy, so the composition does not yet show the
  front/back layering the target has;
- the water shoreline is still visibly stepped at the grid-cell scale and needs
  a refined boundary;
- the section render shows the space below the sheet but the strata
  cross-section is not clearly legible; the section camera/composition needs
  another pass;
- the layers' colours and surface quality are still flat compared with the
  target; the fragment has not reached target visual quality.
