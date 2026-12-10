# D064 / Graybox Alpha — P0 whole-world review delivery

2026-12-10 · owner DSH · branch `codex/world-building-system` · baseline `1acb050`
Candidate: [studies/world-alpha/world.html](../../../../graybox-mvp/public/final/studies/world-alpha/world.html) ·
Control: [studies/production-recollection/world.html](../../../../graybox-mvp/public/final/studies/production-recollection/world.html) ·
Review page: [world-alpha/review.html](../../../../graybox-mvp/public/final/studies/world-alpha/review.html)
Scripts: [run-world-alpha-p0.cjs](../../../../scripts/run-world-alpha-p0.cjs), [build-world-alpha-evidence.cjs](../../../../scripts/build-world-alpha-evidence.cjs)

## P0 result

A separate, reversible Alpha entry now runs the complete world by reusing the
D032 backbone module; the original D032 entry is untouched and remains the
A/control. The whole journey was run with real W/S input and captured:

- **19/19 integer states** inward in **129.2 s**; reverse leg in **126.1 s**;
- an **off-keyframe stop** held exactly (exponent 2.2076), a **reverse from that stop** moved back (2.1758), then the run resumed;
- one continuous forward/back **video** (`forward-back.webm`);
- real captures at every state (JPEG) plus control stills at +9/0/−9;
- console/page errors: 0.

The entry, candidate config and control are in
`graybox-mvp/public/final/studies/world-alpha/`. No visual change was made at
P0; the deliverable is the restored whole-world review loop.

## Measured state (from the actual run)

| item | value |
| --- | --- |
| frame-rate dips | -4 → 15 fps |
| geometry peak | +4: 425,336 triangles, 257 calls |
| textures / geometries range | 7–24 / 319–560 |
| entry at position 0 | B / 叠合黑面与视差缝隙 |

Old D051 measurement comparison: 8 state(s) differ in triangles/calls/textures/geometries; differences are small and consistent with animated/source-media state, see `register.json`. No code-level structural mismatch was found.

## Continuity register

All 19 states run inside one Three.js scene, so the geometry continuity is real
(no cuts, no crossfades). "Legacy" refers to the visual language and to the fact
that the reviewed local pieces for +4→+3, +3, +2 and −1 are outside the route.
The full 18-handoff register (stage bands, inherited relationships, band changes)
is in [register.json](register.json) and on the review page.

## Five high-impact deficits (proposed for P1, not executed)

| id | state | deficit | change | author decision |
| --- | --- | --- | --- | --- |
| D1 | +4 → +3 | cut-face language not in the actual route; +4 is also the geometry peak | bounded candidate patch: test one authored colour-layer cut face in the +4→+3 handoff; trim the +4 peak only if it does not change the silhouette | needed |
| D2 | 0 | black-square origin presence | strengthen value contrast / silhouette / approach framing at the square; no rail change | needed |
| D3 | −2 / −3 / −4 | measured frame-rate dip in the material-depth band (location varies by run) | profile draw calls, textures and source-media loads around the dip; preload or defer; no visual change | dsH |
| D4 | −1 | surface→space transition is legacy in the route | strengthen the fold-edge→interior cue at the B→D handoff (inherited geometry/material at the seam) | needed |
| D5 | −9 | Reference Book endpoint presence | composition/lighting/silence adjustment at the endpoint; no new content | needed |

Each deficit's inherited object, risk and verification are on the review page.

## Holistic experience review

Rhythm: open macro states +9…+7 → dense middle +6…+2 (peak 425,336 triangles at +4) → the black-square origin at 0 → material interior −1…−5 → quiet representation −6…−9 → Reference Book endpoint. Scale contrast and the one continuous scene work; the main incoherence is the generation gap between the legacy route language and the approved storyboard language. Attention thins in the densest middle band, and the endpoint lacks a clear reading object.

## Known gaps

- P0 makes no visual change; P1 improvements are proposals only.
- The frame-rate dip at −2/−3 is measured but not diagnosed.
- The reviewed local pieces (+4→+3 diorama, +3 hill-slice, +2 grey-slice, −1 letter-entry) are still outside the route.
- D054 formal Study 002 hold and D056 E01/E02 hold remain; D063 slit is preserved but not part of this delivery.
- No main merge, deploy or force push.
