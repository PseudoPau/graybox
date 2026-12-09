# Study 001 / S5–S6 — Material System and Motion

2026-12-09 · D046 · Next implementation handoff to DSH
Base review: `0e8e1e9cd4211b2e33b5519f80876c3aff17115d`; WP02 delivery: `406f255f9a75ad84e1fadbba2e1f139a738d402a`.
Read [Study 001 plan](STUDY-001-PAPER-GEOLOGY.md), [S4 review](STUDY-001-S4-REVIEW.md), [World Building System](WORLD-BUILDING-SYSTEM.md), latest AGENTS/STATUS/DECISIONS and [WP02 evidence](evidence/study-001/README.md).
Author asks DSH to implement the next phase from this document. Author feedback on WP02: “视觉效果还可以，像是层积盐，一层一层的。我看着还行。” Positive provisional specimen feedback; not acceptance of finished art.
D045 governs: **methodology validation checkpoint 2026-12-11**, not speed or full world completion. Retain D040 straight world path; no +4 scene changes. No new approval loop for the bounded work below.

## Goal and hypotheses

Keep the interesting salt-like identity rather than forcing all geometry to look like paper. Test whether one stable geometry can express recognizably different materials with independent visual controls, and whether those capabilities can be reused beyond a single scene. Preserve a separate untextured control. The final goal remains the visual quality, spatial richness and taste of the flight storyboard; salt is a valuable discovered material, not a replacement for the entire art direction.

H1: same geometry + different material recipes produces distinct material readings (not merely different colors).
H2: combining surface maps, local cavity/contact shading and calibrated light yields a meaningful visual improvement without materially increasing geometry.
H3: near/far continuous movement retains coherent scale, material detail and spatial readability without clipping or popping.
H4: recipes can be instantiated on a second seed/preset without rewriting the shader or scene.

## Scope and ownership

DSH implements S5/S6 in the existing Visual Lab, including material recipe modules and rendering adapter, runs tests and captures evidence. ChatGPT reviews actual outputs, limitations and next decisions after push. Author judges appearance at checkpoint. This handoff explicitly delegates the S5 prototype material implementation to DSH; do not wait for a separate ChatGPT shader. Keep the pure geometry kernel v0.1 and its presets unchanged. Do not create a parallel permanent framework or a new world.

Suggested locations: `graybox-mvp/public/final/toolkit/materials/` for reusable material recipes/maps, `graybox-mvp/public/final/studies/visual-lab/` for existing lab adapter and controls, existing check script plus a focused material check if necessary. Keep renderer-specific dependencies out of paper-geology/kernel.mjs. Use existing vendored Three and preview. New dependencies limited to D045-approved official Three example modules and their compatible dependencies when justified; record version, source/license, import paths and reason. No remote services, paid APIs, Blender installation or publication. Blender was unavailable at WP02; do not block S5 on it or pretend to have a DCC result. An actual locally produced/imported GLB smoke test is optional, separate from material comparison; if unavailable, mark not tested. No force-push, main merge or branch deletion.

## S5.0 — Correct and freeze comparison baseline

- Fetch latest integration branch, inspect worktree; preserve untracked user files. Record HEAD. Run existing kernel and lab checks. Keep D042 world route intact.
- Correct the capture bug: select near immediately before near shot; assert actual camera position, selected UI state, target and FOV; likewise mid/far. Do not overwrite historical mislabeled screenshots silently. Record correction and new captures under `docs/final/evidence/study-001/s5-s6/`.
- Freeze terraced/default seed 20261209 geometry, nominal dimensions, layer colors, camera transforms, viewport (1280×800 or another explicitly recorded fixed size), renderer exposure/tone mapping and studio light for the material-only comparison. Save actual configuration and geometry hash (positions + indices; per-layer or aggregate). Existing smooth-band D042 approximation remains labelled as approximation, not actual D042.

## S5.1 — Three material candidates, one geometry

| ID | Recipe | Visual intent | Candidate implementation |
| --- | --- | --- | --- |
| M00 | Existing untextured control | Shape/color baseline | Existing MeshStandardMaterial, no maps |
| M01 | Mineral / layered salt | Fine crystals/granules, sediment, dry diffuse reflection, subtle local crystalline contrast | Seeded granular color and roughness variation; subtle micro-normal/bump; controlled edge/cavity tone |
| M02 | Paper / pulp | Directional fiber, irregular pulp, matte diffuse surface, distinguishable exposed rim | Seeded anisotropic fiber/grain field, fine roughness and micro-normal/bump; edge grain using appropriate mapping |
| M03 | Clay (stretch, after M01/M02) | Compressed dense fine-grain material, slightly smoother/locally moist | Lower frequency irregularities, less fibrous roughness, restrained wetness variation |

M00–M02 required; M03 optional within the checkpoint. Keep layer base color distribution comparable for M00–M02; avoid achieving differentiation through a palette swap alone. Use restrained detail at macro scale and readable micro-detail near. No exaggerated glitter, gratuitous outlines or uniform high-frequency noise. Preserve the distinctive layered silhouette.

Implement reusable recipes rather than ad hoc per-mesh code. Prefer deterministic local texture generation first; no external assets needed. Record texture source/provenance, map dimensions, seed, color space (sRGB for authored base-color maps, linear/no color space for scalar and normal data), tiling/units, roughness and strength settings. Existing rim UVs are degenerate; use geometry-local/triplanar mapping or split UV seams in the adapter if necessary, keeping original positions and triangle connectivity unchanged for matched comparison. Document any adapter topology/normal changes and distinguish them from kernel geometry changes. Material-only changes must not mutate kernel arrays or shape. If smooth rim normals hide useful structure, compare flat/split normal variants separately, not as a hidden change.

Minimal contract proposal (adapt to actual code): material recipe ID + version + seed + layer base color + explicit mapping scale + parameter set -> reusable material/maps and disposal/ownership contract. Separate recipe parameters from camera, lighting and geometry configuration. Lab should allow switching M00/M01/M02, strength/mapping scale if useful, and export full reproducible configuration. No complex editor.

## S5.2 — Lighting and local depth

After material-only comparison, select a promising recipe and hold it fixed while comparing lighting L0 (existing studio) vs L1 (improved soft key/fill/contact). First try existing shadow tuning, light balance, contact/cavity signals; do not assume postprocessing is necessary. If using ambient occlusion, document whether baked, vertex, screen-space or texture approximation, its source and limits. Keep contrast restrained, avoid muddy black gaps or flattening of strata. Test shadows on/off or cavity on/off as a separate ablation. Three official modules allowed if compatible; do not build an EffectComposer chain merely to use an extension. Keep CPU/GPU resources bounded and dispose owned textures/materials/geometries, including shared-resource ownership.

## S5.3 — Minimum evidence matrix

| Experiment | Fixed | Vary | Evidence |
| --- | --- | --- | --- |
| E1 material identity | default geometry/hash, L0, camera | M00/M01/M02 | near + far for each (6 images) |
| E2 light/depth | chosen material, same geometry, camera | L0/L1 or cavity off/on | near + far (4 images) |
| E3 reuse | recipe parameters and light | second seed or distinct existing preset | near + far (2 images), config/hash |
| E4 optional | same geometry/light | M03 or imported GLB route | explicitly separate result; not required |

Provide a side-by-side contact sheet or index page using actual screenshots, with labels and exact settings. No generated concept images as render evidence. Preserve old captures, label corrected near/far. Record how each material reads, which detail disappears/aliases at distance, apparent strengths and failures, actual elapsed effort if available, draw calls/triangles/texture count and frame timing method/device. Headless fps is diagnostic only. No fabricated metrics or aesthetic acceptance.

## S6 — Continuous movement in the Lab

Add a simple deterministic travel control (W/S or slider/keyboard) along a single lab rail between fixed near/far endpoints; orbit stays separate inspection mode. This is not a change to the world interaction policy. Stop anywhere, reverse exactly, no autoplay required. Fix look direction or continuously look toward the fixed target without independent head turns; record path and clearance relative to specimen bounds/ground. No clipping, discontinuous material swap, visible texture swimming, or hidden geometry cuts. Test with actual input and capture near/mid/far plus a non-keyframe stop, reverse return, short real recording if feasible. Hold specimen/seed/material fixed. Record actual camera coordinates and config. Do not claim world flight validated from lab-only motion.

## Verification and exit

- Run `node --test graybox-mvp/tests/paper-geology.test.mjs`, `node --test graybox-mvp/tests/final-model.test.mjs`, existing `PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright node scripts/check-diorama.cjs`, and lab checks `PLAYWRIGHT_MODULE=$PWD/eyes/node_modules/playwright node scripts/check-paper-geology-lab.cjs`. Extend assertions for material switching, same geometry hash, correct camera capture, exported recipe config, no console/page errors, bounded texture/geometry counts over repeated toggles and actual forward/stop/reverse. Use actual available local browser; record failed or unavailable commands.
- S5 technical exit: baseline preserved; material recipes reusable and reproducible; required E1/E2/E3 screenshots with matched inputs and meaningful visual comparison; no unbounded resource growth. S6 technical exit: actual movement evidence, intermediate stop and reversal, no observed clipping within tested lab rail. If blocked, deliver partial evidence and document blocker instead of expanding scope.
- S7 author/ChatGPT review at Dec 11: judge whether distinct identities, believable material/depth at two distances, expressive control, reusable toolkit interface and real motion collectively support the proposed method. Record pass/partial/fail per hypothesis; actual test pass is not visual acceptance. Do not automatically integrate +4→+3 or other scales. Only after review decide whether to deepen material, change geometry (versioned candidate, preserve v0.1), add DCC, or apply to the world.

## Delivery protocol

Use `docs/final/evidence/study-001/s5-s6/README.md` as dated step log. At each key step record commit, hypothesis, changed files, command/results, config/hash, actual evidence, limits, next action; preserve failures. Update STATUS and append DECISIONS for real decisions, not assumed author approval. Normal push to `codex/world-building-system`; report commit SHA and clickable evidence. Do not touch main or current published site.

**First action:** fix capture and run baseline, then implement M01/M02 with matched E1. Proceed directly to E2/E3 and S6; do not wait for further author input unless a consequential choice or blocker arises. No runtime change or tests are claimed by this planning document itself.
