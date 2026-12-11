# D079 §0 — compatibility corrections (bounded)

Candidate `world-review-v2/world.html` · adapter `adapter.js` · baseline c1654db ·
evidence `world-review-v2/evidence/d079/`.

## Fixes

- **Vertex colours**: the COLOR_0 attribute is now passed to the material
  (`makeMaterial(..., color)`) and `vertexColors` is enabled when COLOR_0 exists —
  proven in the fixture (rainbow vertex-coloured cube).
- **Missing normals** computed after index assignment; non-indexed primitives and
  non-triangle modes are recorded in the explicit unsupported list.
- **Extra material maps** (normal/roughness/AO) are flagged in the unsupported
  warning list instead of silently ignored (not required by the current assets).
- **Named mesh resolver**: `findMesh(group,name)` returns the first mesh whose
  name matches the node or `<node>_p*`; adopted by the shoreline/strata/bank
  generators. `?tools=1` now actually builds the strata + shoreline detail groups
  (strata 1,078 blocks / 72k tris; shore detail 679 pebbles) and `?bank=1` builds
  the runtime bank (4,638 faces) with zero errors — no silent no-op.
- **Multipart motion**: animations now attach to the node group; every primitive's
  base positions are stored and deformed together (cloth) or the group is rotated
  with the pivot (gate) — moving multipart nodes stay rigid/together.
- **Sheet-removal guard**: author-approved removals now skip and report
  `verified:false` instead of removing an object that fails the identity check.
- **Protected-band look**: the W05 tone map/exposure/sun fit is now scoped to the
  new bands; in the protected band (scale −5…−1) the adapter restores the original
  ACES tone map, exposure 1.18 and the original sun/shadow-camera setup, so the
  original climate is preserved (comparison frames captured at −1/−3/−5).

## Fixture (fully framed, actual candidate path)

`fixture-w04b.glb`: checker-textured multi-primitive cube (2 primitives, 2
materials, base-colour map, node TRS) + vertex-colour cube (COLOR_0) + a
`?fixtureMove=1` runtime rotation proving the multipart node moves together.
Loaded through `world.html?ui=0&glb=fixture-w04b.glb&fixtureMove=1`: two
primitives `fixture_tex_cube_p0/_p1`, `fixture_vcol_cube` with `vertexColors`,
**zero console/page errors/warnings**. Evidence: `fixture-vcol-textured-framed.png`.

## Remaining in §0

- Roughness/normal/AO maps are flagged but not consumed (no current asset needs
  them; deferred until a slice material requires them).
- W04 is not claimed as complete glTF support; the loader is a tested limited
  extension.
