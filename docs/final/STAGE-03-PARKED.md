# Evidence Map first pass — parked

2026-12-05. Implemented before the author's later instruction: “evidence map需要重新梳理，现在不着急”. Preserve this pass; defer further layout/relationship curation while prioritizing World composition. This is not a completed or author-approved archive design.

## Available locally

Open Evidence Map from World. Six manually placed category areas hold twelve actual source records: existing diagram/manual/poster images, exact author transcripts, historical prototypes, four captured development screenshots and a missing-source index. Positions and a small set of study relationships live in `archive-layout.js`. No auto-generated knowledge graph.

Orthographic camera with orbit, wheel zoom, right-button/Shift pan; real raycast selection; automatic focus; accessible source directory; a global-view button; original image zoom/scroll reading; actual local source-text reading; original/prototype links; close back to the same World coordinate. The rejected third study retains the author's criticism. Missing source content is not reconstructed.

The four image files in `public/final/archive/` are exact copies of the indicated `docs/final/evidence/` screenshots. Their source paths are recorded on each item. They are screenshots of the actual studies, not new historical documents. Image textures are generated at 512×384 for the map; full originals load in the reader. Two thumbnail requests at a time, no remote asset in the artwork. The secondary renderer is lazy and disposed on close while World is paused.

## Checks and limits

`final-map-browser.mjs` passes six groups of real browser interactions, including rotation/zoom/pan, raycast selection of a missing item, focus, original diagram at actual resolution, original author transcript, criticism/relationships, repeated disposal/reopen and narrow layout. Source-layout/art acceptance and real mobile-device performance are not established. The actual layout still needs the author's requested restructuring later.

This file records actual implemented work, not a request to spend time on archive refinement now.
