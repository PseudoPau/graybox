# Graybox — status

2026-12-17 · Living Archive RC1 is accepted and publicly released. Continuous World's implementation status remains the `STATUS.md` on `codex/world-building-system`.

## Current organization

| Line | Current role | State |
| --- | --- | --- |
| **Graybox** | Long-running world-building experiment and personal Toolkit | ongoing |
| **Continuous World** | Research into continuous scale, spatial relations and construction | ongoing research; `codex/world-building-system` |
| **Gray Books** | Work line organized around voyage, observation, collection and memory | active; public work |
| **Living Archive** | Gray Books' current complete experience | **author-accepted 2026-12-17; public release** |
| **Making Archive** | Historical experiments, evidence, provenance and production decisions | maintained; D086–D088 remain research snapshots |

## Living Archive RC1 public release

- **Author decision (2026-12-17)**: accepted the full experience, accepted the measured performance envelope, and authorized public release. The current experience was recorded as basically formed.
- **Public entry**: [Gray Books / Living Archive](https://pseudopau.github.io/graybox/final/studies/living-archive/index.html).
- **Source**: `release/living-archive-rc1`; product code from frozen D090 `2f170948…` with the RC1 licence-link fix. The complete `studies/d085` source, build scripts and handoff/evidence remain on that branch and are not merged wholesale into `main`.
- **Build**: clean `npm ci` + `npm run build:rc1` reproduced D090 `2acfd4f2…` and RC1 `ec7484b7…`. `contracts/check.cjs` reports 68 works / 71 parts; smoke and D086 checks pass.
- **Independent acceptance**: full forward 135.22 s/reverse 134.749 s; 36/36 real-pointer collection; H-001 draw/seal/second-voyage/refresh/reset; T03 field and T02/T04 walkthroughs. See the [RC1 acceptance report](https://github.com/PseudoPau/graybox/blob/release/living-archive-rc1/release/living-archive-rc1/RC1-ACCEPTANCE-REPORT.md).
- **Performance (accepted envelope)**: Chrome headless, Intel UHD630: 1100×700 median 16.7 ms/p95 33.4 ms; 1440×900 median 16.8 ms/p95 50.0 ms. **Not stable 60fps**; the tail is accepted as the recorded current envelope.
- **Compatibility**: Chrome headless full and headful start/input on MacBook; two-file/standalone HTTP+file; iframe entry; legacy/D088/RC1 save checks passed. Real Safari and physical trackpad were not validated; software rendering was not retested. The author authorized public release with this documented status.
- **Rights**: 68 library works — 64 CC0, 3 public domain, 1 CC BY 4.0 (Claude glass, Wellcome Collection). Runtime source links and public credits are generated from `work.json`.
- **Known boundary**: single-route exploration; accepted D090 visual limits (bridge fade/line skeleton, paper works on fibers, large F-005, later studio window line, 14.4–15.4 interior). No new collection, scene, gameplay, free-roam or generative system.

## Follow-ups after this release

1. A real Safari/physical-trackpad session if those environments become release requirements; this was not a gate for the authorized publication.
2. Full source integration into `main` is optional and not done; the release branch is the source of record and the public site is live.
3. Software renderer, very low-end devices and long-session memory/stability are not measured.

## Rollback points

| Surface | Point before public release | Rollback |
| --- | --- | --- |
| `main` | `b108c8f7938b21f1fc07c2aef3679953075e56c3` | revert the README/STATUS documentation commit |
| `gh-pages` | `2276b74cf1f19f0ea20fe90159579aeb01ca3e4b` | restore the previous branch head/tree; this page can remain unreferenced |
| RC1 source before acceptance | `69120b99a13f9a4087bce32e557c09742e538a9e` | source branch before the accepted release record |
| D090 fallback | `2f170948414914ed821d2c5a29e465778d8a85ee` | frozen runtime/build fallback |

`graybooks.archive.1` remains the only local save key; no migration or server data was introduced.
