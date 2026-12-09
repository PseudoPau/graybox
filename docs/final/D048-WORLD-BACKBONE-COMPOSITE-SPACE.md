# D048 / World Backbone + Study 002 — Making & Doing

2026-12-09 · Author approved both directions in Graybox-chat: complete world and high-quality slices in parallel; close Study 001 with one targeted material improvement and begin Composite Space. Baseline D047 `b8546674523dddbd030f0502982119acd67b22f1`. See [S7 interim review](STUDY-001-S7-REVIEW.md), [World Building System](WORLD-BUILDING-SYSTEM.md), D045 and latest STATUS/DECISIONS. D045 retains straight world path, no rush to change +4; Dec 11 is methodology checkpoint, not deadline for full art/world. Preserve all prior routes and evidence. No main merge, deployment, paid service or force push.

## Outcomes and two world tracks

A / World Backbone: preserve completeness of +9…−9, nineteen named scale states, actual continuity and existing playable prototypes. B / Study 002 Composite Space: a high-quality spatial experiment, not nineteen new scenes or another generic tool suite. These are parallel workstreams, ultimately converge through validated reuse. Homepage is a separate design workstream; see [handoff](HOMEPAGE-DESIGN-HANDOFF.md). Existing world/Reference Book rules remain; no free-roam or independent turns in world navigation.

## Parallel ownership, start now

| Package | Owner | Scope / candidate paths | Deliverable |
| --- | --- | --- | --- |
| WB01 World Atlas | DSH | docs/final/WORLD-ATLAS.md + evidence/world-atlas/ | actual nineteen-state inventory and continuity audit |
| WB02 DCC feasibility | DSH | studies/asset-pipeline/ or isolated documented fixture + evidence/asset-pipeline/ | small Blender→GLB→web smoke test if installed; otherwise blocker |
| WB03 Material v0.2 | ChatGPT | toolkit/materials/v2/ and dedicated tests; existing v0.1 untouched | deterministic recipe candidate, selective detail and mapping options, API/test/readme |
| WB04 Study 002 design | ChatGPT | docs/final/STUDY-002-COMPOSITE-SPACE.md + design diagrams | authored spatial brief, anchors, composition/clearance and dependency contract |
| WB05 Study 002 construction | DSH | studies/composite-space/ and own check/evidence/study-002/ | build after WB04 brief; use v0.1 as first baseline, integrate candidate v0.2 after available |
| WB06 new generator | ChatGPT research/code; DSH integration | toolkit/<specific capability>/; separate tests; lab adapter DSH | only after composition identifies real need, likely tension or assembly |
| WB07 validation | DSH runs, ChatGPT reviews, author judges | evidence and STATUS/DECISIONS | reproducible technical results, visual judgment, next integration decision |

Paths are proposed boundaries, not directory migration orders. DSH can start WB01/WB02 immediately, no wait for ChatGPT. ChatGPT owns v2 files; DSH owns scene adapter and actual runtime validation. Coordinate before shared files; fetch, inspect current HEAD and worktree; do not overwrite local changes or eyes/. If another Agent is working on a file, avoid collision; record commit and handoff. Separate short-lived branch only for genuine concurrent conflict; normal pushes on integration branch when disjoint. Homepage work uses separate branch when implemented, no dependency on unfinished world modules.

## WB01 / complete-world audit (first independent task)

Read actual navigation definitions, DESIGN, design constitution, current runtime entries and existing scene indices before listing scale names. Do not derive nineteen independent scene requirements from storyboard images. For each of the 19 existing integer states +9…−9, record exact name and source, corresponding existing entry/scene/anchor or explicit missing, actual run/test/evidence status, visual fidelity vs reference (qualitative), materials/artifacts/geometry, predecessor/successor and actual shared material/coordinate/parameter/representation relation, candidate reuse, known gap and priority. Extra fractional transitions recorded separately. Distinguish runnable/claimed/inspected/untested, not an invented complete world. Note discrepancies between old complete candidates and current HUD/world; identify minimal route to preserve full-axis coverage without rewriting. Use [continuous scroll and flight storyboard](../../graybox-mvp/public/final/studies/continuous-scroll/flight-storyboard.html) and existing scene references; no source fabrication. Report which old content can be reused; no bulk edits to formal world in audit.

## WB02 / DCC capability test (independent, bounded)

Check local Blender actual availability/version (installation may be ongoing, don't install on own). If available, create one small authored specimen with obvious form detail, materials, transforms and units; export GLB, load with Three version-compatible official GLTFLoader/dependencies if needed (D045 permits); check color/normal/roughness maps, scale/axes, mesh counts, load and disposal, actual screenshot, file size, source/provenance and effort. Distinguish geometry nodes/baked data from runtime editability; no claim Blender shader graph transfers intact. Document loader version, license/source, asset path and limitations. If unavailable, record blocker and proceed with WB01; no remote paid tools. This is a pipeline trial, not requirement to rebuild diorama or proof DCC is better.

## WB03 / one targeted material round

Preserve M00–M03 v0.1, geometry hash and historical controls. v0.2 candidate: macro/meso/micro signal separation, spatial masks for selective detail (avoid repeated edge teeth), controlled bump and physical mapping scale, optionally object-space mapping for moving objects. Start with ablation bump off/low and mapping frequency; don't claim root cause from screenshots alone. Matched comparison M00/v0.1/v0.2 at near/far, same light/geometry/seed, second configuration and actual movement of an object if mapping is changed. Validate deterministic generation, bounded inputs/memory, resource disposal, texture stability and normal correctness under supported transforms. Avoid new full shader framework. If improvement absent, retain v0.1/M00 and move on; document why.

## WB04–05 / Study 002 Composite Space

Study question: can independent tools produce a spatially coherent, visually compelling artwork, rather than isolated specimens? Proposed elements: existing layered material as terrain/cut face, shallow water as continuous datum, tension net/fibres spanning real attachment points, one purposeful artificial support/assembly, authored light/atmosphere. Spatial relation matters more than count of assets. Use +4/+3 reference mood and continuity, not literal reconstruction or new approved final composition. ChatGPT provides actual construction diagram, camera frames, arrangement, dimensions/anchors and target parameter ranges before DSH starts detailed construction. Preserve D040/D045: existing world straight path, no modifications to +4 diorama now; independent lab rail may be specified separately. DSH can prepare isolated scene scaffold using existing runtime without choosing final composition, then build v0.1 initial scene from brief and integrate tools. Do not make a new generic editor. Keep controlled visual balance: focal point, foreground/midground/background, density/negative space, coherent scale, material hierarchy and real attachment. Only develop tension/assembly generator if necessary to achieve a specific relation. At least one existing tool reused without rewriting its kernel. Actual continuous travel, intermediate stop/reverse, near/far and non-keyframe evidence, no clipping in tested path.

## Checkpoints / evidence

- W0: D048 docs and review (this delivery). No code/test claims.
- W1: DSH WB01 inventory, WB02 feasibility; ChatGPT WB03 and WB04 independently. Log each delivery, actual base/HEAD, files, commands, limitations, links.
- W2: matched v0.2 comparison in existing lab; bounded one-round review. Parallel first composite scene after brief; record which existing capability works and what is missing.
- W3: implement only required new capability, integrate with authored composition; compare before/after and motion.
- W4: author/ChatGPT judge visual quality AND world completeness/continuity; decide reuse/iterate/hold, no automatic formal integration. Dec 11 checkpoint reports method and real evidence even if W2–W4 incomplete; do not promise deadline completion.

Run existing kernel/material/model/lab/diorama regressions as affected, actual browser checks for new entry, record performance method and resource counts, config/seed/version and screenshot/recording. Never claim author acceptance from tests. Evidence paths above, one dated README per package. Root STATUS describes actual delivery, DECISIONS append source/impact/supersession; DESIGN current only; old work plans remain historical. No fabricated screenshot or source. Author chooses substantial artistic/interaction changes, not routine engineering decisions.

## Immediate DSH instruction

Fetch `codex/world-building-system`, read this file and S7 review. Start WB01 and WB02 in parallel where practical. Report results/push with exact evidence and limitations, without waiting for ChatGPT's material v2 or scene brief. Do not rewrite geometry/material v0.1 or change existing world. After WB04 is pushed, proceed WB05; if blocked report and keep other independent work moving. ChatGPT will author its packages in subsequent active turns, not a background job.
