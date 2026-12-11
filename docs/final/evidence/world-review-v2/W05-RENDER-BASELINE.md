# W05 — Rendering baseline (tone mapping, exposure, scale-aware shadows)

2026-12-11 · candidate `world-review-v2/world.html` · adapter `adapter.js` ·
evidence `world-review-v2/evidence/w05/` (before/after same views).

## Changes

- **Tone mapping baseline**: switched from the passage's ACES default to
  `NeutralToneMapping` (with the corrected linear colour pipeline from W04 the
  ACES look washed the palette out; Neutral keeps material saturation). Default
  exposure **1.1**; both overridable for trials via `?tm=aces|agx|neutral|linear`
  and `?exposure=`.
- **Scale-aware shadow coverage**: the fixed ±8-unit shadow frustum (only useful
  near the origin) is replaced by a per-frame fit around the camera's forward
  focus: `R = clamp(camera.far * 0.10, 12, 5000)`, sun target follows the focus,
  sun position offset along the fixed sun direction, orthographic frustum and
  bias updated, `shadowMap.needsUpdate` set each frame. This makes cast shadows
  exist at +9…−9 instead of only near the origin.
- Imported GLB meshes already get `castShadow/receiveShadow` from W04.

## Measurements

- 59.9 fps in all tested variants (+6/+4/+3/+2) with the new shadow pass; zero
  console/page errors. The shadow pass runs every frame at the fitted resolution
  1024² (passage default).
- Visual A/B: `before-aces-shadow-*.png` vs `neutral-shadow-*.png` at +6 and +2;
  the +6 frame now carries mass shadows and clearly separated material colours
  (pink sheet, strata bands, green lattice tower, water pool).

## Limits / next

- Shadow map remains a single 1024² directional map; at +9 it is large and soft.
  A baked-contact/AO solution for distant static cases is still open if quality
  there matters.
- Water reflection/caustics not yet added (no planar reflection pass); this is the
  next W05 item when the water surface becomes a focus of the +6→+3 slice.
- Tone/exposure choice is a reversible engineering baseline pending art review.
