# D090 evidence index

- `baseline/` — D089 baseline: 41-stop full-route contact sheet at 1440×900, 41-stop `stills.json`, selected full-resolution key stops, full forward/reverse 960×540 in `full/` with `voyage.json` and time-sampled reverse contact sheet. Full 41-stop raw still set stays in the local worktree; the contact sheet plus key stops are the remote evidence.
- `final/` — D090 candidate, same positions/time conditions as baseline; same artifact set.
- `compare/top3-before-after.png` — issue 1 F-003/F-004 scale at 14.6/15.6/15.4, issue 2 bridge at 6.2, issue 3 studio leak at 14.2/14.4.
- `compare/bridge-ordinary-025s.png` — final candidate ordinary-speed forward video around the bridge (43–49s, 0.25s sampling) for the post-acceptance bridge-speed confirmation.
- `verify/verify.json` + screenshots — real clicks for F-003/F-004/F-005/B-004, seal, second voyage H-001, and the final playthrough images; `verify/regression.txt` is the compact regression log.
- `performance/` — full-route and T04-segment rAF measurements; `../D090-PERFORMANCE.md` explains the measurement and the non-reproducible old D089 segment file.
- `build-repro.txt` — clean remote checkout build result and hashes; details in `../D090-BUILD.md`.
- `scripts/` — capture, verification and performance scripts.
- `environment.json` — device, resolution and baseline/final URLs.

Method: ordinary route through the existing UI; stills pause with `#hold`; no debug parameter and no seek for recorded routes. `verify` uses real mouse clicks and the existing seal flow. Full-route videos are 960×540; key comparison stills and performance are 1440×900.
