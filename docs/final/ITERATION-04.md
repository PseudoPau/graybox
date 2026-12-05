# Stage 01 / 04 — A surface has a depth

2026-12-05 · provisional replacement expression after direct author criticism. No aesthetic acceptance, Stage 02 gate, publication or main merge is implied.

## What failed

The author: “原事件坐标图，这张图页太简陋了，本来是diagram，而且，放在模型里面，根本看不清。加这一层意思是可以的，但是需要其他的表达方式和方法”.

Iteration 03 used the diagram as a small rear image alongside translucent sheets and an occluder. That removed its readability and made the perceptual idea a separate apparatus beside the main square. Preserve the source and failed study; replace this expression rather than making the page larger or adding more explanatory labels.

## Current experience

Open [the local World](http://127.0.0.1:4350/final/index.html), at 10⁰. The apparent black square is made of twelve unequal black fronts at different depths. Finite mouse observation reveals fine gaps, warm cut edges and shifting coverage. Stop moving and the fronts register into the same image. No diagram needs reading to experience this relation.

Move inward: the fronts separate continuously, exposing the existing paper/ink/fiber interior. Reverse input follows the same construction back. Move outward: depth gradually gathers into one plane by +0.55, retaining a whole square within the suspended place, instead of a tiny fragmented pile. This gathering is a scale-derived parametric deformation, not a claim that the assembly is rigid. Bounds remain −3…+0.7 with only the same two content anchors.

The original event-coordinate diagram is intact and linked at full resolution through the archive source preview. Its thumbnail is an index, not its reading surface. A proper full Evidence Map reader remains Stage 03. This study does not redraw the original diagram, invent its labels or claim to reconstruct Kiesler's apparatus.

## Implementation

- Scene registration parameters live in `config.js`: reference distance 8.4, depth extent ±0.95, thickness 0.028, outward gathering span 0…+0.55, inward opening 0.65. Fixed seeds retain twelve finite unequal partitions.
- At entry, each front at depth z has its horizontal position/size multiplied by `(8.4 − z) / 8.4`. Perspective projection reconstructs the square from the central view. Positions and sizes derive only from exponent and seed, so reverse navigation reconstructs them.
- Reuse the existing instanced box geometry with black front, paper back and warm edge materials. Existing bounded observation has no travel accumulation and retains reduced-motion amplitude. Material-array clones participate in the same fade/disposal lifecycle.
- Default World loads neither the event-coordinate texture nor either side-plane assembly. The archived `?study=perception` comparison alone loads that source. Earlier square/paper comparison configurations remain available, sharing current runtime; exact historical source remains in Git.
- No new dependency, hosted service, navigation mechanism or key-scale scene.

## Runtime review and verification

Inspected entry, mouse-observed, opening, inner-material and outside-return screenshots. The first outside review revealed excessive fragmentation. The final depth-gathering adjustment restores a whole outer square. These observations are engineering/art-study review, not author acceptance.

Model checks cover perspective reconstruction, nonzero physical depth, continuity, finite values, outside gathering and exact return. Real browser checks cover actual instance projections, idle recentering, independent scale, reduced-motion amplitude, the full journey, both endpoints, input suspension, archive links and historical comparison routes. Reports and selected screenshots: [iteration 04 evidence](evidence/iteration-04/README.md).

## Still open

The fine seams are deliberately subtle at entry and more apparent while approaching. They may be too quiet on small screens; narrow layout checks do not establish mobile aesthetic quality. Later paper/fiber composition is inherited provisional content. Diagram reading in a fully spatial archive is unfinished. The main question for author playtesting is whether perception now belongs to the square/material journey and whether this composition merits further development. Do not infer an answer from passing tests.
