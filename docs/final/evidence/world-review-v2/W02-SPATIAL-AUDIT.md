# W02 — Full-axis spatial survey and intersection audit (start)

2026-12-11 · active candidate at `95019bd` (W01 fix) · evidence in
`world-review-v2/evidence/d078/` · not art acceptance.

## What was captured (real runtime)

- 19 states +9…−9 at the manifest cameras (`evidence/d078/state-*.png`,
  `manifest.json`), zero console/page errors.
- Seam strips: S02 −0.80…−1.00 step 0.05 (5 frames); S04 −5.40…−6.00 step 0.05
  (13 frames) — `evidence/d078/seam-*.png`.

## Intersection audit (Blender, derived GLB `graybox-v2-patch.glb`)

Method: 400 mesh objects → world AABBs → 5,138 AABB-overlap pairs (broadphase
candidates only) → BVH triangle-overlap on the 400 largest-AABB candidates →
48 pairs with actual triangle intersections; targeted BVH checks for the known
suspects (fence, ring, props). Limits: this is not a BVH sweep over all 5,138
pairs; magnitudes are triangle-pair counts, not volume.

### Confirmed high-impact candidates

| id | pair | tri pairs | centres (x,y,z) | category | note |
| --- | --- | --- | --- | --- | --- |
| W02-A | `actor_fence_0…7` × `T_sediment` | 23–26 each | fence x −211…−98, z 507…1122 | fence planted in the water band | all 8 posts pierce the water; fix by relocating onto the bank (author's third priority) |
| W02-B | `T_lichen` × `T_ground` | 108 | (350,−1352,−234) × (443,−1352,−251) | arch/lichen penetrates the ground | the white arch at +1/+2 has both ends embedded in the mound; trim/lift |
| W02-C | `T_bent_edge_0` × `T_sediment` | 22 | (−19,−43,−3) | bent edge penetrates the water band | the orange arch in the river; lift/attach |
| W02-D | `T_sedge` × `T_ground` | 178 | (−700,−1352,−233) × (443,−1352,−251) | shoreline band/datum overlap | C03-01 open; needs shared boundary, not another strip |
| W02-E | `T_sedge` × `T_sediment`, `T_ground` × `T_sediment` | 57 / 38 | shoreline cluster | water/land band overlap | same C03-01 family; W01 water-side bank now correct |
| W02-F | `actor_lamp_stem` × `T_ground` | 9 | lamp base | embedded foot | likely intentional; verify |
| W02-G | `MS02_F02_left_crest` × `MS02_F02_survey_trace_1/2` | 360 / 42 | left crest | survey trace penetrates the crest | assess: could be intended annotation contact |
| W02-H | `MS02_C01/C02_shared_cut_band_*` × `MS02_*_bottom/rose_fold/flank` | 18–457 | large masses | mass unions / cut bands | likely intended mass contact; assess visually, do not blanket separate |
| W02-I | `MS01_orbit_*` × `MS01_world_cap`/`orbit_body_*` | 18–48 | macro | orbit rings passing the world | likely intentional macro construction; assess |

### Verified fixed

- `actor_lens` × `actor_lens_stand` = **0** triangle intersections (stand now
  supports the ring bottom rim; the export carries the fix).

## First repair batch (proposed, per D078 "top 1–3")

1. **W02-B `T_lichen` × `T_ground`** — lift/trim the arch ends so it rests on the
   mound instead of penetrating it.
2. **W02-C `T_bent_edge_0` × `T_sediment`** — lift the bent edge above the water
   surface or attach its ends to the bank.
3. **W02-D/E shoreline cluster** — C03-01 stays open (needs a shared boundary;
   no further shoreline-only trials this pass).

Fence (W02-A) is held for the author's third priority; no blanket separation of
true joints (W02-G/H/I need visual assessment first).

## Next

- Fix W02-B/W02-C in the reproducible Blender builder, verify in the runtime with
  matched before/after and section/close-up evidence.
- Continue W02 classification for +3 canopy/cut, −6 soft shell/rings, −9 props
  (capture dedicated oblique/detail views), then W03 seam interface trials.

## Line A update (fence relocation attempt, 2026-12-11)

Tried relocating the whole fence run (8 posts + 2 wires) onto the land side inside
the reproducible builder: for each post, 16 directions × 28 units were sampled and
a direction accepted only where `T_ground` is above the water and `T_sediment` is
below it. Result: **no land vote within 28 units** for this fence run — the water
band there is broad and both sides are low, so a blind translation would be wrong.
The builder logs `FENCE relocation skipped` and the fence is unchanged.
Next: relocate/rotate the fence run onto the authored `author_shore_bank` contour
(or shorten the run to the bank section) rather than a direction vote.
