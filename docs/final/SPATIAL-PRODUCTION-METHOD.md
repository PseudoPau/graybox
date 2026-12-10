# Graybox Spatial Production Method / v0.2

D056 · 2026-12-10 · Amendment to [World Building System D043](WORLD-BUILDING-SYSTEM.md), not new world definition. Author asks for extraction of visual/construction language, DSH modeling reference and update of the personal production Toolkit. Maintain D032/D042/D045 and D053. Art direction: original flight storyboard plus candidate high-fidelity D056 visual study; see [source and construction reference](D056-SPATIAL-PRODUCTION-HANDOFF.md). No claim that latest generated montage is a physically continuous world or approved art.

## 1 / Why change the method

D055 recorded repeated failure: image generation invents scene identities; geometry-only VTK studies preserve travel but produce repetitive terrain and industrial fixtures; increasing fractures, plate count and texture noise does not improve taste. Author specifically rejects cracked terrain as default, overly spherical or featureless body, too-small revisions, overly literal Finnegan imitation. Author values full-axis completeness and compelling fragments. Borrow the method visible in supplied references — controlled large form, different surface fields, lifted skins, precision contrast, optical diversity, representational layers — not their particular shape, layout or subject. The following language is Graybox's proposed engineering interpretation, not a claim about Finnegan's real tools. No generic DCC/platform rebuild.

## 2 / Eight interoperable operations (language, not eight new engines)

| Language | Meaning / input | Output / possible route | Do not simplify |
| --- | --- | --- | --- |
| Form | authored outline, section, control surface, volume, aperture | manual Blender / curve loft / bounded parametric mesh, F01/K01 | silhouette, actual space and scale relationship |
| Field | host ID, parameterization, masks, direction, frequency, data/source | UV/vertex attributes/shader/baked color, contour or print | registration to host, localized identity, directional visual order |
| Skin | host patch, bonded edge, free edge, displacement, thickness | G04/G01 or DCC offset/trim/loft with closed sides and named anchors | free edge, gap, overlap, real shadow/occlusion, material mapping |
| Assembly | actual graph, support and joint locations, cross-section | G03 or authored GLB modular nodes | support/load path legibility, physical connectivity (not engineered certification) |
| Substance | material ID, optical class, mapping units, macro/meso/micro variation | PBR recipe, texture bake, normal/roughness, selective geometry | matte/transparent/metal/paint/fiber contrast, thickness perception |
| Representation | source object/version, coordinate system, operation and region | section curve, projection, image, label/trajectory with provenance | actual referent; distinction between data and physical objects |
| Dynamics | world time, initial state, bounded parameter and constraint | parametric orbit/deform/flow/hold state; optional physics if needed | independent motion while observer stops, continuity and reversibility of navigation |
| Composition | authored arrangement, camera rail, focal roles, density, light | scene config + GLB + generator presets; DSH implementation within design | relative scale, framing, depth, visual emphasis, empty regions |

L0 macro geometry and real volume; L1 registered surface expression; L2 selective real geometry wherever it changes silhouette, parallax, opening, contact or movement; lighting unifies all three. Never force same optical/texture behavior onto all objects. Smooth, clean, precise and abstract forms are first-class; torn/cracked/eroded is a local condition. Pigment crackle on K01 is motivated by author reference to Malevich and time, not a terrain generator default.

## 3 / Build a scene from authored relationships

Author/ChatGPT controls Form + Composition and which transformations are meaningful; generators and DCC provide construction, not decide subject. DSH may independently solve mesh topology, export, light setup, optimization and runtime validation without changing authored anchor/pose. A skill is a bounded repeatable operation and evidence, not a prompt to make something pretty.

Minimum interoperable data (extend D052/C3, not a new API implementation):
- stable object ID, recipe/version, asset hash, source provenance, coordinate frame/unit, transform; bounds and named local anchors with source; actual connection kind and endpoints
- host surface ID + version, parameterization and domain, seam convention, field ID and material coordinate mapping. Use stable UV or host-local field for moving objects; world field only for intentional world-locked phenomena. Retain color space metadata.
- skin patch from host surface with explicit fixed/free boundaries, thickness, normal/offset direction and contact; no arbitrary floating or intersecting geometry. When topology changes, record correspondence map or invalidate dependent anchors instead of silently moving them.
- representation: source ID/version + local coordinates/region, operation (section/projection/image/sampling), output transform and data provenance. A display line is not a structural tie; a printed map is not literal terrain unless world rule explicitly changes representation. Keep same referent and mark through transition.
- dynamics: seed, t in seconds, initial state, bound, deterministic phase/state; rail parameter separate from time. Navigation stop/reverse does not reset orbit or world history. True evolution and undo semantics are separate future work; no implicit full simulation.
- composition: locked identities and poses, authored light/exposure/color space, ordered cameras and rail mapping, visible objects/focus per frame; state if simplified geometry is baked, instanced or full resolution. Use D053 resource ownership/hashing; no hidden extra scene engine.

These are contract requirements for future implementation, not a claim that current Composite Space Lab supports arbitrary fields or logarithmic rails. Current lab source and test layout examined: G01 and GLB loader, actual named-anchor resolution, debug connection lines, fixed near/far and linear interpolation; don't pass incompatible JSON as existing runtime layout.

## 4 / Toolkit priorities and ownership

| Capability | Reuse / extension | First real evidence |
| --- | --- | --- |
| G01 Stratification | preserve v0.1; local layered section, non-uniform material thickness | use only at authored cut/edge |
| G02 Tension | anchors, fibers and constrained membrane | purposeful attachment, not net draped on tower |
| G03 Assembly | precise support/joint/pipe modules | retained E01 cap details, actual node relation |
| G04 Fold | fixed/free edges, lifted skin, UV continuity | S01 actual shell + K01 peel |
| G05 Pressure | bounded compliant shell, deformation | later shape-specific study, no arbitrary inflated furniture |
| Material v0.2 | local mapping, macro/meso/micro masks, selective wear, directional fields | black coat matched comparison + host/shell optical separation |
| Shared Field | thin utility or DCC bake when first needed; no generic graph system | bounded field on F01/S01, survives transform |
| Shared Skin | extend existing G04 or one offline mesh recipe; no redundant generator | S01 patch, anchors and real gap |
| Shared Representation | extract actual section from sample with source mapping | −6 interface study, only after concrete designed scene |

Four generator branches study/g02-tension, study/g03-assembly, study/g04-fold, study/g05-pressure observed on remote D056; contents not reviewed, not delivered/accepted by inference. Keep independent review. DSH bounded build E01/E02 can use direct authored GLB if generator not suitable; no dependency on all five. Prior G01 visual lab and paper tectonics research remain valid specialist studies, no longer whole-world defaults.

## 5 / Method of production (make, not add framework)

1. Freeze a meaningful candidate, with IDs and exact source, and explicit before/after. Source baseline: E01/E02 v2 source and drawings; 34 canonical frame slots in D056 handoff (original storyboard historically 24). A new frame is a camera state, not a new scene. Baseline is distinct from final acceptance.
2. Authored macro form / camera. Create dimensioned reference elevation/section/plan or explicit equations, check bounds, actual opening and continuous sightline. Preserve camera from accepted local candidate unless author explicitly changes it. A/B new form only.
3. Visual development. Same camera and same light. A = geometry/white; B = geometry + optical classes/fields/light; C = B + true local geometry at focal edges, seams, nodes. If B already creates the required look, don't model additional micro detail. Where C creates real depth or possible traversal, retain it. No requirement to implement each operation in code first.
4. DCC vs native: manual/modeled GLB for tightly authored forms; procedural native for repetition, deformation, generation and interaction; DCC Geometry Nodes optional for repeatable offline assets. Blender Cycles reference, web-compatible PBR/baked maps, validated color management and environment. Record actual production time and visual output for comparison; no renderer rewrite. Baked maps do not preserve live procedural edits, record source .blend or reproducible recipe.
5. Integrate one actual bounded composition using D053 stable Lab or minimal isolated adapter; validate at actual W/S non-keyframes, reverse from same state and stop 10 seconds. Match clips and camera projection; compare real screenshot, not AI image fidelity metrics alone. Use near/far planes/coordinate precision appropriate for each local study, not a huge global floating-point space as assumption. Keep resource disposal, asset hashes, anchors, units, shape and texture mapping. Never hide failed render or failed test.
6. Review before changing design. Before/After/Delta/Preserved, same camera/seed/light except targeted variable. Maintain LOCKED (explicit author-approved constraints), BASELINE (retained candidate files), EXPERIMENT (bounded change). Record separate statuses: design candidate / implemented / technically checked / author accepted / integrated / published. No step retroactively means another was accepted. Author review may accept one part and reject another. Do not overwrite prior versions or quietly swap material identities.
7. Global stitch after local designs: each adjacent handoff records object IDs, source/target frame transform, region/edge/aperture, physical travel vs observation vs representation, joint visibility and motion. Unresolved edges remain explicit; don't fill with unrelated images. Use all 19 states and 15 bridge states for review, additional diagnostic in-between captures as needed. Keep D032 complete-axis baseline, replace only reviewed slices in future authorized work.

## 6 / Immediate plan, real exit conditions

- S0 delivered here: dimensioned two-sheet reference plus JSON, full 34-frame interface table and this method. Not rendered or engine-tested.
- S1 DSH after author forwards: bounded E01 S01 macro surface experiment and E02 coat candidate. Actual before/after GLB + evidence, no integration into formal world. Preserve original v2 geometry/rail except explicit delta, do not start other scenes. No universal palette or industrial theme.
- S2 ChatGPT: review actual S1, choose/revise shape; resolve open −5↔−6 representation, −2↔−1 surface mapping and +7↔+7.5 local placement, +4↔+3 face alignment, +1↔+2 site. These are high-value design problems rather than new generators. No promise of background work; author supplies or requests active iteration.
- S3 after explicit author approval: use selected operation recipes in more than one actual composition to check reuse and adjust interfaces only for evidenced demand. D2 / formal Study 002 remains gated by D054; no auto integration.
- S4 full world: maintain existing 19-state runnable backbone; integrate accepted slices and verify actual +9…−9 and back including non-keyframes. D045 Dec 11 methodology checkpoint reports current results, not a promise of full completion.

Acceptance: compare actual geometry, stable projection and named landmarks; check no accidental intersections and clear rail (document sampled/swept approximations), no resource growth after reload; exact versions, actual test logs; visual review without titles and during random pause; coherent fantasy/physical logic, space identity transformation, composition and optical distinction, originality. Count of triangles, shaders or generator recipes is not a visual quality metric. Record input/output performance and creation effort, not speculative targets. Simplify implementation, not meaningful spatial or artistic complexity.

No paid services, main merge, publication, new engine or destructive cleanup authorized. Update AGENTS/STATUS/DECISIONS after actual evidence.
