# Study 001 / Paper Geology — Making & Doing

2026-12-09 · D044 · Author approved parallel making and stepwise GitHub documentation.
Parent plan: [World Building System](WORLD-BUILDING-SYSTEM.md). Base: `160be351cb0580e7cc8a7f8fc5b663eb356115fa` on `codex/world-building-system`. D042 `2322c8c` remains the visual/runnable comparison. No changes to diorama, current world entry, main, deployment or historical branches.

## Purpose

Make one beautiful, inspectable paper-geology specimen, not another full world. Its macro profile, meso stacked sheets, micro surface, material and light should work together. Deliver artwork + reusable toolkit + evidence. Target: the approved +4/+3 storyboard art direction, not numerical colour richness or exact image duplication. Keep D040 navigation/no clipping in the world; lab camera can orbit for inspection and is not a world interaction change.

## Parallel ownership / integration contract

| Package | Owner | Files | Deliverable |
| --- | --- | --- | --- |
| WP01 Paper Geometry Kernel | ChatGPT | `graybox-mvp/public/final/toolkit/paper-geology/`, `graybox-mvp/tests/paper-geology.test.mjs` | Deterministic pure JS geometry, presets, invariants, API |
| WP02 Visual Lab | DSH | `graybox-mvp/public/final/studies/visual-lab/`, `scripts/check-paper-geology-lab.cjs`, evidence under `docs/final/evidence/study-001/` | Browser runner, same-camera comparison, controls, screenshots, performance |
| WP03 Materials/assets | shared, after first comparison | ChatGPT: toolkit material logic; DSH: lab lights, asset trials and render evidence | Matched material/light comparisons, DCC feasibility |

Use same integration branch, avoid concurrent edits to owned paths. Before writing, fetch and verify HEAD, inspect dirty work, never discard user changes. DSH may start WP02 independently with a local fixture conforming to the interface; replace fixture with real import once WP01 appears. No fake acceptance or result. Root shared docs edits sequentially after fetching latest versions; each package records details in own README/evidence. Normal pushes only; if a genuinely independent branch is needed, record base/owner and review before merging. Do not force push.

### WP01 v0.1 interface (stable for initial lab)

Module `/final/toolkit/paper-geology/kernel.mjs`: named exports `generatePaperGeology(options = {})`, `PRESETS`, `DEFAULTS`, `KERNEL_VERSION`. No Three/DOM/GPU dependency. Coordinate system: +Y up, X along exposed edge, +Z toward viewer; back at negative Z. Specimen centered in X; units arbitrary, default width 12, depth 5, height ~4.6. Output `{version,params,layers,bounds,anchors,stats}`. Each layer: `{id,color,positions:Float32Array,uvs:Float32Array,indices:Uint32Array,topVertexCount,edge:Float32Array}`; triangles outward, closed sheet; top and bottom grid vertices followed by side triangles using same vertex indices (smooth normals across corners if computeVertexNormals; renderer may split creases if desired). Color is sRGB hex. `bounds.min/max` and anchor values are [x,y,z]. Adapter: BufferGeometry position/uv/index, compute normals, MeshStandardMaterial color, shadows; layer groups for picking. No per-vertex color assumed. Lab owns disposal of GPU objects, no global state in kernel. Options width/depth/layers/samples/rows/spacing/thickness/relief/overhang/tear/curl/seed, `preset` string; see actual DEFAULTS/PRESETS for numeric values. Kernel reports actual clamped params only if documented; invalid options throw. Keep stable interface, communicate breaking changes first.

## Key steps / checkpoints

| Step | Owner | Exit evidence | Status at handoff |
| --- | --- | --- | --- |
| S0 baseline + scope | ChatGPT | D043 base, this document, D042 route retained | plan recorded |
| S1 baseline checks | DSH | preview 4350, existing check-diorama and final-model commands, exact outputs | WP02 reports PASS |
| S2 kernel/fixture | ChatGPT / DSH respectively | pure module & tests; lab scaffold imports fixture or kernel | WP01/WP02 delivered; DSH reports 6/6 kernel tests |
| S3 lab comparison | DSH | same camera/light/scale baseline vs new, near/far, 3 seeds, config export, screenshot and console checks | delivered; near evidence correction pending |
| S4 geometry review | ChatGPT | critique from actual renders: thickness, edge hierarchy, curl, layer coherence, silhouette | [reviewed](STUDY-001-S4-REVIEW.md); provisional positive author feedback |
| S5 materials A/B | DSH prototype, ChatGPT review | control/mineral/paper, independent lighting, reuse | [D046 implementation task](STUDY-001-S5-S6-IMPLEMENTATION.md) ready |
| S6 continuous motion | DSH | independent lab near→far path, intermediate stop, reverse, no clipping in bounded camera path; not yet new world | D046 task ready |
| S7 decision & reuse | author + ChatGPT | visual review and recorded accept/reject/iterate; reusable preset and limitations; only then candidate +4→+3 integration | pending |

Every step: note actual commit, entry, command, seed/config, result, limitations, evidence links, next action. Evidence folders must contain real results only. No generated placeholder screenshots posing as render. Tech pass ≠ author aesthetic approval. Use `docs/final/evidence/study-001/README.md` for DSH's dated step log; ChatGPT keeps kernel README and updates shared STATUS/DECISIONS at handoff.

## DSH start instruction (historical WP02; superseded for next phase by D046)

Fetch and switch to `codex/world-building-system` without overwriting local changes. Read AGENTS, DESIGN, STATUS, D043/D044, this file, and the +4/+3 storyboard. Run existing baseline checks: `node scripts/preview-final.mjs` (if port free), `PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright node scripts/check-diorama.cjs`, `node --test graybox-mvp/tests/final-model.test.mjs`. Build only WP02. Reuse vendored Three, existing static preview, no dependencies or new service unless approved. Fixed near/far cameras and lighting, matched baseline (extract actual D042 sheet specimen if feasible without modifying scene, otherwise label an approximation clearly). Controls: preset, seed, thickness, overhang, tear, curl, relief, light toggle; camera mode, reset, config export; avoid complex editor. Show raw geometry vs material pass. Check finite geometry/console, resource disposal after regeneration, actual input, screenshot at intermediate and both distances. Record browser/device, render stats/frame timing method, limitations. Check local Blender availability without installing; if available later make optional DCC sample, no required integration/plugin. Push code and evidence. Do not implement WP01 alternative as permanent fork, rewrite the world, change camera policy, publish, or commit eyes/launcher. Ask author only for substantive art choices; report blockers.

## Evaluation

Taste, diversity, controllability, composability, scale readability, transferability, agent usability. Compare same setup and actual time/effort; no claim that counts or tests measure taste. The user approved this work split, not a specific aesthetic result. ChatGPT can commit its package directly, but cannot start DSH or inspect local browser; author must launch DSH once. Subsequent collaboration uses pushed evidence.


## 2026-12-09 / WP01 first delivery

- Kernel [4261ddf](https://github.com/PseudoPau/graybox/commit/4261ddf8835286b34cd6c91b58ad78adf86aca94), test suite 3ee20c4, API/limits README 8642852. Files in assigned WP01 paths; no runtime changes.
- Same function definitions ran in isolated V8 before upload: three presets passed deterministic/finite/index/oriented-manifold-edge checks. Terraced/fractured each 32,786 vertices and 65,520 triangles; delaminated 42,874 vertices and 85,680 triangles. Expanded Node suite committed but not run; no render or art acceptance. Height-field only, curl constrained, side UV limitation, no exhaustive inter-sheet collision proof, AO or textures yet.
- DSH can now import actual module instead of fixture. Run Node suite first, report any failure without overwriting kernel; proceed with S1/S3. Local DSH has not been started by ChatGPT.

## Current next phase / D046

WP02 delivered at 406f255; S4 review at 0e8e1e9. The active DSH task is [S5–S6 Material System and Motion](STUDY-001-S5-S6-IMPLEMENTATION.md). D045 sets 2026-12-11 methodology checkpoint and retains straight world path. Follow D046 rather than the historical WP02 start instruction; implementation pending.

## D048 / next stage

D047 S5/S6 delivered; [S7 interim review](STUDY-001-S7-REVIEW.md) records partial methodology validation, not aesthetic acceptance. Author approved one targeted v0.2 material candidate and parallel World Backbone / Study 002 work. [D048 plan and ownership](D048-WORLD-BACKBONE-COMPOSITE-SPACE.md) supersedes D046 as active task; preserve all v0.1 assets, evidence and history. Dec 11 checkpoint remains. No new implementation claimed.
