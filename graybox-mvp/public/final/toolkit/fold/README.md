# Fold Kernel · v0.1

G04 / Graybox World Building Toolkit. Dependency-free ES module (no Three.js, no
DOM, no global mutable state) that turns a parameterised 2D sheet into deformable
3D paper thin shells:

- developable folds, soft bends and edge curls with real spatial depth,
- delamination peel and rolled edge scrolls,
- torn topology (real boundary loops and rebuilt rim walls, not an alpha mask),
- closed thin shells (front + back + edge rims) with preserved sheet UVs,
- deterministic output, validated parameter domains and bounded geometry checks.

The renderer adapter, materials, host geometry and camera live in
`studies/g04-fold/`; this module only produces geometry and metadata.

```js
import {generateFold, PRESETS, DEFAULTS} from '/final/toolkit/fold/kernel.mjs';
const specimen = generateFold({preset: 'folded-image', seed: 812, quality: 'medium'});
for (const surface of specimen.surfaces) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(surface.positions, 3));
  geometry.setAttribute('normal', new THREE.BufferAttribute(surface.normals, 3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(surface.uvs, 2));
  geometry.setIndex(new THREE.BufferAttribute(surface.indices, 1));
  for (const group of surface.groups) geometry.addGroup(group.start, group.count, materialIndex(group.material));
}
```

`surface.normals` are supplied so the adapter does not need to recompute them:
the rim band keeps its own vertices, which keeps the torn paper edge crisp while
the front and back sheets shade smoothly.

## Output contract

```js
{
  version: '0.1.0',
  preset: 'peeling-square' | 'folded-image' | 'paper-interior',
  seed: 20261209,
  params: { seed, quality, width, height, thickness, foldAngle, foldWidth,
            bend, curl, peel, tearPos, tearExtent, relief },
  bounds: { min: [x,y,z], max: [x,y,z] },   // metres, +Y up, right-handed
  anchors: [{ id, kind, position, normal, meta }],
  surfaces: [{
    id, kind: 'shell',
    positions: Float32Array, normals: Float32Array, uvs: Float32Array,
    indices: Uint32Array,
    groups: [{ start, count, material }],   // material keys: see surface.materials
    materials: { front, back, rim },        // semantic keys, adapter maps them
    thickness, boundaryLoops, meta, stats
  }],
  boundaryLoops: [{ surface, closed: true, points: Float32Array }],
  stats: { vertices, triangles, triangleLimit, withinTriangleBudget,
           surfaces, boundaryLoops, boundarySegments, boundaryLength,
           thickness, tears, checks },
  meta: { /* per-preset construction details */ }
}
```

Every surface is a **closed thin shell**: front sheet, back sheet and rim strips
around *every* real boundary loop (outer boundary plus each torn hole). Rims use
their own vertex band, so `groups` are always `front`, `back`, `rim` in that
order and every index range is positive and contiguous.

Same seed + parameters produce the same buffers. Randomness is only a
deterministic integer hash/PRNG on the seed; `Math.random()` is never used.

## Thin-shell / thickness strategy

| Preset | Open or closed | Thickness |
| --- | --- | --- |
| Peeling Square | closed shell board + closed shell black skin | board `0.26 m`; ink skin clamped to `0.012–0.05 m` (`0.14 × thickness`) |
| Folded Image | closed shell printed sheet | `thickness` (default `0.055 m`) |
| Paper Interior | closed shell rolled wall + closed shell lining flap | wall `thickness` (default `0.16 m`); flap `0.048 m` |

The front and back sheets are the mid-surface offset by `±thickness/2` along the
grid normal, so thickness follows every fold, curl and tear. Rim strips connect
the two sheets along the real boundary loops. The rim has its own UVs
(`u` = arc length along the boundary, `v = 0` front → `1` back) so a paper-edge
texture with pale strata can be mapped onto the torn thickness.

## UV rule

Each vertex keeps its own sheet parameter `(i/nu, j/nv)` — its original
material coordinate. Nothing is re-projected after deformation. Consequences:

- a printed grid, text or image is carried by the geometry and bends/tears with
  it (verified by the Folded Image preset and the undeformed identity test);
- tearing only removes quads; remaining vertices keep their UVs, so the texture
  does not slide when the boundary changes;
- the same UVs are used by the front and back material of a shell, which is what
  puts a printed mark on the paper back that becomes visible on a peeled scroll.

Rim UVs are separate (`u` along the edge, `v` across the thickness). The kernel
does not generate textures.

## Deformation operators

All operators are deterministic functions of `(seed, params, sheet coordinate)`.

1. **Grid sheet** — `(nu+1) × (nv+1)` vertices, UV `[0,1]²`, per-preset material
   coordinates. Sampling is uniform in the material coordinate used for the
   print (the folded image grid is uniform in metres), so printed content is not
   pre-distorted by the sampling grid.
2. **Developable fold / soft bend** — a centreline perpendicular to the bending
   direction; the cross-section is integrated from a curvature profile
   `κ(s)`: `θ = ∫κ ds`, `X = ∫cosθ ds`, `Y = ∫sinθ ds`. The mapping is
   arc-length preserving around a narrow band (sharp crease) or across a wide
   profile (soft sag). Curvature can vary across the sheet, which gives diagonal
   creases and hanging bends rather than one uniform sine surface.
3. **Curl / scroll** — the same cross-section integrator with a large total
   turning concentrated toward a free edge, so the curl has real radius, real
   overhang and real shadow. Positive lifting keeps the scroll above the board
   plane; total turning for supported presets stays below one full turn, so the
   scroll does not self-intersect.
4. **Peel** — the freed corner region is measured from an irregular diagonal
   peel front and rolled by the same cross-section integrator; the peel lifts
   the skin away from the board rather than bending its rim, so it reads as a
   spatial event. The strip stays attached along the front, and the material
   that was on it reveals the pale board underneath with a real shadow.
5. **Delamination flap (Paper Interior)** — the inner lining is a separate closed
   sheet mapped onto the inner wall. It is attached along one wall edge and its
   free part hangs/curls into the room using the fold cross-section, reusing the
   same operator family as Peeling Square.
6. **Tear** — a mask removes quads along analytic irregular boundaries (torn
   corners, edge nicks, torn holes, torn rims). Kept quads define real directed
   boundary loops; filled rims are rebuilt from them. A pinched boundary (two
   kept regions touching at a single vertex) is repaired locally by filling one
   quad; if that is impossible the module rejects the mask instead of silently
   drawing a broken rim.
7. **Relief** — a small deterministic low-frequency displacement along the
   deformed normal, applied *after* the large deformations, for handmade paper
   unevenness. It is deliberately small (a few centimetres); it is not the shape.

## Parameter domains

| Parameter | Domain | Meaning |
| --- | --- | --- |
| `seed` | integer `0 … 4294967295` | deterministic specimen identity |
| `quality` | `low` / `medium` / `high` | grid budget (see below) |
| `width` | `2 … 26` m | nominal sheet width / shell length |
| `height` | `2 … 26` m | nominal sheet height / shell arch height |
| `thickness` | `0.01 … 0.5` m | shell thickness (preset-specific scaling) |
| `foldAngle` | `0 … 1` | sharp crease / hem strength |
| `foldWidth` | `0.05 … 0.9` | crease transition width (larger = softer) |
| `bend` | `0 … 1` | soft sag / lean / sway |
| `curl` | `0 … 1` | corner curl amount (Folded Image) |
| `peel` | `0 … 1` | peel scroll height (Peeling Square) / delaminated lining flap (Paper Interior) |
| `tearPos` | `0.15 … 0.85` | location of the dominant tear |
| `tearExtent` | `0 … 1` | tear size and raggedness |
| `relief` | `0 … 1` | post-deformation paper unevenness |

Invalid input (unknown option, unknown preset, out-of-domain value, `NaN`,
non-integer seed) throws; values are never silently clamped. Each preset lists
the parameters it actually uses in `PRESETS[preset].active`; the study page
disables the others.

Grid budgets (hard bound on cost):

| preset / quality | grid | typical triangles |
| --- | --- | --- |
| peeling-square / medium | board 88×68, skin 116×102 | ~68k |
| folded-image / medium | 94×116 | ~44k |
| paper-interior / medium | shell 124×96, flap 76×48 | ~56k |
| all presets / high | ≤ 176×146 | < 150k |

`stats.triangleLimit` is 400 000; a build above it throws.

## Presets

| Preset | Construction |
| --- | --- |
| `peeling-square` | A pale paper board (folded top hem, torn edge notch) leans on the floor. A black ink sheet on its face is torn along a diagonal front across the bottom-right corner; the freed corner lifts off the board and rolls up around that diagonal into real space, revealing the pale board and the printed paper back. The large black face stays intact. |
| `folded-image` | A large printed sheet is pinned at its top edge. A broad soft sag, a sharp diagonal crease and a rolled lower-right corner deform it; the hero print is a procedural pale watercolour landscape that bends continuously across the crease. The coordinate-grid calibration print stays available through the study's print selector as UV evidence. Torn notch and nick show the paper thickness. |
| `paper-interior` | A single printed sheet is rolled into a walkable shell: flat folded feet, a creased vault, torn entrance and far rims, a warm interior with a delaminated lining flap curling off the wall. The camera can pass continuously from outside through the entrance, along the interior and out of the far opening. |

Anchors are real geometry positions (a torn rim centre, the peel front, the
scroll, the crease centre, the pinned edge, the inner ceiling mounts). The one
anchor marked `meta.host: 'study-camera'` is a documented camera-approach point
outside the geometry, not a surface feature.

## Geometry checks

`generateFold({check: 'basic'})` reports closed-shell stats (degenerate
triangles, signed volume, boundary loops, kept/removed cells). `check: 'full'`
additionally welds vertices by position and reports:

- `boundaryEdges` — edges used by exactly one triangle (0 for every closed shell),
- `nonManifoldEdges`, `inconsistentEdges` — winding consistency,
- `selfIntersection` — a bounded, deterministic triangle-pair scan through a
  spatial hash (`candidatePairs` exposes the budget actually used). Coplanar
  contacts are not counted, and the scan is a coarse probe, **not a proof** of
  non-intersection. Rolling paper layers that come close may be reported at
  extreme parameters; see the test suite for the supported ranges.

Every preset is deterministic, finite, watertight and consistently wound in the
supported range; the test suite also checks UV bounds/normalisation, index
validity, rim group coverage, torn boundary topology, sharp-vs-soft fold
distinguishability, real peel depth, and a camera corridor clearance through the
Paper Interior (see `graybox-mvp/tests/fold.test.mjs`).

## Limitations

- No collision response, cloth solver or gravity: folds are authored curvature
  profiles, not physical simulation.
- No thick multi-layer paper stack; each surface is one closed shell. The board
  and ink skin are two separate shells (delamination is two objects, not
  split-layer contact).
- No fibre strands at the torn edge yet; the torn thickness is a smooth rim with
  a strata texture, not individual fibres.
- No exhaustive self-intersection proof; the scan is bounded and approximate.
- Camera collision is not implemented — the study page uses an authored camera
  path and the test suite verifies its clearance.
- The Paper Interior study set is a paper landscape *study backdrop*: three
  layered pale paper ridges give limited real parallax beyond the far opening,
  then a flat far backdrop plane. It is not a traversable landscape world.
- Morphology is not procedurally generated from material physics; it is
  authored operator sequencing with parameter control.

## Study page

`/final/studies/g04-fold/index.html` — presets, live parameters, grid quality,
print switching, near/far views, an interior enter/exit tour, stats, config
export and a full geometry check button. Serve with
`GRAYBOX_FINAL_PORT=4363 node scripts/preview-final.mjs`.

Evidence (screenshots, recording, manifest, failures, self-assessment):
`docs/final/evidence/g04-fold/`.
