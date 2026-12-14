# D085 Living Archive · DSH milestone review

- Branch `dsh/d085-experience`; current art-direction work is based on remote `15bc74a` and protected local `86dc0ca`. Docs integration `b869e41`; candidate implementation local `9d5943f` / remote `b878d6d`.
- Library: P03/P04 merged, `check.cjs 71` → 68 works / 71 parts.
- Run: `cd studies/d085 && python3 -m http.server 8017`, open `LivingArchive.html`.
- Build: `NODE_PATH=/Users/zhwei/Documents/dev/graybox/eyes/node_modules node integration/build.cjs`; smoke PASS.

## Art Direction Compiler (current work)
- T01 landscape: shared shore datum, low mist parameter, D-004/D-005 removed from the floating-card role. Evidence `evidence/art-translation/t01/`.
- T02 arch: three line portals + recursive inner arch + tangential stone nodes; line-only fallback. Evidence `evidence/art-translation/t02/`.
- T03 abstraction: A-010 now drives arcs, color fields and radial rays; persistence tested. Evidence `evidence/art-translation/t03/`.
- T04 paper/fiber: **P1 candidate only**; inherited 14/15 loops cleared and a seeded fan added, but B-004 “Endless House” hoops still dominate 15 even after shrinking (1.34→0.66). Not accepted.
- Full forward/reverse video `evidence/full-flight-artdirection.webm`; performance `evidence/art-translation/performance.json` (17.1 MB, 3.0 s, 57 fps headless ANGLE Metal).

## Current experience
- Continuous voyage 0–17.86 retained; box → forest → valley → bridge → wheels → black square → valley/energy → paper/studio.
- E01: layered cliff/storm/red/cloud ridges, four extra depth layers, mist veils, reeds/roots; evidence 2.4/3.4/4.6.
- E02: three transparent bridge cutouts at z=-80/-84/-88, scale 1/2/3, nested at pos 6.0; evidence 5.2/6.0/6.8 and side view.
- E03: collecting Kandinsky A-010 removes disc and opens five colored arcs; survives reset (found empty) and refresh; reverse from arrival decreases pos.

## Known gaps
- A-001 (Calder mobile) is lower/smaller but still reads as a suspended object at some views; D-004/D-005 are lowered/shrunk but not fully reattached.
- E02 is now a pure line-arch/portal event with piers; the physical bridge is hidden only in the 5.55–6.55 window; 5.2/6.0/6.8 evidence captured.
- E03 next-voyage persistence recorded: run 2 still has A-010 and open arcs (`E03-next-voyage.png`).
- Full forward/reverse continuous flight recorded in `evidence/full-flight.webm`; forward reaches 17.86, reverse to 0.18, no console errors.
- HTML ~17.1 MB; hardware ANGLE Metal load ~4.2 s / ~58.5 fps (SwiftShader fallback ~6.2 s / 3.5 fps).
- Studio camera/Claude tabletop cards are retained; visual check at arrival is still pending.

## Evidence
- `evidence/art-translation/`: baseline, T01–T04 variants, manifest, regression, performance.
- `evidence/A0-baseline/`: baseline 0/1/3/4.5/6/7.5/9.5/10/11/13/15/17.86.
- `evidence/B-events/`: voyage sequence, E01 variants, E02 side, E03 before/after, reset/reverse, `regression.json`.
- `storyboard/storyboard-v4.png`, `ASSET-MAP.md`, `STATUS.md`.

## Acceptance position
- Keep the studio tabletop cards; they read as objects on the desk at arrival.
- B-003 “想象的监狱” was removed after review: the black scaffold read as shelving, not a prison. Runtime collection is 36 slots in run 1 (37 with a manuscript); E02 is cleaner.
- E01/E02/E03 are all present on the continuous route; E02 is a pure line-portal event, E03 persists through refresh/reset/next voyage.
- Remaining polish: E01 collectible maquettes, final route-wide color grade, and a real-GPU user session (current hardware numbers are headless ANGLE Metal).
