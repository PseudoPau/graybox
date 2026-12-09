# G03 — Assembly / construction graph generator

`toolkit/assembly` is Graybox's main source of artificial construction: lattice
towers, pipe runs, cantilevered platforms and the hardware that actually joins
them. It is a **graph-driven** generator, not a model scatterer: nodes are
connection points, edges carry span, joints are real connection types, and
attachments are fabricated sub-assemblies. Every bolt, gusset, flange and clamp
is derived from the connection it belongs to.

- Kernel: `kernel.mjs` — dependency-free ES module (no Three.js, no DOM, no
  global mutable state). Version `0.1.0`.
- Study page: `../../studies/g03-assembly/` (Three.js adapter, HUD, cameras,
  anchor debug layer, recording API).
- Tests: `graybox-mvp/tests/assembly.test.mjs` (kernel) and
  `graybox-mvp/tests/g03-assembly-browser.mjs` (real Chrome evidence run).
- Evidence: `docs/final/evidence/g03-assembly/`.

**This is a study construction generator.** No structural analysis is
performed. Members, joints and anchors are visual/attachment constructions, not
engineering capacities. Host blocks in the pipe preset and the site context in
the study page are simplified proxies, not G01 strata output.

## Status: implemented / technically tested / not artistically accepted

## Quick start

```bash
# study page (own worktree/port used by this thread)
GRAYBOX_FINAL_PORT=4362 node scripts/preview-final.mjs
# http://127.0.0.1:4362/final/studies/g03-assembly/index.html
# optional URL state: ?preset=lattice-tower&camera=near&anchors=1&ui=0

# kernel checks
node --test graybox-mvp/tests/assembly.test.mjs

# browser screenshots + 15 s parameter video + manifest
PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
  node graybox-mvp/tests/g03-assembly-browser.mjs
```

```js
import { generateAssembly, exportAnchors, validateAssembly } from './kernel.mjs';

const result = generateAssembly({ preset: 'lattice-tower', seed: 451, levels: 4 });
console.log(result.stats);              // nodes/edges/joints/parts/triangles/batching...
console.log(exportAnchors(result));     // standard G02-consumable anchor list
console.log(validateAssembly(result));  // { ok, errors }

// same seed + same params => byte-identical JSON output
```

## Model: Node / Edge / Joint / Attachment

```
nodes       connection points, supports, or external construction interfaces
edges       members: legs, columns, beams, struts, braces, rods, rails, pipe
joints      actual connection hardware at a node (see table below)
attachments fabricated sub-assemblies: decks, railings, ladders, brackets,
            sample cradles, valves, hoists, conduits, pads, host blocks
parts       realized render primitives, each with a `source` link back to the
            edge / joint / attachment that produced it
```

Realization pipeline: the preset builds graph topology → every edge becomes a
member solid (section + material from its structural role) → every joint
derives its hardware from its type and the adjacent members' actual directions
→ attachments are realized last (they may read node positions, e.g. the pipe
portal frame and access walkway follow the key pipe node) → bounds, anchors and
statistics are computed.

### Joint types and the detail each derives

| Joint type | Derived geometry | Used by |
| --- | --- | --- |
| `basePlate` | grout pad, base plate, 4 anchor bolts + nuts, 2 stiffener fins | all presets |
| `nodePlate` | node block, two crossing gusset plates, bolted faces | tower / portal nodes |
| `nodeSplice` | node plate + leg splice collar + radial bolts | tower mid-height construction joint |
| `flange` | two pipe flanges, gasket ring, bolt circle | pipe run |
| `coupling` | rust collar pair, ring, segment lugs, radial bolts | pipe diameter change / spool |
| `elbowCoupling` | bend body, in/out stubs, reducer, rust reducer ring + bolts | pipe elbow (key node) |
| `tee` | run sleeve, branch collar, weld ring | valved branch |
| `blankFlange` | flange, warm blank cap, rust accent ring, bolt circle | capped pipe ends |
| `hostCollar` | cast collar, rust ring, bolt circle, surface anchor | pipe entering a host |
| `saddle` | steel saddle block, webbing, clamp band, U-bolt legs | pipe pier supports |
| `hangerClamp` | ring, two vertical straps, bolts, clamp anchor | pipe portal support |
| `pipeBracket` | bracket arm off a leg, clamp ring, shoe, clamp anchor | tower spool pipe |
| `clevis` | two pin plates, pin, pin heads | platform strut feet |
| `gusset` | node block, two bolted gusset plates | platform apex/mid/tip nodes |
| `eyeLug` | mount plate + welded eye ring + `ring` anchor | G02 net attachment points |
| `mastCap` | cap plate + corner bolts | platform mast tops |

Members carry a role-derived hierarchy: `leg`/`column` are the thickest box
sections, `beam`/`arm`/`strut`/`mast` mid box sections, `brace` smaller round
bars, `rod` thin tension rods (rust), `rail` thin secondary, `pipe` round tube.
Materials follow the role too, so the same construction reads as legs / beams /
secondary steel without extra inputs.

## Presets

| Preset | Question it answers | `span` meaning | Key node (keySway / keyLift) |
| --- | --- | --- | --- |
| `pipe-assembly` | a process pipe that must be carried, clamped and turned into host faces | run from host A face to the elbow node | the elbow / reducer node (Z / Y) |
| `lattice-tower` | a four-leg tower sheltering a spool pipe, with a hoist arm | base footprint width = 0.36 × span | hoist-arm tip (Z / Y) |
| `cantilever-platform` | a sample platform cantilevered from A-frames and tied back by rods | cantilever reach = 0.42 × span | both beam tips (X / Y) |

The three presets are intentionally different in topology and connection type,
not only in size/colour:

- pipe: linear pipe path with elbows/branch/piers/portal walkway; joints are
  flanges, saddles, a reducer coupling, a tee and host collars.
- tower: 4 legs × N bays with a splayed base (bottom bay 1.2× the shaft width,
  tapering upward) and horizontal beams, X bracing (one face gets alternating
  single rods, an authored asymmetry), base plates, node plates, a mid-height
  leg splice, top platform + railing + equipment cabinet, full ladder, a spool
  pipe clamped to the lower legs, an **attached pipe-support rack** on one side
  (two posts + head beam + brace + two hanger clamps carrying the spool ends),
  and a hoist arm with sheave and hook.
- platform: two A-frames, deep cantilever beams, compression struts off concrete
  plinths, rust tension rods to two masts with backstays, grating deck following
  the (possibly tilted) beam line, perimeter railing, access ladder, sample
  cradle with a paper sample sphere, counterweight and ground anchorages.

## Parameters

`PRESETS` add small per-preset overrides (seed and tower levels/heights); every
parameter below is shared and validated against `PARAM_DOMAINS`. Invalid values
are rejected with `RangeError` / `TypeError` — they are never silently clamped.
`*` marks parameters that only meaningfully affect the listed preset.

| Param | Default | Domain | Meaning |
| --- | --- | --- | --- |
| `preset` | `pipe-assembly` | one of the three presets | authored configuration |
| `seed` | 812 | 0 … 4294967295, integer | selects authored layout choices only (bracing face, ladder side, anchor pairs, host cap); output is deterministic per seed |
| `span` | 9 | 6 … 14 | overall horizontal extent (see preset table) |
| `levels` | 4 | 3 … 5, integer | tower storeys* |
| `bayHeight` | 2.1 | 1.6 … 3.0 | tower storey height*; last bay is 0.78× |
| `memberScale` | 1 | 0.7 … 1.5 | structural member thickness multiplier |
| `pipeScale` | 1 | 0.7 … 1.5 | pipe diameter multiplier |
| `keySway` | 0 | -1.2 … 1.2 | key node lateral displacement |
| `keyLift` | 0 | -0.6 … 0.9 | key node vertical displacement |
| `plateScale` | 1 | 0.7 … 1.5 | gusset/node plate size |
| `flangeScale` | 1 | 0.7 … 1.6 | pipe flange diameter |
| `ringBolts` | 6 | 4 … 12, even | bolts on flanges/couplings/lug rings |
| `platform` | true | boolean | decks/walkways on/off |
| `railing` | true | boolean | railing on/off |
| `ladder` | true | boolean | access ladders on/off |
| `bracket` | true | boolean | sample cradle on the platform* |
| `detail` | high | `low` / `high` | radial segment counts |

Key-node propagation is guaranteed by construction: presets never store derived
coordinates. Moving the key node re-derives incident member positions/lengths,
joint hardware (the elbow coupling ring, hanger clamp, portal frame, walkway),
attachment geometry (railing segments, cradle, hoist, tie rods) and the bounds.
`tests/assembly.test.mjs` asserts this per preset.

## Output contract

`generateAssembly(options)` returns:

```js
{
  version: '0.1.0',
  kernel: 'toolkit/assembly',
  preset: 'pipe-assembly',
  presetLabel: 'Pipe Assembly',
  seed: 812,
  params: { /* complete effective params */ },
  materials: { steelSage: {color, roughness, metalness, label}, ... },
  graph: { nodes, edges, joints, attachments },
  parts: [ /* realized primitives */ ],
  anchors: [ /* standard anchors, see below */ ],
  bounds: { min: [x,y,z], max: [x,y,z] },
  views: { far: {target, dir, fov}, near: {target, dir, fov, distance},
           context: {target, dir, fov} },
  stats: {
    nodes, edges, joints, attachments, parts,
    instances, batches, uniqueGeometries, drawCallsEstimate,
    triangles, vertices, anchors, byMaterial, byRole, boundsSize,
    budget: { maxParts, maxTriangles, partsOk, trianglesOk }
  },
  notes: [ /* proxy / not-engineering-capacity disclaimers */ ]
}
```

Coordinate convention: +Y up, right-handed, ~1 = 1 m. Bounds are the union of
oriented part bounds; `min.y` is the ground plane.

### Part schema

```js
{
  id: 'part.0123',
  geometry: { type: 'box', w, h, d }
         | { type: 'cylinder', r, h, seg, rt? }   // rt = top radius (taper)
         | { type: 'torus', R, r, segR, segT }
         | { type: 'sphere', r, ws, hs },
  position: [x, y, z],
  quaternion: [x, y, z, w],       // unit; local +Y = long axis for box/cylinder
  material: 'steelSage',
  instanced: true,                 // repeated hardware, safe to batch
  layer: 'structure' | 'joint' | 'deck' | 'railing' | 'access' | 'utility'
        | 'attachment' | 'foundation' | 'host' | 'sample',
  source: { kind: 'edge' | 'joint' | 'attachment', id: '...' },
  meta: { /* role, proxy flag, notes */ }
}
```

The study adapter converts parts to `BoxGeometry` / `CylinderGeometry` /
`TorusGeometry` / `SphereGeometry`; triangle counts in `stats.triangles` are
computed analytically from those same primitives and match the rendered
triangle count exactly (verified in the browser run:

| preset | parts | instanced parts | batches | triangles (kernel = rendered) | vertices (rendered) | draw calls (est.) |
| --- | --- | --- | --- | --- | --- | --- |
| pipe-assembly | 232 | 108 | 9 | 13,904 | 14,778 | 133 |
| lattice-tower | 576 | 304 | 9 | 24,228 | 30,660 | 281 |
| cantilever-platform | 384 | 186 | 8 | 9,776 | 14,668 | 206 |

### Anchor export (G02 contract)

`exportAnchors(result)` returns plain JSON-safe records:

```js
{
  id: 'tower.ring.04',            // unique + stable within the preset
  kind: 'node' | 'ring' | 'clamp' | 'edge' | 'surface',
  position: [x, y, z],            // on/near real joint geometry, inside bounds
  normal: [x, y, z],              // unit, points out of the connection
  radius: 0.101,                  // ring/clamp radius where meaningful, else null
  meta: {
    host: 'lattice-tower',
    note: 'study construction anchor; not engineering capacity',
    attachment: 'G02 eye lug'
  }
}
```

Per preset at defaults:

- `pipe-assembly` (6): 3 × `clamp` (saddle/hanger pipe clamps), 1 × `ring`
  (elbow reducer coupling), 2 × `surface` (cast host collars).
- `lattice-tower` (9): 4 × `clamp` (2 spool-pipe brackets on the legs + 2
  hanger clamps on the attached pipe rack), 5 × `ring` (4 top-corner eye lugs
  for net attachment + hoist-arm lug).
- `cantilever-platform` (5): 2 × `node` (front deck/beam nodes), 3 × `ring`
  (2 mast-top lugs + sample cradle ring).

All anchors are validated in the kernel: unique ids, finite vectors, unit
normals, inside the construction bounds, positive radius, and the kernel fails
if an anchor is outside the bounds. Tests additionally assert that every anchor
lies on or very near real part geometry (≤ 0.2 m), so anchors are attachment
points, not UI labels.

## Determinism, validation, budgets

- No `Math.random`, no clocks. Randomness is a seeded `mulberry32` stream used
  only to pick authored layout choices; the same seed + params produce a
  byte-identical result (SHA-256 compared in evidence).
- `validateAssembly(result)` returns `{ok, errors}` and checks graph references,
  zero-length members, part transforms/unit quaternions, anchors, bounds and
  budget flags. The study page fails loudly if the initial build produces no
  parts or anchors.
- `LIMITS = { maxParts: 2600, maxTriangles: 420000, maxAnchors: 40 }`. The
  heaviest supported parameter combination is 657 parts / 25,256 triangles
  (tower), far below the caps; exceeding a cap throws instead of truncating.

## Instancing / batching

Parts that repeat with identical geometry are marked `instanced: true`: hex
bolts, anchor bolts and nuts, coupling lugs, railing posts and feet, ladder
rungs and standoffs, grating slats. The study adapter groups them by
`(geometry signature, material)` into one `InstancedMesh` per group; unique
members and plates remain individual meshes. `stats.instances` is the number of
instanced parts, `stats.batches` the number of instanced groups,
`stats.drawCallsEstimate = parts − instances + batches`. The adapter also
reports the actual rendered mesh counts in the evidence manifest.

## Study rig (adapter-side visuals, not kernel output)

The study page (`../../studies/g03-assembly/`) adds presentation-only layers on
top of the kernel data; none of this changes the graph, parts or anchors:

- **Procedural surface maps** — deterministic canvas/typed-array colour,
  roughness and height maps for painted steel, cast concrete and the white pipe
  coat, mapped in world space through the shared
  `toolkit/materials/triplanar-material.js` adapter (imported read-only). No
  external assets or new dependencies.
- **Localised wear** — per-vertex warm-grey tint baked near joint hardware,
  cylinder end rims and ground contact only; mid-span surfaces stay clean.
  This is geometry-resolution-limited vertex colour, not a texture.
- **Site proxy** — a pale layered cut face with a terraced top, wet ground
  sheet, shallow sheen and low fogged hills behind/around the construction. It
  is authored block geometry with a flat palette, explicitly marked
  `userData.proxy` and **not** the G01 strata generator; the host blocks / pads
  are embedded into it as staging.
- **Cameras** — kernel-authored `far` / `near` / `context` composition targets
  and directions; the adapter solves the distance that fits the bounds corners
  (tight for far, looser for context). `near` picks a bolted/flanged
  connection on purpose for detail evidence.

## Known limitations

- No structural analysis, load path calculation or engineering capacity claim.
- The pipe preset's host blocks and the study page's cut face / wet ground /
  shallow sheen / low hills are staging proxies — not G01 geology, not authored
  world content. The cut face is box-assembled and reads as blocky when
  inspected closely; the shallow water is a sheen on damp ground, not a
  reflective water surface.
- No G02 web/rope geometry is drawn; the generator exports anchors so G02 can
  attach its own tension members. Any "web" visible in the references is not
  reproduced here.
- Materials are flat painted/coated PBR colours from this toolkit module; the
  study adapter adds a shared micro roughness/bump shading aid (no authored UVs
  in the kernel). No textures, weathering maps or DCC assets yet.
- Only cylinder/box/torus/sphere primitives; no welds, chamfers, tube wall
  thickness openings or surface damage geometry.
- Lathe/instancing budgets are tuned for the study scale (~12 m body). Very
  large `span` values still generate, but detail density does not scale up.
- Browser evidence is headless Chrome on this machine; fps numbers in the page
  are not GPU performance measurements.

## Extending

Add a new connection type by implementing one `joint<Type>()` function in the
kernel's joint realization switch and declaring it in a preset; all hardware is
derived from the node position and adjacent member directions, so it propagates
through `keySway`/`keyLift` automatically. Add a new preset as a builder
function that only declares nodes, edges, joints and attachments; the shared
realization passthrough handles members, bounds, anchors and stats.
