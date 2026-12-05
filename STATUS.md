# Graybox Final Edition — status

Updated 2026-12-05, Asia/Shanghai. Branch: `codex/final-edition-slice`. **Stage 00 complete; Stage 01 iteration 04 implemented and technically checked. Author experience acceptance remains pending.** The author rejected iteration 03's diagram-page expression while accepting that a perceptual layer may be useful. No full-world expansion, release or main merge.

## Experience entry

[The World — local Vertical Slice](http://127.0.0.1:4350/final/index.html) · `node scripts/preview-final.mjs` · double-click `preview-final.command`.

W / ↑ inward; S / ↓ outward; scroll/trackpad shares the same scale axis. Release to settle. Light mouse observation recenters automatically and never changes travel direction. Hold +/− on narrow screens. About/archive reading pauses controls and returns at the same scale.

Current entry: **the black square itself is the perception study**. Different-depth black fronts form a whole image at 10⁰. Light observation reveals seams and cut edges; recentering restores the image. Move inward to open the surface into paper/ink/fiber; reverse to reconstruct it. Move outward to see the suspended place and a whole gathered square. Original diagram remains intact in the archive, linked for full-size reading.

[Paper/Fiber · 01](http://127.0.0.1:4350/final/index.html?study=paper), [Square/Place · 02](http://127.0.0.1:4350/final/index.html?study=square) and [rejected layered-image expression · 03](http://127.0.0.1:4350/final/index.html?study=perception) remain comparisons through the current shared runtime. Exact earlier sources: `26f59c6`, `509050f`, `9acc6e5`. No comparison selector or scale-jump control added to main navigation.

## Actually completed

- Audited repository, branches, dirty work, assets, source metadata and recorded deployment. [Audit and stage gates](docs/final/AUDIT.md).
- Preserved pre-existing changes both as patch/tar in `/private/tmp/graybox-final-preservation-20261205/` and source snapshot commit `827965b` on `codex/archive-pre-final-20261205`. EYES and old prototypes stay in place. main remains at `68c69a6`.
- Established DESIGN, DECISIONS, STATUS, AGENTS, missing-source index and README current entry. No duplicate rewrite of Genesis/EYES history; no invented cross-chat sync.
- Reused vendored Three.js and existing static server. Added optional default entry; historical server still defaults to exhibition. No new runtime dependency, framework migration, network asset or hosted service.
- Two adjacent content anchors: 10⁰ black square ↔ 10⁻³ fiber interior. Four internal representations describe the same material; −1/−2 are generated intermediate structure, not added key worlds or selectable levels. +0.7 is local room to view the existing suspended place from outside, not another key world.
- Iteration 02 follows the author's black-square origin: generated 12-piece unequal planar surface, continuous scale-derived opening/reconstruction, finite offset architectural planes and a sparse suspended exterior. The first paper study remains accessible. [Iteration record](docs/final/ITERATION-02.md).
- Broader reference integration recorded after the author's Kiesler update: direct inspection of saved manual page 9; separate Kiesler and Armitage/Virilio identities; source-by-source mapping of construction, perception, temporal rhythm and archive roles. [Worksheet](docs/final/REFERENCE-INTEGRATION.md). The source-only D009 update preserved World geometry; D010 then tested a bounded translation, whose diagram-page expression was subsequently rejected.
- Iteration 03's diagram/translucent-sheet expression was rejected by the author: the original is a diagram, the page is too crude and unreadable inside the model. Original asset, source commit `9acc6e5`, screenshots and `?study=perception` comparison remain preserved and labeled as a failed expression.
- Iteration 04 removes both side assemblies and source-image texture from the default World. Twelve depth-separated black fronts form the entry square through perspective registration; observation reveals seams/cut edges, travel opens the surface into existing matter, and outward travel gathers the fronts into a whole square. [Iteration record](docs/final/ITERATION-04.md).
- Single continuous exponent, exact frame-rate-independent damped navigation, responsive reversal, keyboard/wheel/trackpad mapping, bounded idle-recentering observation, blur/hidden/dialog suspension.
- Seeded spatial collage: architectural slabs, paper laminae, ink/celluloid planes, strands, grains and visible formula fragments. Scale-derived decomposition/recursion; continuous retirement of oversized layers. Foreground/middle/background and nested target. Temporary slice boundaries stop and allow return.
- First-visit help, current position/scale, read-only ruler, About, six-category source preview, context-loss message, bounded DPR, instanced fibers/grains, shared geometry/textures, disposal and idle rendering sleep.
- Real historical routes and images appear in the source preview. It explicitly identifies itself as a flat index pending the full Evidence Map. No pretend public messages.

## Verification

- Latest iteration 04 reports and reviewed screenshots: [evidence](docs/final/evidence/iteration-04/README.md). Model **9/9 pass**, full browser **17 checks pass**, focused browser **2 contexts pass**; technical checks do not imply author art acceptance.
- `node --test graybox-mvp/tests/final-model.test.mjs`: **9/9 pass**, including projected-square reconstruction, finite physical depth, continuous deformation, outside gathering and exact return, alongside navigation/observation invariants.
- `node graybox-mvp/tests/final-browser.mjs`: **PASS**, 17 checks using actual keyboard, pointer, wheel and narrow-screen hold inputs; both endpoints and reverse; modal/blur suspension; idle rendering; twelve archive items/six categories and their local links; all three historical comparisons. Default asserts no diagram texture or side-plane assemblies.
- `node graybox-mvp/tests/final-perception-browser.mjs`: **PASS**, actual instanced-front projections in normal/reduced-motion contexts. Entry registration error below 0.001 px; observation changes the image with exponent exactly 0; idle restores entry registration. Recorded normal/reduced displacement approximately 3.65/2.16 px at 1440×960. The file retains its earlier test name but now checks the integrated square.
- `git diff --check`: **pass**.
- Previous unchanged-source checks: Python unit tests 5/5, Spark chapter sync, legacy default/exhibition routes, origin/reference provenance checks. Historical reports remain under `docs/final/evidence/`. These are not newly run or promoted to release certification.
- Browser checks reuse the existing EYES Playwright installation and local Chrome; the artwork itself needs no new runtime dependency. Local CPU submission samples are not GPU/FPS benchmarks or device certification.

## Known issues / remaining work

- Iteration 04 is a candidate expression awaiting author experience judgment. Entry seams are subtle, especially on small screens; the paper/fiber interior and overall composition still use temporary generated materials.
- Current range remains 10⁰…10⁻³ with +0.7 local outward viewing margin. These are study endpoints, not the final macro/micro boundaries. No full seven-anchor World, genuine public-board persistence/moderation or final boundary art.
- Evidence Map is a truthful flat source preview. Its 3D layout, orbit/pan/zoom, selection/focus, relationships and full content reader remain Stage 03 work. The original diagram is presently read via its original-image link.
- No backend chosen, account accessed, expense incurred, sound/bilingual completion, real mobile-device validation, public deployment, verified Atlas link, remote push or main merge.
- Earliest original prototype and some original references remain missing. The new studies are not historical reconstructions; [missing-source index](docs/final/MISSING-SOURCES.md) preserves gaps.
- Original `.gitignore`, `eyes/` and `preview-eyes.command` changes remain outside Final Edition commits. History and main stay untouched.

## Author experience gate

Try the entry square while lightly moving the pointer; pause to recenter, move inward into its material and return, then move outward to view the place. Assess whether perception now belongs to the square/material journey, whether the depth and transition read clearly, and whether stop/reverse/observation feel right. These are open experience decisions before Stage 02; passing tests and silence are not approval.

After acceptance: expand the configured seven-anchor World, build the actual spatial archive from real materials, evaluate shared-message hosting and connect the full P0 journey. Creative Direction supplied by the author updates DESIGN and dated DECISIONS.
