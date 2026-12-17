# Graybox · Gray Books: Living Archive · RC1 independent acceptance report

**Date**: 2026-12-17  
**Branch**: `release/living-archive-rc1`, created from frozen D090 `2f170948414914ed821d2c5a29e465778d8a85ee`  
**Product baseline**: D090 `644ce408d929ad5e2b758e939959f206e27c5f93`  
**State**: author-accepted 2026-12-17 for public release; the measurements and boundaries below are unchanged. Final naming baseline recorded 2026-12-17: Gray Books: Living Archive is the full title; Living Archive is the current chapter. Main carries the project navigation; the public experience is on gh-pages; full source remains on this branch.

## 1. Scope of this acceptance

This report records checks actually run on the RC1 source/build, not a restatement of DSH's D090 summaries. Headful Chrome at 1100×700 also loaded and accepted start + wheel/drag; Safari and physical trackpad remain marked untested. It covers clean reproduction, full ordinary route, the latest 36/36 pointer-click collection, manuscript/seal/second-voyage/refresh/reset, T02/T03/T04 walkthrough, performance at two viewports, hosting/file compatibility, available browser/device environments and licence review. Release blockers and acceptable flaws are separated in §10.

## 2. Baseline, ancestry and changes

- D090 already contains the inherited development: `65f11de` (D086) is 70 commits behind D090, `2690e6` (D088) 4 behind, `057fab` 3 behind, D089 `655c21c` 2 behind, product `644ce40` 1 behind; `2f170948` is identical. No duplicate merge was made.
- RC1 adds to D090: a pinned `package.json`/`package-lock.json`, `build:rc1`/credits generation, the `release/living-archive-rc1` delivery package and public-entry files.
- **Runtime change**: the book's source panel now prints a direct “许可 ↗” link next to each image credit, because the previous list showed the licence text and source URL but no licence URL. This is the only behavioural runtime change; it does not touch route, geometry, collection, manuscript, observation or event state. After acceptance, the 2026-12-17 final naming baseline also changed the generated document `<title>` to `Gray Books: Living Archive`; the acceptance build was `…ec748…`, the current naming build is `…db664…`, and plan-data is unchanged.
- D086–D088 snapshots remain research archives; D090 is the frozen integration fallback. No new collection, scene, gameplay, free-roam, generation system or art experiment was added.

## 3. Clean build and contracts

- Clean source copy without node_modules, existing package installs or generated HTML. `npm ci` installed only locked `three@0.187.0` and `esbuild@0.28.2`. With the original D090 attribution block restored, `integration/build.cjs` reproduced D090's HTML SHA-256 `2acfd4f2d215581db551000f55618370b11de84ceb630581da23f1df46be08f0`; after the licence-link fix it reproduced the acceptance RC1 build `ec7484b7…` (12,345,989 B). After the 2026-12-17 naming-baseline title change, the current build is `db66406c…` (12,345,984 B). `plan-data.js` stayed `1d653821…` (4,827,956 B). The current standalone build is `1663d2ba…` (17,173,886 B); the acceptance standalone was `e7f5010…` (17,173,891 B).
- `contracts/check.cjs` → **68 works / 71 parts**. `npm test` ran `smoke.cjs` (six labelled checks: preserved manuscript, valley finds, manual ending/reset, overlapping directions/blur, braking/reversal at 12/30/60/120 Hz, paused observation/retracing) and `d086-check.cjs` (reload/return/projection/reset/sealed lines) successfully.
- Two-file, standalone and public `build:rc1` outputs were built from the same source; manifest and credit counts match. Full detail: `RC1-BUILD-REPRODUCTION.md`.

## 4. Full ordinary route

Separate public build navigation at 960×540, ordinary 1× speed, UI buttons only, no debug/seek, using the Chrome build: forward **135.22 s** reached **17.8592**; reverse **134.749 s** reached **0.0081**. One `<script src="./plan-data.js">`; the only console error was the absent favicon. The recordings are the public entry's `forward.webm` and `reverse.webm`; `evidence/voyage.json` is the record.

## 5. 36/36 collection

A fresh context on the RC1 directory runtime collected all **36** items through real pointer clicks on the visible `#finds` buttons (not `db`/localStorage injection). Stations were reached with debug seek for repeatability. Buttons with transparent/shape-sensitive hit areas were clicked with point fallbacks discovered by pointer scans. Final counter **36/36**; the opened collection book exposed **36** entries. Record: `evidence/interaction/all36.json` and `all36-36.png`; tool: `tools/collect36-verified.cjs`. The scan used to discover click points is also retained as `tools/collect36-initial.cjs` / `collect36-final.cjs`. This is stricter than DOM `.click()`: the pointer path must hit the artwork or ink.

## 6. Manuscript, seal, second voyage, refresh and reset

Debug `end()` was used only to set deterministic arrival for this interaction test; the ordinary arrival is covered by §4. All subsequent actions use real library/paper/seal/reset UI.

- Arrival: `翻开收藏册`; book opened with 36 works. Paper visible; real pointer stroke produced `H-001` with **base 60 / strokes 1 / lines 61**; shot `manuscript-shots/paper-before-seal.png`.
- Seal: run became 2; H-001 persisted. In the second voyage the world button **第 1 航的手稿** was visible at position 1.735 and the collection book contained 37 entries.
- Refresh: H-001 and run 2 remained; book still 37 entries.
- Reset dialog confirmed: `found` cleared and `imprint` 0, H-001 remained; after refresh H-001 was still present and book still 37 entries. No old/new manuscript schema break was observed.
- Record: `evidence/interaction/manuscript.json` and its screenshots.

## 7. Bridge, T03 field, T04 membrane / tear / studio

Stills were taken with debug seek at the listed positions; ordinary motion is covered by the §4 recordings. Sheets: `evidence/walkthrough/t02-bridge-ordinary-depth-stills.jpg`, `t04-membrane-tear-studio-stills.jpg`; the RC1 ordinary-speed bridge sheet from the recorded forward run is `evidence/walkthrough/t02-bridge-ordinary-025s.jpg`.

- **T02 bridge**: 5.84/5.95/6.0 are articulated stone; 6.05–6.15 show the continuous transparency into the line structure; 6.2/6.3/6.5 are the line-only bridge/underwater route. The RC1 forward recording sampled at 0.25s (43.0–49.0s) shows the fade spread over roughly one second with no single-frame pop; the D090 retained setting (fade window 5.95–6.19) is unchanged.
- **T03 field feedback**: four conditions were produced with a real A-010 click and real look-drag at 5.84. Observed stream/deposit inputs: A (no disc) `disc 0/imprint 0`; B (collected) `1/0`; C (drag left) `1/−0.957`; D (drag right) `1/+0.942`; the rendered bed/membrane compositions differ (C/D have the same density and opposite direction). All values persisted at 12.4/13.7/14.7/15.4/15.9. Record: `evidence/walkthrough/t03-field.json`; compare sheet `t03-field-12_4.png`.
- **T04 membrane / tear / studio**: 13.5/14.2 show the exterior shell; 14.4–14.9 reveal the studio through the membrane's long torn opening with visible fibres; 15.2/15.4 show window/shelf/desk as one room; 15.6–16.2 are the studio. The studio does not appear through the old opening before the tear; the 14.4–15.4 interior remains relatively dark and the F works remain fibre-hung rather than embedded. These are the accepted D090 limits, recorded rather than newly fixed.

## 8. Performance

Chrome 159 headless on this MacBook (UHD 630), 1× ordinary route, rAF intervals, first two dropped:

| viewport | intervals | median | p95 | mean | >50ms | >100ms | load |
|---|---:|---:|---:|---:|---:|---:|---:|
| 1100×700 | 6641 | 16.7ms | 33.4ms | 20.541ms | 44 | 16 | 4.01s |
| 1440×900 | 5048 | 16.8ms | 50.0ms | 27.280ms | 444 | 21 | 5.01s |

1100×700 has 30fps-ish bands at 1.5–3.5 and 4.5–7.5 with p95 33.4ms; longest frames are at 9.02 (400ms), 8.11 (350ms), 1.48 (250ms), 13.56 (233ms), 0.80 (217ms). At 1440×900, 0–0.5 has p9550ms, 1.5–2 median49.9ms, 2–2.5 p9566.6ms, and 3–7.5 p9550.1ms; longest frames are at 1.48 (583ms), 8.11 (450ms), 9.02 (433ms), 1.02 (333ms), 0.80 (317ms). **This is not stable 60fps.** The earlier D090 full-route sample recorded p95 33.4ms at 1440×900; this RC1 sample has a higher tail. Since the only runtime code difference is the licence link, no causal claim is made; GPU/session variability remains. A second 1440 attempt did not complete and is not used. Headful Chrome at 1100×700 read the same Intel UHD630 renderer and accepted start + wheel/drag; no headful full-route measurement. Raw JSON: `evidence/performance/`.

## 9. Compatibility and available input environments

- Direct hosted two-file runtime at a subpath starts; `plan-data.js` loads; only favicon 404. Public iframe entry loads and its iframe points at `LivingArchive.html`; `#begin` visible. Hosted standalone starts with no plan-data request. Both `file://` variants start; two-file loads plan-data and standalone does not. See `evidence/compatibility.json`.
- Legacy `lines`-only save, D088-shaped save with `base`/`strokes`/`lines`, and an RC1-shaped save opened in the D088 archive page all opened books with 37 entries and H-001 present. No errors except favicon.
- The runtime source panel now has 34 links (17 source + 17 licence) in RC1; the D088 archive still has 17 source links. Public `credits.html` lists all 68 works.
- Chrome 159 headless: full route, 36/36, manuscript loop, performance and compatibility. Chrome 159 headful on the MacBook at 1100×700: page, start and wheel/drag worked; same Intel UHD630; no page errors (only favicon). Real MacBook hardware: MacBookPro15,3.
- **Real Safari 26.3**: not validated. A safaridriver session attempt returned HTTP 500; no Safari session was established. RC1 did not alter Safari security preferences or run a manual GUI session. **Physical trackpad** was not tested; programmatic drag/wheel is not a substitute. Software renderer was not tested in RC1 (D089 recorded it below playable).

## 10. Known issues and release gates

**Not a defect in this RC1 acceptance** (documented D090 limits): single-route exploration (notice/click, not branching); bridge line transition speed; some F paper works are fibre-hung, not embedded; F-005 remains large; 14.4–15.4 interior relatively dark; later studio window reveal; D088 accepted T03/Black Square readings unchanged.

**For public release** the integration/author side must close:

1. **Author acceptance** (`RC1-AUTHOR-ACCEPTANCE.md`), including whether the untested Safari/physical-trackpad environment is acceptable or must be added.
2. **Performance target decision**: do not describe the median as “stable 60 fps”; if 60fps or 1100×700/60fps is a public requirement, the measured p95/slow bins are not a guarantee.
3. **Safari/physical device and long-session testing** if the public audience requires them; rc1 evidence records exactly what was or was not available.
4. **Integration and publication**: after author acceptance and publication authorization, the public entry and homepage were published to `gh-pages`, main README/STATUS were updated, and the scene catalogue was applied on the source branch. Full `studies/d085` source was not merged wholesale into main; Codex/Dot source integration remains a follow-up.

## 11. Evidence and deliverables

- Full route: public entry `forward.webm`, `reverse.webm`, and `evidence/voyage.json`.
- Interaction: `evidence/interaction/all36.json`, `manuscript.json`, screenshots.
- Walkthrough: 26 stills + T03 A/B/C/D 20 stills, sheets and JSON under `evidence/walkthrough/`.
- Performance: `evidence/performance/`.
- Compatibility: `evidence/compatibility.json`.
- Licence review: `RC1-CREDITS-REVIEW.md`; public `/credits.html`.
- Candidates: `candidates/README.md`, `STATUS.md`, `scenes.js/html`, `gh-pages-index.html`, diffs and `APPLY.md`.
- Public entry: `graybox-mvp/public/final/studies/living-archive/index.html` (also direct `LivingArchive.html` and `LivingArchive.standalone.html`).
- Author decision sheet: `RC1-AUTHOR-ACCEPTANCE.md`; release/rollback: `RC1-RELEASE-AND-ROLLBACK.md`.
