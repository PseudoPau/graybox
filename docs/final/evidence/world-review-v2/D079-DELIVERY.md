# D079 delivery — integrated +6→+3 ensemble (first pass)

2026-12-11 · candidate `world-review-v2/world.html` · runtime revision **pending
commit** (see STATUS) · baseline c1654db · evidence `world-review-v2/evidence/d079/`.

Status: **technical gate mostly met; visual gate OPEN** — delivered for
ChatGPT/author review per D079 §2, not accepted, not propagated to other scales.

## Delivered

### §0 compatibility corrections (commit fc0f0c8)

- COLOR_0 now enables `vertexColors` (proven by the fixture), missing normals
  computed after index assignment, unsupported material maps flagged, named mesh
  resolver for the optional generators (`?tools=1`, `?bank=1` actually run, zero
  errors), multipart motion attached to the node group, guarded sheet removal,
  and W05 lookdev scoped so the protected −1…−5 band keeps the original
  ACES/exposure/sun climate.
- Fixture `fixture-w04b.glb`: fully framed checker-textured multi-primitive cube +
  vertex-colour cube + `?fixtureMove=1` multipart motion; loads through the actual
  candidate path with zero console/page errors/warnings.

### Integrated +6→+3 ensemble (reproducible builder)

Built in `scripts/blender/fix-review-v2-assets.py` on the supplied GLB and existing
hosts (no new route, no new lab, same rail/FOV):

- **G03 tower assembly**: base plates at the four A01 post feet (ground-sampled),
  platform at z≈470, corner legs, low/high X bracing, railing, and a pipe interface
  from the platform to the left mass wall with three ground supports. Material:
  painted metal (`d079_painted_metal`, metallic 0.55).
- **G02 tension skin**: a 22×9 sagging sheet between the tower top anchor line and
  the left mass wall anchor line, with edge ropes, cross fibres and clamp blocks at
  both anchor lines. Material: woven skin (`d079_woven_skin`, roughness 0.92,
  vertex-colour variation).
- **G01 layered cut**: 7 stacked mineral layers on the left mass wall face (jagged
  per-layer footprints) with a mineral vertex-colour material (`d079_mineral_cut`).
- **Water/lookdev**: flat water surfaces (`MS02_W01…`, `T_sediment`) switched to a
  dark-teal low-roughness water material + a small generated PMREM environment for
  view-dependent reflection (`d079_water_*`); wet shore darkened; W05 neutral tone
  map + exposure 1.1 + scale-aware shadows retained.
- **Dependency demo**: builder parameter `D079_ANCHOR_LIFT` raises the skin's tower
  anchor line; rebuilt at +80 → the skin and its ropes move accordingly
  (`evidence/d079/dependency-anchor80-6.png`), default restored (anchor lift 0).

## Actual runtime verification

- Zero console/page errors in all runs (default, `?glb=` variants, `?tools=1`,
  `?bank=1`, protected-band checks).
- Full regression on this candidate (`evidence/d079/regression/manifest.json`):
  19/19 states, S02 strip (6 frames), S04 strip (12 frames), matched control
  −1/−3/−5, stop/reverse 2.869 → 2.941, reader open/close, pause, full W/S trip
  **270.1 s** ending at exponent −5.983, reload resources bounded (53 geometries /
  3 textures), zero errors; recording `regression/trip.webm`.
- Frame budget: 59.9 fps reported at the tested states; triangles 382,015 at the
  +3 view, draw calls 74, textures 3 (before-d079 baseline: comparable counts,
  ~340k triangles at the same view). No intentional viewport/quality reduction.
- Same-view A/B: `baseline-{3,4,5,6}.png` (pre-ensemble GLB as unique URL, no cache)
  vs `current-{3,4,5,6}.png`.

## Visual gate — OPEN (specific deficiencies, actual evidence)

1. **G01 cut is not integrated**: the layered stack reads as a detached coloured
   slab floating at the water level rather than a cut into the left mass wall
   (`detail-cut.png`). The wall face, water level and cut plane do not share a
   boundary.
2. **G03 tower reads thin/improvised**: members are slender, the pipe's far end
   still terminates in the air, base plates are small, and joints have no weight
   (`detail-tower.png`). No convincing primary/secondary hierarchy yet.
3. **G02 skin**: the fabric surface is very pale/thin; the left anchor line is not
   visually resolved against the mass wall, and the edge ropes read as thin lines
   (`detail-skin.png`). Five material roles are not distinguishable at passage
   distance — metal/fabric/mineral/pale ground still wash together.
4. **Water**: from +4 the near `T_sediment` band still reads flat/coloured rather
   than as water; reflection only visible in the +6 basin.
5. **Lighting/regression risk**: the +6 frame shows heavy mass shadowing (large grey
   areas, right sheet darkened) — the scale-aware shadow fit may be over-darkening
   or biasing; needs a matched shadow-toggled A/B.
6. **Composition**: the ensemble still reads as construction pieces added to the
   corridor rather than one coherent field; D057/storyboard reference register
   (W16) and the single-source-change propagation proof for W17 are not delivered.

## Next fixes (one batch, agreed by review)

1. Embed the layered cut into the left mass wall (share boundary with the wall,
   non-flat plan, thickness visible; no floating slab).
2. Rebuild the tower/pipe joints: thicker members, joint blocks, pipe terminating on
   both hosts, base grouting; check clearances.
3. Resolve skin anchorage (clamps on the wall, edge ropes with sag, fabric tone) and
   verify the five material roles at +6/+4 passage distance.
4. Shadow-toggled A/B to fix over-darkening; water read at +4.
5. Reference register (≥3 implemented D057/storyboard principles with node IDs) and
   the W17 single-parameter propagation evidence (anchor-lift demo is a start).

No propagation to other scales before lead/author review (D079 stop rule).
