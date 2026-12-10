# Graybox asset inventory — D072 initial register

Status: active index, incomplete dependency/licensing audit. Observed at runtime revision fd5ef18. Do not relocate assets from this index without verifying consumers.

| ID | Asset / source path (relative to repository root) | Role | State |
| --- | --- | --- | --- |
| A-D070 | `graybox-mvp/public/final/studies/world-review-v2/graybox-v2-patch.glb` | Outer +9…0 and terminal −6…−9 | Integrated, author provisionally accepted design; construction repair pending |
| A-D070-MOTION | same folder: `motions.json`, `adapter.js` | Node motion and runtime placement/visibility | Integrated; S04 open |
| A-D070-SOURCE | same folder: `build.py`, `install.py`, `manifest.json`, `geometry-audit.json`, `README.md` | Source/provenance; build.py relies on earlier local production helpers not fully bundled | Retain; rebuildability audit pending |
| A-D032 | `graybox-mvp/public/final/studies/production-recollection/` and its imports/media | Protected original perceptual runtime | Do not move or overwrite; dependency audit pending |
| A-D070-TARGET | same candidate folder: `square-review.jpg`, `outer-review.jpg`, `ending-review.jpg` | Offline model render/design comparison | Not runtime evidence |
| A-D071-EVIDENCE | candidate `evidence/`, `docs/final/evidence/world-review-v2/` | Actual browser stills, video, manifest, defect register | Verified by DSH in PASS 00; not final art acceptance |
| A-STORY | `graybox-mvp/public/final/studies/continuous-scroll/` | Original storyboard and design direction | Preserve target, not runtime |
| A-TOOLKIT | `graybox-mvp/public/final/toolkit/` and existing study/g0* research | Reusable construction/material capabilities | Audit exact consumer and quality before propagation |

D070 GLB: 12,409,388 bytes; SHA256 `a542340cce2e684627d46a0ab7651bc2812587e494735c47d4c71e98b199cd26` per DSH verification. Package no longer needed for normal checkout. Do not commit a redundant ZIP merely for handoff.

Future individual assets use stable ID, editable source + export, units/anchors, material dependencies, source/author/license, used-in node IDs/scale, version/hash, acceptance and validation evidence. DSH can extend this register incrementally as objects are repaired. Existing asset provenance and author-supplied references must be preserved; public redistribution permission is not inferred. No new directory move or binary upload in this documentation pass.
