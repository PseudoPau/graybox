# D066 / Graybox World Refactoring — from research to actual world production

2026-12-10 · author → DSH · branch `codex/world-building-system` · baseline `a105977`

Direct development on the runnable Graybox Alpha candidate (D064/D065). Reports,
plans, isolated demos, test pages and new asset experiments are not acceptable
as this round's result; the running world must change.

## Required fixes

- **V01** near 10¹: square columns directly blocking the viewport. Reproduce in
  the actual browser across +0.5…+1.5, not only integer states; check the camera
  behaviour difference between the HUD world and Alpha; inspect `passage.js`,
  `C.bearings`, `world-scene.js`, camera trajectory vs actual constructions;
  identify the occluders by object ID, geometry, position and projection. Delete
  unnecessary objects or redesign position/form/attachment. No masking by
  transparency, visibility toggling, camera detours or screenshot angles.
  Acceptance: continuous forward and reverse no longer has meaningless columns
  suddenly occupying the viewport and blocking the main object.
- **V02** near 10³: many repeated column-slab constructions. Replace the
  districts' repeated level loops (`world-scene.js` ~171–175 and dependent
  `districtPoint`/`bearingRelay`/lines). Not fixable by seed/rotation/size/count/
  colour changes. Different constructions need independent reasons, forms and
  spatial roles; objects without a clear role may be deleted.
  Acceptance: +2…+4 no longer shows many isomorphic column-slab groups; main
  forms with different construction logic and spatial relations are visible.

## From research to world assets

Finnegan, Lebbeus Woods, Perry Kulper, Malevich, Paper Geology, D057–D063,
Composite Space Lab and the Blender/GLB pipeline must appear as concrete spaces,
objects, constructions or representational relations — not copied forms, not all
experiments forced in. Reuse existing research; do not start equivalent studies.

## First-round spatial refactoring scope (+6…0)

- +6…+4 landforms/organization: break the single continuous surface's dominance;
  independent landform/sheet/cut/material-field constructions with height,
  silhouette, density, occlusion and reveal layers.
- +4…+2 construction/space: replace the repeated column-slab logic; use cuts and
  strata, local peeling/draping, slits and open space, real sheet-to-solid
  connections, water/landform interfaces, and sections/projections derived from
  actual constructions — selectively, not mechanically.
- +2…0 approaching the black square: clear view blockers, reorganize the space
  and the square's relation; the square becomes a clear, independent, materially
  present object. Not a doorway or portal.

## Principles and process

World exists without the camera; different scales show different organizations;
major forms differ (asymmetry, local anomalies, blank space, independence); no
single global math function; no random noise/cracks/scatter as a substitute for
design; keep Graybox abstraction/graphic/artistic expression; adjacent scales
share real objects/materials/constructions/representations; keep continuous
forward/stop/reverse without scene cuts or whole-scene crossfades.

Steps: clean the old world with an Alpha-specific modification mechanism (D032
untouched), reproduce and record V01/V02, delete/refactor; reorganize the actual
world (no new standalone study to avoid integration; low-poly tests allowed but
selected results must enter the Alpha route; at least one clearly
reference-grounded refactor continuously observable); then materials/light after
geometry; then full +9…−9 acceptance and autonomous fixes.

## Deliverables

A runnable updated Alpha; V01/V02 before/after same-state same-view actual
screenshots; +6…0 actual captures; +6…0 continuous forward/back screen recording;
full +9…−9 regression; a concise Reference-to-World record; a maintained visual/
experience defect list (user-reported defects may only be closed with actual run
evidence). Push code/assets/evidence, update STATUS/DECISIONS. No main merge, no
deploy, no new generic framework. D054/D056 holds remain. Author decision
requests only for core worldview, irreversible changes or conflicting author
intent.
