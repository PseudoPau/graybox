# Graybox — status

2026-12-17 · Final naming baseline: Graybox is a long-term personal art-creation and research practice. Gray Books: Living Archive is accepted and publicly released. Continuous World's implementation status remains the `STATUS.md` on `codex/world-building-system`.

## Current organization

| Line | Role | State |
| --- | --- | --- |
| **Graybox** | Long-term personal art-creation and research practice; contains works, knowledge, tools and the creative archive | ongoing |
| **Continuous World** | Work 01 — an interactive spatial work about scale, spatial continuity, matter and representation | ongoing research; `codex/world-building-system` |
| **Gray Books** | Work 02 — an interactive work using voyage as narrative form to explore viewing, knowledge, collection, memory and creation | **Living Archive is its current chapter; public** |
| **Morphogenesis** | Work 03 — experiments in morphogenesis and generative rules | experiments; independent repository |
| **The White Square** | Work 04 — “关于世界的一首不断被印刷的问句诗” | no public entry recorded in this repository |
| **Creative Framework** | Research & Making — values, methods and creative languages | maintained |
| **Toolkit** | Research & Making — tools, algorithms and generative capacities formed through practice | maintained |
| **Making Archive** | Research & Making — historical material, references, experiments, failures and judgement | maintained; D086–D088 remain research snapshots |

## Naming

- Full current title: **Gray Books: Living Archive**. **Living Archive** is the current chapter of Gray Books, not an independent work or technical version.
- **RC1**, **D090**, D084 etc. are engineering records and acceptance identifiers only; they are not part of the work title.
- **潮汐档案** remains a historical creative title. **Graybook / GrayBook / Graybooks** are not formal names.
- **Making Archive** is a creative-archive column, not a subordinate of Living Archive.
- Continuous World and Gray Books may share research, materials, generators and history; inheritance does not imply subordination.
- Graybox is the name of the practice, not a world-building software package, a Toolkit, or one virtual world.

## Gray Books: Living Archive — engineering release

- **Author decision (2026-12-17)**: accepted the full experience, accepted the measured performance envelope, and authorized public release; the current experience was recorded as basically formed. The final naming baseline was recorded the same day.
- **Public entry**: [Gray Books: Living Archive](https://pseudopau.github.io/graybox/final/studies/living-archive/index.html).
- **Source**: `release/living-archive-rc1`; product from frozen D090 `2f170948…` plus the RC1 licence-link and current-title changes. The complete `studies/d085` source, build scripts and handoff/evidence remain on that branch and are not merged wholesale into `main`.
- **Build**: clean build reproduced the D090 baseline; the current-title build is `db66406c…` (two-file) with plan-data `1d653821…` and standalone `1663d2ba…`. `contracts/check.cjs` reports 68 works / 71 parts; smoke and D086 checks pass.
- **Independent acceptance**: full forward/reverse; 36/36 real-pointer collection; H-001 draw/seal/second-voyage/refresh/reset; T03 field and T02/T04 walkthroughs. The detailed report and evidence remain on the source branch.
- **Performance (accepted envelope)**: Chrome headless, Intel UHD630: 1100×700 median 16.7 ms/p95 33.4 ms; 1440×900 median 16.8 ms/p95 50.0 ms. **Not stable 60fps**; the tail is accepted as the recorded current envelope.
- **Compatibility**: Chrome headless full and headful start/input on MacBook; two-file/standalone HTTP+file; iframe entry; legacy/D088/RC1 save checks passed. Real Safari and physical trackpad were not validated; software rendering was not retested. The author authorized public release with this documented status.
- **Rights**: 68 library works — 64 CC0, 3 public domain, 1 CC BY 4.0 (Claude glass, Wellcome Collection). Runtime source links and public credits are generated from `work.json`.
- **Known boundary**: single-route exploration; accepted D090 visual limits (bridge fade/line skeleton, paper works on fibers, large F-005, later studio window line, 14.4–15.4 interior). No new collection, scene, gameplay, free-roam or generative system.

## Follow-ups after this release

1. A real Safari/physical-trackpad session if those environments become release requirements; this was not a gate for the authorized publication.
2. Full source integration into `main` is optional and not done; the release branch is the source of record and the public site is live.
3. The White Square has no public entry or implementation record in this repository; it is listed under works.
4. Software renderer, very low-end devices and long-session memory/stability are not measured.

## Rollback points

| Surface | Point before public release | Rollback |
| --- | --- | --- |
| `main` | `b108c8f7938b21f1fc07c2aef3679953075e56c3` | revert the README/STATUS documentation commits |
| `gh-pages` | `2276b74cf1f19f0ea20fe90159579aeb01ca3e4b` | restore the previous branch head/tree; this page can remain unreferenced |
| RC1 source before acceptance | `69120b99a13f9a4087bce32e557c09742e538a9e` | source branch before the accepted release record |
| D090 fallback | `2f170948414914ed821d2c5a29e465778d8a85ee` | frozen runtime/build fallback |

`graybooks.archive.1` remains the only local save key; no migration or server data was introduced.
