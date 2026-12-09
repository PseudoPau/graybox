# Study 001 / WP02 — Visual Lab evidence

2026-12-09 · owner DSH · branch `codex/world-building-system` · base `8642852`
(parent plan [D043 WORLD-BUILDING-SYSTEM](../../WORLD-BUILDING-SYSTEM.md),
study [D044 STUDY-001-PAPER-GEOLOGY](../../STUDY-001-PAPER-GEOLOGY.md))

Scope: WP02 only — the browser runner, same-camera comparison, controls,
screenshots and lab checks. The paper-geology kernel is WP01 (ChatGPT); this
package consumes it, does not fork it. The D042 diorama is untouched.

## Delivered

- `graybox-mvp/public/final/studies/visual-lab/index.html` — lab entry.
- `graybox-mvp/public/final/studies/visual-lab/lab.js` — kernel adapter
  (BufferGeometry from layer positions/uvs/indices), stage, fixed near / mid /
  far cameras plus a drag-orbit inspection mode, studio / flat light toggle,
  material / raw-geometry modes, smooth / flat shading, preset + seed +
  thickness / overhang / tear / curl / relief controls, reset, JSON config
  export, stats readout (layers, triangles, vertices, GPU geometries, calls,
  fps), and full disposal of the old specimen on every regeneration.
- `scripts/check-paper-geology-lab.cjs` — headless check (see Commands).
- `graybox-mvp/server.mjs` — one-line MIME fix: `.mjs` was served as
  `application/octet-stream`, so the WP01 kernel module could not load as a
  module script. Added `text/javascript; charset=utf-8`.

The lab also has an explicitly labelled **D042 approximation** (three smooth
colour bands, no layered sheets). It is a same-camera/light control for the
A/B, not the diorama scene and not a claim about D042's actual geometry.

## S1 — baseline checks (run before writing WP02)

| command | result |
| --- | --- |
| `node --test graybox-mvp/tests/final-model.test.mjs` | 11 pass / 0 fail |
| `PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright node scripts/check-diorama.cjs` | PASS — anchors in frame, real W advances, no console/page errors |
| `node --test graybox-mvp/tests/paper-geology.test.mjs` (WP01) | 6 pass / 0 fail |
| `curl -s -o /dev/null -w "%{http_code}" http://127.0.0.1:4350/` | 302 (preview was already running) |
| local Blender | **not installed** — no DCC-side evidence possible in this pass |

## S2/S3 — lab built and checked

```
PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright \
  node scripts/check-paper-geology-lab.cjs
# PASS: layers, finite geometry, determinism, presets, cameras,
#       material/light modes, regeneration, disposal, no console errors
# 17 screenshots in /tmp/graybox-lab
```

What the check asserts, all passing:

- terraced = 13 layers, fractured = 13, delaminated = 17;
- all sampled layer coordinates finite;
- the same seed reproduces an identical first-layer geometry hash
  (20261209 → triple `setSeed`, hash unchanged);
- near and far camera modes move the camera by > 5 units on Z;
- preset change regenerates the specimen and changes the layer count;
- raw-geometry ↔ material and smooth ↔ flat-shading toggle without errors;
- a real `input` event on the thickness slider regenerates the specimen;
- GPU geometry count stays bounded across six regenerations (disposal works);
- zero console / page errors.

Environment: system Google Chrome 158.0.8127.108, headless, macOS 15.8.3,
1280×800, preview `scripts/preview-final.mjs` on 4350.

## Archived stills

Same fixed camera and studio light unless noted.

| file | what |
| --- | --- |
| 01-near, 02-mid, 03-far | terraced kernel at the three fixed distances |
| 04-fractured, 05-delaminated | preset variants at far |
| 06-raw-geometry, 07-material | geometry-only vs per-layer colour pass |
| 08-baseline-approx, 09-kernel | D042 approximation vs kernel, same camera/light |
| 10-seed-812 / 451 / 20261209 -near | same camera, three seeds |
| 12-flat-shading | flat shading (rim crease readability) |
| 13-flat-light | flat light (colour reading without key light) |

## Findings and limitations

- Kernel ↔ renderer adapter is small (~40 lines) and the documented interface
  works as written; determinism and disposal hold.
- Kernel v0.1 is a height-field specimen: no undercut/cave, no true folded-over
  curl, no torn fibres, no contact AO, no textures. Top/bottom/rim share
  vertices, so smooth normals soften the rim creases — the flat-shading toggle
  is there to judge that gap.
- The "material pass" is currently flat sRGB layer colour + roughness only;
  WP03 (paper maps, cavity/AO, soft light) is not started.
- No Blender → no DCC/GLB sample could be produced; the `.mjs`/module MIME gap
  is also the first thing the B route (GLTFLoader/EffectComposer) will hit.
- Headless fps/counters are not a performance claim; they are diagnostics only.
- Tech pass ≠ author aesthetic approval. The author still has to walk the lab.

## Next

- S4: ChatGPT geometry critique from these renders (thickness, edge hierarchy,
  curl, layer coherence, silhouette).
- S5: materials A/B — untextured control vs paper maps + cavity/AO + soft light;
  needs the author's call on adding three example modules, and on Blender.
- S6: continuous near→far motion with an intermediate stop and reverse, no
  clipping, independent of the world camera policy.
