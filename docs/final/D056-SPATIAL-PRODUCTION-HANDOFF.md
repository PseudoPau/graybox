# D056 / Spatial production — construction reference & DSH handoff

2026-12-10 · design candidate, not approved final scene. Author asks to extract the high-fidelity language, provide modeling construction references to DSH and update Graybox's own production method. Parent D055 3121e1c. Original 24-frame storyboard, D032, D042, D045 and D053 lab preserved. No change of formal navigation. D054 design gate stays for D2; this package permits a bounded modeling/visual verification study if author forwards this instruction, not replacement of the world.

## Correction / superseding scope

D056 correction (2026-12-10): author points out the dimensioned sheets diverge substantially from the high-fidelity storyboard. ChatGPT agrees: these sheets/JSON describe prior v2 technical baselines plus a small unrendered delta, not a faithful construction translation of the intended art. Do not use them as high-fidelity construction targets. Hold new E01/E02 visual production on this brief pending a matched visual/construction package reviewed by the author. Preserve all evidence; independent previously approved research and D054 gate unchanged. If already started, retain work as technical study, not final scene. No new runtime changes.

## Read / source provenance

- Original [flight storyboard](../../graybox-mvp/public/final/studies/continuous-scroll/flight-storyboard.html), [D054 redline](D054-STORYBOARD-CONSTRUCTION-REDLINE.md), [D055 archive](D055-CONTINUOUS-STORYBOARD-DESIGN-ARCHIVE.md), [method v2](SPATIAL-PRODUCTION-METHOD.md).
- User supplied five images of Eilís Finnegan's project: landscape general view; continuous pale ground and blue edge; colored directional patches and raised sheets; sheet edge over a relief; interior detail with translucent objects, fine frame, images. Observations only; original author workflow not known. Do not replicate their terrain silhouette, composition, tower arrangement, rectangular board, metal ring, specific printed patches or research content. Earlier generated lookalikes rejected by author.
- Latest generated high-fidelity storyboard: `a_wide_poster_like_high_detail_concept_world_seq.png`, SHA256 d4fad0ab09a849c5879986793e7e81c26c19f9b7a0eb3ac4ff4946ad308e957b. Visible phenomena: layered semitransparent drawings/section planes; white fiber/void/pigment clusters; black crackle and pale cavity; light field with colored exposed edges; slender frame and membranes; atmosphere and asymmetric body with orbits. Not a 3D render; duplicated/missing indices, inconsistent scene identities and unresolved transitions. A source of local visual quality, not authoritative dimensions.
- E01/E02 v2 source `graybox-e01-e02-v2.py`, SHA256 abb0ec1b9b08fd6bf82868c66e1a51103e0459dcd39d9fba57ffb34942863ae7, actual previous local VTK renders and before/after. Author: E01 transition works but form and landscapes too simple; E02 can recall Malevich Black Square, pigment drying crackle, form can improve, no final acceptance. Preserve prior geometry and rail unless delta explicitly recorded.
- Local source archive `graybox-D056-reference-evidence.zip`, 9,671,399 bytes, SHA256 a063ceb9ed14c0da3e53e0ba4acbe85b7a26c61a15ecd015414333777c4f7700: 11 actual source/image files + manifest. Download from chat and extract locally if doing source-exact comparison; not in GitHub. No third-party originals copied. Do not fabricate a remote path for it.

## Drawing index and geometry authority

| Sheet | Contents | Status |
| --- | --- | --- |
| [E01 construction](spatial-production/E01-construction.svg) | Cap XZ parameter-plan, numerical body section, attached shell detail, source rail | v2 baseline + S01 candidate |
| [E02 construction](spatial-production/E02-construction.svg) | Front elevation and actual irregular opening, rail section, local coating stack | v2 baseline + material candidate |
| [Construction JSON](spatial-production/E01-E02-construction-reference.json) | IDs, equations, extents, anchors, source cameras and delta | Design data, NOT loadable Composite Lab layout |

Drawing/JSON units are scene units, right-handed Y-up, original source coordinate system. Existing images are consistently horizontally mirrored by source save function; do not silently alter geometry or orientation to match the mirror. Source exact reproduction uses actual Python source above. E01 cap XZ coordinates are input parameters of surf(), not exact global XZ at every latitude. SVG plan is parametric plan, not a surveyed world plan. E02 section is longitudinal plane at x=3.25, front-plane margin only. Neither is a structural-engineering construction drawing or verified production mesh.

## DSH scope / first build

**One bounded task: E01 S01 + E02 pigment lookdev.** Use D053 stable lab and existing Three/GLB workflow. Do not modify D032/D042, rewrite engine, edit generator branches or create a new renderer. Do not directly trace Finnegan or AI pixels. Do not move baseline assets/cameras. S01 is a real new candidate shape for review, not claimed approved. If source baseline ZIP unavailable, record limitation and reconstruct from JSON as a named approximation; no exact-match claim. Use same coordinates and compare to prior evidence. DSH must not expand to rest of axis before review.

### E01 — new large-scale construction, not another noisy planet

Preserve F01 oblate/asymmetric v2 base, cap W01/P01/A01/D01/L01/B01, orbit geometry and source rail (fixed target, 41°). Improve scale contrast through one major intervention S01: broad attached pale-cyan sheet/shell on visible flank, real offset 0…14, thickness .8, bonded root and free edge. The JSON defines exact parameter domain and geometry. No random terrain cracks, no copy of colored striped mountain. Surface fields: on F01 keep warm ivory as majority; one bounded slate blue/green field along existing basin, one warm muted pink/ochre accent at a cut/edge. Use smooth mask boundaries with selective contour/print direction, not whole surface layered noise. S01 should read as a separate constructed surface, not an atmospheric shell; optional actual atmosphere in second variant only, conform to host, no spherical outline imposed on body. Prove gap and root contact with close view. No actual free water curved uphill: existing W01 is host-conforming blue medium; either label it as a solid/graphic medium (first version), or separately propose locally level liquid with real basin; don't silently change semantics. Keep the original local cap undisturbed; do not add more unrelated industrial elements. A second authored S01 variant may vary only offset or material after baseline capture, not change body and camera together.

Motion: orbit positions use actual time phase, not camera t. Hold 10 seconds (at +9 and +8.5), then reverse rail; phase may advance naturally, geometry and spatial identities remain fixed. Near/far clipping/precision must be tested across 25–850 distance range; source ranges .06–1800, existing composite lab has far 400 and a linearly interpolated rail, so use a bounded isolated adapter with appropriate near/far and log-distance sampling, not pretend JSON works as-is. Avoid a giant flat floor or default water plane occluding the planet.

### E02 — Black Square, not a square doorway

K01 front polygon, shell, opening, white curl, inner profile, I01 pool, I02 lamp, I03 mark, D02 base preserved. Read actual elevations and rail. From −1 to +1, retreat while looking toward interior; front plane crossing at (3.25,1.62,−5), opening top near 3.343. This is not full collision proof; inspect curl, interior lining, floor and entire swept frustum, record approximation. Never replace irregular peel with a regular square window. At 0 preserve black mass; visible underpaint is localized and increasingly readable with proximity. Reference Malevich's 1915 Black Square as material idea, not copying exact painting. Coat fine crackle via existing seeded map, add subtle roughness/normal and narrow warm underpaint as a single candidate material, actual curled edge stays geometry. At far view black remains nearly continuous. No new micro passage claimed. Internal reference composition and opening need author visual review before joining global axis.

### Render specification and comparison

- A: geometry / white material; B: same geometry with authored fields, PBR, light; C: B plus selective actual detailed skin/assembly. Use A→B comparison for material and B→C for geometry delta (if any). For E01 candidate compare v2 geometry vs v2+S01 with same light first; no confounding camera move. E02 compare v2 coat vs candidate at fixed positions.
- Initial design palette (sRGB candidates, not mandatory everywhere): ivory #E7E2D7, blue #9BB9C6, dark #292827, rose #C5A0AA, bronze #B87757, translucent #C5DCE0, support #849580. Use selective saturation; do not force gray or beige everywhere. Base roughness matte .65–.85, metal .35–.5 roughness with metalness as appropriate, pigment matte .65–.85, translucent sample .25–.45 roughness with real thickness. These are initial values not measured physical material. Use consistent color management, HDRI or large diffuse key + fill, ambient/contact shadows and controlled reflection; compare actual output. Blender Cycles offline as look reference and web output with same pose/exposure; do not assert shader parity. No external paid service.
- Capture E01 +7.5,+8,+8.5,+8.75,+9 (extra 8.75 diagnostic) and E02 −1,−.5,0,+.5,+1 at 16:9 plus intermediate states, same camera. Export actual asset GLB/texture maps, light settings, hashes, full geometry identities, camera positions/FOV, parameter files and provenance. Keep real opening/cap relation and source before/after. Runtime real W/S release, stop, reverse (no setter). Check scene bounds, sampled swept camera and near plane, no NaNs, stable resources, errors, frame time. Frame-time budget measure before optimizing; no arbitrary mesh number as art quality. Distinguish actual test from proposed criteria.
- Art gate: silhouette at +9 compelling on its own, +8.5 visibly reveals host and raised sheet, +7.5 preserves existing cap; E02 retains credible interior→edge→black object and selective surface detail. Compare without titles; no reference imitation. No auto-pass, author reviews screenshots + continuous travel.

## Full axis handoff / 34 canonical frame slots

19 integer + 15 half-scale frames, omitting −3.5,+2.5,+6.5 as authored in prior script. Latest generated montage has numbering/timeline errors; this list is canonical candidate indexing, not the rendered montage layout. Each handoff needs source object ID, surface coordinates / actual aperture / representation provenance and next-scene transform. P=physical travel, M=observation/magnification, R=representation transfer. M/R can preserve a referent without claiming Euclidean same room, but never hide a cut as real travel. All non-E01/E02 ranges remain design studies, not DSH build instructions.

| # / scale | View / focus | Movement / inherited element into next |
| --- | --- | --- |
| 01 −9 | quiet reading niche, book, mural | P approach along fixed local sightline; mural ID |
| 02 −8.5 | mural & adjacent analysis sheets | P mural boundary grows, paper edge |
| 03 −8 | same landscape image (whole world referent) | M inspect blue region and its registered image coordinate |
| 04 −7.5 | blue image edge and sheet seam | M same paper, edge / water mark |
| 05 −7 | stain, curled paper, ink | M/R reveal actual adjacent drawn marker; no new unrelated page |
| 06 −6.5 | mark and measured outline coexist | R retain recorded outline and source sample ID |
| 07 −6 | recorded section / analytical diagram | R section corresponds to actual sample, not arbitrary portal |
| 08 −5.5 | sample and section simultaneously readable | R/M transition toward same actual specimen; lavender region |
| 09 −5 | grains and crystal in sample | M widen toward enclosing fiber region |
| 10 −4.5 | grains at intersecting fibers | M same grain/fiber IDs |
| 11 −4 | fiber cross section, lumen | M retreat to connected pore |
| 12 −3 | connected pores and binder | M same pink pigment locus; omitted −3.5 intermediate must remain continuous |
| 13 −2.5 | layered fibers near surface | M expand field, pigment edge |
| 14 −2 | pink ink in white surface | M same I03 pigment mark / mapped UV |
| 15 −1.5 | mark on curved interior skin | M→P reveal I03 and actual room; mapping unsolved |
| 16 −1 | K01 interior, I01,I02,I03 | P retreat toward actual irregular opening |
| 17 −0.5 | front edge and thickness, interior still visible | P same polygon, curl; show overlap during crossing |
| 18 0 | dark front and peel | P K01 front and D02; no regular door |
| 19 +0.5 | complete K01, base, water/ground | P K01 stays; reveal exterior relationship |
| 20 +1 | quiet exterior basin | P K01 and exterior site; global transform unsolved |
| 21 +1.5 | broader pale ground, raised edge | P keep same basin datum and landmark |
| 22 +2 | relief, path and continuous boundary | P follow same edge; no need canyon/bridge |
| 23 +3 | continuous layered surface/relief | P same layer and boundary, − no separate terrain; +2.5 not independent |
| 24 +3.5 | local cut/interface | P cut belongs to +3 host |
| 25 +4 | cut / sheet with real thickness | P same face; original left/right mismatch remains unsolved |
| 26 +4.5 | thin construction near cut | P maintain support/edge relation; omit unsupported mesh |
| 27 +5 | purposeful light membrane/assembly | P shared attachment or visible neighboring structure |
| 28 +5.5 | linear construction and joint | P inherited pipe / orange flange |
| 29 +6 | precise facility joint/support | P same P01/A01 candidate; global attachment unresolved |
| 30 +7 | facility in local composition | P reveal cap around same object; +6.5 not independent |
| 31 +7.5 | E01 local cap | P fixed source rail, P01/W01 remain |
| 32 +8 | broad form, curvature beginning | P same F01 and cap, S01 emerges |
| 33 +8.5 | larger body, surrounding space | P actual contour/field and orbit O01 |
| 34 +9 | designed planetoid and orbits | stop/hold; reverse same rail. World image referent to −8 is narrative callback, not literal physical loop |

Critical open interfaces: −8.5↔−6 diagrams and sample provenance, −2↔−1 mark/UV to internal skin, +1↔+2 site alignment, +4↔+3 common face, +7↔+7.5 cap assembly placement, and global relative scale. Do not fill them by swapping scenes. E01 and E02 are separate local studies and do not establish whole-world continuity. Next ChatGPT design pass: resolve these interfaces using same-object/edge mapping, versioned diagrams and actual local geometry; author judges. No new masterplan.

## Deliverables and ownership

DSH after author forwards: isolated E01/E02 build in proposed studies/spatial-production/ (or existing lab adapter with no incompatible change); evidence/Spatial-Production/D056/ with actual images, config, before/after, GLB and tests. Record limits, actual commit and inputs. ChatGPT owns creative changes and shared method/recipe definitions; DSH can choose technical implementation within them. Four study/g0* branches now exist (observed remote names only, not contents/acceptance); do not merge or duplicate until individual review. No main merge or publish. This is a bounded reference package; no actual new mesh render, code test or art acceptance in this documentation pass.
