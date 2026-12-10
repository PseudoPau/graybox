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

## Unified strata-cut treatment (reuse of the D062 layer_stack generator)

Author direction: the serrated edges are where all the visual problems concentrate;
treat them centrally by cutting surface patches along a line, staggering the pieces
up/down, and reusing the existing sedimentary-strata generator.

Reuse: `scripts/blender/d062-alternatives.py` `layer_stack` + `solid_prism` (closed
volumetric layer prisms, per-layer jagged footprint, layered palette) is ported to
the runtime candidate as `makeStrataCut` in `adapter.js`:

- Generator input: `strata-spec.json` — seed, region, block length, depth range,
  layer count/thickness ranges, jag amplitude, up/down lift range, strata palette.
- Behaviour: walks the focal boundary (`T_sedge`) in ~0.95-unit blocks, offsets
  every block up or down (`lift` 0.15–0.55, alternating by hash) so plates
  interleave, and stacks 3–5 volumetric layers per block whose sides expose the
  strata palette (colours blended toward the world's pale paper tone). The block
  base is sunk 0.18 units into the surface so the cut reads as embedded, not placed.
- One generator serves any focal line (the boundary source is a parameter), so the
  same treatment can be applied to other troubled edges later.
- Live tuning: `window.grayboxV2Strata.spec` / `.stats()` /
  `.rebuild({seed:7, lift:[0.2,0.6], layers:[4,6], ...})`.

Verified (scale +2, default seed 11): 4 loops, 1,228 blocks, 4,946 layers,
59,352 triangles; zero console/page errors, 59.9 fps (calls 79, 409k triangles
total). Evidence: `evidence/cases/strata-cut-scale{1,2}.png`; pre-enrichment
baseline `evidence/cases/survey-1.png` / `survey-2.png`.

## Treatment variants (same pose, scale +2)

A one-off comparison page `shore-variants.html` (served in the candidate folder)
shows six treatments from the same camera: v0 untouched exterior, v1 the
four-element shoreline detail (points/lines/faces/texture), v2 the bold strata
cut, v3 the tuned thin/embedded strata cut, v4 the fault-style strong offset
variant and v5 the combined detail+strata result. Images live in
`evidence/variants/`; the page only toggles the two generator groups and specs —
world geometry and camera are untouched.

## Real-bank height difference (author's chosen direction) — replaces the strata experiment

Author feedback: the strata cut did not read as organic and made the serration look
like a design error. Direction: keep the original look and fix the artefact at its
source — the shoreline is a coplanar overlap between `T_sediment` (water band),
`T_sedge` (shore band) and `T_ground` (datum), so give it a real height difference:

- The water band is lowered by 0.42 world units (a real water level below the bank).
- The shore band is raised by 0.16 units (a real bank top).
- A continuous, vertex-shared bank-face ribbon is generated along each boundary
  (ordered Chaikin-smoothed loops, sloped toe covering the jagged water gaps), with
  a two-tone soil gradient; 1,486 water-edge faces + 3,058 shore-edge faces =
  4,544 triangles.
- The generative shoreline detail and strata-cut tools are now **off by default**
  (the original look is preserved); they remain available for comparison behind
  `?tools=1` and via their specs.

Verified at scale +2 / +1 / +4: zero console/page errors, 59.9 fps (scale +4:
108 draw calls / 340k triangles). Evidence: `evidence/cases/realbank-after-2.png`
and `realbank-after-1.png`; the pre-change same-pose views are
`evidence/cases/survey-2.png` and `survey-1.png`.

Remaining: close up, the bank-face top still follows the original dense serration
(some stepping). A cleaner result needs a real remesh/boolean of the band-datum
boundary in Blender (the "optimise the triangulation" route) — no hiding or
clipping was used, and nothing outside these two bands was changed.
