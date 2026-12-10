# D072 iteration 1 — actual C01–C03 case registration and S04 analysis

2026-12-10 · owner DSH · branch `codex/world-building-system` · base `1e3e4b9`
Active candidate: `graybox-mvp/public/final/studies/world-review-v2/world.html` ·
Evidence: `graybox-mvp/public/final/studies/world-review-v2/evidence/cases/survey-*.png`
(actual browser captures, 1280×800, HUD hidden)

## Method

Runtime survey of the active candidate at scales +6…0 and −6…−9 with the world's
fixed rail camera; node identification by raycasting from the actual camera
through the exact screen pixels of the visible issue (`window.grayboxV2Pick`,
a diagnostic added to the candidate adapter). Node names are the stable names of
the supplied GLB. VTK/offline renders are not used as runtime evidence.

## Registered cases

| id | family | node ids | scale interval | affected surfaces / supports | observed | status |
| --- | --- | --- | --- | --- | --- | --- |
| C03-01 | shore band / datum continuity | `T_sedge` (band edge) over `T_ground` / `MS02_F01_pale_continuous_datum`; the separate water pool `MS02_W01_level_water_intersection` is visible at +6 | +1.0…+2.0 (also +4) | the `T_sedge` band edge pressed onto the pale datum | staircase silhouette where the `T_sedge` band edge overlaps the pale datum; the band edge is not a continuous bank. Boundary-vertex relaxation moved the edge but did not remove the silhouette steps → the visible step is the band edge/surface relation, not the water mesh | **open** — next fix rebuilds the `T_sedge` edge as a continuous bank/bevel (surface construction, not vertex smoothing) |
| C01-01 | coincident surfaces / possible penetration | `MS02_S01_left_lifted_skin_top`, `MS02_S01_left_lifted_skin_underside`, `MS02_F02_left_crest` | +5.5…+6.5 | lifted skin root/edge against the crest | BVH raycast from above onto the crest at every skin vertex over its footprint: 18 sampled vertices, gap min/p10/median/p90/max = 0.0/0.0/0.0/0.0/0.0, **0 embedded** → the skin sits on the crest surface (intended contact, not penetration) | **cleared** (not a defect; no change) |
| C02-01 | construction/attachment plausibility | `T_lichen` | +1.0…+1.5 | arch-shaped lichen on the mound | large arch-like form with no visible attachment to the mound; role/attachment intent unclear | **open** — author intent needed; not deleted to avoid removing intended terrain detail |
| S04 | cross-scale seam | adapter outer/final groups | −5.4…−6.0 | whole-scene visibility switch at −5.56 | measured frame diff 45.7 at the switch; terminal-vs-original diff is 54–63 across the whole −5.40…−5.96 range versus ~5 for normal travel, so no occluded handoff scale exists in the adapter alone | **open** — needs shared/inherited geometry between the original −5 exit and the terminal entry (asset/design work) |

Verified non-defect: the thin line crossing the sky at +6/+4 is
`MS01_orbit_2`, the intended orbital trajectory ring — identified by raycast,
not "fixed".

## Verified non-defects this iteration

- **C01-01 cleared**: the S01 skin is in intended contact with the F02 crest (BVH gap 0.0 at every sampled vertex, zero embedded). No geometry change made.
- **`MS01_orbit_2`** sky line: intended orbital ring, not a defect.

## Repair attempts and reversals

- **Continuous bank strip (C03-01, third attempt, reverted)**: built a bank
  ribbon along the Chaikin-smoothed `T_sedge` boundary (3 loops in the approach
  section, 4,944 quads) from the band edge down/outward 2.2 × 1.6 units in the
  datum's pale material. It added geometry without removing the serrated edge
  (the bank follows the same edge and is pale-on-pale) → reverted.
- **Lift + smooth (C03-01, fourth attempt, reverted)**: raised `T_sedge` by
  1.4 units so its own boundary becomes the visible edge and Chaikin-smoothed the
  band boundary (1,526 vertices). The result reads as a floating plate with a
  serrated shadow under it — worse than the original → reverted.
- Conclusion after four bounded attempts: the staircase is the surface
  intersection/edge between the band and the datum; it can only be removed by
  editing the source surfaces (band + datum) as a proper shoreline profile, not
  by adapter-level boundary smoothing, subdivision, bank strips or lifting.

- **T_sedge subdivision (C03-01, second attempt, reverted)**: Blender
  Catmull-Clark subdivision (1 level: 10,380 → 58,605 verts) of `T_sedge`,
  exported as a derived GLB (14.1 MB, node names preserved, 181 V2_ nodes
  intact) and loaded by the runtime (verified 14,136,724 bytes served). Matched
  runtime diff before/after: mean 0.02, 1,142 pixels >30 in the shoreline
  region (bbox x 0–992, y 433–689) — the band edge changed, but the staircase
  silhouette persisted. Cost +1.7 MB and +38k triangles for no verified visual
  fix → **reverted**; the original GLB (`a542340c…`) is restored byte-identical.
  Cause: the visible step is the band/datum surface relation, not the band's
  boundary resolution.

- **Shoreline boundary relaxation (C03-01)**: Chaikin smoothing of the closed
  boundary loops of `MS02_W01_level_water_intersection` (748 vertices) and
  `T_sedge` (1526 vertices, 5 loops). Applied cleanly, zero runtime errors, but
  the visible staircase remained: the steps are the overlap between the
  `T_sedge` surface and the `T_ground` datum, not only boundary vertices.
  **Reverted** per D071 "revert ineffective changes". The diagnostic pick
  helper was kept in the adapter for the next batch.

## Next batch plan

1. **C03-01**: rebuild the shore band as a continuous bank from the actual water
   level (edit the `T_sedge`/`T_ground` surface relation, or author a bank strip
   along `MS02_W01`), then verify at +1/+2. Do not hide with clipping/fog.
2. **C01-01**: render a close-up and section of the S01 skin against the F02
   crest (offline GLB section) to distinguish intended contact from penetration
   before changing geometry.
3. **C02-01**: confirm with the author whether `T_lichen` is intended; otherwise
   remove or rework with explicit support.
4. **S04**: propose a shared boundary asset (terminal entry inheriting the
   original −5 exit geometry). The adapter alone cannot hide a 45.7-difference
   switch without a wall or crossfade (both disallowed by D071/D072). This is a
   design/asset decision, not a DSH-only construction fix.

## Limitations

- Case locations are registered from the fixed runtime rail only; oblique and
  section verification for C01-01/C03-01 is the next step.
- No artistic acceptance is claimed; S05 and the terminal's "false calm" remain
  the author's decision.
