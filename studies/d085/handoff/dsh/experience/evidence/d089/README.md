# D089 evidence index

- `environment.json` · machine/browser/renderer/input and baseline/candidate URLs.
- `markers.json` · first no-scale, first recognizable studio, and candidate line markers.
- `baseline/` · D088 ordinary 1× forward/reverse recordings + stills + `capture.json` / `stills.json`.
- `final/` · D089 candidate ordinary 1× forward/reverse recordings + the same stills, captured after the final source build.
- `compare/five-stops.png` · D088 vs D089 at 14.4 / 14.9 / 15.4 / 15.8 / 16.2.
- `performance/{baseline,final}.json` · same-machine rAF intervals inside 13.5–16.4; summary in `../../D089-PERFORMANCE.md`.
- `verify/verify.json` + images · ordinary-route real clicks (F-005, B-004), seal, second voyage and H-001.
- `scripts/` · the D089 capture, verification and performance scripts used for this evidence.

The baseline and final recordings were made through the page UI (`#begin/#hold/#reverse`) with no debug parameter and no seek. The five-stop stills pause the same ordinary route at the target positions with `#hold`; actual positions are in each `stills.json`. `verify` uses the same ordinary route, pauses for two real clicks and then completes the seal flow.

D089 source change: one membrane tear (a cutout in the membrane material) + its hem fibres + F-005 sewn to that tear + the room fade window moved from 14.85–15.70 to 13.95–15.25. No second membrane, room box, overlay or teleport.
