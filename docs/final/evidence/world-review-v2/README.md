# D071 PASS 00 / Assembly — Graybox D070 Review V2 integrated

2026-12-10 · owner DSH · branch `codex/world-building-system` · baseline `c80f0f8`
Candidate: [studies/world-review-v2/world.html](../../../../graybox-mvp/public/final/studies/world-review-v2/world.html) ·
Review page: [world-review-v2/review.html](../../../../graybox-mvp/public/final/studies/world-review-v2/review.html) ·
Control (untouched): [production-recollection/world.html](../../../../graybox-mvp/public/final/studies/production-recollection/world.html) ·
Evidence script: [run-world-review-v2-p0.cjs](../../../../scripts/run-world-review-v2-p0.cjs) ·
Manifest: [pass00-manifest.json](../../../../graybox-mvp/public/final/studies/world-review-v2/evidence/pass00-manifest.json)

## Assets and checksums (D071 verified)

| item | value |
| --- | --- |
| supplied package | `Graybox-D070-Assembly .zip` (6,772,362 bytes, SHA256 `d669665f…`) and `Graybox-D070-Production-Retry-1.zip` (11,954,381 bytes, SHA256 `0b5d73e6…`) |
| GLB | `graybox-v2-patch.glb`, **SHA256 `a542340cce2e684627d46a0ab7651bc2812587e494735c47d4c71e98b199cd26`**, 12,409,388 bytes — matches D071 |
| install | isolated worktree `../graybox-review-original` pinned to `a1059774`, `install.py` ran (refuses other HEAD); candidate files then integrated into the main repo |
| provenance | package README/install.py/build.py/manifest.json/geometry-audit.json/motions.json and the three review JPGs are kept in the candidate folder; VTK model renders and browser captures are clearly separate |

## Assembly result

- One runnable candidate: `world-review-v2/world.html` uses `passage-v2.js` (original
  `passage.js` from a1059774 with relative imports adjusted + one `installV2` call)
  and `adapter.js` (loads the GLB, builds outer/final groups, keeps the original
  renderer/objects/motion in the protected band).
- Stats from the runtime: outer 219 nodes, final 179 nodes, original 560
  objects, protected band −5…−1.
- A fixed 404 was the page-relative `entry-construction.svg` (copied into the
  candidate folder); the candidate now runs with zero console/page errors.

## Actual runtime evidence (headless Chromium, 1280×800, HUD hidden)

- **19/19 states** captured at the manifest camera positions; 59.9 fps at every
  captured state (59.88 median), no console errors.
- **Seam 0→−1**: the adapter's outer/final switch happens at scale −0.90 while the
  black face fills the frame; measured frame difference across the switch is
  **0.17** (hidden). The 78.7 jump at −0.90→−0.92 belongs to the **original
  D032 black-face crossing** (protected original behaviour), not the adapter.
- **Seam −5→−6**: measured **45.7** frame difference at the switch scale −5.56
  (normal travel frames differ by ~5) — a whole-scene visibility replacement.
  **Unresolved**; a real fix needs shared/inherited geometry between the original
  −5 exit and the terminal entry (design/asset work).
- **Protected band regression**: candidate −1/−3/−5 frames and counters match the
  untouched D032 control (−3: 128 calls / 305,064 triangles in both; −5: 156 /
  202,768 in both), so the original −1…−5 geometry/motion/projection are kept.
- **Black Square**: complete, unbroken silhouette at +2/+1/0 (`square-p2/p1/p0`).
- **Terminal −6…−9**: different spatial/material language from the +5…+7 exterior
  (dark banded mass, orange segmented tube, red ring/rods, pale stepped slab);
  "false calm" remains the author's judgement (S05 open).
- **Interaction checks**: off-keyframe stop held at scale 2.874 and reversed to
  2.948; reader opened/closed (`黑色方块研究截图`); pause/freeze works; full real
  W/S +9→−9→+9 trip in **252.7 s**, endpoint exponent −5.981; reload geometry/
  texture counts bounded (27/1 → 27/1).
- Continuous recording: `evidence/full-trip.webm` (960×600, ~8.5 MB).

## Defect register (maintained)

| id | status | defect | evidence |
| --- | --- | --- | --- |
| S01 | closed this pass (art acceptance open) | Black Square complete silhouette at +2/+1/0 | square stills |
| S02 | closed this pass | 0→−1 continuity | hidden adapter switch (0.17); original crossing jump belongs to D032 |
| S03 | closed this pass | protected band −1…−5 regression | matched candidate vs control frames/counters |
| S04 | **open** | −5→−6 continuity | measured 45.7 jump; needs shared geometry |
| S05 | open for author | terminal distinctness / false calm | actual stills; subjective |
| V01/V02 | reopened (outer band replaced by new asset) | old column occlusion / repeated column-slab | outer band no longer contains the old constructs; new exterior to be checked in PASS 01 with screenshots |
| D3 | open | frame-rate dip (location varies) | 59.9 fps in this run; not diagnosed |
| N1/N2 | open | composition integration / close-range stepped reading | PASS 01+ |
| O1 | open | original-field R01/R02 and C02/F03 | replacements do not close these |

## Commands

```
git worktree add --detach ../graybox-review-original a1059774933054591d21e47e8e7be0781c864eb6
python3 /path/to/graybox-review-v2/install.py ../graybox-review-original
PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright node scripts/run-world-review-v2-p0.cjs
```

## Limitations

- The adapter is provisional: the −5→−6 transition is a visibility switch, not a
  proven shared seam; the black solid is intentionally traversed perceptually and
  this is not a collision-free claim.
- The terminal's "false calm" and the Black Square art acceptance are the
  author's decisions; this record only claims implemented + technically verified.
- No main merge, deploy, force push or formal-scene overwrite; D032/D065 and all
  history preserved; D054/D056 holds remain.
