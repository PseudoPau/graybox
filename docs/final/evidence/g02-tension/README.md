# G02 Tension — evidence and self-assessment

2026-12-09 · DSH 01 / G02 thread · branch `study/g02-tension` · baseline
`f8c391ab7696cf4030893f21d0ecd96be796bede` (`origin/codex/world-building-system`).
Protocol: `/Users/zhwei/Documents/dev/graybox-coordination/PROTOCOL.md`.

Status: implemented and technically checked. **No author/art acceptance is
claimed.** This README reports actual renders, tests and failures; it is not a
score sheet.

- Pass 1 commit: `26eea94` (+ evidence metadata `69bfbfe`).
- **Pass 2 commit: `7d7fa31`** (lead-requested bounded visual pass). The evidence
  manifest and shots in this directory were regenerated against `7d7fa31`
  (`manifest.commit = "7d7fa31"`). The final evidence commit SHA and push status
  are in the final report.
- Push: normal push to `origin/study/g02-tension` (no force push, no merge into
  `codex/world-building-system` or main).

## 1. What was delivered

| path | content |
|---|---|
| `graybox-mvp/public/final/toolkit/tension/kernel.mjs` | dependency-free, deterministic tension-network form-finding kernel (v0.1.0) |
| `graybox-mvp/public/final/toolkit/tension/README.md` | algorithm, parameter domains, anchor/output contracts, limits |
| `graybox-mvp/public/final/studies/g02-tension/index.html` | study page with light Visual-Lab-style HUD |
| `graybox-mvp/public/final/studies/g02-tension/lab.js` | Three.js adapter: rope/membrane geometry, cameras, live stats, export, automation surface |
| `graybox-mvp/public/final/studies/g02-tension/hosts.mjs` | **study host proxies**: paper strata cut block + rust rings, sage steel frame + pale pipe + orange couplings, canopy mast |
| `graybox-mvp/public/final/studies/g02-tension/README.md` | lab usage/controls |
| `graybox-mvp/tests/tension.test.mjs` | 14 Node tests for the kernel |
| `graybox-mvp/tests/g02-tension-browser.mjs` | actual Chrome browser check + screenshot/recording capture |
| `docs/final/evidence/g02-tension/` | this evidence (shots, recording, manifest, preset configs, results) |

Only the directories above were changed. Shared files (`toolkit/materials/*`,
other generators, root docs, `scripts/`, `server.mjs`, `package.json`) were not
touched.

## 2. Simulation honesty

The kernel performs **geometric form-finding**, not a validated physics or
cloth/thin-shell simulation:

- An intact net is constructed from hanging **catenary** rails/cables whose arc
  length is `chord × (1 + extra)`; `extra = 0.12 × slack × (1 − 0.82 × pretension)`
  (head/perimeter ropes use 0.45× that extra, reading as pretensioned edge cable).
  For a rope of fixed length the catenary shape does not depend on gravity, so no
  time integration is needed for the intact form.
- A bounded Gauss-Seidel position projection (distance constraints + per-node
  gravity step, hard iteration/tolerance caps) only removes discretisation error
  and redistributes slack locally after damage. Nodes farther than
  `damage.relaxRings` (default 4) from a torn rim are frozen.
- Damage removes whole cells/nodes **before** solving, rebuilds the fibre graph,
  keeps the largest connected component and verifies every anchor still has its
  pinned node and ≥2 fibres (otherwise it throws). Holes are actual missing fibres.
- Fraying strands are analytic decorations attached to real rim nodes; anchor fans
  are authored reinforcement lines added after solving. They are not load-solved.
- Reported `strain` is the residual of the bounded relaxation, **not engineering
  cable strain**. `gravity` affects the relaxation/redistribution, not the
  intact rope shape for a fixed length budget.

## 3. Three presets (actual values)

All shot/stat data is in [`manifest.json`](manifest.json); reproducible configs in
[`presets.json`](presets.json). Screenshots are 1440×960 actual Chrome renders.

| preset | topology | anchors | key params | actual stats |
|---|---|---|---|---|
| **A. Bridge Net** | banks quad net (44 × 28) | 6 = 3 (paper block) + 3 (steel frame) | seed 20261209, slack 0.50, pretension 0.42, fiberR 0.011, cableR 0.042 | 1305 nodes, 2550 fibres, 1232 cells, anchorErr 1.1e-7, slackExtra 3.9 %, max strain 2.6 %, sagDepth 3.24, intact (0 holes); local membrane patches |
| **B. Suspended Canopy** | loop annular net (13 rings × 40 spokes) | 6 = 2 + 2 + 2 around block / frame / mast (non-coplanar) | seed 20261210, slack 0.78, pretension 0.30, fiberR 0.008, cableR 0.030, innerRadius 0.22, funnel 1.2 | 648 nodes, 1186 fibres, 520 cells, anchorErr 2.0e-7, slackExtra 7.1 %, max strain 2.6 %, sagDepth 2.84, intact; patchy membrane cover |
| **C. Broken Weave** | banks quad net (46 × 30) + damage | 8 = 4 + 4 | seed 20261211, slack 0.52, pretension 0.38, 4 irregular regions (strength 0.88, radius scale 1), rimSlack 0.22, fringe 0.72 | 1512 nodes, 2719 fibres, 1184 cells, **4 ragged holes / 212 nodes / 196 cells removed**, rim fibres + gravity-hung fraying strands, max strain 32.4 % (local rim redistribution residual), sagDepth 3.27; torn paper patches |

Cross-preset checks: `banks` vs `loop` topology, 6 / 6 / 8 anchors, different
cell counts, damage only in C. Moving host B by `spread=1.0, lift=0.35` moves the
`B.mid` anchor and the net re-finds: geometry hash changes, all pinned nodes stay
on the rings (max anchor error 2.1e-7). See `anchor-move-before/after` shots.

## 4. Actual test results

Environment: macOS, system Chrome (Playwright `PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright`),
`node v24.15.0`, preview `GRAYBOX_FINAL_PORT=4361 node scripts/preview-final.mjs`,
page `http://127.0.0.1:4361/final/studies/g02-tension/index.html`.

### 4.1 Kernel tests — PASS 14 / 14

```bash
node --test graybox-mvp/tests/tension.test.mjs
# tests 14, pass 14, fail 0
```

Covered: determinism (deepEqual positions/fibres/cells/stats), finite geometry,
valid non-degenerate fibre indices, no duplicate fibres, no isolated nodes /
zero-length fibres, anchor attachment error < 1e-5, all three presets distinct,
moved anchors re-find + stay attached, auto bank split and loop ordering, damage
as real topology removal (+strength/radius monotonicity), damage that would island
an anchor is rejected, slack/pretension bounds behaviour (measured min Y), extreme
slack/pretension/gravity, density changes, invalid anchors/params/damage
rejection, hard node/fibre budget rejection, seed variation, fraying strands
attached to real rim nodes.

### 4.2 Browser check — PASS

```bash
PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
  node graybox-mvp/tests/g02-tension-browser.mjs
```

Full check list and pass/fail are in [`browser-result.json`](browser-result.json).
Actual passing checks:

- page loads at 1440×960 with no startup errors; `?ui=0` hides the HUD
- same parameters regenerate a bit-identical network in the browser (geometry hash unchanged)
- three presets differ in topology (banks vs loop), anchor layout (6/6/8), density and damage
- moving host B re-finds the network; head ropes stay on the moved ring hardware (anchor error < 1e-4)
- slack / pretension produce measured sag changes (bounds + slack extra length)
- damage removes actual cells/fibres; the rim re-solves and fraying strands hang from it
- bounded GPU resources across regenerations (geometries stable at 251–284; textures 1; calls 255–288; ~48–50 fps headless at 1440×960)
- recorded 12.2 s of actual continuous parameter changes (180 captured frames)
- no console, page or HTTP errors during the run

Failures hit and fixed while writing the check (not hidden): the `context`
camera has no HUD button (assertion fixed); the recording initially tried to drag
sliders while the HUD was hidden (`?ui=0`) — the recording now shows the HUD and
real mouse drags; and the recording length drifted with per-input re-form time
(18.2 s / 24.6 s on earlier runs), so step count is now bounded and the capture is
padded to stay inside the required 12–20 s window (final run 12.2 s).

### 4.3 Reproducibility

- Node: two identical calls `deepEqual` on positions, fibres, cells, pinned flags,
  anchors, holes, params, stats.
- Browser: `regenerate()` twice gives the same geometry hash; the manifest records
  the hash for each preset (`bridge-net-far` etc.).
- All randomness comes from the explicit `seed` through integer hashing; no
  `Math.random()`.

## 5. Screenshots (12, actual Chrome, 1440×960)

Absolute paths (same files also listed in `manifest.json` with camera/FOV/params/stats):

```
/Users/zhwei/Documents/dev/graybox-worktrees/g02-tension/docs/final/evidence/g02-tension/shots/bridge-net-far.png
/Users/zhwei/Documents/dev/graybox-worktrees/g02-tension/docs/final/evidence/g02-tension/shots/bridge-net-near.png
/Users/zhwei/Documents/dev/graybox-worktrees/g02-tension/docs/final/evidence/g02-tension/shots/bridge-net-context.png
/Users/zhwei/Documents/dev/graybox-worktrees/g02-tension/docs/final/evidence/g02-tension/shots/suspended-canopy-far.png
/Users/zhwei/Documents/dev/graybox-worktrees/g02-tension/docs/final/evidence/g02-tension/shots/suspended-canopy-near.png
/Users/zhwei/Documents/dev/graybox-worktrees/g02-tension/docs/final/evidence/g02-tension/shots/suspended-canopy-context.png
/Users/zhwei/Documents/dev/graybox-worktrees/g02-tension/docs/final/evidence/g02-tension/shots/broken-weave-far.png
/Users/zhwei/Documents/dev/graybox-worktrees/g02-tension/docs/final/evidence/g02-tension/shots/broken-weave-near.png
/Users/zhwei/Documents/dev/graybox-worktrees/g02-tension/docs/final/evidence/g02-tension/shots/broken-weave-context.png
/Users/zhwei/Documents/dev/graybox-worktrees/g02-tension/docs/final/evidence/g02-tension/shots/anchor-move-before.png
/Users/zhwei/Documents/dev/graybox-worktrees/g02-tension/docs/final/evidence/g02-tension/shots/anchor-move-after.png
/Users/zhwei/Documents/dev/graybox-worktrees/g02-tension/docs/final/evidence/g02-tension/shots/ui-bridge-net-far.png
```

Screenshot ↔ preset mapping: `bridge-net-*` = A; `suspended-canopy-*` = B;
`broken-weave-*` = C; `anchor-move-*` = A with host B moved; `ui-*` = A with HUD.
`context` is an extra evidence angle (test-only camera; not in the HUD):
under-canopy view for B, side view for A/C.

## 6. Recording (actual, 12.2 s, pass 2)

```
/Users/zhwei/Documents/dev/graybox-worktrees/g02-tension/docs/final/evidence/g02-tension/recordings/parameter-drive.webm
```

- 12.2 s, 1280×776, VP8, 30 fps, 180 actual `Page.startScreencast` JPEG frames
  resampled to 30 fps (an earlier 18.2 s run was superseded by the bounded-timing
  run described above). Actual frame capture, not a synthetic animation and not a
  GPU-frame-rate measurement.
- Content: real mouse drags of the slack slider (0.10→0.95) and pretension slider
  (0.15→0.95) while the bridge net re-forms, then preset switch to Broken Weave
  and drags of damage strength (0.05→0.98) and host spread (0→0.85) while the net
  tears/re-finds. The HUD values are visible in frame.

## 7. Visual iteration log (what changed and why)

Two full visual rounds after the first working render, plus a solver rework that
was driven by looking at the output and at failure statistics.

- **Round 1 (first real renders):** working geometry but visually bad. Knots read
  as large faceted beads; the net was a coarse, perfectly regular lattice; the
  paper block read as a stack of coloured cake slabs; the steel frame was off
  frame; `?ui=0` did not exist so the HUD covered the right host. Recorded shots
  are not kept as evidence (superseded), but the issues are listed here.
- **Round 1 fixes:** knots off by default (and 1.55× fibre radius when on),
  fibre radius down / density up, 6-sided rope prisms with per-fibre tone,
  hosts re-authored (solid strata block, clamped anchor rings, pipe integrated
  into the frame), both hosts framed, HUD hide for captures, soft domed backdrop.
- **Round 2 (shots2/shots3):** block still read as venetian blinds (regular thin
  gaps), and the membrane over the damaged net read as uniform gauze. Fixes:
  contiguous strata with three broad terraces + wider sediment bands + torn
  paper flaps, no stray "crack" lines; membrane changed to torn paper **patches**
  on the broken weave; canopy interior camera added; denser/softer membrane on
  the canopy.
- **Round 3 (final):** removed protruding shelves that read as floating planks,
  smaller flush paper flaps, thicker head ropes, rust reinforcement lines,
  re-composed near cameras so the ring/head-rope/strata junction is the subject,
  canopy far camera lowered to show the funnel in silhouette. Final evidence in
  `shots/` was captured after this round.
- **Failed solver route (documented because it drove the final design):** three
  physical/relaxation solvers were implemented and measured before the catenary
  route — (a) fixed-step Gauss-Seidel with gravity creep, (b) velocity PBD, (c)
  dynamic relaxation with kinetic damping, and a tension-only FIRE minimiser.
  On slack `banks`/`loop` nets they crept (constraint error up to >1 m), diverged
  to NaN, or settled into compressed in-plane states with 100 %+ stretch. Those
  experiment files are not committed. The catenary construction resolves that
  instability by starting from a consistent, near-equilibrium hanging geometry,
  and is the method that ships. This is a real limitation of the current approach,
  not a hidden success.

## 7b. Visual pass 2 (lead brief, 2026-12-09, commit `7d7fa31`)

The lead reviewed pass 1 and requested a bounded visual pass without rewriting
the solver, with six concrete items. Actual outcome per item:

1. **Topology density / non-parallel rows / diagonal stays — done.**
   Kernel parameter `densityField` (deterministic sin-warp of the u sampling and
   of the canopy radial sampling): cells are smaller near the anchor banks/edges
   and larger mid-span; each row has its own amplitude so rows are not parallel.
   Anchor stays are now 2–4 real straight fibres from each anchor's pinned node to
   a net node 2–4 cells inside/sideways (rust colour, traceable path), replacing
   the earlier short generic fan.
2. **Membrane patches — done, with one deliberate deviation.** Bridge Net and
   Broken Weave now get sagging paper patches over a deterministic subset of
   surviving cells, with real cell boundaries, membrane-only tears and a smooth
   global drape field; Canopy keeps a patchy cover instead of a uniform sheet.
   *Deviation:* the patches are rendered as thin **opaque** paper, not
   semi-transparent. A transparent double-sided sheet at far/grazing angles
   produced mushy self-overlap artefacts (visible in intermediate captures), so
   for readability this pass uses opaque paper with a warm tone. The material can
   be switched back to transparency but needs a better sorting/render-order
   solution first; recorded as a limitation.
3. **Hosts — done.** Host A was rebuilt as three stepped cut blocks with a
   broad-band cut face (grey-pink / grey-blue / sand bands share one stepped front
   per band), irregular cut outline, side cut face, torn top edge and proud anchor
   brackets; the loose floor shards were removed. Host B gained bolted base
   plates, diamond gussets, a tie beam and node plates. The backdrop now has a
   distant layered cut-face wall, a shallow water sheet and stronger fog instead
   of white void.
4. **Anchor rings / rope ends — done.** Ring hardware now has a mounting plate,
   6-bolt circle, weld collar, clamp stirrup and a head-rope wrap; the rope end
   gets a swage socket plus two lashing wraps generated from the actual head-rope
   direction at each anchor, so the rope terminates at the hardware instead of
   passing through a floating hoop.
5. **Irregular holes — done.** Damage gets a second deterministic boundary-node
   removal pass, and surviving hole-edge nodes are displaced towards the bitten
   region so the outline is ragged rather than rectangular; fraying strands now
   hang under gravity (mostly vertical, slight drift/curl). Side effect honestly
   measured: local relaxation residual strain around the ragged rim rises to
   ~32 % on rim-adjacent fibres (reported in `stats.maxStrain`); this is a
   projection residual, not cable strain, and it is a known limitation.
6. **Re-shoot — done.** All 12 evidence shots were recaptured with the same
   correspondence: low 3/4 far shots (camera height ≈ 3 m, distance ≈ 12–13 m,
   fov 36–37) and close near shots at ring / rope termination / membrane edge.
   The 12.2 s parameter-drive recording was recaptured (180 frames).

Not achieved / still limited in this pass: the paper block is a proxy and still
reads as layered cardboard rather than real G01 strata; the net mesh remains
fairly regular despite the density field; the near bridge shot is dominated by
the ring and does not show the rope termination clearly; membrane patches are
opaque; draw calls rose to 255–288 (hosts + patches + terminations) with ~48–50
fps headless.

## 8. Acceptance-table self-assessment

| item | self-assessment |
|---|---|
| Anchors: network re-finds after moving anchors, stays attached | **Pass (technical).** Host B moved by 1.0 laterally / 0.35 up; geometry hash changes, all pinned nodes match ring positions to < 1e-4 (measured 2.1e-7); both before/after shots included. Artistic quality of the re-formed shape at extreme movement not judged. |
| Tension changes produce explainable looseness/sag | **Pass (technical, geometric).** Slack ↑ lowers min Y and raises slackExtra; pretension ↑ raises min Y. Slider behaviour is monotone by construction. Not a physical pretension field. |
| Topology: valid indices, no accidental isolated or zero-length fibres | **Pass.** Node tests assert index validity, no duplicate/zero-length fibres, zero isolated nodes, anchor attachment, budget caps. |
| Damage changes the actual network, not a hidden texture | **Pass.** Broken weave removes 90 nodes / 135 cells / fibres; rim fibres and 100+ fraying fibre segments are rebuilt from real rim nodes; strength/radius monotonicity tested; browser check measures 4 holes / removedCells. |
| Visual: natural hang, readable density/direction/tension | **Partial / best effort.** Renders read as real hanging nets between two hosts, with sag, head ropes, ring hardware, contact shadows and (for B/C) membrane; near views show rope crossings and rafters. Weaknesses: the net is still fairly regular, the pale palette makes value separation subtle, the paper block is a simplified proxy rather than G01-quality strata, and no author has judged taste. |
| Composability: connects two externally supplied anchor sets | **Pass (interface).** Kernel consumes an arbitrary standard anchor array; banks/loop layouts, auto-split/auto-order fallbacks, standard anchor output with `attach.nodes`. Not yet consumed by another generator or the world runtime. |

No row is claimed as author acceptance. Technical checks never imply art approval.

## 9. Known limitations / unresolved

- Host geometry is a **study proxy**; it is not real G01/G03 output and should be
  replaced when those generators exist.
- No collision/contact/friction against hosts or floor; one fraying tip in the
  broken weave reaches the floor plane (bounds min Y ≈ −0.01). The net surface
  stays above the floor.
- The intact shape is a uniform-load catenary approximation; no pretension field,
  material nonlinearity or dynamic simulation. `stiffness`/`bending` remain in the
  parameter contract but are not used by the shipped catenary construction
  (documented as reserved in the kernel README) — a real inconsistency for v0.2.
- Damage is banks-only; a damaged loop throws instead of supporting partial
  funnels.
- Membrane/cloth is an adapter decision (full on canopy, patchy on broken, none
  on bridge), not kernel geometry.
- The recording UI shows the HUD over the right part of the frame (intentional, to
  show the driven values); it is not a clean cinematic.
- Resource count is high for a lab page (hosts contribute ≈200 geometries ≈200
  draw calls, FPS ≈47–76 headless at 1440×960). Host geometry is not shared/merged.
- Pass-2: membrane patches are opaque paper (transparency produced grazing-angle
  artefacts); the block is still a proxy; ragged-rim relaxation leaves up to
  ~32 % local residual strain around Broken Weave holes.
- No author review of silhouette/taste; the visual claims above are the agent's
  own reading of its screenshots.

## 10. Next steps if continued

1. Have the lead/author open the six far/near shots and judge taste; iterate the
   net's irregularity and the paper block's material/light once direction is set.
2. Replace study host proxies with real G01/G03 geometry when available; the
   kernel already consumes standard anchors.
3. v0.2: use or remove `stiffness`/`bending`; add loop-layout damage; add optional
   per-region fibre doubling/denser repair patches for more believable load paths.
4. Integrate with Study 002 composite scene as the "tension spanning real
   attachment points" element once WB04 composition exists (D048).
5. Performance pass: share/merge host geometry, instance anchor hardware, drop
   draw calls; re-measure.
