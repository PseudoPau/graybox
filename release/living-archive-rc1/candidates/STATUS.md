# Graybox — status

2026-12-17 · project-level candidate. `main` currently has no root STATUS; this file proposes one for the organization described below. Continuous World's own implementation status remains the `STATUS.md` on `codex/world-building-system`.

## Current organization

| Line | Current role | State |
| --- | --- | --- |
| **Graybox** | Long-running world-building experiment and personal Toolkit | ongoing |
| **Continuous World** | Research into continuous scale, spatial relations and construction | ongoing research; `codex/world-building-system` |
| **Gray Books** | Work line organized around voyage, observation, collection and memory | active |
| **Living Archive** | Gray Books' current complete experience | **RC1 candidate, frozen on `release/living-archive-rc1`; author acceptance pending** |
| **Making Archive** | Historical experiments, evidence, provenance and production decisions | maintained; D086–D088 remain research snapshots |

## Living Archive RC1 candidate

- **Base**: `dsh/d090-experience-refinement` at `2f170948414914ed821d2c5a29e465778d8a85ee`; product code `644ce408d929ad5e2b758e939959f206e27c5f93`.
- **Branch**: `release/living-archive-rc1`; not merged to `main`; `gh-pages` untouched.
- **Public entry candidate**: `graybox-mvp/public/final/studies/living-archive/index.html` (two-file runtime + standalone + credits).
- **Build**: clean `npm ci` + `npm run build:rc1` reproduced D090 hash `2acfd4f2…` (original source) and RC1 hash `ec7484b7…`; see `release/living-archive-rc1/RC1-BUILD-REPRODUCTION.md`.
- **Independent acceptance**: see `release/living-archive-rc1/RC1-ACCEPTANCE-REPORT.md`; includes 36/36 real-pointer collection, manuscript/seal/second-voyage/refresh/reset, T03 field, T02 bridge and T04 membrane/studio.
- **Performance (headless Chrome, UHD 630)**: 1100×700 median16.7ms/p9533.4ms; 1440×900 median16.8ms/p9550ms. NOT stable60fps; 444 frames >50ms at1440. See `RC1-PERFORMANCE.md`.
- **Compatibility**: Chrome headless full + Chrome headful start/input on MacBook; two-file/standalone HTTP+file; iframe entry; legacy/D088/RC1 save checks passed. Real Safari not validated (safaridriver session failed); physical trackpad not tested; software renderer not retested. See `RC1-COMPATIBILITY.md`.
- **Rights**: 68 works in the public library: 64 CC0, 3 public domain, 1 CC BY 4.0 (Claude glass, Wellcome Collection); runtime source panel now exposes license links; public credits page lists all works and links.
- **Known boundary**: single-route exploration; some accepted D090 visual limits; Safari/trackpad and software-rendering coverage as above. No new collection, scene, gameplay, free-roam or generative system was added.

## Public release gates

1. Author acceptance of RC1.
2. Codex/Dot integration of the release content into `main` without overwriting main's current project narrative.
3. Deployment of the public entry and the `gh-pages` homepage candidate, after explicit authorization.
4. Confirmation of target devices/performance expectations and a final Safari/real-trackpad session where required.
5. Rollback points recorded before deployment: `main` `b108c8f…`, `gh-pages` `2276b74…`, D090 frozen `2f170948…`.
