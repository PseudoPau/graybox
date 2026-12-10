# D062-B refined / narrow-slit spatial fragment

2026-12-10 · owner DSH · branch `codex/world-building-system` · baseline `07e6f56`
Scripts: [d063-slit.py](d063-slit.py) (model + views), [d063-section.py](d063-section.py) (section model) ·
Scene: `B-slitted.blend` · Section scene: `B-slitted-section.blend` · Report: `d063-report.json`

The selected alternative B is pushed into a true slit: two tall, layered
volumetric walls 3.5 m apart and 34 m long (tops 10.5 m / 9.2 m, 9 layers each),
open to the sky, with a water line in the narrow floor and two membranes at
different heights crossing the gap. The oblique view is taken from inside the
slit mouth looking down the axis, so the walls compress the frame, the membranes
cross overhead and the far opening is the only bright exit.

## Views

- `B-slitted-oblique.jpg` — from inside the slit, along the axis
- `B-slitted-axonometric.jpg` — orthographic from above/side
- `B-slitted-plan.jpg` — orthographic plan
- `B-slitted-section.jpg` — orthographic section across the slit at z=0: two wall
  bands, the 3.5 m gap, the ground profile, the water line and the low membrane

## Spatial relationships

- the slit is defined by two independent geological walls, not a single mass cut
  in two; each wall exposes its own layer sequence;
- the water occupies only the narrow bottom of the slit, not an open pool;
- the low membrane is rooted on the left wall and crosses to the right wall;
  the high membrane is rooted on the right wall and hangs free, so the slit has
  layered horizontal membranes rather than a roof;
- the sky is open along the whole slit, and the section shows the compression
  ratio (walls 9–10.5 m vs gap 3.5 m).

## Measured / remaining defects

- water shoreline: one closed loop of 568 points, edge-chain traversal, but the
  correct-axis measurement still reports a 6.47 m maximum horizontal jump (7
  jumps > 1 m) — the chaining still breaks at some junctions, so the shoreline
  is not fully clean. This is recorded, not hidden.
- the Cycles render of a Boolean-cut copy produced black frames (Workbench
  rendered correctly), so the committed section is an explicit section model
  built analytically at z=0 rather than a Boolean cut; the section scene is
  included as `B-slitted-section.blend`.
- all views are white models (clay) with the water tinted for legibility; no
  detailed materials yet, by design at this stage.

## Scope

No full-field rebuild, no seven-stop work, no formal-world change, no main
merge or deploy. D058–D062 evidence preserved.
