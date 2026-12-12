# Graybox — current production status

Updated 2026-12-11 · branch `codex/world-building-system`.

## D081 / current production (2026-12-11)

[D081 — 千高原 / Visual Production](docs/final/D081-VISUAL-PRODUCTION.md) active. Author adopts Selva benchmark and direct production. Shape/light/material hard gates, details can be simplified; preserve original planetary approach, navigation, complete square and −1…−5. Rebuild integrated +6…+3 heterogeneous spectacle geography, connect +2…0 and terminal. Start V01–V03/G01/G03 in actual candidate, no standalone ceiling test. D080 Batch A at 4b05001 technically delivered, art gate open: empty +5/+4/+3, weak contour bands/line field, comb bank. D080 twelve POIs are optional methods, no longer schedule. Documentation updated; D081 implementation pending DSH. Author now authorizes unattended Goal Mode through all phases per D081 §6 (self-check checkpoints, no intermediate human approval, final author acceptance pending). Approved AI storyboard is visual intent, not current render; binary not yet in repo.

## D080 / historical production (superseded, 2026-12-11)

[Procedural world: cleanup and twelve phenomena](docs/final/D080-PROCEDURAL-WORLD.md) was active, author approved. D079 runtime at [917657c](https://github.com/PseudoPau/graybox/commit/917657ce989f5f5a2c0ec38e65c77d1b796bb0e7) remains rollback; its visual gate failed, +6/+3 A/B files byte-identical. Preserve route, rhythm, full Black Square and protected original interior; replace weak exterior/terminal geometry with procedural layered forms, curve/point fields and dynamic phenomena. Batch A first: visible subtraction and re-form, P01/P02, shared water/land boundary; then B external events and C transitions/terminal. Current status: instructions committed, actual model changes pending DSH. No local execution by lead.

## D079 / prior lead review (superseded for execution, 2026-12-11)

[Next delivery and acceptance gates](docs/final/D079-INTEGRATED-FIELD-PRODUCTION.md), reviewed at c1654db. W04 basic loader and W05 shadow/tone baseline accepted provisionally as technical foundations, not finished materials/art. Source review identifies vertexColors flag omission, Group/mesh lookup compatibility, first-primitive-only motion, and global tone/exposure override affecting protected band; required bounded compatibility checks. Next deliver actual integrated +6→+3 ensemble with G01/G02/G03, materials/water, actual construction and one dependency chain. Full-axis regression and matched A/B/detail evidence; stop for visual review before propagation. W02/W03 and other D078 items remain open as documented. No new local run by lead.

## D078 / previous lead review (2026-12-10)

[Whole-world audit and W01–W17 corrective backlog](docs/final/D078-WHOLE-WORLD-AUDIT.md), reviewed at [4850bc3](https://github.com/PseudoPau/graybox/commit/4850bc3c108e14adbe37d793b8364640c11985d0). Shore V4 retained as technical candidate, **not accepted**. Definite 7-vertex / 5-stride bank mesh bug, land-side seam and fence/water relationship open. D077 author's visible black exit rejection reopens S02; S04 remains open. Author asks for whole-world structural audit, asset enrichment, material/render fidelity, actual use of research generators and reference methods, and evidence of cross-scale system relationships. DSH starts W01–W03 and may work W04–W06 in parallel; no repeated shoreline-only polishing. Next representative integrated +6→+3 ensemble. ChatGPT source/screenshot audit only, no new browser or Blender execution. Prior records below are history, not current task instructions.

## Active candidate

- D071 PASS 00 integrated by DSH at [fd5ef18](https://github.com/PseudoPau/graybox/commit/fd5ef1897ed127feeab8e47450ed0444eae422d8). D070 GLB and provenance are tracked in the repo; no external package transfer required.
- [Runnable world](graybox-mvp/public/final/studies/world-review-v2/world.html) · [review page](graybox-mvp/public/final/studies/world-review-v2/review.html) · [actual PASS 00 record](docs/final/evidence/world-review-v2/README.md) · [register](docs/final/evidence/world-review-v2/register.json).
- DSH reports real 19-state capture, 252.7 s W/S round trip, no console/page errors, stop/reverse, reader and pause, 59.88 median fps under its test conditions. Complete square at +2/+1/0; original −1…−5 retained, control comparisons at −1/−3/−5 (−1 draw count differs by one). S02 adapter switch hidden at −0.9, original black-face crossing preserved. S04 −5→−6 visible whole-scene switch at −5.56 remains unresolved (45.7 frame difference). S05 art open. This is integrated/technically tested, not full continuity or art acceptance.

## Author review / next action

Author: rhythm meets expectations, but numerous overlaps/interpenetrations, implausible building/assembly, and uncoordinated construction layers. Preserve rhythm and approved perceptual sequence; prioritize actual construction corrections on the existing candidate.

| ID | Status / next check |
| --- | --- |
| S04 | Open: actual shared geometry/material/representation continuity at −5→−6, not visibility swap |
| C01 | Author-reported issue family: unintended mesh overlaps/penetration; locate and quantify examples |
| C02 | Author-reported issue family: supports, connections, assembly plausibility; locate examples |
| C03 | Author-reported issue family: primary/secondary/detail construction hierarchy and inheritance; locate examples |
| S05 | Open for author: terminal false calm |
| V01/V02, N1/N2, O1, D3 | Existing review/technical defects remain as recorded |

Historical next action superseded by D081. Retain defect evidence and same-view checks; D081 permits substantial exterior/terminal re-composition. Preserve D032/D065 exact baseline, complete square and protected −1…−5, straight reversible rail; no blanket removal of deliberate joins or perceptual crossings.

## D081 checkpoint 5 (2026-12-12)

- Near-square band (paper/fibre) fills the 0…−0.9 approach; river re-centred left of the rail with procedural bank rocks/reeds/foam/crossings/islands; +5 giant vessels get plinths and tie-down ropes, corridor frames get feet; path-side colonnade (pillars/paper plates/arches) for +4…+2. All PCG, no imported assets. River moved fully left of the rail so +4 reads as colonnade/banks (checkpoint 6); near-square threshold band added (checkpoint 7); open: S04, materials/lighting, −6…−9.

## D081 checkpoint 4 (2026-12-12)

- HUD quick-jump: visible scale slider + 12 POI buttons with live readout (verified exact jumps). +2 approach band added (grounded paper strata/fibres/rivulets/micro communities, lateral only, Black Square sight-line clear); fixed a height/depth axis swap that floated sheets. Both asset bands precompiled at load to remove the S04 first-reveal hitch (the −5.5 whole-scene switch itself remains open S04).
- Candidate GLB sha256 f9b3b9ec…; regression 19 states + seams, trip 252.6 s, zero errors, +3 view 33 calls/286,511 tris/59.9 fps/129 geometries/3 textures.
- Evidence: evidence/d081/hud/, evidence/d081/regression/; details in D081-OVERNIGHT.md.

## D081 overnight checkpoint (2026-12-12)

- +6…+3 rebuilt as one composite in the candidate: eroded mesa masses with strata walls and shared cut boundaries, rock spires, ground slabs, 154 settlement blocks, ~780 plant/fungus clusters, 3 giant ceramic vessels, giant 2D animal silhouette, shared-boundary stream/pool water, runtime P02 woven wind field.
- Loader gains normal/metallic-roughness/AO maps (UV-gated, correct colour spaces); fixture verified through the candidate path. Neutral+1.1 tonemap, scale-aware shadows, PMREM water reflection; protected −1…−5 keeps original climate.
- Checkpoint 3: composite moved along the travel axis so +6…+3 are actually experienced; added M01 shared-wind dynamics (paper flyer, hanging light group, pond droplets/ripples), fill light, removed weak windsock/cloth. Evidence: A/B +6…+3, axonometric/oblique, M01 stills+clip, 19-state + seams regression (zero errors, 30 calls/284,447 tris/59.9 fps at +3, 126 geometries/3 textures), recording; GLB sha256 b6585aa8….
- Self-check: +6 strongest, +4/+3 interior and −6…−9 weakest; materials pale, pool-bank fins, crude bull, S02/S04 open; C01/M01/R01 and Phase E not delivered. See docs/final/evidence/world-review-v2/D081-OVERNIGHT.md.

## D080 Batch A executed (2026-12-11)

- Old blockout subtracted from the active asset: D079 add-ons, skins/overlays/masses, shoreline stack (T_sediment/T_sedge/author_shore_*), weak actors/props/traces (nodes 447→259, materials 403→255, 13.96→10.39 MB). Removed nodes absent from render/shadow/picking.
- Re-formed: P01 terraced canyon masses with shared clipped corridor cut wall and per-layer colours; A02 single-profile shared-boundary water/bank (approach stream + macro pool) with low-roughness water + PMREM env; P02 runtime strand bundle (320×26 + points) with real wind field.
- Evidence: same-view A/B +6…+3 vs variant-d079 (distinct hashes), oblique/canyon/water details, 19-state + seams + controls regression (trip 278.5 s, zero errors, 39 geometries/3 textures), video; +3 view 26 calls / 268,911 tris / 59.9 fps.
- Defects open: bright band reading, pool-bank comb, pale/localized P02, flat +4 stream, legacy props and terminal untouched. Batch B sequence superseded by D081 — see docs/final/evidence/world-review-v2/D080-BATCH-A.md.

## D079 first integrated delivery (2026-12-11)

- §0 compatibility corrections (fc0f0c8); enhanced fixture passes through the candidate path (textured multi-primitive + vertex colour + motion), zero errors.
- Integrated +6→+3 ensemble in the actual world: tower assembly, anchored tension skin, layered cut, water material/reflection, dependency demo via anchor lift; full regression (19 states, both seams, controls, stop/reverse, reader, trip 270.1 s), 59.9 fps, 382k tris / 74 calls / 3 textures.
- **Visual gate OPEN**: cut floating/detached, tower thin with unsupported pipe end, skin pale/unresolved anchors, five material roles not distinguishable, +4 water flat, heavy +6 shadowing; W16/W17 proofs incomplete. Stopped before scale propagation for review — see docs/final/evidence/world-review-v2/D079-DELIVERY.md.

## D078 W05 baseline (2026-12-11)

- Tone mapping baseline switched to Neutral + exposure 1.1 (ACES washed out the W04 linear-correct palette); overridable via `?tm=`/`?exposure=`.
- Scale-aware shadow coverage: per-frame shadow frustum fit around camera forward focus (R=clamp(camera.far*0.1,12,5000)) replaces the fixed ±8 frustum; cast shadows now exist across scales, 59.9 fps, zero errors.
- Evidence: `evidence/w05/{before-aces-shadow,neutral-shadow}-{scale6,scale2}.png`. Water planar reflection and distant baked contact/AO remain open.

## D078 W02 spatial survey started (2026-12-11)

- Real runtime capture on `95019bd`: 19 states +9…−9 and both seam strips (S02/S04 @0.05 scale), zero errors — `world-review-v2/evidence/d078/`.
- Blender intersection audit: 5,138 AABB candidates → BVH on top 400 → 48 actual-intersection pairs + targeted checks. Confirmed high-impact: 8 fence posts pierce the water band; `T_lichen`×`T_ground` 108; `T_bent_edge_0`×`T_sediment` 22; shoreline cluster 178/57/38 (C03-01 open). Ring×stand 0 (fix verified).
- Register + first repair batch (lichen arch, bent edge) in `docs/final/evidence/world-review-v2/W02-SPATIAL-AUDIT.md`; fence held for third priority; large-mass/orbit pairs need assessment.

## D078 W01 bounded fix (2026-12-11)

- Fixed the definite cross-section stride bug in `scripts/blender/fix-review-v2-assets.py` (7 verts/station but 5-stride face indexing): stride now derived from the declared cross-section, faces per strip = stride-1, assertion on stations×stride. Outward normal now judged by sampling the host side (ground/shore above water) instead of loop winding (CCW left normal was inward).
- Topology validation added and passing: bank 25,606 v / 21,948 f, wet 7,316 v / 3,658 f — 0 unused, 0 degenerate, 0 non-manifold; runtime zero console/page errors. Evidence: `evidence/cases/shore-fix2-{scale2,near,scale4}.png` (broken v4 kept at `shore-v4-scale2.png`).
- Water level follows the authored sloped band (not forced flat). C03-01 remains open (land-side T_sedge/T_ground seam). Per D078: no further shoreline-only trials; next W02 whole-world survey + prioritized repairs.

## Latest DSH iteration (D072 registration)

- Registered actual C01–C03 cases with runtime screenshots and raycast node IDs: C03-01 shoreline staircase (`T_sedge`/`T_ground`/`MS02_W01_level_water_intersection`, +1…+2), C01-01 coincident `MS02_S01_left_lifted_skin_top/_underside` vs `MS02_F02_left_crest` (+5.5…+6.5), C02-01 arch-shaped `T_lichen` with unclear attachment (+1…+1.5). `MS01_orbit_2` sky line verified as an intended orbit ring. Register: [CASES-01.md](docs/final/evidence/world-review-v2/CASES-01.md).
- S04 re-measured: 45.7 frame diff at the −5.56 switch; terminal-vs-original 54–63 across −5.40…−5.96 vs ~5 normal travel → no occluded handoff moment in the adapter alone; needs a shared/inherited boundary asset (design decision).
- One bounded repair attempted (Chaikin boundary relaxation of the water/shore loops, 748 + 1526 vertices); applied cleanly but did not remove the visible steps (T_sedge/T_ground surface overlap) → reverted per D071. Candidate geometry unchanged this iteration; diagnostic pick helper kept.
- C01-01/C02-01/C03-01/S04 remain open with next-batch plans; no main merge/deploy; D032/D065 and candidate assets preserved.

## D072 batch 1 (C01-01/C03-01)

- **C01-01 cleared**: BVH gap 0.0 under every sampled S01-skin vertex over the F02 crest footprint (0 embedded) → intended contact, not penetration; no change.
- **C03-01 refined**: the +1/+2 staircase is the `T_sedge` band edge over the pale datum (the water pool `MS02_W01` is at +6); boundary relaxation moved the edge but left the silhouette steps → next fix rebuilds the `T_sedge` edge as a continuous bank/bevel.
- C02-01 (T_lichen intent) and S04 (shared boundary asset) remain open; candidate geometry unchanged this batch.

## D072 batch 2 (C03-01 attempt)

- Attempted a real geometry fix for C03-01: Catmull-Clark subdivision of `T_sedge` into a derived GLB, verified loaded by the runtime. Matched before/after: localized change in the shoreline band (1,142 px >30) but the staircase silhouette persisted → **reverted**; supplied GLB restored byte-identical (`a542340c…`).
- Diagnostic tooling kept (raycast pick, group exposure, `__noForceVisible` gate); default rendering unchanged.
- Next C03-01 fix is an authored continuous bank/edge between the band and the datum (shoreline construction), not boundary smoothing/subdivision. C02-01/S04 remain open; C01-01 cleared.

## D072 batch 3 (C03-01: two more attempts, reverted)

- Bank-strip attempt (3 loops, 4,944 quads, pale datum material) and lift+smooth attempt (`T_sedge` +1.4, 1,526 boundary verts) both failed to cleanly remove the serrated shoreline edge (the lift read as a floating plate with a jagged shadow) → both reverted; candidate adapter restored to the committed state.
- Conclusion: C03-01 needs source-surface editing of the band + datum shoreline profile, not adapter-level boundary smoothing/subdivision/bank strips/lifting. C01-01 cleared; C02-01/S04 open.

## Morphogenesis Phase A–C checkpoint (2026-12-12)

- Phase A audit: `docs/final/evidence/morphogenesis/PHASE-A-AUDIT.md` lists the segmented/linear geometry in the scene generator (tubes, ropes, arches, foam, banks, cones, boxes, lathe vessels, paper plates) with replacements mapped to the new generators.
- Phase B: independent Morphogenesis Lab (`graybox-mvp/public/final/studies/morphogenesis/`) with 8 experiments and a shared kernel: continuous curves (arc-length + PTF + variable sweep), curl-noise flow fields + obstacles/attractors, multi-source wave field with surface displacement, space-colonisation growth with anastomosis, surface-attached fibres, Gray–Scott reaction diffusion, droplet erosion + SDF smooth-min/subtract + marching tetrahedra, and a coupled experiment. 3 presets × 3 views each, seeded and reproducible.
- Phase C: 72 presets/view screenshots + stats + 4 dynamic clips in `morphogenesis/evidence/`; rejected variants documented (beaded growth chains, dark wave basin, faceted SDF, divergent RD). Open defects: branch tips, SDF silhouette steps at res 52, coarse wave texture, fibre stretch at folds.
- Phase D (scene integration) intentionally not started: per brief it must be an independent variant and must not overwrite the main candidate baseline without confirmation.
- Materials checkpoint `0c8ece6` (real PBR textures in the main candidate) precedes this work.

## Governance (D072)

[Current task and governance](docs/final/D072-PRODUCTION-GOVERNANCE.md) · [scene registry](docs/final/SCENE-INVENTORY.md) · [asset registry](docs/final/ASSET-INVENTORY.md). ChatGPT simplified active docs and logical ownership. No actual geometry, assets, directory paths, branches or runtime modified by this documentation pass. DSH may inspect local dependencies and sizes in parallel without blocking construction work. Physical migration/deletion requires separate review; main/gh-pages unchanged; D054/D056 formal holds remain.

## Historical record

The entire previous cumulative STATUS (including D071/D066/D064 and prior milestones, detailed commands/limitations) remains unchanged in [the exact pre-governance revision](https://github.com/PseudoPau/graybox/blob/fd5ef1897ed127feeab8e47450ed0444eae422d8/STATUS.md). Earlier studies and evidence remain at their existing paths. [DECISIONS](DECISIONS.md) remains append-only. Future STATUS updates replace this current summary and link actual per-pass evidence, rather than continually appending historical task instructions.
