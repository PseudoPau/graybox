# Current scene registry — D072 (2026-12-10)

Active registry for the integrated world; historical catalogue below remains for route compatibility, not active production instructions. No directory has been moved. Paths below are relative to `graybox-mvp/public/final/studies/`.

| Path | Production identity | Policy |
| --- | --- | --- |
| world-review-v2/world.html | ACTIVE · D071 integrated candidate | Only current shared-world art/geometry target; preserve rhythm, protected band and square |
| world-review-v2/review.html | REVIEW | Existing current runtime contact sheet, A/B and evidence |
| production-recollection/world.html | PROTECTED BASELINE · D032/D065 | Read-only control; folder also contains runtime imports |
| world-alpha/ | PREVIOUS CANDIDATE · D066 | Preserve and compare, no parallel art work |
| continuous-scroll/ | DESIGN TARGET | Preserve original storyboard |
| field-block-06-03/ | LOCAL RESEARCH / TARGET | Reuse verified assets only; no standalone polishing task |
| composite-space/ | LOCAL RESEARCH | Inspect dependency and use only as needed |
| visual-lab/ | TOOLKIT VALIDATION | Reusable tests, not a production world |
| production-bde/, production-continuum/, production-material/, production-p01/, production-staging/, production-world/, relational-phase-a/, relational-phase-b/ | HISTORICAL / POSSIBLE RUNTIME DEPENDENCIES | Keep paths; actual import graph not yet audited |
 
Current runtime snapshot: `fd5ef1897ed127feeab8e47450ed0444eae422d8`. DSH to confirm actual imports, URLs, media, tests and deployment references before physical moves; this register does not replace the executable scene registry or authorize deletions. [D072 governance](D072-PRODUCTION-GOVERNANCE.md) · [asset inventory](ASSET-INVENTORY.md).

---

# Graybox — every entry, and where it stands

2026-12-09. Counted from `graybox-mvp/public/`: 40 HTML entries, of which 22
run a live Three.js scene and 18 are review, source or index pages.

## Live 3D scenes · 22

### Current line · 9

| id | entry | status | note |
| --- | --- | --- | --- |
| letter | `studies/production-recollection/letter-entry.html` | **contract** | wet letter, fold, inside; W/S stop anywhere |
| hill | `studies/production-recollection/hill-slice.html` | **contract** | cave, seep, basin, platform, cave arm |
| grey | `studies/production-recollection/grey-slice.html` | **contract** | wide–gap–wide, folded plate, braces, woods growth, craft |
| review | `studies/production-recollection/spatial-review.html` | legacy | the three-plate review with `#hill / #grey / #inside` |
| hud | `studies/production-recollection/hud-world.html` | legacy | D032 flight view and telemetry |
| world32 | `studies/production-recollection/world.html` | legacy | D032 complete world A–F |
| staging | `studies/production-staging/index.html` | legacy | B staging table, OrbitControls |
| exhibition | `exhibition/index.html` | legacy | the walkable exhibition |
| finalmap | `index.html` | legacy | Final Edition index map |

### Kept versions · 7

| id | entry | note |
| --- | --- | --- |
| world31 | `studies/production-world/world.html` | D031 complete world |
| world30 | `studies/production-continuum/world.html` | D030 continuous world |
| p01 | `studies/production-p01/maquette.html` | P0.1 construction camera |
| bde | `studies/production-bde/passage.html` | B→D→E reconstruction |
| material | `studies/production-material/passage.html` | material morphogenesis |
| continuum | `studies/production-continuum/passage.html` | D030 local corrections |
| destudy | `studies/relational-phase-b/de-study.html` | D→E geometry study |

### Historical prototypes · 6

`genesis-world`, `genesis-entry`, `genesis-lab`, `genesis-probe`,
`genesis-engine` (large wasm export), `scale-probe`.

## Review and index pages · 18

- `final/studies/*/index.html` — eight study reviews (bde, continuum, material,
  p01, recollection, world, relational-phase-a, relational-phase-b).
- `final/studies/*/stops.html` — three stop sheets (bde, continuum, material)
  plus recollection and world.
- `final/sources/origin.html`, `final/sources/perception.html` — source notes.
- `final/studies/production-recollection/sources.html`,
  `final/studies/production-world/sources.html` — provenance pages.
- `editor/index.html` — retired content editor (points to Spark).
- `final/index.html` and `exhibition/index.html` run 3D and are counted above.

## What this means for the contract

The three new slices are three rows in the same table, not a replacement. The
catalogue page `final/scenes.html` lists all 22 live scenes with their status;
`final/scenes.js` is the registry. Migrating an existing scene means moving it
from `legacy` to `contract` — the entry URL and the review pages stay.
