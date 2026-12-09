# Embedding the Woods vocabulary — proposal and first pass

2026-12-09. Source: the author's four Lebbeus Woods references and the question
of how to join that language to the existing spatial review without replacing it.

## What the references actually do

1. **Parasitic growth** — the new structure is not placed beside the old one; it
   grows out of it, passing through a real opening (a window bay, a wall gap).
2. **Torn edges** — where it exits, the old surface is torn, bent back and left
   hanging; there is no clean cut.
3. **Visible force** — every mass is braced and tied: struts land on old feet,
   cables anchor into old walls, rings take the hoop.
4. **Scale anchor** — the machine is sized by the gap it barely fits through, so
   the gap becomes the yardstick.

## Rules for joining it to our scenes

- No new context. A piece may only attach to members that already exist in the
  scene (wall feet, plate edges, deck posts, cave lip).
- Every torn exit gets a flap: three or four bent plates around the opening.
- Every cantilever gets one brace and one cable, both anchored on the old body.
- Keep the scene's water level, light direction and fog; the growth inherits
  them instead of bringing its own lighting.
- The vehicle is sized by the gap: it should look like it barely passes.

## First pass — the grey section

Implemented in `grey-slice.js`, inside the `#grey` gap:

- six torn plates erupt from the two wall ends and the folded plate;
- four cables run from the new tips back to the old wall feet;
- a craft (cabin, cockpit, three struts, a hoop, a tether) hangs under the
  plate in the channel and hovers slowly;
- the walk still passes under it and turns at the far wide water to see the
  same cluster from the other side.

## Next

- Hill: a machine pushed out of the cave mouth — a braced arm and a platform
  landing on the lip, cables to the rock band.
- Letter: the paper grows a second layer (creases, stains, printed blocks) that
  lifts into a floating collage as the camera nears the fold.
- World B/D: the same parasitic rule can hang structures off the black face's
  existing seams; not started.

## Second pass — a reusable growth module

`woods.js` now holds the generator, so the vocabulary is a project tool rather
than a one-off scene:

- `createWoods({anchors, feet, seed, budget, scale})` grows torn plates from
  anchors only; each plate is bent, its edges are drawn with ink lines, and it
  falls back onto an existing foot with one strut (only when the foot is within
  reach) and one or two cables.
- `createCraft({scale, seed})` builds the hovering machine: cabin, cockpit,
  three struts, a hoop and a tether, with the same ink edges.
- Materials are procedural: a canvas concrete texture (colour and grain) for the
  surfaces plus dark line materials for every edge. That is the accepted hybrid:
  locally shaded material, line-work everywhere else.
- The grey section uses five anchors (two wall ends, the folded plate, two wall
  shoulders) and six feet. The craft is sized by the gap and hangs beside the
  spill, so the walk passes under the structure and reads the machine from both
  ends.

Still open: the hill cave arm, the letter's paper growth, and the World B/D
attachments.
