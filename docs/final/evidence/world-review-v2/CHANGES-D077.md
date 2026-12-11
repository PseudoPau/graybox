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

## Blender asset fixes — derived GLB (v4, 2026-12-10)

Reproducible builder: `scripts/blender/fix-review-v2-assets.py`
(`Blender --background --python scripts/blender/fix-review-v2-assets.py -- <input.glb> <output.glb>`).
Input is the supplied GLB (sha256 `a542340c…`, recoverable from git history
`7f26322:graybox-mvp/public/final/studies/world-review-v2/graybox-v2-patch.glb`).

Water-shore work in this pass:

- The water band's closed boundary loop is Chaikin-smoothed (3 iterations) and
  resampled at ~1.6-unit arc length into a continuous waterline curve.
- Along it a 6-point bank profile is swept (waterline → wet edge → toe → slope →
  upper slope → bank top); the bank top is sampled from the `T_ground` and
  `T_sedge` BVHs so the bank meets the shore band, and profile heights are
  circularly smoothed with a jump limiter (≤2 units per sample) to remove spikes.
- Two authored objects: `author_shore_bank` (dry pale bank) and `author_shore_wet`
  (darker wet band at the waterline); smooth-shaded, single materials each.
- Runtime height-offset treatment is gated behind `?bank=1` so it does not
  double-apply on top of the authored bank.

Result/evidence: `evidence/cases/shore-v4-scale2.png`, `shore-v4-near.png`,
`shore-v4-scale4.png`. The water side now reads as a continuous bank with a wet
waterline; **the land-side seam between `T_sedge` and `T_ground` is still the
original jagged boundary** — the next water-shore step is to sweep the same
treatment along that boundary (or rebuild the band edge) before moving on.

## Blender asset fixes — derived GLB (first pass, 2026-12-10)

Author asked for real Blender-side fixes: make forms/materials reasonable, use curves
where straight segments were used, and check spatial plausibility (examples: the
fence section lying across the river; the swim-ring pierced by a pole).

Audit (Blender import of `graybox-v2-patch.glb`, isolated renders in
`evidence/cases/blender-fix-*-isolated.png`):

- **Swim ring**: `actor_lens` is a 52-diameter annulus (inner hole y −17.5…17.5) and
  `actor_lens_stand` is an 8-sided box rod spanning y −39…0 — it rises through the
  ring's hole to the ring centre (confirmed numerically and in the isolated render).
- **Fence**: 8 thin box posts (4.2 × 45 × 4.2) with two long wire rails running
  diagonally (`actor_fence_0…7`, `actor_fence_wire_14/35`); the line passes through
  the water band region (`T_sediment` bbox overlaps it), which is the "fence across
  the river" reading.
- **Shoreline**: `T_sediment` (water band) / `T_sedge` (shore band) / `T_ground`
  (datum) overlap almost coplanar; the sawtooth is an intersection artefact.

Fixes in the derived GLB (`/tmp/graybox-v2-fixed.glb`, 13,370,548 bytes, derived
from the supplied `a542340c…`):

- `actor_lens_stand` moved down 26 units so its top supports the ring's bottom rim
  (no more piercing the hole) and bevelled/shade-smoothed (rounded post).
- All 8 fence posts bevelled and shade-smoothed (curved posts instead of box tanks).
- New `author_shore_bank` mesh: the water band's closed boundary loop is Chaikin
  smoothed into a continuous waterline curve, and a 4-point bank profile (waterline
  → toe → slope → bank top sampled from the datum's BVH) is swept along it
  (11,888 vertices / 8,916 quads, pale bank material) — a real, continuous shore
  surface with height difference instead of coplanar patches.
- The earlier runtime height-offset treatment is now gated behind `?bank=1` so it
  does not double-apply on top of the authored bank.

Runtime verification (patched GLB live in the candidate): zero console/page errors;
ring now rests on its post; fence posts rounded; the authored bank reads as a pale
shore ribbon along the water (first pass — some ribbon segments are still rough and
need a pass). Before/after: `blender-fix-ring-after.png`,
`blender-fix-shore-after.png` vs `survey-4.png` / `realbank-after-2.png`.

Still open: the fence line still runs through the water band at some scales — the
fix is to move/shorten that fence run onto the bank (needs a decision on where the
bank is at that scale); more curve/segment clean-up elsewhere (e.g. boxy posts
elsewhere) is available on request.

## D078 W01 — cross-section vertex-index bug fixed (bounded correction)

D078 identified a definite builder bug: 7 vertices were appended per cross-section but
face indexing used a hard-coded `5*k` stride while looping 6 intervals, so faces
connected wrong stations, left vertices unused and invalidated the intended sweep.
Also flagged: the outward normal for a CCW loop, water-level semantics, and missing
topology checks.

Corrections in `scripts/blender/fix-review-v2-assets.py`:

- The cross-section is now one declared function; `STRIDE = len(cross_section(...))`
  (7) is derived, faces per strip = `STRIDE-1`, and an assertion enforces
  `bankV == stations * STRIDE`.
- Outward direction is decided by **sampling the host side**: both candidate normals
  are raycast onto `T_ground`/`T_sedge` and the side whose surface is at/above the
  water is used (loop winding is only a fallback) — a CCW left normal is inward.
- Topology validation before export reports unused vertices, degenerate faces,
  boundary edges and non-manifold edges. Result: bank 25,606 verts / 21,948 faces,
  wet 7,316 / 3,658; **unusedVerts 0, degenerateFaces 0, nonManifoldEdges 0**
  (boundary edges 7,316 = the two open long edges of the closed-loop ribbon).
- Water level: the bank samples the authored water line; the band is a sloped
  flowing surface (heights vary along the loop), so the sweep follows the authored
  slope rather than forcing one flat basin level.

Evidence: `evidence/cases/shore-fix2-scale2.png`, `shore-fix2-near.png`,
`shore-fix2-scale4.png`; the broken v4 sweep stays at `shore-v4-scale2.png` for
comparison. C03-01 stays open: the land-side `T_sedge`/`T_ground` jagged
intersection is unresolved and needs a shared boundary, not another strip.

Per D078 direction: this is the one bounded correction; next work moves to the
whole-world survey (W02) and the rest of the W01–W17 backlog rather than further
shoreline-only trials.
