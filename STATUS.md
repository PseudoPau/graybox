# Graybox Final Edition — status

Updated 2026-12-05, Asia/Shanghai. Development branch: `codex/final-edition-slice`. **Stage 00 complete; Stage 01 implemented, author experience acceptance pending.** No release or main merge.

## Experience entry

[The World — local Vertical Slice](http://127.0.0.1:4350/) · `node scripts/preview-final.mjs` · double-click `preview-final.command`.

W / ↑ inward; S / ↓ outward; scroll/trackpad on the scene; move mouse slightly to observe; hold +/− on narrow screens. Release to settle. Mouse observation returns to center automatically and does not redirect travel. Help reopens instructions. Read About or archive sources, then close/Escape to return at the same scale. Ctrl+wheel browser zoom is not intercepted.

## Actually completed

- Audited repository, branches, dirty work, assets, source metadata and recorded deployment. [Audit and stage gates](docs/final/AUDIT.md).
- Preserved pre-existing changes both as patch/tar in `/private/tmp/graybox-final-preservation-20261205/` and source snapshot commit `827965b` on `codex/archive-pre-final-20261205`. EYES and old prototypes stay in place. main remains at `68c69a6`.
- Established DESIGN, DECISIONS, STATUS, AGENTS, missing-source index and README current entry. No duplicate rewrite of Genesis/EYES history; no invented cross-chat sync.
- Reused vendored Three.js and existing static server. Added optional default entry; historical server still defaults to exhibition. No new runtime dependency, framework migration, network asset or hosted service.
- Two adjacent content anchors: 10⁰ suspended paper ↔ 10⁻³ fiber interior. Four internal representations describe the same material; −1/−2 are generated intermediate structure, not added key worlds or selectable levels.
- Single continuous exponent, exact frame-rate-independent damped navigation, responsive reversal, keyboard/wheel/trackpad mapping, bounded idle-recentering observation, blur/hidden/dialog suspension.
- Seeded spatial collage: architectural slabs, paper laminae, ink/celluloid planes, strands, grains and visible formula fragments. Scale-derived decomposition/recursion; continuous retirement of oversized layers. Foreground/middle/background and nested target. Temporary slice boundaries stop and allow return.
- First-visit help, current position/scale, read-only ruler, About, six-category source preview, context-loss message, bounded DPR, instanced fibers/grains, shared geometry/textures, disposal and idle rendering sleep.
- Real historical routes and images appear in the source preview. It explicitly identifies itself as a flat index pending the full Evidence Map. No pretend public messages.

## Verification

- `node --test graybox-mvp/tests/final-model.test.mjs`: **6/6 pass** — frame-rate equivalence, stopping distance, reversal, both boundaries, limited observation, deterministic/reversible generation, reduced speed and suspension.
- `node graybox-mvp/tests/final-browser.mjs`: real Chrome + existing Playwright. Final scene run **PASS**, 12 interaction checks, zero console/page/HTTP errors, complete outward-return instance matrices equal entry state. Screenshots and [report](docs/final/evidence/browser-result.json) retained. Sample at outer anchor: 76 draw calls, 17,210 triangles, 13 textures, last CPU render submission ~1.3 ms on this machine; not an FPS/GPU guarantee.
- `python3 -m unittest discover -s tests -p 'test_*.py'`: **5/5 pass**.
- `python3 scripts/sync-spark.py --check`: **pass**, eight fixed source chapters remain consistent.
- Existing-server regression: default `/` still redirects to `/exhibition/index.html`; both legacy and Final Edition HTML return HTTP 200. `git diff --check` passes.
- After the author's new origin note, targeted archive verification **PASS**: seven items in six categories, exact original wording preserved, five original-material links HTTP 200, no page errors. [Report](docs/final/evidence/archive-update-result.json).
- Browser sampling is a local engineering check, not author aesthetic acceptance, GPU benchmarking or cross-device certification. No claim of production readiness.

## Known issues / not yet completed

- The collage uses generated temporary materials; original photography/scans and stronger authorial composition remain to curate. Fiber/lamina proportions and mid-passage rhythm need author playtesting.
- Only 10⁰…10⁻³ exists. The limits are study endpoints, not finished macro/micro boundaries. No full seven-anchor World or real public-board interaction/persistence/moderation.
- Evidence Map is currently a flat, provenance-labeled source preview. Its actual 3D layout, orbit/pan/zoom, relationships, selection and auto-focus remain Stage 03 work.
- No backend chosen, account accessed, cost incurred, sound toggle, bilingual switch, real mobile-device validation, public deploy, Atlas link verification or main merge. P1 mobile/sound/language polish follows stable core P0.
- Browser checks currently reuse Playwright from the existing EYES local installation; plain Node preview has no install requirement.
- Git snapshots and changes are local; historical remote hosting has not been redeployed or live-health verified.
- New author origin: black square → its suspended place → place as an abstract spatial body. Suprematism, Libeskind, Morphosis and Bratton are recorded as reference directions, with original words and source distinctions in [origin record](docs/final/ORIGIN-AND-REFERENCES.md). Runtime source preview includes the attributed transcript; the actual earliest prototype remains missing. Current paper/fiber study is not final entry art approval.

## Author experience gate

Play through 10⁰ → 10⁻³ and return. Evaluate: (1) can the next material/scale be read, (2) does the middle passage maintain depth and continuity, (3) do stop/reverse and observation feel right, (4) is this provisional collage direction worth extending? These are the material experience decisions before Stage 02. Do not infer approval from technical checks or silence.

After acceptance: expand configured seven-anchor World, build the spatial source archive from real materials, then evaluate actual shared message hosting and connect the full P0 journey. New Creative Direction decisions supplied by the author update DESIGN + dated DECISIONS.
