# Iteration 09 — actual review evidence

Produced 2026-12-05 on `codex/final-edition-slice`, based on `dc393ea`. New production evidence, not recovered source material or author acceptance. [Construction, equations, failures and tradeoffs](../../ITERATION-09-SPATIAL-ART.md). [Local visual review page](review.html).

## Stopped, UI-hidden spaces

| Site | Material interior | Relation space |
| --- | --- | --- |
| ![Site](01-site.png) | ![Interior](02-interior.png) | ![Relations](03-relations.png) |

Actual Chrome viewport 1440×960. The input is released and allowed to settle before capture. Coordinates: 0 / approximately −0.811 / −2.2; these are actual stopped positions, not claimed exact-anchor snapshots. Principal equation is fully visible in the final analytic frame; some foreground strings deliberately exceed the viewport.

- [First event, stopped inside crossing](event-01-cross.png), approximately −0.408.
- [Second crossing](event-02-cross.png), approximately −1.465; [second release](event-02-release.png), approximately −1.784.
- [Returned site](01-return.png), approximately +0.041. No seek API was used, so return capture is not falsely described as exact exponent 0.
- [Narrow entry](narrow-entry.png) / [narrow reduced-motion check](narrow-reduced.png): functional samples, not mobile art acceptance.

## Complete continuous recordings

All three are **actual uniform held-W input from outer bound +0.55 to inner bound −2.2**, UI hidden, no cuts/teleports/forced completion. Entry remains 0 in the artwork; move outward to the bound before comparing the complete interval. Small initial acceleration and polling/capture overhead explain differences from nominal speeds.

| Pace | Actual navigation measurement | Encoded media duration | Captured frames | File |
| --- | --- | --- | --- | --- |
| Current, .42 exponent/s | 6.753s | 6.766s | 196 | [WebM](journey-current.webm) |
| 12, 2.75/12 exponent/s | 12.346s | 12.400s | 351 | [WebM](journey-12.webm) |
| 20, 2.75/20 exponent/s | 20.350s | 20.366s | 576 | [WebM](journey-20.webm) |

Chrome CDP JPEG screencast, original timestamps resampled at 30fps, encoded using already-installed Playwright FFmpeg VP8. No native-recorder dependency. Output frame rate is not rendering performance. Chrome separately decoded all three WebM files at 30/50/85/98% without media errors; [decode report](video-decode.json). Representative decoded midpoint/release frames were also visually inspected. The bundled FFmpeg has no still-image encoder, so attempted JPEG extraction was replaced by actual browser decoding; recordings were not modified.

## Tests and archive provenance

- [Final spatial report](spatial-result.json): PASS, zero console/page/HTTP errors. Covers actual shell/relation transforms, three complete journeys/all phases, stopping in both events, reverse, bounded observation/recentering, reader suspension, bounds, narrow/reduced-mode smoke. Maximum sampled 76 calls / 68,210 triangles / three resident layers; paused samples max 46 geometries / 17 textures. No GPU benchmark or subjective enclosure assertion.
- [Preserved Iteration 08 regression](iteration-08-regression.json): PASS, original geometry/score/controls after the new opt-in hooks. Existing [Iteration 08 evidence](../iteration-08/README.md) is unchanged, including its original recording.
- Unit command: `node --test graybox-mvp/tests/final-model.test.mjs graybox-mvp/tests/final-field.test.mjs graybox-mvp/tests/final-score.test.mjs graybox-mvp/tests/final-spatial.test.mjs`: **21/21 pass**.
- [Working section drawing](working-sections.svg): newly authored production diagram, not a historical source. Question: how does each camera/world relationship differ before adding detail? Relates to `spatial-config.js`, `spatial-model.js`, `spatial-scene.js` and the three actual stopped frames.
- [First material draft](experiments/01-interior-repeated-print.png): failure of repeated text on large surfaces; superseded by seeded fibrous map / existing stone.
- [First analytic draft](experiments/01-relations-cropped.png): principal equation cropped, square domain rounded by spline; superseded by repositioned equation and straight domain edges.

Author review remains open: are these enterable worlds, does the interior enclose, do the two transitions feel different, and is the change over 08 meaningful without labels/ruler? No propagation or art acceptance follows from PASS.
