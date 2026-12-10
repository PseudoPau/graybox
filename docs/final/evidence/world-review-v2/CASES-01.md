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
| C03-01 | water/shore continuity | `T_sedge`, `T_ground`, `MS02_W01_level_water_intersection` | +1.0…+2.0 (also visible at +4) | shoreline boundary between the shore band and the pale datum | staircase/stepped shoreline (grid-cut edge), not a continuous bank; water level is constant | **open** — boundary-vertex relaxation was attempted and reverted (below) |
| C01-01 | coincident surfaces / possible penetration | `MS02_S01_left_lifted_skin_top`, `MS02_S01_left_lifted_skin_underside`, `MS02_F02_left_crest` | +5.5…+6.5 | lifted skin root/edge against the crest | several surfaces coincide at the same pixel; needs a close-up/section to distinguish intended contact from penetration | **open** — verify before editing |
| C02-01 | construction/attachment plausibility | `T_lichen` | +1.0…+1.5 | arch-shaped lichen on the mound | large arch-like form with no visible attachment to the mound; role/attachment intent unclear | **open** — author intent needed; not deleted to avoid removing intended terrain detail |
| S04 | cross-scale seam | adapter outer/final groups | −5.4…−6.0 | whole-scene visibility switch at −5.56 | measured frame diff 45.7 at the switch; terminal-vs-original diff is 54–63 across the whole −5.40…−5.96 range versus ~5 for normal travel, so no occluded handoff scale exists in the adapter alone | **open** — needs shared/inherited geometry between the original −5 exit and the terminal entry (asset/design work) |

Verified non-defect: the thin line crossing the sky at +6/+4 is
`MS01_orbit_2`, the intended orbital trajectory ring — identified by raycast,
not "fixed".

## Repair attempts and reversals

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
