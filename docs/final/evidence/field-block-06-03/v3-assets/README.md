# D058 v2 review / M01–M04 local assets (v3)

2026-12-10 · owner DSH · branch `codex/world-building-system` · baseline `5229fbf`
Script: [field-block-06-03-v3.py](../../../../scripts/blender/field-block-06-03-v3.py) ·
Scene: `field-block-06-03-v3.blend` · GLB: `studies/field-block-06-03/v2/field-block-06-03-v3.glb` ·
Material data: `material-data.json` · Baked texture: `M04-ground-print.png` ·
Renders: `v3-hero.png`, `v3-detail-m01..m04.png` · Comparison: [index.html](index.html)

The baseline `5229fbf` is kept untouched. This pass opens that .blend and works
on the four local assets plus the four known defects; it does not regenerate the
scene.

## Fixes

1. **Coordinate inverse transform** — the Blender→web inverse used for vertex
   colours was wrong (`(x, z, -y)`), inverting the strata height. Corrected to
   `web = (X, Z, -Y)` and the affected strata meshes were recoloured.
2. **Solidify bottom material** — solidify modifiers now carry
   `material_offset = 1`, `use_rim`, `material_offset_rim = 1`, so the underside
   and rim use the under material instead of the top one.
3. **Plate registration** — section curves are now bisected on the plate's own
   plane and clipped to the plate rectangle in plate space; R01 is registered to
   the new M01 block, R02 to the F02 massif.
4. **C02 ↔ F03 connection** — C02 is rebuilt from F03's actual surface samples
   along the cut line, so its top edge shares the F03 surface instead of
   floating beside it.

## Assets

| asset | construction | deliverable |
| --- | --- | --- |
| M01 | 15 real layer slabs (wavy boundaries, jagged exposed near face, solid thickness, bevel), one material per layer with procedural grain, fine section curves on the seams | `v3-detail-m01.png` (1600×1200) |
| M02 | two lifted skins whose root edge is sampled from the terrain (seam strip, free-edge curl, drape), Solidify with correct underside material, poles computed from the sheet surface so they meet the underside | `v3-detail-m02.png` (1600×1200) |
| M03 | water mesh clipped to the terrain shoreline (quads kept where the ground is below the level), shoreline rim curve, transmission/reflection water node material with a procedural ripple bump | `v3-detail-m03.png` (1600×1200) |
| M04 | real contour curves from the terrain (marching-squares in the scene), directional field strokes, printed marks, and a baked paper-print texture | `v3-detail-m04.png` (1600×1200), `M04-ground-print.png` |

## Same-camera before/after

`v3-hero.png` uses the same camera as the `5229fbf` hero
`(0.5, 5.4, 46) → (-3.5, 2.2, -58), 38 mm`; the before image is
`../v2-blender/blender-hero.png`. See [index.html](index.html).

## Actual state (honest)

This pass fixes the four defects and builds the four assets with mesh/curve/
modifier/node/bake techniques rather than height-field colour functions. Actual
state after this pass:

- M01: the 15 real layer slabs now show a thick, jagged, layered exposed face
  with seam curves; the strata are geometry, not vertex-colour bands.
- M02: both skins are rooted on the terrain with a seam strip and poles computed
  from the sheet surface; the Solidify underside material is correct.
- M03: the shoreline-clipped water now reflects the terrain, tower and block and
  reads as water; a remaining artifact is that the M04 contour curves are
  visible through it as a grid, and the water needs more depth/refraction work.
- M04: contours are generated from the actual terrain, with field strokes,
  printed marks and a baked paper-print texture (768px) for the GLB.
- Renders are JPEG for size; the full-resolution PNGs are reproducible from the
  .blend and the script.

Known remaining gaps: M01's face is still softer than the target and the layer
thickness variation is coarse; M02's skins still read as smooth surfaces without
creased folds; the mountains are still heightfield bodies; the water-under-
contour grid needs fixing (hide contours under water or reduce transparency).
Author visual acceptance is not claimed; this is the local-asset milestone.
