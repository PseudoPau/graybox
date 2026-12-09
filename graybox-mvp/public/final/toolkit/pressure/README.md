# G05 — Pressure / constrained membrane toolkit (kernel v0.1.0)

Dependency-free geometry kernel for **soft, inflated, constrained membrane forms**:
quilted air cushions, clamped membrane bags, and segmented shell capsules. It is the
counterpart to the paper/strata (G01), tension (G02), assembly (G03) and fold (G04)
material languages: full, soft, pressed, locally constrained.

Study page: `../../studies/g05-pressure/index.html` · evidence:
`docs/final/evidence/g05-pressure/` · tests: `graybox-mvp/tests/pressure.test.mjs`
and `graybox-mvp/tests/g05-pressure-browser.mjs`.

## 1. What this is — and what it is not

**It is a geometric approximation.** Inflation is expressed as a *target envelope
volume fraction*, solved by a bounded algorithm for one scalar shape amplitude.
Contact is a rigid *geometric projection* plus a bounded shoulder-smoothing pass.

**It is not** a gas simulation, a pressure vessel calculation, a finite-element
membrane solve, or an engineering safety tool. No pressure unit (Pa/bar) is used or
claimed; every length is in "study units" (roughly 1 = 1 m) and only the *ratios*
are meaningful. The reported volume is a geometric volume in study units³.

The point of the kernel is that the local form comes from **conditions**:

| condition | how it is expressed |
| --- | --- |
| inflation | geometric amplitude solved so the envelope reaches a target volume |
| fixed boundary | clamp-ring / collar-ring vertices are pinned exactly (zero drift) |
| seams | parameter-space grooves + welt ridges + real 3D stitch bars along real seams |
| lobes / panels | per-panel window functions, shallow creases between lobes |
| clamp points | local radial pleats and pinches around physical clamp positions |
| rigid contact | plane (floor), press rectangle, press disc, support rectangle |
| closed volume | manifold-edge, orientation and signed-volume checks reported in `stats` |

Local variation is therefore *not* uniform noise: seams, welts, pleats, contact
shoulders and compression folds are all functions of the seam/clamp/contact layout.

## 2. Presets

Three presets differ in topology, boundary condition and contact relation:

### A. `cushion` — Inflatable Cushion
Closed quilted pad (top sheet + bottom sheet + bowed skirt welded into one manifold
mesh). Laser-cut cell windows give 3×2 lobes; stitched seam creases run between them.
A rigid pale **ladder frame** (rails + rungs) is lashed down by four rust tie rods to
floor plates, pressing the cushion; the cushion bulges up through the ladder openings.
The floor constrains the bottom. Contact patches: frame rails/rungs + floor.

### B. `membrane` — Constrained Membrane
Closed bag pinched at a circular **pinned clamp rim** (front and back rim rings share
exact fixed positions, so inflation cannot move the clamp boundary at all). The bag
bulges 2:1 through a rust clamp ring bolted to a pale portal frame. A rigid pale
**press pad on three steel spokes** compresses the front skin, producing a flattened
contact patch with a compressed fold ring around it. Clamp pleats radiate from the
ring bolts.

### C. `capsule` — Capsule Shell
Large **ovoid shell** (spherical nose flowing into an egg body, open mouth) with a
real wall thickness: the mesh is a watertight surface whose interior is a cavity, so
it is simultaneously closed (no boundary edges), positive-volume, and visibly hollow
through the mouth. Rust **collar rings pinned at segment seams** clamp the shell; a
rust mouth ring frames the opening; six meridian grooves run along the body; the shell
rests in two **slatted saddle stands**. Contact patches: saddles.

## 3. API

```js
import {
  generatePressureMembrane, resolveParams,
  PRESETS, PRESET_INFO, PARAM_INFO, DEFAULTS, KERNEL_VERSION,
} from './kernel.mjs';

const out = generatePressureMembrane({ preset: 'cushion', inflation: 0.6, contact: 0.35 });
```

Result:

```js
{
  version, preset, seed, params,          // full resolved parameters
  bounds: { min: [x,y,z], max: [x,y,z] }, // membrane envelope only (not the host)
  anchors: [{ id, kind, position, normal, radius?, meta }],
  parts: [                                // renderable geometry
    { id, role: 'membrane'|'stitch', material, color,
      positions: Float32Array, uvs: Float32Array, ao: Float32Array,
      indices: Uint32Array }
  ],
  seams: [{ id, kind, param, points }],   // seam centrelines on the final surface
  boundaryLoops: [{ id, kind, fixed, points }],
  host: [{ id, kind:'box'|'cylinder'|'torus'|'sphere', ..., material }],
  contact: { colliders, maxPenetration, patches, gap, method, units },
  stats: {
    vertices, triangles, membraneVertices, membraneTriangles,
    closed, manifold, oriented, edges, nonFinite, degenerate,
    volume, materialVolume, cavityVolume,
    seams, stitches, boundaryLoops, maxBoundaryDrift, maxPenetration,
    contactVertices, contactPatches,
    inflation: { targetVolume, solvedVolume, residual, amplitude, iterations, placements },
    budget: { vertexLimit, triangleLimit, ok }
  }
}
```

- `bounds` covers the membrane parts only; `host` are the rigid *study proxies*
  (ladder frame, portal, press pad, collars, saddles) — not G01/G03 output.
- `ao` is a per-vertex scalar occlusion cue derived from seam grooves, contact and
  cavity depth; the study adapter expands it to vertex colours.
- `anchors` follow the shared research anchor format (`id/kind/position/normal/meta`)
  and correspond to actual clamp/contact/seam geometry.

## 4. Parameter domains

All parameters are validated; illegal input throws (`TypeError`/`RangeError`) instead
of being silently clamped. Preset-specific parameters on the wrong preset also throw.

| parameter | domain | meaning |
| --- | --- | --- |
| `preset` | `cushion` \| `membrane` \| `capsule` | shape family |
| `seed` | 0 … 4294967295 (integer) | deterministic hash seed for stitches/slack/pucker |
| `inflation` | 0 … 1 | target envelope volume fraction (geometric, not pressure) |
| `contact` | 0 … 1 | rigid constraint penetration in study units (not pressure) |
| `seamDepth` | 0 … 1 | groove / pleat / crease strength |
| `threads` | 0 \| 1 | emit real stitch-bar geometry along seams |
| `samplesU` | 24 … 96 (integer) | angular / width samples |
| `samplesV` | 16 … 64 (integer) | radial / depth samples |
| `gap` | 0.002 … 0.02 | residual clearance kept out of rigid contact |
| `solverIterations` | 3 … 9 (integer) | bracketed volume-solver iterations |
| `panelsU`, `panelsV` | 1 … 4, 1 … 3 (integer) | cushion quilt cells |
| `squareness` | 0.3 … 0.95 | cushion footprint (square ↔ round superellipse) |
| `clamps` | 4 … 16 (integer) | membrane ring bolts / clamp pleats |
| `ringRadius` | 0.6 … 1.3 | membrane clamp radius scale |
| `segments` | 2 … 6 (integer) | capsule shell segments |
| `rings` | 1 … 3 (integer) | capsule pinned collar rings |
| `mouth` | 0.45 … 0.85 | capsule mouth radius fraction |

Hard budget: ≤ 90,000 vertices and ≤ 170,000 triangles, checked before building;
the study page defaults stay around 6–10k vertices per specimen.

## 5. Geometry approximation, explicitly

- **Inflation**: the kernel solves one amplitude so the *envelope volume* equals
  `lerp(V(0), V(1), inflation)`. Pressing a rigid part removes volume locally; the
  solver re-inflates the free regions, which yields the "squeeze bulges somewhere
  else" behaviour without a physics solver. The solver is a bounded bracketed false
  position (≤ `solverIterations` + 2 evaluations) and the actual residual is reported.
- **Rigid parts placement**: a press part follows the *contact-solved* silhouette
  (one correction placement) so a frame or pad never gets swallowed by the inflated
  form; a support part is placed once from the un-contacted shape.
- **Contact**: penetration is measured, projected out, then a bounded 2‑hop
  shoulder-smoothing pass rounds the transition and re-projects. Residual penetration
  is measured again and reported (`maxPenetration`, normally 0 to 1e‑8).
- **Closure**: every mesh is audited: manifold edge use, consistent winding, signed
  volume, finite values, degenerate triangles. The capsule is closed *and* has an
  interior cavity (positive material volume, positive cavity volume).
- **What is simplified**: no self-collision, no gravity sag solve, no thickness
  variation across the skin, no anisotropy, no true seam tearing; stitch bars are
  small boxes, not thread; the ladder/portal/saddle/pad are rigid primitives. The
  pleats, gathers and compression folds are analytic functions of clamp/contact
  positions, not a relaxation solve.

## 6. Checks actually run

- `node --test graybox-mvp/tests/pressure.test.mjs` — 21 tests: determinism,
  finite/indexed/closed/oriented/positive volume, anchors & host, monotone volume
  and amplitude, fixed-boundary zero drift, zero residual penetration, contact patch
  growth, seam identity stability, seam/stitch parameter coupling, seed variation,
  preset structural distinction, invalid-input rejection, budget bounds.
- `node graybox-mvp/tests/g05-pressure-browser.mjs` — real Chrome page: camera and
  parameter assertions, preset far/near/detail stills, contact/volume checks,
  determinism in-page, stitch toggle, boundary drift, resource bounds, exported
  config, a real 12–20 s CDP-screencast video of the relaxed → inflated → constrained
  sequence, and no console/page errors.

Technical checks do not imply art acceptance; see the evidence README for the honest
self-review, including what does not yet work.
