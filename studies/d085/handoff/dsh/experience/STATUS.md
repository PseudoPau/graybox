# D085 experience · STATUS

## Snapshot
- Branch: `dsh/d085-experience` (worktree `~/Documents/dev/graybox-d085-experience`)
- Remote milestone: `755a060` (API commit); local last commit `4660ec4`
- Base: `eb57942` (start pack), merged P03/P04 library through `d41f240`; 68 works / 71 parts
- Runtime HTML: `studies/d085/LivingArchive.html` (generated)
- Local server: `python3 -m http.server 8017` from `studies/d085`
- Entry: http://127.0.0.1:8017/LivingArchive.html

## Art Direction Compiler round (2026-12-14)
- Remote base: `15bc74a`; local protected before integration: `86dc0ca`; docs integration commit `b869e41`. Candidate implementation: local `9d5943f`; remote implementation commit `b878d6d`.
- T01: `shoreEdge` shared by trees/reeds/roots/low mist; D-004/D-005 and A-001 lowered/shrunk; `artRules.t01.mist` A/B 1.0 / 0.32. Evidence `evidence/art-translation/t01/`.
- T02: three line portals + recursive inner arches + tangential voussoir nodes; pure-line fallback via `t02.structure=0, t02.recursive=0`; evidence `t02/`.
- T03: A-010 collection now drives five arcs + four color fields + eight radial rays; `t03.field=0` A/B; real click, reload, reset, next voyage checked; evidence `t03/` and `E03-*`.
- T04: P1 candidate only. Sections 14/15 inherited loop bundles cleared, 10 seeded branch fans added, `veins` hidden after 12.35; dense/sparse/side frames. The thick rings still visible at 15 are B-004 “Endless House”, now shrunk 1.34→0.66; T04 remains visually unresolved — not accepted; see `rules/T04.md`.
- Full flight: hardware ANGLE Metal, forward to 17.86, reverse to 0.21, only favicon 404; `evidence/full-flight-artdirection.webm`.
- Candidate regression: A-010 collected, reload retained, reset cleared, next voyage retained; `evidence/art-translation/regression.json`.
- Performance: HTML 17.1 MB, load ~3.0 s, ~57 fps (headless ANGLE Metal); `evidence/art-translation/performance.json`.
- Visual status: implementation candidates exist; T01/T02/T03/ T04 still require author/ChatGPT visual review. Do not report art acceptance.

## Done
- A0 baseline: real Chrome/WebGL forward screenshots at 0, 1, 3, 4.5, 6, 7.5, 9.5, 10, 11, 13, 15, 17.86; reverse started. Evidence `evidence/A0-baseline/`.
- Asset merge: P03/P04 cherry-picked; `check.cjs 71` passes.
- Runtime asset expansion: 20 keys in `integration/works.cjs`; sources heading now data-derived.
- E01: paper edge fade fixed; four extra ridge layers at 36–59; screenshots at 1.4/3/4.5.
- E02: three cropped bridge-arch planes + three ink line-arches at z=-80/-84/-88; procedural bridge banks removed during the event; 5.2/6.0/6.8 evidence `E02-*-arch.png`.
- E03: Kandinsky collection event; disc disappears and five arcs open; tested by clicking the real find at pos 10.89; screenshots before/after at 10.89/11.4.
- Build + smoke: build succeeds with `NODE_PATH=/Users/zhwei/Documents/dev/graybox/eyes/node_modules`; smoke PASS (4 assertions).
- Debug hook only with `?debug=1` for deterministic evidence.

## Latest iteration (post-A0 / B1)
- Runtime down to 16 keys; four unused page scans removed from HTML (21 MB → 18 MB).
- Camera obscura and Claude glass placed as tabletop viewing instruments in the studio; screenshot `studio-instruments.png`.
- Collection persistence across page reload verified: A-010 remains found at pos 11.4 after reload; `E03-refresh-persist.png`.
- E03 reset + reverse already verified; see `regression.json`.

- E01 edges now fade on all paper banks; removed the giant floating waterfall card; added shore reeds/roots and three mist veils.
- Runtime pages downsampled to 760, cutouts 640/520; HTML ~21 MB.
- Real browser regression: collected A-010, reset through dialog (`found: []`), reverse moved from 17.86 to ~17.79 with speed ◀; only favicon 404.
- New evidence: `evidence/B-events/voyage-*.png`, `E02-side-v2.png`, `E03-before-v2.png`, `E03-after-v2.png`, `reverse-v2.png`, `regression.json`.

## Final acceptance snapshot
- Removed B-003 “想象的监狱” (black scaffold maquette at 5.955) after review: it read as a shelving rack and cluttered E02. First-run collection is now 36 slots (37 after a new manuscript).
- Evidence: `evidence/B-events/E02-no-prison.png`.

- Full forward flight reaches 17.86; reverse reaches 0.18; no console errors; video 13.9 MB.
- Hardware ANGLE Metal: load 4.2 s, 58.5 fps.
- P03/P04 merged; 68 works / 71 parts.
- E01/E02/E03 each have real browser before/after evidence.

## In progress / known issues
- E01 still has floating collectible maquettes; the biggest waterfall card is gone. Needs a final composition pass.
- E02 now has a single-arch crop and ink line-arches; the 6.0 view reads as nested arch frames, but the original procedural bridge still dominates. Could go further with a pure line event.
- E03 before/after, refresh, reset, and next-voyage persistence are tested: run 2 still shows A-010 found and the arcs open (`E03-next-voyage.png`).
- `ruskin/serlio/vitruvius` remain loaded but unused; `camera/claude` now placed in the studio. Four page scans remain in the library but are out of runtime.
- HTML is ~17.1 MB. Hardware ANGLE Metal: load ~4.2 s, ~58.5 fps. SwiftShader fallback was ~6.2 s / 3.5 fps.
- Reverse is functional but headless SwiftShader is slow; real browser reverse test needs longer/again.
- Browser console only favicon 404; no JS errors in captured run.

## Next
1. E01 second pass: reduce/reframe large red/blue cards, add foreground shore contact.
2. E02 side-view + reverse evidence; possibly swap bridge planes for Ruskin/Serlio fragments if cleaner.
3. E03 persist/revisit/reset test; move arcs if occluded.
4. Studio camera/Claude placement is in; check at arrival and preserve CC BY attribution.
5. Full forward/reverse and interaction regression.
