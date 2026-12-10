# D077 — author-requested removals + seam diagnosis (2026-12-10)

Candidate: `graybox-mvp/public/final/studies/world-review-v2/world.html`
Adapter change: `adapter.js` removes two original-scene source sheets on load;
source files/GLB untouched. Evidence images: `evidence/cases/removed-sheet*-{before,after}.png`.

## Author request

Screenshots at scale −5.42 (E→F 规则与生成) and −2.26 (D 层间物质) circled two pale
sheets; both to be deleted. Screenshot at −0.93 circled the old/new scene junction
and states the connection there is unacceptable.

## What was done

- Identified the two sheets by runtime projection/raycast and verified by
  hiding: original objects #380 and #382 (both white, 375 triangles, 1 mesh
  each; bboxes at the measured runtime centres (0.46,0.07,−0.87) and
  (1.96,0.145,−4.965)).
- The adapter now removes exactly those two objects from the scene on load
  (guarded by colour/geometry checks: `{idx:380,verified:true}`,
  `{idx:382,verified:true}`). Runtime re-check: zero console/page errors, the
  sheets are gone at −5.42 and −2.26 (before/after images in `evidence/cases/`).
- This is an author-approved deviation from the otherwise protected original
  −1…−5 composition: exactly two original objects are removed, nothing else
  changes. The supplied GLB and the original files are unmodified.

## Seam at −0.90…−0.93 (still open)

Measured: the camera crosses the black solid's front face at scale ≈−0.875 and
its back face at ≈−0.925; the adapter's outer→original handover at scale −0.90
therefore happens fully inside the black solid (the handover itself is hidden).
The visible break at ≈−0.93 is the **original D032 B-stage reveal** beyond the
black solid's back face: a jagged black silhouette with the old pale world and a
pale disc (with faint text, an original image/sheet-like element) appearing on
the right.

A clean fix requires either (a) treating that pale disc as another removable
original element, or (b) reshaping/aligning the black solid's exit with the
original B-stage silhouette — (b) changes the protected original composition and
needs an explicit author decision. No seam change was made this round.

## Shoreline enrichment — spec-driven PCG generator (four element classes)

Direction from the author: keep the supplied serrated band edge and use it —
add points, lines, faces and texture so the waterfront reads as a rich place.

Implementation (in the candidate `adapter.js`, no new framework or standalone study):

- `shoreline-spec.json` (candidate folder) is the generator input: `seed`,
  `region` filter (which part of the `T_sedge` boundary to populate), and an
  independent parameter block per element class — `points` (step, radius range,
  offset range, lift range, palette), `lines` (two trace offsets, tick cadence,
  colours, opacity), `faces` (step, width/drop ranges, palette), `texture`
  (band width, three-point height profile, palette). Defaults are merged over
  missing keys.
- The adapter fetches the spec, extracts the closed boundary loops of `T_sedge`,
  selects the loops inside the region, and generates deterministic content from
  the seed (`sin`-hash, no `Math.random`): merged pebble instancing (single mesh,
  vertex colours), two offset survey traces + cadence ticks, small shore-shelf
  quads, and a tinted sediment band whose vertex colours follow the serration.
- Live tuning without code edits: `window.grayboxV2Shore.spec`,
  `.stats()`, `.rebuild({seed:7, points:{step:1}, ...})` — a rebuild disposes and
  regenerates the `D077_shoreline_detail` group.
- Verified in the runtime at scale +2: default seed 11 → 4 loops, 678 pebbles,
  152 ticks, 195 shelf quads, 1,354 sediment quads; rebuild seed 7 / step 1 →
  1,354 pebbles; seed 3 / step 3 / radius 0.08–0.22 / band 2.6 → 453 pebbles.
  Zero console/page errors, 59.9 fps, merged geometry keeps draw calls low.
- Evidence: `evidence/cases/shore-pcg-default.png` (default) and
  `shore-pcg-seed7.png` (denser variant); the pre-enrichment view is
  `evidence/cases/survey-2.png`.

Still open: the −0.90…−0.93 seam trial (removing the pale disc / reshaping the
black-solid exit) awaits the author's chosen route; this round adds content only,
nothing was hidden or removed.
