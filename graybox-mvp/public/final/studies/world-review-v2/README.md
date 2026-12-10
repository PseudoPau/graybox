# Graybox D070 / Review V2

This is a targeted replacement asset, not a new complete static substitute for the original world. Keep D032/D065's actual runtime between −1 and −5. The asset contains the previous Traverse exterior (+9…0) with an unbroken black solid and a new −6…−9 ending. The new ending does not contain the previous +5 landscape image.

## Visual review
- `square-review.jpg`: actual VTK screenshots, same mesh and rail at +2, +1, 0.
- `ending-review.jpg`: actual VTK screenshots from −6 through −9 including intermediate views. The still water is a colored surface, not verified realtime reflections. Geometry and materials are preliminary.
- `outer-review.jpg`: actual replacement exterior.
- Original middle evidence: https://github.com/PseudoPau/graybox/tree/a1059774933054591d21e47e8e7be0781c864eb6/graybox-mvp/public/final/studies/world-alpha/evidence (inward-m1.jpg ... inward-m5.jpg). These are historical runtime captures, NOT screenshots of this candidate.

## Install for actual whole-axis runtime verification
Use a clean separate worktree of the repository, with the original source at a1059774933054591d21e47e8e7be0781c864eb6. From repository root:

```
git worktree add --detach ../graybox-review-original a1059774933054591d21e47e8e7be0781c864eb6
python /path/to/graybox-review-v2/install.py ../graybox-review-original
```

Run the original preview server in that worktree and open `/final/studies/world-review-v2/world.html`. No formal world files overwritten. The installer copies the original passage into the new candidate folder with relative import paths adjusted and adds one adapter call. The adapter loads the GLB and substitutes geometry outside the protected band, with independent actor motions. In −1…−5 the original renderer, objects, procedural material/representation and time behavior are kept. These are source-level intentions, not verified runtime results. The original source and dependencies are not bundled; the environment could not fetch/execute the repository in a local browser. The adapter has passed a JavaScript syntax check only. No new push/deploy.

The transition from the opaque square to original material, and −5 to the new terminal, use scale-conditioned visibility, not a proved shared geometry seam. Inspect these two interfaces at small intervals, compare −1…−5 against baseline at the same motion time, and check projection and clearance in both directions. The square is a thin 4.8×4.8×0.36 solid (intentionally traversed perceptually after 0). This is not a collision-free world claim. Model renders are from VTK, not browser captures. The final room remains too simple and its sequence may still feel too linear; do not mark art accepted.

`build.py` uses the earlier `graybox-complete/build_world.py` helpers and `graybox-traverse/graybox-traverse.glb` (from the earlier production packs), in sibling directories. Rebuilding is optional. GLB can be edited directly. `geometry-audit.json` reports actual reimported mesh bounds, watertightness of the black solid, and finite vertices.
