# D085 runtime asset map · A0

Branch `dsh/d085-experience`; library merged through P04 (`d41f240`, 68 works / 71 parts). Runtime keys are loaded by `integration/works.cjs`; pages are `usage:material`, objects are cutouts.

| runtime | workId | part | reach / station | role | layer | state |
|---|---|---|---|---|---|---|
| cloud | constable-cloud | cloud.png | 3–6.8 | high cloud band | L3 | used / bank |
| storm | hokusai-storm-fuji | fuji.png | 3–4.5 | dark near ridge | L3 | used / bank |
| red | hokusai-red-fuji-met | fuji.png | 3–5.5 | warm far ridge | L3 | used / bank |
| cliff | shitao-cliff | cliff.png | 2.5–5.2 | rock/tree close layer | L3 | used / bank |
| maple | kano-waterfall-maple | waterfall.png | 4.2–5.2 | small warm tree/water | L3 | used / bank |
| falls | eisen-kegon | waterfall.png | — | waterfall column | L3 | loaded but not placed (removed floating card) |
| bridge | wright-aqueduct | aqueduct.png | 5.2–7.3 | bridge + E02 nested portals | L3/L4 | used / bank + portal |
| masonry | wright-ruins | ruins.png | 5–7 | bridge surface | L2 | used / section texture |
| ruskin | ruskin-loggia-page | cutout | 5.2–6.8 | E02 candidate | L1/L4 | loaded; portal currently uses bridge |
| serlio | serlio-portal-page | cutout | 5.2–6.8 | E02 candidate | L1/L4 | loaded, standby |
| vitruvius | vitruvius-arch-page | cutout | 5.2–6.8 | E02 candidate | L1/L4 | loaded, standby |
| wave | hokusai-wave | wave.png | 2–4 | water/paper shader | L2 | used / river shader |
| pool | helena-water | water.png | 1.5–3 | collectible pool | L1 | used |
| disc | kandinsky-composition8 | composition8.png | 10.89 | E03 collected disc; arcs bloom | L5 | used |
| proun | lissitzky-proun93 | proun93.png | 11.49 | later abstract plane | L1 | loaded |
| camera | camera-obscura | object.png | studio / 16.3+ | viewing instrument | L2/L4 | used, tabletop card |
| claude | claude-glass | object.png | studio / 16.3+ | viewing instrument (CC BY 4.0) | L2/L4 | used, tabletop card |
| durer | durer-perspective-page | page | — | drawing/perspective page | L2 | in library, not in runtime |
| palladio | palladio-villa-page | page | — | plan/elevation material | L2 | in library, not in runtime |
| piranesi | piranesi-pompeii-view-page | page | — | section/interior material | L2 | in library, not in runtime |
| fisheye | fisheye-hall-page | page | — | perspective material | L2 | in library, not in runtime |

## Used source → rule
- **E01**: Shitao cliff + Hokusai red/storm + Constable cloud + shore reeds/roots + mist veils → layered near/mid/far ridges, fog separation, side light. Result recorded at pos 2.4/3.4/4.6.
- **E02**: Wright aqueduct → three planes at z=-80/-84/-88, scales 1/2/3, centered on the same view ray; at pos 6.0 they nest into one arcade, at 5.2/6.8 they separate. Portal uses transparent cutout (no page rectangle).
- **E03**: Kandinsky disc → collection removes the disc and opens five colored arcs around its berth; found state persists in `db.found['A-010']`.

## Not used yet / reasons
- `durer`, `palladio`, `piranesi`, `fisheye`: in the library but removed from runtime to cut HTML weight; do not add as generic floating pages. `camera` and `claude` are placed on the studio tabletop.
- `ruskin/serlio/vitruvius`: loaded; current E02 uses the cleaner bridge cutout. Re-test after the first event pass.
