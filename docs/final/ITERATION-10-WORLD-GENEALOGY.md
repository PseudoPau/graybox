# Iteration 10 — World Genealogy Pass

Production window: 2026-12-05–06, Asia/Shanghai. Author brief: Iteration 10, after author playtesting / Creative Direction's assessment of 09. Base: `b6504fe` (09 implementation `649e995`). **Complete low-fidelity journey for review; not artistic acceptance or public release.**

## Experience and delivery

[Current full World](http://127.0.0.1:4352/final/index.html) · [09 preserved](http://127.0.0.1:4352/final/index.html?study=spatial) · [08](http://127.0.0.1:4352/final/index.html?study=rhythm) · [previous full World](http://127.0.0.1:4352/final/index.html?study=world).

Start at 0. S/↓ retreats to +9, W/↑ enters to −9; wheel/trackpad share that axis. Release to stop; limited observation recenters. No forced playback, scale jump or free roam. `&ui=0` is for hidden-overlay review; `&debug=1` is read-only.

The independent 4352 preview runs the existing Node server with real local persistence/manual review: `GRAYBOX_FINAL_PORT=4352 GRAYBOX_ENABLE_LEDGER=true node scripts/preview-final.mjs`. The 4350 process remains running with its backend disabled; both serve the same source files. Historical configurations remain explicit query routes. No framework, renderer, library, service account or external hosting was replaced/introduced.

- [Standalone full genealogy SVG](evidence/iteration-10/world-genealogy.svg).
- [Actual screenshots, full journey and two focused clips](evidence/iteration-10/review.html).
- [Evidence/provenance/test index](evidence/iteration-10/README.md).

## Seven worlds, nineteen states, six render roots

| World | States | Actual relation / construction |
| --- | --- | --- |
| Extent, +9 | +9 known boundary; +8 artificial universe; +7 whole organization | Sparse offset constructed fragments; selected containing unit surrounds the **actual** smaller organization root. |
| Organization, +6 | +6 megastructure; +5 woven connections; +4 building sections | Asymmetric frame/bridge structure and connecting lines; the central constituent is the **actual** terrain root. |
| Terrain, +3 | +3 relief; +2 cut/canyon; +1 recognizable place | Cut banks and interrupted strata surround the **actual** site/black object. Same diagonal/cantilever references remain recognizable on approach. |
| Object, 0 | 0 black square; −1 opening surface; −2 ink/fiber | Original seeded square partitions become a layered black material object. Printed K develops from a surface projection into its actual internal carrier while patches peel; no square portal. |
| Matter, −3 | −3 enclosure; −4 sections; −5 samples/order | Existing 09 lamina function, same seed 23; attached fibers, membranes and K carrier. Filled bands geometrically retract onto their own section coordinates. |
| Rules, −6 | −6 cognition/generation; −7 residual signs; −8 anticipated human surface | **Same −3 root/data**, not a new math scene. Sections, samples, curved formulae and K-derived square frames. Glyphs physically separate before fading. Named ledger already approaches from depth. |
| Human, −9 | −9 visitors’ ledger | Existing physical ledger geometry/face, spatial nameplate and actual reader. Letters/lines give way to human expression; this final continuation is a family relation, not falsely claimed identical geometry. |

The seven semantic worlds are explicit in `genealogy-config.js`; nineteen names remain the UI/navigation nodes. Six lazy roots avoid duplicating matter as an unrelated representation scene. Ordinary states change through scale, cropping, overlap, enclosure and visibility; not every integer triggers an event.

## Concrete inheritance

**Containment.** The first four links use `childScale = .1 × parentScale` at every coordinate. All focal origins share the navigation axis. Next worlds are present inside the selected constituent before becoming environments; no one-shot transport. Visual coordinate spacing is artistic: these are .1 local maps, not a claim of literal 10³ physical magnification.

**Object → matter.** Reuse `squareRecords(11)` for opaque surface partitions. The amber imprint samples the same `K(t)` as the internal carrier. Its projected surface curve morphs to `.1 K(t)`, including the tube surface. At the merge, actual parent/child world-space vertices coincide (browser-verified). The duplicate imprint retires just before coincidence to prevent depth conflict; patches and the material kernel remain actual geometry. The interior is already inside the object, not inserted behind a ring.

**Matter → representation.** Reuse the exact existing `laminaPoint` equation:

`x = side · (a + .28 sin(.48z + φ) + .13 cos(2.4u + .2z))`, with y=u.

Four sheets × six authored section centres create 24 skin bands. A band's z parameter contracts toward its own centre; that centre's geometry remains fixed throughout. The roof/floor retract geometrically. The 336 fiber/sample positions come from the same kernel and seed. Their extracted sections and coordinates retain original positions; the −6 world is not a copied outline object or independent chart surface.

`K(t) = (.32 sin(.75t), .48 cos(.45t), t)` is both the internal carrier and the source of generated square sections. `C(t,q) = K(t) + r(qx,qy,0)` uses q in each section frame's local square domain. Size grows from the extraction value; local frame orientation is additionally `.3 × extraction × sin(t)`. These are directly configured/generative parameters, not an inverse solver or inference about physical material laws.

**Spatial media.** Canvas ink has no backing rectangles. Each string is one mesh containing separate transparent glyph quads arranged along a depth-varying path, anchored to K or actual sheet samples. Printed strings grow from small imprints, curve/tilt among structures and occlude/parallax normally. In the residual interval glyph-index offsets physically separate characters before alpha retires them. Key K/C expressions are readable; side coordinates/long wall formulae can function as spatial material. No SDF/font dependency, expensive text meshes or formula-particle cloud.

## Score and motion

Keep `experience-score.js` unchanged. `genealogy-model.js` retimes its two events to 0→−3 disclosure and −3→−6 extraction. Existing pressure, illumination, FOV, depth and local pulse remain scale-derived. An authored visual-coordinate map gives the cognitive interval more time to transform rather than simply magnifying everything; the visual path is monotone and reversible. Debug distinguishes inherited local pulse from actual coordinate derivative/gain.

Outer intervals establish sparse extent, organization, cut terrain and recognizable place; inner intervals peel, enclose, extract, generate, release and arrive. Background/light changes support actual spatial changes. Navigation speed is .55 exponent/s, reduced .32; input integration/stop/reverse remain the existing exact-exponential system. Full recorded +9→−9 traversal is about 33 seconds. Duration is an observed comparison, not a mandatory playback or final artistic timing decision.

## Experiments, failures and tradeoffs

1. First full-axis run: equal vertical black strips still resembled shutters and approach was too dark. [Actual frame](evidence/iteration-10/experiments/01-dark-shutter-approach.png). Replaced by existing unequal square partitions and the same-data K surface imprint/morph.
2. First extraction: retained roof/floor occupied too much view and pushed K offscreen. [Actual frame](evidence/iteration-10/experiments/01-clipped-rule-and-roof.png). Retracted membranes geometrically and moved key text within the inherited carrier frame. No independent math-page insertion.
3. Exact imprint/carrier agreement exposed a real depth conflict when both tube surfaces were drawn. [Actual frame](evidence/iteration-10/experiments/02-coincident-carrier-depth-conflict.png). Retire the duplicate imprint before coincidence; retain the actual internal carrier. Coordinate correspondence is still tested with the hidden source mesh.
4. First full recording traversed all nodes, but the return check timed out after ledger editing. [First failed report](evidence/iteration-10/experiments/first-browser-result.json). Explicitly restore canvas focus when closing a reader; fixture waits for the close event before holding navigation. Final full return and ledger tests pass. No failed run is relabeled as PASS.
5. The old unit check assumed default key `world`. Default is now explicitly `genealogy`; legacy `world` remains a separate configuration and browser route. Updated the assertion/test entry rather than removing historical coverage.

## Actual engineering cost and limits

Four small runtime modules (239 lines at delivery: config, pure genealogy/kernel mapping, handmade scene adapter, real API reader) plus narrow hooks in the existing renderer/config/app. No engine migration, editor, generalized graph system, timeline, physical simulation, inverse fitting or new runtime dependency. One new script draws this specific archival SVG from the authored configuration; it is not a runtime graph/layout tool.

Existing renderer/material ownership, lazy roots, canvas maps, shared box/grain geometry, instancing and disposal remain. 336 fibers and 336 sample markers use two batches. The 24 skin bands update about 2,808 positions per extraction change; roof/floor use transforms. Glyphs are per-string geometry, not per-character objects. The surface imprint uses a bounded native morph target. Recorded resource/call limits are in the evidence index; they are not a GPU benchmark.

This is a complete **low-fidelity genealogy**, not final aesthetic polish. External containment carriers are still schematic frames/slabs and can feel like visible scaffolding; some ordinary nodes primarily change view/scale. Surfaces are simple procedural material, with near texture stretch and no new shadow/AO pipeline. Key material correspondence is exact, but ordinary details and the rules→human connection are family-level authored relations. Some formulae crop/foreshorten or are occluded intentionally; key reading still needs author judgment. Finite overlap still uses opacity for retirement, alongside geometric disclosure/retraction/glyph separation; this is not an opacity-only transition.

## Real ledger and outstanding release work

The new reader uses only the existing API. Empty approved results are genuinely empty. Submissions persist as **pending**, with signed timed challenge, server validation, replay/rate/honeypot/link controls and explicit human approval. Browser text uses textContent; no signature/message HTML execution. Reading/typing pauses navigation, exiting restores it. Actual review storage received **zero test posts**; submission/moderation tests use an isolated temporary store/origin, removed after checking disk reopen.

Local Node/durable disk/manual review costs no new provider account or recurring service fee. Keep the process/store and back it up; single-process storage/manual moderation are maintenance responsibilities. Public TLS hosting, production durable storage/backups/edge abuse controls, provider fees/permissions, independent public URL, Atlas/Spark verification and release still remain. See [backend limits](MESSAGE-BACKEND.md). No main merge or formal publication.

## Technical checks and author gate

[Current actual reports/media](evidence/iteration-10/README.md). Check coverage includes all nineteen nodes, both events' phases, actual mesh inheritance and section positions, stops/reverse, observation, reader pause/return, early ledger, lazy disposal bounds and narrow/reduced smoke. Separate real browser submission/approval tests run on temporary data. Historical 09 and former full World are retained and checked separately.

Author review now concerns the **whole journey**: identifiable adjacent relationships, entering an object, representation growing from matter, spatial text, global hierarchy/rhythm and both boundaries. Technical PASS is not artistic acceptance. Evidence Map restructuring remains parked; this archive is ready for later curation.
