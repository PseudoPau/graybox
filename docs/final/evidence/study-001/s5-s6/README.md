# Study 001 / S5–S6 — Material & Motion evidence log

2026-12-09 · owner DSH · branch `codex/world-building-system` · base `1a16f12`
Parent: [D046 S5–S6 handoff](../../../docs/final/STUDY-001-S5-S6-IMPLEMENTATION.md)
Contact sheet: [index.html](index.html) · machine manifest: [manifest.json](manifest.json)

Scope: S5 (material recipes, light/depth, evidence matrix) and S6 (lab travel
rail) in the existing Visual Lab. Kernel v0.1 untouched; no world/scene change.

## S5.0 — capture correction and frozen baseline

The WP02 check selected `near`, then `far`, then captured "01-near" without
re-selecting near, so the archived near/far pair came from the same far camera.
That is corrected here, not silently overwritten: the old stills remain in
`../`, and all S5 captures are new under this folder.

Every shot now explicitly selects its camera and asserts, before capture:

- selected `cameraMode` equals the requested mode;
- actual camera position equals the fixed endpoint (`near 0,2.7,9.6`;
  `mid 0,3.5,15.6`; `far 0,4.7,25`; travel on the near→far rail);
- FOV matches (near 40 / mid 36 / far & travel 32–36);
- look target is `(0, 2.25, 0)`;
- the matching UI button is `aria-pressed=true`;
- recipe, geometry hash and the full exported config are written to
  `manifest.json` for every image.

Frozen for the material comparison:

| item | value |
| --- | --- |
| geometry | kernel v0.1, `terraced`, seed `20261209`, samples 96, rows 12 |
| geometry hash (positions + indices) | `09f4ae22c5ebcc46` |
| specimen | 13 layers · 65,520 triangles · 32,786 vertices |
| viewport | 1280 × 800, DPR 1, ACESFilmic, exposure 1.05, sRGB output |
| cameras | near / mid / far as above, target fixed |
| light L0 | hemi 1.0, key 1.6 at (-8,14,10), fill 0.35 at (10,6,-6), soft shadows |

The D042 control in the lab stays an explicitly labelled smooth-band
approximation, not the diorama, and no claim is made against real D042 from it.

## S5.1 — material recipes (one geometry)

New reusable modules, kept out of the geometry kernel:

- `graybox-mvp/public/final/toolkit/materials/recipes.mjs` — dependency-free,
  deterministic, tileable procedural maps (`RECIPES`, `generateMaps`).
- `graybox-mvp/public/final/toolkit/materials/triplanar-material.js` — THREE
  adapter: world-space triplanar color + roughness + height maps and a
  derivative bump, injected into `MeshStandardMaterial`.

Mapping is triplanar in world space, so the kernel's degenerate rim UVs are not
used and **no geometry is modified** (positions, indices and normals unchanged).
Recipes share the kernel's layer base colours; differentiation is surface, not a
palette swap.

| ID | recipe | implementation |
| --- | --- | --- |
| M00 | untextured control | `MeshStandardMaterial`, layer colour, roughness 0.88 |
| M01 | mineral / layered salt | sediment drift + crystal grain + micro sparkle; granular colour/roughness, height bump |
| M02 | paper / pulp | directional stretched-fibre noise + irregular pulp; fine roughness and height |
| M03 | clay (optional) | low-frequency compression + damp patches (lower roughness) |

Map provenance: generated locally by `recipes.mjs`, 256², 8-cell tileable
lattice, seed 20261209, colour map authored sRGB, roughness/height linear.
No external assets. Strength defaults 0.9, mapping scale 1.8 (unitless world
repeat). `material-recipes.test.mjs` checks determinism, seed sensitivity,
inter-recipe difference, value range and recorded colour spaces (5/5 pass).

## S5.2 — light and local depth

Lighting L1 (soft) vs L0 (studio): hemi 1.0→1.28, key 1.6→1.05 and moved
higher/left, fill 0.35→0.6, shadow radius 1→4. No postprocessing.

Cavity/contact is a **separate ablation** and an adapter-side signal: a top
vertex is darkened by up to 38% when the next layer sits within ~0.22 units
above it. It uses vertex colours; it is not baked AO and not a kernel change.

## S5.3 — evidence (all real captures, same geometry/baseline)

| experiment | fixed | varied | shots |
| --- | --- | --- | --- |
| E1 material identity | geometry/hash, L0, camera | M00 / M01 / M02 | `E1-*-near`, `E1-*-far` (6) |
| E2 light/depth | M01, geometry, camera | L0 / L1, then L0 + cavity | `E2-M01-L0/L1/cavity-*` (6) |
| E3 reuse | recipe M01 + light | seed 20261209 → 812 | `E3-M01-seed812-*` (2) |

Checks in one pass: 13 layers, finite coordinates, geometry hash identical for
M00/M01/M02 (`09f4ae22c5ebcc46`) and changed by the second seed; every capture
asserted as above; no console/page errors. Texture/geometry counts bounded
across repeated M01↔M02 toggles (M00 1 texture, mapped recipes 4 — three
recipe maps plus the shared shadow depth texture).

## S6 — travel rail

Single deterministic rail `near (0,2.7,9.6) → far (0,4.7,25)`, look direction
fixed at `(0,2.25,0)`, W/S move along it with 0.45/s speed, stop anywhere,
reverse exactly; orbit stays a separate inspection mode. Measured minimum
rail-to-specimen-bounds clearance **6.65 units**. Real-keyboard test: W advanced
the rail, a non-keyframe stop at t = 0.37 held, S reversed; stills captured
(`S6-travel-*`). This is lab motion only, not world flight validation.

## Commands and results

```
node --test graybox-mvp/tests/paper-geology.test.mjs          # 6/6 pass (WP01)
node --test graybox-mvp/tests/material-recipes.test.mjs      # 5/5 pass
node --test graybox-mvp/tests/final-model.test.mjs           # 11/11 pass
node scripts/check-diorama.cjs                               # PASS
SHOT_DIR=/tmp/graybox-lab-s5 \
  PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright \
  node scripts/check-paper-geology-lab.cjs                   # PASS, 19 shots
```

Environment: system Google Chrome 158.0.8127.108, headless, macOS 15.8.3,
1280×800. Headless fps/counters are diagnostic, not a performance claim.

## Limits / not claimed

- Material reading is judged from headless stills; the author has not walked the
  lab yet — no aesthetic acceptance.
- Mapped recipes are surface-only: no geometry change, no DCC/AI assets, no
  baked AO/lightmaps. Micro-normal is a derivative bump, not a sculpt.
- Kernel v0.1 remains a height-field specimen (no undercut, true overfold, torn
  fibre).
- M03 exists but is optional/unreviewed; no GLB/DCC route tested in this pass
  (Blender was not installed at WP02; see STATUS).
- No world integration, no camera-policy change, no main merge or publication.

## Next

- S7 (Dec 11): author/ChatGPT review of E1/E2/E3 — distinct identities,
  believable material/depth at two distances, reusable interface.
- Then decide deepen material, version the geometry, add DCC, or propagate.


## E4 — optional DCC smoke test (Blender → GLB)

Separate from the S5 material comparison, as D046 allows.

- Blender: **4.2.9 LTS x86_64** (the author's 5.3.1 .dmg is arm64 and cannot run
  on this Intel i9 machine; the LTS build was verified by MD5
  `e8b969d78520c9ebc5b23d8b999eef02`).
- `scripts/blender/make-paper-specimen.py` (headless `--background`): 13 sheets,
  real thickness via solid-ify 0.22, irregular front edge, matched near/far
  cameras (vertical FOV 40/32 at 1280×800) and Cycles 48 samples.
- Outputs: `paper-specimen.glb` (1.40 MB, served next to the lab) and Cycles
  reference stills `../e4/blender-near.png`, `../e4/blender-far.png`.
- Vendored official three r180 example modules: `GLTFLoader.js` and
  `utils/BufferGeometryUtils.js` from `three@0.180.0` (MIT), under
  `graybox-mvp/public/exhibition/vendor/addons/`. The lab page adds an import
  map so the bare `three` specifier resolves to the existing vendored
  `three.module.js` (one three instance).
- Lab specimen option "Blender GLB（E4）": loads 13 meshes / 25,688 triangles,
  geometry hash `blender-glb`, no console errors; stills
  `E4-blender-glb-near/far.png`.

Limits: geometry/pipeline smoke test only — no baked AO/normal/curvature maps
yet, Blender base colours are an approximation of the kernel palette, and no
quality/time comparison was measured. Not part of the S5 material comparison and
not an author acceptance.
