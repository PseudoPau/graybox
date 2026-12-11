# D080 — Procedural World / Scene subtraction and phenomena

Status: SUPERSEDED for execution by [D081 — Visual Production](D081-VISUAL-PRODUCTION.md) · 2026-12-11. Batch A at 4b05001 retained as technical/rollback baseline; visual gate remains open. Twelve phenomena are optional capability inventory, not current tasks or quantity acceptance criteria. Retain procedural principles and historical evidence; do not execute the old sequence in parallel.
Runtime baseline: [917657c](https://github.com/PseudoPau/graybox/commit/917657ce989f5f5a2c0ec38e65c77d1b796bb0e7). D079 failed visual acceptance; +6 and +3 A/B files are byte-identical. Its technical loader/lighting fixes are retained subject to regression. Do not continue D079's architectural detailing as the main task.

## 1. What is fixed, what is free

Fixed: existing world-review-v2/world.html; +9…−9 continuous, reversible perception axis; forward/back/stop and existing FOV/camera/tempo; approximate POI locations and encounter rhythm; full Black Square at +2/+1/0; actual original −1…−5 geometry/motion/projection (including previously approved removals only); terminal distinct from exterior and false calm. Existing S02/S04 transition issues remain to resolve, not permission to rewrite the protected band.

Free: exterior and terminal rough meshes, local silhouettes within the existing spatial envelope, choice of point/line/surface/volume, colors, dynamics, local composition and construction method. D070/D079 geometry is a blockout, not sacred. Author explicitly accepts substantial subtraction/replacement in the active candidate. Preserve old Git versions and research. No main merge, release, branch deletion, paid service or engine migration. D054/D056 formal holds remain for other formal scene work; this is approval to modify the existing candidate.

Author's objective: a coherent world made richly varied by procedural geometry and combinations of algorithms/generators. Prefer a strong point cloud, curve bundle, particle field or simple shape over an unsuccessful surface or solid. The author said “PCD”; for implementation this means procedural generation (PCG) as the working interpretation, with point-cloud/point-based geometry (PCD where applicable) as a valid medium, not a mandatory file format. No requirement that every visible object be a point cloud, or that everything be computed live. Seeded offline geometry is fine. A compact local function, shader, state machine or emitter is equally valid if its behavior is real; do not claim an existing research kernel was used when it was not.

No need to make all POIs equally complex or photoreal. Concentrate effort on the expressive strengths of the chosen medium. Richness means distinct visible phenomena and their interactions, not more triangles, primitive props, random scatter or bigger frameworks.

## 2. Batch A — subtract and re-form (execute first)

Capture the actual 917657c baseline and register exact matched object IDs from the current GLB and runtime. Replace/disable groups reversibly, not just add another layer. Remove old nodes from rendering, shadow, picking and update loops where replaced. adapter.js currently force-enables group children each render; ensure explicit cleanup masks persist and removed geometry cannot return. Preserve baseline URL/commit, shared dependencies and protected original.

| ID | Existing object / region | Required action |
|---|---|---|
| A01 | +6…+3 smooth left/right relief, MS02_F02/F03, related overlapping cut/color bands | Replace weak forms with independent layered reliefs (P01); keep host envelope and rail clearance. Remove serrated overlays; derive layers and color from one source. |
| A02 | T_ground/T_sedge/T_sediment, author_shore_bank/wet and redundant shoreline trials | Replace conflicting visible water/land surfaces with shared boundary from a single profile/mask. Flat stylized water or flow lines acceptable. Remove obsolete strips after replacement; no more stacking patches. |
| A03 | Existing tower plus d079_tower_assembly, d079_layered_cut, d079_tension_skin/ropes | Remove unsuccessful add-ons; keep useful tower silhouette or reduce to node/line structure. No bolt/detail quota. Avoid leaving unsupported pipe ends or floating cut slab. |
| A04 | MS02 lifted/rose skins and +3 canopy | Where the surface is visually poor, replace it with curve/strand groups derived from coherent contours (P02/P08), maintain foreground occlusion/release and clearance. Do not delete approved original interior sheets beyond prior permission. |
| A05 | actor_fence_*, actor_gate_*; scattered ellipsoid rocks; lamp stem/head | Remove or replace weak fence/gate and most generic stones; retain only if a new event needs them. Replace literal lamp with hanging light curves (P04). Stop repair of objects being removed. |
| A06 | windbag/cloth, ring, paper plane/bird motifs | Keep useful identities and locations, replace weak geometry where needed; use P03/P07 behaviors. Confirm exact IDs before changes; existing bird config is not proof of a paper plane. |
| A07 | −6…−9 disconnected plastic tubes, rings, panels and weak props | During batch C selectively replace, preserve terminal layout/rhythm and differentiate from exterior; no arbitrary deletions inside −1…−5. |

Batch A exit: the +6/+5/+4/+3 before/after views must show changed dominant silhouettes, clean boundaries and deliberate line density, not marginal color edits. P01 and P02 must actually be present in the world, A02 cleaned, no visibly redundant overlay geometry. Show one oblique view and same-view captures plus full-axis contact sheet. If a surface cannot be built cleanly, use lines or points with deliberate density instead of another mesh repair. Review before further propagation.

## 3. Twelve approved phenomenon directions (proposed placements; precise local placement by DSH subject to rail/visibility)

| POI | Scale | Actual geometry/behavior and coupling | What must be visible |
|---|---|---|---|
| P01 Layered canyon | +6…+3 | Use sampled contour sections with varied retreat/advance, height, width and curvature, e.g. 20–40 layers as a starting preset; left and right different rules; shared cut boundary, color per layer. G01 if useful or compact algorithm. | Large change of silhouette; visible relief, concavity and stepped strata, not colored stripes or floating boxes. |
| P02 Woven landscape | +6…+5 | Replace weak skin with continuous curves sampled from one field; density gradient, branching or compression; wind field deforms strands. | Coherent spatial volume from lines and visible gaps, no flimsy plastic sheet. |
| P03 Flight | +5…+3 | Small paper plane/abstract flyer on continuous autonomous flight path with banking, speed and wind influence; same wind drives windbag and P02. | Real motion while stopped, a near/far encounter and passage through P08 with clearance, not orbiting the camera. |
| P04 Hanging light group | +5 (and existing lamp positions where suitable) | One curved non-solid support line, hanging strands, varied luminous endpoints, pendulum/phase; respond locally to passing flyer. | Readable silhouette, varied lengths, light pulse and swing; no literal lamp pole needed. |
| P05 Chromatic dark field | +4 or local adjacent pocket | Local dim field with colored point sprites following paths or attractors, local gathering and dispersal. No global black night switch. | Color and depth through moving points, recognizable before/during/after, remains active when stopped. |
| P06 Springs | +4…+2 | Place emitters in actual terrain/water seams, varied pulse, ballistic or simple flow; landing event drives local ripple/flow representation. | Clearly visible jets, descending droplets and water movement; no expensive fluid sim required. |
| P07 Ring fountain | +3…+2 | Repurpose ring as floating emitter, inward/outward jets, opposing impulse changes angular velocity/position, landing feeds same ripple field. | Floating/rotating ring with water jets and feedback; not a stationary torus with unrelated particles. |
| P08 Permeable line curtain | +3 | Replace large dark canopy with dense/sparse strands and opening; P03 proximity disturbs nearby lines then recovery. | Permeable occlusion and release; visible disturbance, no camera blockage. |
| P09 Gathering near square | +2…0 | Sparse particles advect toward a field near square, taper activity as approaching. Do not touch/erode or obscure full square before 0. | Gradually quieter field, complete black silhouette remains focus. |
| P10 Lines become matter | −5…−6 | Sample actual protected original relational curves/anchors and inherit them into terminal strands/skin, thickness and branching change with scale. No fake reconstruction of −5 or scene-wide opacity switch. | Continuous forward/reverse passage, shared identifiable lines across boundary; address S04. |
| P11 Breathing space | −7…−8 | Replace weak inflatable solid with nested curved profiles/line density modulated by slow state; use distinct color/curvature/phase, optional minimal surfaces. | Legible spatial enclosure, slow expansion/contraction, not a generic orange tube. |
| P12 Living drawing | −9 | Derive sparse image/line/point artifacts from actual prior trajectory, ripple and/or contour samples; slow state evolution in quiet composed place. Not a replay of exterior landscape, not a literal menu/book. | False calm; recognizable transformation of real source data, subtle independent motion, distinct space. |

At +9…+7 preserve macro approach and existing useful orbit relationships; optionally simplify weak macro overlays during cleanup and let actual large-scale contour/field changes read from afar. No additional huge POI requirement before the twelve approved ones. At 0 and −1…−5 do not insert extra phenomena just to fill the axis.

## 4. Small reusable algorithms, not a new framework

Use existing Web/Three.js. No Unreal/Unity integration in this milestone; future single-rule engine experiment only if needed. Prefer a few real composable functions over 12 unrelated hardcoded animation loops. Example implementation contract (not required framework):
- contour(seed, host, layer/profile) → geometry or polyline + shared boundary/anchors (P01/P02/P12).
- wind(position, worldTime) → vector, sampled by strand, cloth, flyer, hanging light.
- emitter(origin, direction, rate, lifetime, seed) → bounded particles; hit/landing → ripple events (P06/P07; optionally P05/P09).
- path(time, field) → position and tangent/orientation, used by flight and proximity disturbance.
- strand(anchor, field, time, density) → polyline; actual shared source curves for P10.
- trace/section sampling → data for P12, not screenshots of earlier terrain.

Use bounded budgets, seeded variation, stable IDs, consistent coordinates and per-POI parameters. Use BufferGeometry/Points/LineSegments, instancing or shader as appropriate; avoid one mesh per droplet, per-frame geometry allocation or resource leak. Keep world time independent of camera travel, freeze/pause semantics, bounded simulation step; return/reverse without random resets or camera-attached effects. State can be deterministic procedural evaluation or small simulation. A rule can be temporary without being fake.

Required coupling examples: shared wind genuinely affects P02/P03/P04; P03 proximity actually disturbs P08 or triggers P04; P06/P07 landing drives same ripple state; P10 inherits original curves; P12 consumes actual generated samples. For each demonstrate a single changed input and visibly different downstream result, then restore default. Do not build generic node editor or force all 12 to share one engine. G01–G05 retained as optional research, record actual source/kernel if reused; equivalent local functions fine. No new standalone research as substitute for in-world result.

## 5. Production and acceptance

- Batch A: cleanup, P01/P02 and water-land boundary; deliver actual visibly changed world before proceeding to next batch. Retain before/after assets. Stop for visual review if dominant geometry still looks unchanged.
- Batch B: exterior behaviors P03–P08 together on cleaned world; no arbitrary three-POI cap. Stage related phenomena as a group; no requirement to complete all before showing a useful working batch. Retain P01/P02; use actual motion and shared state, not animated decoration. 
- Batch C: P09–P12, terminal cleanup and real S02/S04 continuity (S02 preserve complete black face prior to entry). Do not alter original protected band to hide seam. Author reviews consequential transition/design decisions. 
- At each batch: show real in-world A/B at affected integer and adjacent intermediate scales, consistent camera/time/viewport and actual current SHA; verify captures really load different assets and compare hashes (identical A/B must be explained, not evidence of improvement). Include representative motion clip showing travel and stop, full-axis regression contact sheet, actual visible defect list, no screenshots of isolated labs as primary evidence. For dynamic coupling show paired state changes and trace IDs; for removal show former object absent from active draw/picking. Keep actual performance/error/resource counts and relevant tests, no fabricated evidence.
- Visual exit: clearly differentiated geometry language (solid/line/point/flow), deliberate density/negative space, legible depth and encounters, distinct POIs, no obvious accidental intersections/z-fighting/foreground blocking. Real-world construction realism is not mandatory for abstract phenomena. No requirement for uniform high precision or asset count. Don't sacrifice existing rhythm for richness or fill every frame.
- Technical exit: whole +9…−9 navigation remains usable both ways, stop/resume and reader/pause work, complete square, protected band same-view comparisons, seam evidence, no new runtime errors or material performance regressions without review. Existing unresolved S02/S04 reported accurately until fixed. 
- Author accepts art, ChatGPT reviews and directs, DSH executes. D078 remains historical defect register, but obsolete construction defects are retired by actual removal/replacement evidence, not mandatory repair. D079 visual gate remains failed; D080 replaces its execution sequence and architectural fidelity gate. All historical source, generators and evidence preserved.

**Start Batch A now. Deliver an actual cleaned and re-formed candidate, not another plan.**
