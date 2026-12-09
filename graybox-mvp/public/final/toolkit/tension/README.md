# G02 / Tension — toolkit kernel v0.1.0

Deterministic tension-network **geometric form-finding** for the Graybox World
Building Toolkit. Pure ES module: no Three.js, no DOM, no global state, no
dependencies. The study adapter (`studies/g02-tension/`) consumes the plain data
object and owns all GPU objects.

```
toolkit/tension/kernel.mjs   — the kernel (this document)
studies/g02-tension/         — host proxies, Three.js adapter, lab page
```

> Honesty statement: this kernel performs **geometric form-finding**, not a
> validated physics/thin-shell/cloth simulation. An intact net is built from
> hanging catenaries with a prescribed length budget; a bounded position
> projection removes discretisation error and redistributes slack after damage.
> Gravity sets the tension level of a hanging rope, not the shape of a rope of
> fixed length, so the intact form is stationary without time integration. Do
> not read `stats` as engineering cable forces.

## The shape model

1. **Topology from anchors.**
   - `banks`: a rectangular net spanning between two banks of host anchors. The
     two bank boundaries are catenary cables stacked through the anchors; each
     row across the gap is its own hanging catenary rail (u across the gap, v
     along a bank boundary).
   - `loop`: an annular net suspended from a closed loop of non-coplanar
     anchors. The outer ring is a closed catenary loop through the anchors;
     radial rails hang from the outer ring down to an inner ring, which is what
     makes the canopy/funnel, open in the middle.
2. **Length budget / slack.** The taut chord length of every cable and rail is
   scaled by a rest extra factor derived from `slack` and `pretension`:

   ```
   extra  = MAX_EXTRA * slack * (1 - 0.82 * pretension)     MAX_EXTRA = 0.12
   arc    = chord * (1 + extra)                              (catenary solve)
   ```

   `slack` increases the available length (deeper hang); `pretension` removes
   most of it (tighter net). Boundary/head ropes use a lower fraction so the
   perimeter reads as a pretensioned edge cable. Per-row deterministic variation
   (`wobble`), a small positional jitter and a deterministic **density field**
   (`densityField`, v0.2) keep the net from reading as a machined lattice: cells
   are smaller near the anchor banks/edges and larger towards the middle, and
   per-row amplitude makes the rows non-parallel. Rest lengths are measured
   **after** the jitter, so it is part of the built geometry rather than
   artificial strain.
3. **Local relaxation.** A fixed-order Gauss-Seidel position-projection pass
   (distance constraints, per-node gravity step, iteration/tolerance caps) starts
   from the constructed, already near-equilibrium geometry. Its job is to remove
   discretisation error and, after damage, let the torn rim droop. Nodes farther
   than `damage.relaxRings` from a torn rim are frozen.
4. **Damage is topology, not texture.** Whole grid cells/nodes are removed before
   solving; the fibre graph is rebuilt; disconnected islands are dropped; the
   largest connected component is kept; every host anchor is verified to keep its
   pinned node and at least two fibres (otherwise the call throws). Rim fibres get
   extra rest length (`damage.rimSlack`) and short analytic fraying strands hang
   from real rim nodes. Holes therefore change the actual network and the
   reported fibre/cell counts.
5. **Diagonal stays / anchor fans.** Each anchor gets 2–4 authored stay cables
   (`FIBER_KIND.STAY`) to net nodes 2–4 cells inside or sideways (`reinforcement`
   controls how many). Every stay is a straight fibre between a specific anchor's
   pinned node and a specific net node, so the load path is traceable. Stays are
   added after solving; they are authored reinforcement, not load-solved members.
6. **Ragged damage.** Besides the noisy removal field, a second deterministic
   pass removes extra boundary nodes at the one-cell scale, and surviving
   hole-edge nodes are displaced towards the bitten region. Fraying strands are
   laid out under gravity (mostly vertical with slight drift/curl).

Randomness comes only from integer hashing of the explicit `seed`; there is no
`Math.random()`. Identical input produces bit-identical typed-array output.

## API

```js
import {
  generateTensionNetwork, PRESETS, DEFAULTS, KERNEL_VERSION,
  FIBER_KIND, LAYOUTS,
} from './kernel.mjs';

const net = generateTensionNetwork({
  preset: 'bridge-net',        // 'bridge-net' | 'suspended-canopy' | 'broken-weave'
  anchors,                     // standard host anchors (see below), required
  seed: 20261209,
  slack: 0.5,
  pretension: 0.42,
  uSegments: 44, vSegments: 28,   // banks layout
  // rings: 13, spokes: 40,      // loop layout
  damage: null,                   // or {regions:[{u,v,radius}], strength, rimSlack, fringe, seed}
});
```

- `PRESETS` holds the three named configurations; `DEFAULTS` the domain defaults.
- Any option may be overridden; unknown options throw.
- `damage` is only valid with the `banks` layout (the broken weave).

### Anchor input

Standard anchor shape from the coordination protocol:

```js
{
  id: 'A.mid',                       // unique, stable
  kind: 'node'|'ring'|'clamp'|'edge'|'surface',
  position: [x, y, z],               // +Y up, right-handed, ~1 unit = 1 m
  normal: [x, y, z],                 // unit vector (required)
  up: [x, y, z],                     // optional
  radius: 0.16,                      // optional, > 0
  meta: { side: 'left'|'right', order: 0, host: 'paper-block' }
}
```

- `banks` layout: at least **two anchors per bank**. `meta.side` = `left`/`right`
  splits the banks explicitly; without it the kernel splits them along the
  dominant principal axis (throws if the anchors are not separable). Within a
  bank, `meta.order` (integer, low → high) fixes the boundary order; without it
  the anchors are sorted along the bank's principal axis.
- `loop` layout: at least **three anchors**, cyclically ordered. `meta.order`
  fixes the cyclic order; without it the anchors are auto-ordered by projected
  angle around the loop centroid in the XZ plane (documented assumption: the
  loop is roughly horizontal).
- Coincident anchors, duplicate ids, non-finite values and zero normals throw.
- **Moving anchors is the supported way to re-find the shape**: rebuild with the
  new positions; pinned nodes are the anchor positions to the last bit, so head
  ropes stay on the hardware.

### Output

```js
{
  version: '0.1.0',
  seed, preset, layout,
  params: { /* actual, validated parameters */ },
  bounds: { min: [x,y,z], max: [x,y,z] },   // net + fraying strands
  anchors: [ /* standard anchors + attach:{nodes:[i]} */ ],
  positions: Float32Array,                  // N*3, world units
  pinned: Uint8Array,                       // 1 = pinned to an anchor
  anchorIndex: Int32Array,                  // node -> input anchor index (-1 free)
  nodeFlags: Uint8Array,                    // bit0 boundary, bit2 hole rim, bit3 fringe
  fibers: { a: Uint32Array, b: Uint32Array, radius: Float32Array, kind: Uint8Array },
  cells: Uint32Array,                       // quads a,b,c,d (membrane/debug)
  holes: [ { center:[u,v], radius, removedNodes, removedCells, bitten } ],
  stats: { ... }
}
```

`stats` includes: `solver`, `layout`, `anchorCount`, `nodes`/`netNodes`/`fringeNodes`,
`pinnedNodes`/`freeNodes`, `fibers` and per-kind counts, `cells`, `triangles`,
`maxAnchorError`/`meanAnchorError` (metres; ~1e-7 from Float32 rounding),
`slackExtra` (arc-length fraction), `maxStrain`/`meanStrain`/`maxConstraintError`
(residual of the bounded relaxation), `iterations`/`residual`/`converged`,
`isolatedNodes`, `zeroLengthFibers`, `components`, `holes`, `removedNodes`,
`removedCells`, `holeBoundaryNodes`, `sagDepth`, `bounds`, `budget`
(`maxNodes`, `maxFibers`, actual nodes/fibres).

`FIBER_KIND`: `STRUCTURE 0`, `CABLE 1` (head/perimeter ropes), `RIM 2` (torn hole
rim / canopy inner rim), `FRINGE 3` (loose fraying strands), `STAY 4` (anchor
reinforcement). Radii are authored per kind and returned per fibre in `radius`.

## Parameters and domains

| parameter | domain | meaning |
|---|---|---|
| `preset` | `bridge-net` / `suspended-canopy` / `broken-weave` | base configuration |
| `layout` | `banks` / `loop` | topology (defaults from preset) |
| `seed` | integer 0…2³²−1 | deterministic irregularity |
| `slack` | 0…1 | extra fibre length → deeper hang (0 = taut) |
| `pretension` | 0…1 | removes up to 82 % of the available extra length |
| `gravity` | 0…3 | relaxation weight and local redistribution drive |
| `stiffness` | 0.2…2 | reserved solver stiffness (currently scales only diagnostics; see limits) |
| `bending` | 0…0.25 | reserved smoothing term |
| `iterations` | integer 10…600 | hard cap on the local relaxation |
| `tolerance` | 1e-5…0.1 | relaxation convergence threshold (world units) |
| `uSegments` / `vSegments` | integer 4…72 | banks density (across gap / along bank) |
| `rings` / `spokes` | integer 2…28 / 6…128 | loop density |
| `innerRadius` | 0.06…0.6 | loop inner-ring radius fraction (open centre) |
| `fiberRadius` | 0.002…0.06 | interior rope radius (author units) |
| `cableRadius` | 0.006…0.16 | head rope radius; must be > `fiberRadius` |
| `fringeDensity` | 0…1 | fraction of free-edge nodes with fraying strands |
| `fringeLength` | 0.02…1.5 | fraying strand length |
| `fringeSegments` | integer 1…6 | fraying strand segments |
| `reinforcement` | 0…1 | anchor fan lines per anchor (0–3) |
| `wobble` | 0…1 | deterministic row/jitter irregularity |
| `densityField` | 0…1 | cell-size field: denser near anchor banks/edges, larger mid-span; rows non-parallel |
| `funnel` | 0…2 | loop topology funnel-depth multiplier (authored) |
| `maxNodes` / `maxFibers` | integer | hard budgets; exceeding them throws |
| `damage` | `null` or object | broken weave only |

`damage` object: `regions: [{ u, v, radius }]` (u/v −0.5…1.5, radius (0,1]),
`strength` 0…1, `rimSlack` 0…0.8, `fringe` 0…1, `seed`, `relaxRings` 1…12.

## Determinism and budget

- Same seed + params + anchors → bit-identical `Float32Array`/typed-array output
  (checked by `deepEqual` in the Node suite and by geometry hash in the browser).
- Node/fibre counts are checked against `maxNodes`/`maxFibers` **before**
  allocation; oversized requests throw instead of degrading silently.
- `iterations` is hard-bounded; the kernel reports the actual count and residual.

## Known limits / not implemented

- No collision, friction, contact, tearing propagation, plasticity or dynamic
  simulation; hosts are not collision-checked against the net.
- The intact shape assumes a uniform hanging load; a real net's load
  distribution, pretension field and material nonlinearity are not solved.
- `stiffness`/`bending` are retained in the parameter contract but the current
  catenary construction does not use them for the intact shape; they are
  documented as reserved rather than silently ignored (the adapter does not
  expose them). This is a known inconsistency to resolve in v0.2.
- Damage is `banks`-only; a damaged `loop` throws rather than producing a partial
  funnel.
- Ragged-rim node displacement is applied after the stiffness of the original
  geometry; the bounded local relaxation leaves a residual local strain around
  holes (up to ~32 % on rim-adjacent fibres in the Broken Weave preset). That is
  a residual of the projection, not a cable strain.
- Fraying strands are analytic decorations attached to real rim nodes, not
  relaxed ropes.
- Membrane patches (sagging paper with real cell boundaries and tears) are an
  adapter-side feature; the kernel only returns surviving quads.
- Membrane/cloth rendering is an adapter decision; the kernel only returns the
  surviving quads.
