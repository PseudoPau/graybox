# D066 / World refactoring on the runnable Alpha — delivery

2026-12-10 · owner DSH · branch `codex/world-building-system` · baseline `a105977`
Candidate: [studies/world-alpha/world.html](../../../../../graybox-mvp/public/final/studies/world-alpha/world.html) ·
Control (untouched): [studies/production-recollection/world.html](../../../../../graybox-mvp/public/final/studies/production-recollection/world.html) ·
Review page: [world-alpha/review-world.html](../../../../../graybox-mvp/public/final/studies/world-alpha/review-world.html) ·
Patch: [alpha-world.js](../../../../../graybox-mvp/public/final/studies/world-alpha/alpha-world.js) ·
Capture scripts: [run-world-alpha-p0.cjs](../../../../../scripts/run-world-alpha-p0.cjs), [capture-world-alpha-d066.cjs](../../../../../scripts/capture-world-alpha-d066.cjs)

## What changed in the actual world

The Alpha entry loads the D032 backbone and then applies an Alpha-only patch module
(`alpha-world.js`, activated by an opt-in hook in `passage.js` gated to the
`world-alpha` path). D032 itself is untouched and remains the control.

### V01 — square columns blocking the viewport near 10¹ (closed)

Source identified in the actual code: `passage.js` line 59
`for(const b of C.bearings)box(b)` creates seven boxes of height 6–12 at the
bearing anchors (z 1.7…5.5), directly between the state +1 camera (z ≈ 27.5) and
the black square (z ≈ 0). The C-band `bearingRelay` ribbons and lines derived
from the same bearings are also removed.
No transparency, visibility toggling, camera change or screenshot angle was used.
Evidence: `before-v01-plus1.jpg` (D032) vs `after-v01-plus1.jpg` (Alpha), same
state and viewport.

### V02 — repeated column-slab districts near 10³ (closed)

`world-scene.js` scope-C districts level loop (2 slabs + 3 vertical members + 2
graphite lines per level, 133 objects) removed. The distinct specimen bodies
(primitive geometries outside scope C) are kept. The removed loop is replaced
with authored constructions on the same route anchors, grounded on the real
terrain (`terrainHeight`):
- +2…+4 crossing: layered cut mass (7–8 strata, real thickness, jagged layer
  edges, contact lines) + lifted sheet with dark underside and poles + water
  basin with level and shoreline + precise frame;
- +3…+5 west terrace: the same language at a different scale and organisation;
- +4…+6: two macro landforms (a massif and a slit pair) that break the single
  continuous surface, plus a long low residue terrace.

Evidence: `before-v02-plus3.jpg` vs `after-v02-plus3.jpg`.

## Reference-to-World record

| old object | handling | existing research | actual space/construction | world change |
| --- | --- | --- | --- | --- |
| 7 bearing boxes + C relay ribbons/lines | removed | Malevich (black square as origin), D062/D063 (low strata banks, water line, sheet), Lebbeus Woods (attachment) | +2…0 approach: low stratified banks, high sheet, toe water, centre left open | 10¹ viewport is no longer occupied by columns; the black square reads as an independent object |
| districts level loops (133 scope-C objects) | removed | D057–D063 (real strata thickness, lifted skins, water), Finnegan (independent landforms/material boundaries), Perry Kulper (section/projection lines) | +2…+4 layered cut mass + sheet + basin + frame; +3…+5 second composition; +4…+6 macro massif/slit | +2…+4 no longer shows isomorphic column-slab groups; independent forms and spatial relations appear |
| crystal specimens / macro terrain / black square / far orbits | kept | — | existing independent bodies and macro composition | world identity and macro relations preserved |
| navigation / camera | unchanged | D040/D045 | single continuous forward/stop/reverse axis | continuity unchanged |

## Verification (actual runs)

- Full +9…−9 regression with real W/S on the patched Alpha: 19/19 states inward
  in 128.2 s, reverse in 126.2 s; off-keyframe stop held exactly and reversed;
  zero console/page errors (`regression-manifest.json`, `full-trip.webm`).
- The untouched D032 control still runs and matches the old measurements at the
  compared states (+9: 139,846 triangles; 0: 421,892; −9: 12,672), confirming the
  hook has no effect on the control.
- +6→0 continuous forward/back clip with real W/S: 84.7 s, no cuts
  (`clip-6-to-0.webm`).
- The Alpha patch reports `{removedBearerCols: 7, removedC: 133, added: 6}` and
  the states run at 59.9 fps in the captured session.

## Maintained defect list

| id | status | defect | evidence |
| --- | --- | --- | --- |
| V01 | closed | square columns blocking the viewport near 10¹ | before/after pair + actual run |
| V02 | closed | repeated column-slab districts near 10³ | before/after pair + actual run |
| D3 | open | frame-rate dip in the material-depth band (D065: −4 = 15 fps; not reproduced in this session's captured states) | location varies, not diagnosed |
| N1 | open for review | composition integration of the new constructions (crossing, macro landforms) | first pass; author/ChatGPT review |
| N2 | open | layered masses still read as stepped boxes at close range | bevel/erosion/inter-layer offsets needed |
| O1 | open | original-field R01/R02 sections and C02/F03 connection | D061–D063 replacements do not close these |

## Commands

```
PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright node scripts/run-world-alpha-p0.cjs
PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright node scripts/capture-world-alpha-d066.cjs
```

## Known gaps / not done

- Materials/lighting were only adjusted implicitly through the new constructions'
  materials; no separate visual pass yet.
- The new compositions are a first spatial pass, not accepted artwork.
- D054 formal Study 002 and D056 E01/E02 holds remain; no main merge, deploy or
  formal-scene overwrite. D032 and all historical evidence are intact.
