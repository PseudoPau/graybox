# Graybox Final Edition — status

Updated 2026-12-05, Asia/Shanghai. Development branch: `codex/final-edition-slice`. **Stage 00 complete; Stage 01 iteration 02 implemented and technically checked, author experience acceptance pending.** The author's “继续” authorizes continued study; it is not recorded as full-world or final-art acceptance. No release or main merge.

## Experience entry

[The World — local Vertical Slice](http://127.0.0.1:4350/) · `node scripts/preview-final.mjs` · double-click `preview-final.command`.

W / ↑ inward; S / ↓ outward; scroll/trackpad on the scene; move mouse slightly to observe; hold +/− on narrow screens. Release to settle. Mouse observation returns to center automatically and does not redirect travel. Help reopens instructions. Read About or archive sources, then close/Escape to return at the same scale. Ctrl+wheel browser zoom is not intercepted.

Current entry: **black square at 10⁰**. Move inward to open the surface and enter paper/ink/fiber. Move outward to see the suspended place as a finite spatial body; the local outer margin ends at +0.7. [Paper/Fiber · 01 comparison](http://127.0.0.1:4350/final/index.html?study=paper) retains the original first scene configuration and 0…−3 range using the shared runtime. Exact original implementation: `26f59c6`.

## Actually completed

- Audited repository, branches, dirty work, assets, source metadata and recorded deployment. [Audit and stage gates](docs/final/AUDIT.md).
- Preserved pre-existing changes both as patch/tar in `/private/tmp/graybox-final-preservation-20261205/` and source snapshot commit `827965b` on `codex/archive-pre-final-20261205`. EYES and old prototypes stay in place. main remains at `68c69a6`.
- Established DESIGN, DECISIONS, STATUS, AGENTS, missing-source index and README current entry. No duplicate rewrite of Genesis/EYES history; no invented cross-chat sync.
- Reused vendored Three.js and existing static server. Added optional default entry; historical server still defaults to exhibition. No new runtime dependency, framework migration, network asset or hosted service.
- Two adjacent content anchors: 10⁰ black square ↔ 10⁻³ fiber interior. Four internal representations describe the same material; −1/−2 are generated intermediate structure, not added key worlds or selectable levels. +0.7 is local room to view the existing suspended place from outside, not another key world.
- Iteration 02 follows the author's black-square origin: generated 12-piece unequal planar surface, continuous scale-derived opening/reconstruction, finite offset architectural planes and a sparse suspended exterior. The first paper study remains accessible. [Iteration record](docs/final/ITERATION-02.md).
- Broader reference integration recorded after the author's Kiesler update: direct inspection of saved manual page 9; separate Kiesler and Armitage/Virilio identities; source-by-source mapping of construction, perception, temporal rhythm and archive roles. [Worksheet](docs/final/REFERENCE-INTEGRATION.md). Runtime source preview now includes the attributed reference note and actual manual page. No World geometry/navigation change in this update.
- Single continuous exponent, exact frame-rate-independent damped navigation, responsive reversal, keyboard/wheel/trackpad mapping, bounded idle-recentering observation, blur/hidden/dialog suspension.
- Seeded spatial collage: architectural slabs, paper laminae, ink/celluloid planes, strands, grains and visible formula fragments. Scale-derived decomposition/recursion; continuous retirement of oversized layers. Foreground/middle/background and nested target. Temporary slice boundaries stop and allow return.
- First-visit help, current position/scale, read-only ruler, About, six-category source preview, context-loss message, bounded DPR, instanced fibers/grains, shared geometry/textures, disposal and idle rendering sleep.
- Real historical routes and images appear in the source preview. It explicitly identifies itself as a flat index pending the full Evidence Map. No pretend public messages.

## Verification

- `node --test graybox-mvp/tests/final-model.test.mjs`: **7/7 pass** — frame-rate equivalence, stopping distance, reversal, both boundaries, limited observation, deterministic/reversible generation, closed-square coverage, continuous decomposition, exact reconstruction, reduced speed and suspension.
- `node graybox-mvp/tests/final-browser.mjs`: real Chrome + existing Playwright. Iteration 02 **PASS**, 14 interaction checks, zero console/page/HTTP errors, complete outward-return instance matrices equal the initial outside view. Includes an intermediate-opening screenshot and the paper comparison route. [Latest report](docs/final/evidence/iteration-02/browser-result.json); first-iteration evidence remains in the parent directory. Outer-view sample: 10 draw calls, 242 triangles, 11 textures, last CPU render submission ~0.3 ms on this machine. This is the sparse outside view, not a whole-journey GPU/FPS benchmark.
- `python3 -m unittest discover -s tests -p 'test_*.py'`: **5/5 pass**.
- `python3 scripts/sync-spark.py --check`: **pass**, eight fixed source chapters remain consistent.
- Existing-server regression: default `/` still redirects to `/exhibition/index.html`; both legacy and Final Edition HTML return HTTP 200. `git diff --check` passes.
- First-iteration targeted origin verification **PASS**: exact original wording and five original-material links checked. [Historical report](docs/final/evidence/archive-update-result.json). The iteration-02 full browser run checked its eight-item preview and source routes. After the Kiesler update, the preview has ten items in the same six categories; targeted content/link checks are recorded separately.
- Kiesler/reference content checks **PASS**: 10 items, six categories, eight local source links HTTP 200, separate Kiesler and Armitage/Virilio identities, exact author transcript preserved, no page/console errors. [Report and screenshots](docs/final/evidence/reference-integration/README.md). World entry remains the square at exponent 0; this content-only update did not rerun unchanged navigation tests.
- Browser sampling is a local engineering check, not author aesthetic acceptance, GPU benchmarking or cross-device certification. No claim of production readiness.

## Known issues / not yet completed

- The collage uses generated temporary materials; original photography/scans and stronger authorial composition remain to curate. Fiber/lamina proportions and mid-passage rhythm need author playtesting.
- Key content remains 10⁰…10⁻³, with local outward observation margin to +0.7 in the current study. Limits are study endpoints, not finished macro/micro boundaries. No full seven-anchor World or real public-board interaction/persistence/moderation.
- Evidence Map is currently a flat, provenance-labeled source preview. Its actual 3D layout, orbit/pan/zoom, relationships, selection and auto-focus remain Stage 03 work.
- No backend chosen, account accessed, cost incurred, sound toggle, bilingual switch, real mobile-device validation, public deploy, Atlas link verification or main merge. P1 mobile/sound/language polish follows stable core P0.
- Browser checks currently reuse Playwright from the existing EYES local installation; plain Node preview has no install requirement.
- Git snapshots and changes are local; historical remote hosting has not been redeployed or live-health verified.
- New author origin: black square → its suspended place → place as an abstract spatial body. Suprematism, Libeskind, Morphosis and Bratton are recorded as reference directions, with original words and source distinctions in [origin record](docs/final/ORIGIN-AND-REFERENCES.md). The generated second study explores that direction; it is not a reconstruction of the still-missing earliest prototype or final artistic acceptance.

## Author experience gate

From the 10⁰ square, try moving outward to see its suspended place, then inward to 10⁻³ and return. Evaluate: (1) does the outside read as an abstract suspended place, (2) does the square's opening maintain material continuity, (3) do stop/reverse and observation feel right, (4) is this provisional composition worth extending? These are the material experience decisions before Stage 02. Do not infer approval from technical checks or silence.

After acceptance: expand configured seven-anchor World, build the spatial source archive from real materials, then evaluate actual shared message hosting and connect the full P0 journey. New Creative Direction decisions supplied by the author update DESIGN + dated DECISIONS.

Next reference-driven visual candidate: a few offset translucent image/structural layers that reveal, occlude and realign under finite observation. This is a bounded experiment derived from the reference worksheet; it has not yet been implemented or passed as an experience.
