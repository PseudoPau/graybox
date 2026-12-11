# D080 Batch A — subtract & re-form (2026-12-11)

Candidate `world-review-v2/world.html` · baseline D079 **917657c** (variant-d079.glb,
sha256 d599ee50…) · Batch A GLB sha256 **2eaa8e0d1c8bb7e208fce9f3…** (10,387,472 bytes,
vs 13,958,160 before) · evidence `world-review-v2/evidence/d080/`.

Status: Batch A **executed, delivered for visual review**. P01 and P02 are present in
the actual world; A02 is replaced by single-profile shared-boundary water/bank; the
old blockout is removed from the exported asset. Not art acceptance; not propagated
further (D080 stop rule).

## Subtraction (removed from the active asset entirely — not hidden)

- D079 add-ons: 46 `d079_*` nodes (tower/tension skin/ropes/layered cut…).
- Old skins: `MS02_S01_*` (7) and `MS02_S02_*` (5).
- Old overlays: `MS02_C01_*`/`MS02_C02_*` cut bands (10), `MS02_F02_*`/`MS02_F03_*`
  crest/shelf overlays (12), `MS02_L_*`/`MS02_R_*` smooth masses (6), `MS02_W01`
  water plane.
- Shoreline stack: `T_sediment`, `T_sedge`, `author_shore_bank`, `author_shore_wet`.
- Weak actors: `actor_fence_*`, `actor_gate_*`, `actor_lamp_*`, `actor_chair_*`,
  `T_stone_*`, `T_bent_edge_*`, old terrain props (`T_east_cleft_*`,
  `T_exit_shelf_*`, `T_left_spur_*`, `T_west_plateau_*`, `T_witness_bluff_*`,
  `T_lifted_local_landmark`, `T_scrub_patch_*`, `T_tension_edge_*`,
  `T_tensioned_skin`, `T_threshold_datum`, `T_tie_*`), `MS02_R01/R02_*` traces,
  `MS02_B01_charcoal_sample`.
- Kept: `MS02_F01` datum (ground), A01 tower silhouette (A03 allows keeping the useful
  silhouette), `T_ground`, `T_lichen`, birds/cloth/windsock/lens actors, V2 terminal,
  MS01 macro objects.
- Asset counts: nodes **447 → 259**, meshes **446 → 258**, materials **403 → 255**;
  at the +3 view runtime draw calls **74 → 26**, triangles **382,015 → 268,911**
  (bench: 59.9 fps, textures 3, zero errors). Removed nodes are absent from the GLB,
  therefore absent from rendering, shadows and picking.

## Re-form (P01, P02, A02)

- **P01 layered canyon** (Blender, `d080_canyon_left/right`): terraced contour-ring
  masses, 64-point jagged rings with per-ring retreat/advance and thickness variation,
  26 layers left / 18 right with different rules; the corridor-facing sides are clipped
  to a shared cut wall (x ≈ −905 / +1085) so the strata cut face is the corridor
  boundary; per-layer vertex colours; one material. Replaces the smooth L/R masses and
  F02/F03 crest overlays.
- **A02 shared-boundary water/land** (Blender): `d080_stream_water` + `d080_stream_bank`
  (approach) and `d080_pool_water` + `d080_pool_bank` (macro pool) are built from a
  **single profile each**; bank and water share the exact shoreline vertices, so no
  overlapping surface stack remains. Water = low-roughness dark-teal material with the
  generated PMREM environment; banks = vertex-colour wet-to-dry strips.
- **P02 woven landscape** (runtime, `adapter.js`): 320 seeded strands × 26 segments
  (LineSegments, vertex colours) + 320 points over the former left-skin region, with a
  real wind field displacing the free ends every frame (world time; independent of
  camera travel). Replaces the removed lifted-skin/rose-fold surfaces.

## Evidence

- Same-view A/B at +6/+5/+4/+3: `evidence/d080/before-{3,4,5,6}.png` (D079 via
  `?glb=variant-d079.glb`, unique URL, distinct GLB hash) vs `after-{3,4,5,6}.png`.
  Dominant silhouettes changed from smooth mounds to layered cliffs; new pool/stream
  and strand field visible.
- Oblique overview `oblique-overview.png`, canyon detail `canyon-detail.png`, water
  edge `water-detail.png` (Cycles renders of the actual current GLB; runtime-only P02
  strands are not in the offline renders — noted).
- Full-axis regression `evidence/d080/regression/manifest.json`: 19/19 states, S02
  (6) and S04 (12) strips, matched −1/−3/−5 controls, stop/reverse 2.9 → 2.952,
  reader/pause, trip 278.5 s, reload 39 geometries / 3 textures, **zero errors**;
  recording `regression/trip.webm`. Black square intact +2/+1/0 in the 19-state sheet.

## Exit gate

| item | status |
| --- | --- |
| +6/+5/+4/+3 before/after changed dominant silhouettes | **yes** (see A/B) |
| P01 present in the world | **yes** (layered cliffs, corridor cut wall) |
| P02 present in the world | **yes** (strand bundle + wind) |
| A02 cleaned, no redundant overlay stack | **yes** (old shore stack removed; single-profile water+bank) |
| Oblique + same-view + 19-state | **yes** |
| Defects | canyon bands still partly read as bright wrapped strata (needs more concavity/relief); pool bank shows a small comb artifact at the waterline; P02 is pale/localized and not yet wind-coupled to other phenomena; +4 stream still flat/grey; legacy props (`T_lichen`, thin tower) and terminal untouched (Batch C). |

Next: Batch B — P03 flight, P04 hanging light group, P05 chromatic dark field,
P06 springs, P07 ring fountain, P08 permeable line curtain — on the cleaned world,
with the shared wind coupling P02/P03/P04 and ripples from P06/P07. Awaiting
visual review of Batch A before propagation.
