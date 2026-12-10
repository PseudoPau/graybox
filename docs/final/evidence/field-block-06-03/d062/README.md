# D062 / Spatial construction study — three C01/S01/W01 alternatives

2026-12-10 · owner DSH · branch `codex/world-building-system` · baseline `88f5faa`
Script (and report generator): [d062-alternatives.py](d062-alternatives.py) ·
Report: [d062-report.json](d062-report.json) · Editable scenes: `A.blend`, `B.blend`, `C.blend`
(plus the section-cut variants `*-section-cut.blend`)

All views are white models (clay), shot with the same sun/sky and camera
conventions across the three alternatives; water keeps a light clay tint so the
shoreline reads. D058–D061 and their evidence are preserved.

## Technical corrections vs D061 (verified implementation)

| item | D061 | D062 |
| --- | --- | --- |
| shoreline distance | distances used Blender `co.x/co.z`, so y (height) was counted as a horizontal axis | distances measured in the correct horizontal (x, z) axes **and** as full 3D; loop closure and boundary-edge counts are reported by the script |
| C01 strata | thickened overlapping vertical faces | **closed volumetric prisms** (bottom cap, top cap, four side walls, per-layer footprints) |
| S01 root | fixed height/straight position | root sampled point-by-point from the **actual C01 top-layer edge** (25/25/20 points in A/B/C) |
| folds | thin crease curves on the surface | the sheet mesh carries **geometric ridge folds** (triangular crease in the surface), no decorative curves needed |
| W01 surface | only fully submerged grid cells | surface from the **terrain/level intersection crossings** (crossing points 562/492/428; closed loops) |
| R01/R02, C02/F03 | claimed fixed | **explicitly unresolved in the original field** (see report field `unresolved_in_original_field`) |
| reports | hand-written / inconsistent | `d062-report.json` is written by this script during the run |

Measured shoreline result (from the report): A closed loop 1045 pts, max
horizontal jump 3.96 m (7 > 1 m); B 989 pts, 2.79 m (10 > 1 m); C 781 pts,
0.087 m (0 > 1 m). The correct-axis measurement now exposes a real remaining
problem: A and B use concave shorelines where angular ordering still produces
jump artifacts; C's convex shoreline is clean. This is recorded as a defect, not
hidden.

## The three alternatives

### A — stratum terrace + cantilevered peel
Three volumetric terrace blocks step down toward an open water plane; the sheet
is a peel cantilevered from the top terrace edge over the water edge, leaving the
sky open above the water.
- Renders: `A-oblique.jpg`, `A-axonometric.jpg`, `A-plan.jpg`, `A-section.jpg`.
- Weakness: the cantilevered sheet still dominates the foreground, and the
  water plane reads as a flat inlay rather than a body participating in the mass.

### B — trough between two masses + draped bridge
Two independent layered masses define a channelled trough; the water fills the
channel bottom; the sheet spans the gap from the left crest and folds down
across the channel.
- Renders: `B-oblique.jpg`, `B-axonometric.jpg`, `B-plan.jpg`, `B-section.jpg`.
- Weakness: the channel reads clearly, but the sheet still reads close to a
  bridge/roof over the channel; the water polygon's concave ordering needs the
  fix noted above.

### C — arched strata + toe pool + tangent peel
One mass with layered strata intended to arch; the sheet peels off the flank
toward a pool at the toe.
- Renders: `C-oblique.jpg`, `C-axonometric.jpg`, `C-plan.jpg`, `C-section.jpg`.
- Weakness: the arch was not expressed in the geometry (the layer tops are
  almost flat), so the mass reads as a plain block and the peel is small; this
  alternative failed to realise its spatial idea.

## Self-review and selection

Strongest candidate: **B**. It is the only alternative where the three bodies
are independently legible and in a reciprocal relationship: two volumetric
masses define a linear void, the water occupies the bottom of that void, and the
sheet crosses it as a local material surface rather than a roof over everything.
A is second (the terrace/cantilever organisation is clear but the sheet
over-dominates); C failed to express the arch and should be re-built in a later
pass if the curved organisation is still wanted.

## Scope

This stops before detailed material development, as requested. Not done: final
materials/lighting, seven-stop rail, formal-world integration, main merge or
deploy.
