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
