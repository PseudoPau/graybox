# Study 001 / S7 interim review — D048

2026-12-09 · review of D047 commit `b8546674523dddbd030f0502982119acd67b22f1`.
Sources: [S5–S6 evidence](evidence/study-001/s5-s6/README.md), [manifest](evidence/study-001/s5-s6/manifest.json), actual near/far E1, E2, E3 and S6 screenshots, `toolkit/materials/recipes.mjs` and `triplanar-material.js`. Review from remote code/stills; no independent local browser rerun. D045 methodology checkpoint remains 2026-12-11. This is an early review and approved next direction, not a claim of completed checkpoint or author aesthetic acceptance.

## Review

DSH delivered reusable deterministic maps (M01 mineral, M02 paper, optional M03 clay), world-space triplanar material adapter, material/light/cavity controls, fixed capture verification, exported configuration and reversible lab rail. Geometry hash `09f4ae22c5ebcc46` remains unchanged across M00–M02. DSH reports kernel 6/6, material 5/5, final-model 11/11, check-diorama and lab PASS; 19 shots generated, bounded resource counts, no console/page errors; 6.65-unit lab rail clearance. Earlier mislabeled near capture corrected without deleting evidence. No DCC/GLB trial, world integration or author walkthrough reported.

| Hypothesis | Judgment | Basis / limitation |
| --- | --- | --- |
| H1 same geometry, distinct material | Partial | M01/M02 distinguishable surface variation; both read as repeated edge texture more than convincing separate matter |
| H2 improved material/light/depth | Partial | M00 often cleaner at distance; M01/M02 mechanically striped; L1 softens but depth contribution limited; cavity proxy not clearly beneficial |
| H3 continuous movement | Technical pass, experiential partial | DSH actual input stop/reverse and stills; no independent walkthrough/video review, lab only |
| H4 reuse | Initial same-family pass | second seed, independent recipes, unchanged geometry; cross-construction and moving object mapping untested |

The key issue is distribution of complexity, not quantity: recurring vertical stripes and near-uniform edge detail make the specimen look machined. Keep M00 and v0.1 geometry/material recipes as reference; salt-like appearance is an interesting discovered material, not a defect. Author previously provisionally liked the WP02 specimen; do not transfer this acceptance to D047. M03 unreviewed.

Code-level hypotheses to test, not proven diagnoses: periodic lattice repetition, fixed finite-difference step 0.022 with high-frequency height map and bump scale may contribute to visible banding; triplanar weighting of interpolated normals may amplify rim patterns. World-space coordinates can cause texture sliding on moving objects, and modelMatrix normal transformation is not generally correct under nonuniform scaling. Keep static world mapping option; test object/local-space mapping and correct normals where needed. Compare bump off/low, nonrepeating modulation, macro/meso/micro separation and selective surface detail; no blanket increase in texture resolution. Measure visually at matched near/far and motion, maintain independent map/lighting controls.

## Decision and exit

Author agreed to preserve complete-world development and high-quality slices in parallel, and to bound Study 001 to one targeted material improvement round while starting Composite Space. Methodology is promising/partially validated, not full visual success. Retain all v0.1 modules/presets/evidence; v0.2 is a candidate, no automatic replacement. Next use actual composition needs to select a second generator; do not build G02–G05 sequentially just to fill inventory. See [D048 work plan](D048-WORLD-BACKBONE-COMPOSITE-SPACE.md). Dec 11 review should record actual state and remaining uncertainty, not require a finished world.
