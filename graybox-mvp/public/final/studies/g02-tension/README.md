# G02 / Tension — study lab

Three.js adapter + host proxies + interactive page for the
[`toolkit/tension`](../../toolkit/tension/README.md) kernel. This is a research
study page, **not a world entry** and not a final artwork.

## Run

```bash
cd /Users/zhwei/Documents/dev/graybox-worktrees/g02-tension
GRAYBOX_FINAL_PORT=4361 node scripts/preview-final.mjs
# http://127.0.0.1:4361/final/studies/g02-tension/index.html
# add ?ui=0 to hide the HUD for clean captures
```

The static preview serves the current worktree only. Port 4350 belongs to the
main worktree; do not reuse it.

## Files

| file | role |
|---|---|
| `index.html` | study page + light HUD (Visual Lab visual language) |
| `lab.js` | Three.js adapter: rebuild from anchors, rope/membrane geometry, cameras, inspection surface |
| `hosts.mjs` | **study host proxies**: paper strata cut block, sage steel frame + pipe, canopy mast, and rust anchor-ring hardware |
| `../../tests/g02-tension-browser.mjs` | actual browser check + screenshots + CDP screencast evidence |
| `../../tests/tension.test.mjs` | pure-Node kernel tests |

`hosts.mjs` is explicitly a **research proxy**, not real G01 (paper geology) or
G03 (assembly) generator output. Its job is to provide believable real host
geometry with real anchor hardware so the net can be judged in a composition.

## Presets

All three share one kernel but differ in topology, anchor layout, density and
damage:

| preset | topology | anchors | look |
|---|---|---|---|
| `bridge-net` | banks quad net | 6 (3 + 3) | hammock-spanned net between the paper cut block and the steel frame; a few local sagging paper patches on the block half |
| `suspended-canopy` | loop annular net | 6 (2 + 2 + 2) around three supports | open-centre funnel/canopy; patchy sagging paper cover (not a uniform sheet) and a frayed inner rim |
| `broken-weave` | banks quad net + real damage | 8 (4 + 4) | four irregular ragged holes, drooping torn rims, gravity-hung fraying strands, torn paper patches with membrane-only tears |

Parameter defaults, actual camera/FOV and stats per preset are in
[`docs/final/evidence/g02-tension/presets.json`](../../../docs/final/evidence/g02-tension/presets.json)
and `manifest.json`.

## Controls

- preset / seed
- slack (松垂), pretension (预张力), gravity (重力), density (密度), wobble (不规则) —
  the kernel also uses a deterministic density field so cells are smaller near
  the anchor banks/edges and larger mid-span (rows are not parallel)
- membrane amount: local paper patches (Bridge/Broken) and patchy cover (Canopy)
- fibre thickness, membrane amount, knots toggle, anchors/edges debug layer
- damage strength / radius / centre (broken weave only)
- host spread / lift (moves host B / C → the net re-finds its shape)
- low-3/4 far/mid cameras, close near camera at ring / rope termination / membrane edge, orbit; light L0 (contrast) / L1 (soft)
- export config JSON; live stats block (anchor error, strain, iterations,
  residual, holes, sag, budget)

The page exposes `window.g02TensionLab` for automation:
`setPreset`, `setSeed`, `setParam`, `setDamage`, `setHostOffsets`, `setCamera`,
`setMembrane`, `setKnots`, `setDebug`, `setLighting`, `setUI`, `regenerate`,
`cameraState`, `exportConfig`, `summary`, `stats`.

## Implementation notes

- Ropes are 5–6-sided prisms merged into one `BufferGeometry` per fibre kind, with
  a deterministic per-fibre tone attribute. Knots are small octahedra and are
  **off** by default (the first visual round showed they read as beads).
- The membrane is adapter-side: sagging paper **patches** on a deterministic
  subset of surviving cells, with real cell boundaries and membrane-only tears.
  Bridge Net keeps a few local patches; Broken Weave covers part of the torn net;
  Canopy is patchy rather than a uniform sheet. The kernel only reports quads.
- Anchor rings carry a mounting plate, 6-bolt circle, clamp stirrup and head-rope
  wrap. Rope terminations (swage socket + lashing wraps) are generated from the
  actual head-rope direction at every anchor, so the rope visibly terminates at
  the hardware instead of passing through a floating hoop.
- Hosts: a stepped paper cut block with broad grey-pink/grey-blue/sand bands,
  irregular cut outline, side cut face and torn top edge; a sage steel frame with
  bolted base plates, gussets, bracing, pipe couplings, platform and rail. A
  distant layered cut-face wall, shallow water sheet and fog close the backdrop;
  no loose debris on the floor.
- Cameras and the animation are the lab's; nothing here is wired into the world
  runtime.

## Verify

```bash
PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
  node graybox-mvp/tests/g02-tension-browser.mjs
```

Writes real 1440×960 screenshots, a 12–20 s CDP-screencast webm and
`manifest.json`/`browser-result.json` under `docs/final/evidence/g02-tension/`.
Actual results and limitations are recorded in that evidence README. No art
acceptance is claimed.
