# Gray Books: Living Archive — RC1

This directory is the RC1 integration and acceptance package. It is not a new D091 content round.

- **Branch**: `release/living-archive-rc1` (created from frozen D090 `2f170948…`, product code `644ce408…`).
- **Public entry**: [Gray Books: Living Archive](https://pseudopau.github.io/graybox/final/studies/living-archive/index.html) — direct two-file experience `LivingArchive.html`; offline `LivingArchive.standalone.html`; sources and licences in `credits.html`.
- **Release state**: accepted by the author and published 2026-12-17; full source remains on this branch; `main` carries the project navigation; no wholesale source merge into `main`.

## Documents

| File | Purpose |
| --- | --- |
| `RC1-ACCEPTANCE-REPORT.md` | independent acceptance report: clean build, full route, 36/36 collection, manuscript loop, T02/T03/T04, performance, compatibility, known issues |
| `RC1-BUILD-REPRODUCTION.md` | clean-environment build and hashes for D090 and RC1 |
| `RC1-PERFORMANCE.md` | full-route 1100×700 / 1440×900 timing, slow bands and stalls |
| `RC1-COMPATIBILITY.md` | hosting/subpath, plan-data vs standalone, file://, save compatibility, available browser/input environments |
| `RC1-CREDITS-REVIEW.md` | source/licence audit (68 works; CC BY attribution; runtime/public credits) |
| `RC1-AUTHOR-ACCEPTANCE.md` | author decision sheet; explicitly unsigned |
| `RC1-RELEASE-AND-ROLLBACK.md` | deployment sequence and rollback points |
| `candidates/APPLY.md` | release application record: what was published/applied and what stayed on the source branch |
| `candidates/` | final README/STATUS, gh-pages homepage, source scene index and diffs against the pre-release heads |
| `evidence/` | voyage metadata, interaction JSON/screenshots, walkthrough stills/sheets, performance and compatibility records |
| `tools/` | scripts and click fixtures used for the independent checks |

## Evidence map

- `evidence/voyage.json`; public `forward.webm` / `reverse.webm` — full ordinary 1× forward/reverse.
- `evidence/interaction/all36.json`, `all36-36.png` — 36/36 real pointer collection.
- `evidence/interaction/manuscript.json`, `manuscript-shots/` — draw/seal/second-voyage/refresh/reset.
- `evidence/walkthrough/` — 26 stills, T03 A/B/C/D stills and sheets, T02/T04 sheets.
- `evidence/performance/full-1100x700.json`, `full-1440x900.json`.
- `evidence/compatibility.json`.
- `tools/` — exact scripts; Playwright is an evidence-only dependency, not a build dependency.

## Guarantees and limits

Relative to D090, the behavioural runtime change is the licence-link fix; the later final-naming change edits only the generated document title. No route, collection, manuscript, event or geometry behavior was redesigned. No test result is copied from the earlier D090 summaries: the collection, manuscript, route, event, performance and compatibility checks were executed on this branch. The report marks environments that were not available rather than substituting a claim. The author accepted and authorized public release; the public entry and homepage were published and main README/STATUS were updated. Full source is not merged wholesale into main.
