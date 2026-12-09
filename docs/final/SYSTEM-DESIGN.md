# Graybox — current infrastructure and a target system design

2026-12-09. Read against the working tree: 40 HTML pages, 41 scripts, 18 test
files, 9 studies, `graybox-mvp/public` 271 MB, `docs` 734 MB, `eyes` 118 MB.

## One line

The runtime is a static site with no build step and one vendored Three.js; that
choice is still right. What is missing is a **scene contract** and a **single
navigation rig** — every page currently rebuilds renderer, camera, input and
scene by hand, so each new study adds a fourth copy of the same 200 lines.

## What exists

| Layer | What it is | Numbers |
| --- | --- | --- |
| Serving | `graybox-mvp/server.mjs`: static files from `public/`, optional ledger API, no build | 1 file, no dependencies |
| Runtime | ES modules importing `exhibition/vendor/three.module.js` directly | 40 pages, 9 studies |
| Scene code | D032 stack (`passage` 270, `world-scene` 513, `world-model` 51, `materials`, `recollection`) plus letter and slice modules | ~2.4 k lines in `production-recollection` |
| Data | `sources.js` records (168 lines), `decisions.json`, `content/spark` produced outside | content and render hints in the same object |
| Verification | 41 `scripts/*.mjs` (`check-*`, `record-*`, `draw-*`, `build-*`), 18 `node --test` files, local Playwright in `eyes/` | runs by hand |
| Publication | `scripts/build-pages.mjs` → `output/pages` → `gh-pages` worktree | hand-written exclude list |
| Documentation | `AGENTS.md`, `DESIGN.md`, `DECISIONS.md`, `STATUS.md` (73 KB), `docs/final/*` | contract by convention |

## The seven problems, in order of cost

1. **No scene contract.** Every page owns its renderer, camera, lights, resize
   and input. Four input implementations exist (`passage.js`, `letter-entry.js`,
   `slice-nav.js`, `staging.js` with OrbitControls) with different stop, reverse
   and wheel semantics. Any navigation change is four edits.
2. **No build or dependency boundary.** 40 pages import the vendored Three.js by
   relative path. A Three upgrade is a site-wide regression with no version pin
   beyond the file itself.
3. **Scene code is copied, not shared.** `letter-scene.js` fixed this for one
   letter, and `woods.js` for the growth language. The World, the staging table
   and the slices still carry their own geometry helpers.
4. **Data and rendering are fused.** A record in `sources.js` carries title,
   rights and provenance (content) plus aspect and image path (render hints). A
   reader and a texture loader consume the same object with different needs.
5. **Verification is a folder of scripts.** There is no single command that
   answers "do all entries load, can each one be walked and reversed, and what
   did it cost". Evidence is archived by hand into `docs` (734 MB).
6. **The documentation contract is heavy and manual.** `STATUS.md` is already
   73 KB; finding the current truth means scanning dated sections.
7. **Publication is coupled to content.** The Pages build mirrors `public/` and
   relies on a hand-maintained exclude list for evidence folders.

## Target design (five layers, no new dependencies)

```
core/        renderer kit · procedural materials · nav rig · telemetry
scenes/      one module per scene: mount(host) → { path, stops, probes }
data/        records.json (content) · render.json (hints) · decisions.json
entries/     thin HTML shells that only mount a scene
verify/      one harness: smoke · walk · perf · evidence
publish/     whitelist build with a size budget → gh-pages
```

The scene contract is the whole point:

```js
export default {
  id: 'hill',
  mount(host) { … return { scene, camera, renderer, update(t) } },
  path: [[x, y, z], …],          // one reversible axis
  stops: [{ at: 0, name: '外部' }, …],
  probes() { return { camera: …, progress: … } },
};
```

A single runner page (`study.html?scene=hill`) mounts any scene, owns the input
rig, the HUD and the frame loop; the per-scene HTML shells disappear.

## Migration, each step shippable on its own

| Step | Change | Cost | Risk |
| --- | --- | --- | --- |
| 0 | Extract `core/nav-rig.js` from `slice-nav.js`; make `passage` and `letter-entry` use it | 1 day | Low; four call sites, two already similar |
| 1 | Extract `core/scene-kit.js` (renderer, lights, water, resize, fog) | 1–2 days | Low; visuals must be compared per page |
| 2 | Add the scene contract and one runner page; migrate hill and grey first | 2 days | Medium; needs stop screenshots per scene |
| 3 | Build `verify/run.mjs`: load every entry, walk to each stop, capture drift and console errors, write evidence JSON | 2 days | Low; replaces hand-run Playwright one-offs |
| 4 | Split `sources.js` into `records.json` + `render.json`; loader keeps both consumers working | 1 day | Medium; 168 lines of data, but the reader depends on it |
| 5 | Publish whitelist with a size budget and a generated index page | 1 day | Low; `build-pages.mjs` already exists |

## What not to do

- No bundler, no framework, no package manager in the runtime path: the current
  zero-dependency static site is the reason any page can be opened directly.
- No engine migration (Unreal/Unity) and no server-rendered architecture.
- No CMS and no database: content still arrives through Spark.
- No general-purpose "world engine": scenes stay authored modules.

## First move

Step 0 only. It is small, it removes the largest semantic risk (four input
rigs), and it can be verified by walking the four existing entries and
comparing stop positions and drift before and after.

## Applied — three scenes rewritten on the contract

2026-12-09. Steps 0–2 are in for the hill, grey and letter sections:

- `core/stage.js` — renderer, scene, camera, lights, fog, resize.
- `core/rig.js` — one reversible axis (W/S, wheel, R), stop anywhere, look
  smoothing; the scene supplies the path and a look function.
- `core/boot.js` — mounts a scene, owns the HUD and the frame loop.
- `scenes/hill.js`, `scenes/grey.js`, `scenes/letter.js` — geometry, path,
  stops and update only; the letter computes its path from the built paper, so
  the camera still walks the real fold.
- `hill-slice.js`, `grey-slice.js`, `letter-entry.js` are now four-line entries.
- `slice-nav.js` is deleted; the four input implementations are down to one plus
  the staging page's OrbitControls.

Checks after the rewrite: all three entries load with no console/page errors;
real W/S to 0.45 and 0.95 and back to 0 gives drift 0.014 / 0.010 / 0.000.
The review page and `letter-study.js` are untouched.
