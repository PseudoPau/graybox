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
