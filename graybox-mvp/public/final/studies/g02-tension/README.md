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
| `bridge-net` | banks quad net | 6 (3 + 3) | hammock-spanned net between the paper block and the steel frame; no membrane |
| `suspended-canopy` | loop annular net | 6 (2 + 2 + 2) around three supports | open-centre funnel/canopy with translucent paper membrane and a frayed inner rim |
| `broken-weave` | banks quad net + real damage | 8 (4 + 4) | four irregular holes of different sizes, drooping torn rims, fraying strands, torn paper patches |

Parameter defaults, actual camera/FOV and stats per preset are in
[`docs/final/evidence/g02-tension/presets.json`](../../../docs/final/evidence/g02-tension/presets.json)
and `manifest.json`.

## Controls

- preset / seed
- slack (松垂), pretension (预张力), gravity (重力), density (密度), wobble (不规则)
- fibre thickness, membrane amount, knots toggle, anchors/edges debug layer
- damage strength / radius / centre (broken weave only)
- host spread / lift (moves host B / C → the net re-finds its shape)
- cameras far / mid / near / orbit, light L0 (contrast) / L1 (soft)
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
- The membrane is adapter-side: full translucent fabric on the canopy, torn
  patches on a subset of cells for the broken weave, none for the bridge net.
  The kernel only reports surviving quads.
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
