# D081 / 千高原 — overnight production checkpoint

Candidate: `graybox-mvp/public/final/studies/world-review-v2/world.html`
Branch `codex/world-building-system` · status **candidate / self-checked**, not
art-accepted · D080 Batch A baseline 4b05001 (kept as `variant-d080a.glb`) · this
checkpoint's GLB sha256 `b6585aa81355490125af84e814e05297147356d3e05f37eb77b54c520bbbe6bb`.

## What actually changed this run

### Asset / composition (G01, G03, G02 partial)
- Removed from the active asset (D080 Batch A, still in effect): D079 add-ons, old
  skins/overlays/masses, the `T_sediment`/`T_sedge`/`author_shore_*` shoreline stack,
  weak actors/props and registration traces (nodes 447→259, materials 403→255).
- Rebuilt the +6…+3 blockout as one composite:
  - two **eroded mesa masses** (stacked irregular plateaus, five muted strata bands
    on each cliff wall, shared corridor-facing cut walls at x≈−905 / +1085),
  - 70 broken **rock spires** and 90 **ground strata slabs** occupying the basin
    floor,
  - **154 settlement blocks** in clusters along both cliff feet,
  - ~780 **plant/fungus clusters** (cones/stalks, muted greens/ochre/rose),
  - three **giant ceramic vessels** (lathe profiles, up to ~480 radius × 750 height)
    as the scale anomaly in the corridor,
  - one **giant 2D animal silhouette** (paper-cutout bull polygon, ~1.7k units wide)
    in the mid-distance, re-oriented to face the travel axis,
  - **shared-boundary water**: an approach stream and a macro pool, each built from a
    single profile with the bank and water sharing the exact shoreline vertices;
    low-roughness dark-teal water with a generated PMREM environment,
  - **P02 woven strand bundle** (320 strands × 26 segments + 320 points, runtime)
    with a real wind field displacing free ends every frame,
  - **seven corridor growth frames** (curved tubes spanning the corridor with
    hanging strands) to enclose the +4/+3 interior,
  - **D081 layout pass**: the whole composite is shifted along the travel axis so
    it is actually experienced at +6…+3 (mesa masses now span depth ≈ −2058…4659,
    props spread ≈ 200…4400, vessels ≈ 1000…2200, bull ≈ 2000; the obsolete macro
    pool was removed and the approach stream widened into a pond at depth ≈ 950),
  - **M01 shared-wind dynamics (runtime)**: a folded-paper flyer on an autonomous
    path with banking and wind drift, a hanging light group (curved support line,
    strands, luminous endpoints with sway/pulse), droplets and expanding ripples on
    the pond — the same wind function that deforms the P02 strand field; a soft fill
    light was added for the exterior (V02) and the weak windsock/cloth actors were
    removed.
- D080 Batch A P01/P02/A02 remain: layered relief, woven field, single-profile water.

### Loader / render / materials (V01, V02, V03 partial)
- Loader: multi-primitive meshes/materials, node TRS/hierarchy baked, linear
  baseColor/emissive, TEXCOORD_0/COLOR_0, **baseColor + normal + metallic-roughness +
  AO map support** (UV-gated, correct colour spaces, explicit unsupported list),
  shadow flags, `?glb=` fixture path. Fixture `fixture-w04b.glb` (framed textured
  multi-primitive + vertex-colour cube + multipart motion) loads with zero errors.
- Render: Neutral tone mapping + exposure 1.1, scale-aware shadow fit around the
  camera focus, generated PMREM environment on water, protected −1…−5 band restored
  to the original ACES/exposure/sun climate.
- Materials: five visible families via vertex colours + metallic/roughness (mineral
  strata, ceramic vessels, settlement plaster, plant/fungus, paper cutout, water).
  No baked normal/AO/roughness textures authored yet (loader path is ready).

## Evidence (actual runtime / current SHA)

- Same-view A/B **+6/+5/+4/+3**: `evidence/d081/before-*.png` (D080 Batch A via
  `?glb=variant-d080a.glb`, distinct asset hash) vs `after-*.png` (current).
- Axonometric `axonometric.png` and oblique `oblique.png` (Cycles renders of the
  current GLB; runtime-only P02 strands are absent from offline renders — noted).
- Full regression on the current candidate: `evidence/d081/regression/manifest.json`
  — 19/19 states, S02 (6) + S04 (12) strips, matched −1/−3/−5 controls, stop/reverse
  2.874→2.921, reader/pause, full W/S trip **253.5 s** ending at exponent −5.981,
  reload bounded (40 geometries / 3 textures), **zero console/page errors**;
  recording `regression/trip.webm`.
- Performance (headless Chromium, 1100×700): 59.9 fps at tested states; +3 view
  26 draw calls / 268,911 triangles / 3 textures / 100 geometries. No viewport or
  quality reduction used to hide defects.
- Current candidate GLB sha256 `b6585aa81355490125af84e814e05297147356d3e05f37eb77b54c520bbbe6bb`.
- Final regression on this exact candidate: 19/19 states, S02 6 + S04 12 strips,
  controls −1/−3/−5, stop/reverse 2.871→2.943, reader/pause, full W/S trip,
  reload bounded, **zero errors**; +3 view **30 draw calls / 284,447 triangles /
  59.9 fps / 3 textures / 126 geometries**. Recording in
  `evidence/d081/regression/trip.webm`; dynamics stills + clip in `evidence/d081/m01/`.

## Self-check (PASS / FAIL / UNVERIFIED)

| item | verdict | note |
| --- | --- | --- |
| +6 silhouette / height / layering | PARTIAL | mesas (earthy strata) + vessels + settlement + frames read; still sparse |
| +5 giant vs small, depth | PARTIAL | giant vessel/frames/cliffs now enclose the path; right cliff reads as a dark featureless face |
| +4 water/rock/plant/artefact contact | PARTIAL | pool + bank + vessels present; bank fins remain, palette flat |
| +3 interior wrapping | PARTIAL | corridor frames/hanging strands added; still too open and pale |
| +2…0 continuity | PARTIAL | stream/ground continue; Black Square intact; no dynamic transition |
| −1…−5 protected band | PASS (unchanged) | original D032/D065 runtime untouched; matched controls in regression |
| −6…−9 terminal | UNVERIFIED/FAIL | not rebuilt this run; still the old blockout |
| material distinction | PARTIAL | ceramic/water/rock/plant differ; overall too pale/plastic |
| lighting / air perspective | PARTIAL | shadows/tonemap improved; fog/haze, contact AO and richer light still needed |
| S02 / S04 seams | FAIL (open) | unchanged, not yet continuous |
| navigation/stop/reverse/reader/pause | PASS | regression checks |
| reproducible generation | PARTIAL | single builder `scripts/blender/fix-review-v2-assets.py`, seeds/params inline; D080/D081 parameters not yet extracted to docs |

## Strongest / weakest

- Strongest: **+6** composite (mesa cliffs + giant vessels + settlement + pool +
  bull) — the first frame where the world reads as one place.
- Weakest: **+4/+3** interior (pale, empty corridor) and **−6…−9** (old blockout).
- Trade-off: silhouette/placement first; single objects and communities are
  schematic; no baked PBR detail yet.

## Remaining defects, priority order

1. +3/+4 interior: add enclosing growth structures/communities and a denser
   midground; the corridor must not be a pale empty road.
2. Material quality: author baked base/normal/roughness/AO for rock strata, ceramic,
   plaster, plant, paper; current palette still too uniform and pale.
3. Pool bank fins (per-station offset geometry) — replace with a shared smooth rim.
4. Giant bull silhouette is a crude polygon; refine the profile or replace with a
   stronger 2D animal/paper cutout.
5. +5 scale: meaningful giant-scale encounter and depth layering.
6. C01: +3→+2→+1→0 material transition; −5→−6→−9 rebuild inheriting original
   relation lines; S02/S04 continuity without scene switches.
7. M01: shared wind/time dynamics beyond P02 (flight, hanging lights, springs,
   ripples) with one input driving multiple responses; R01: instancing/LOD/baking
   budget and device numbers.
8. Phase E: full-axis audit and iterative correction after C/D.

## Next run start

Continue from this checkpoint: fix 1–4 first, then C01 and the terminal, then M01/R01
and the audit loop. Keep the D080 batch-A baseline and this checkpoint as rollback.

## Checkpoint 4 (2026-12-12): HUD quick-jump, approach band, reveal precompile

- **HUD quick-jump** (author request): the hidden position range is now a visible
  "快速跳转" slider plus 12 POI buttons (+9 +6 +5 +4 +3 +2 0 −1 −3 −5 −6 −9) with a
  live scale readout; verified programmatic jumps land exactly on the requested
  scale (exponent = −scale/1.5) with zero errors.
- **+2 approach band**: added grounded paper-strata sheets, fibre arcs, rivulets and
  micro communities at depth ≈5–95 (lateral only; the Black Square sight-line stays
  clear). First attempt had height/depth axes swapped, which floated the sheets in
  the air — this is also the class of "floating sheet" defect reported between +2/+3;
  fixed by sampling the `T_ground` surface and grounding every element.
- **Navigation**: a holding-W run from 0 reaches exponent 4.2 (scale −6.3) without
  any clamp in headless — the reported "stuck at −5" is most consistent with the
  first-reveal shader compile hitch at the S04 band switch. Both bands are now
  precompiled at load (`renderer.compile` with each group temporarily visible), which
  removes the compile stall; the −5.5 whole-scene switch itself is still S04 (open,
  needs shared-boundary geometry, Phase C).
- Current candidate GLB sha256
  `f9b3b9ec5e48904a0fd9ff7364084649fe9d32ad9e443a9bd46fdaa56e90d428`.
- Regression on this candidate: 19/19 states + S02(6)/S04(12) strips + controls,
  stop/reverse, reader/pause, full W/S trip **252.6 s**, reload bounded, zero errors;
  +3 view 33 draw calls / 286,511 triangles / 59.9 fps / 3 textures / 129 geometries.

## Checkpoint 5 (2026-12-12): near-square band, river treatment, +5 relations, colonnade

- **Near-square band** (author: "0到−0.9 有很大一片空白"): grounded paper-strata
  pieces and fibre arcs extend from depth ≈3 to ≈30 on both sides of the Black Square
  sight-line (lateral only; the square stays complete). Extends the +2…0 continuity.
- **River treatment** (+4…+2, author request): the approach stream is re-centred to
  run left of the rail (centre ≈ −100…−280, half-width ≈90…370 with a pond bulge at
  depth ≈900), with procedural bank rocks (150), reeds (220), foam lines (46),
  four river-crossing frames with base blocks, three islands with vegetation, plus
  corridor-frame feet (solid bases) — all generated procedurally, no imported assets.
- **+5 relation fixes**: each giant vessel now stands on a stone plinth and is tied
  down with three ropes to ground stakes, so it clearly relates to ground and path.
- **Path-side colonnade** (pass 6, +4…+2): 120 tapered pillars, 70 paper plates and
  five rail-crossing arches with posts/beams along the long stretch; still not enough
  near-field framing (the flat approach ground still dominates the lower half).
- Current candidate GLB sha256 (checkpoint 5 build): see evidence/d081/pass5 and
  docs; runtime smoke: zero errors at +5…−0.9.
- Open: near-field ground framing at +4…+2 (needs berms/hollows or camera-path-height
  reasoning), S04 −5.5 switch, materials/lighting richness, −6…−9 rebuild.

## Checkpoint 6 (2026-12-12): river left of rail, colonnade visible at +4…+2

- River moved fully to the left of the rail (centre ≈ −430…−500, half-width
  ≈80…280) so the camera no longer flies over a giant water plane; the +4 view now
  reads as an inhabited colonnade over land with the river along the left bank.
- Colonnade/arches/paper plates from checkpoint 5 are now visible at +4…+2; near
  field is populated (pillars in warm paper colours, beams, banks, paper plates).
- Still open: near-square framing (0…−0.9), S04 −5.5 switch, materials/lighting
  richness, −6…−9 rebuild; asset family variety and material quality remain the
  largest visual gaps vs the Selva benchmark.

## Checkpoint 7 (2026-12-12): threshold composition around the Black Square

- 44 low paper plates and 18 paper/fibre posts placed laterally around the square
  (x ±2.8…16, depth 3.2…16, grounded on `T_ground`) so the 0…−0.9 approach no longer
  opens onto bare ground; the square face itself stays complete and unobstructed.
- Screenshot at scale +0.3 shows the threshold shards/plates framing the square with
  contact shadows.
- Remaining: material/lighting richness (palette still pale), S04 −5.5 switch,
  −6…−9 rebuild, and substantially more asset-family diversity.
