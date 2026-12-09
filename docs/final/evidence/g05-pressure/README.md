# G05 — Pressure / constrained membrane evidence

2026-12-09 · owner **DSH 04** · branch `study/g05-pressure` · base
`f8c391ab7696cf4030893f21d0ecd96be796bede` (origin/codex/world-building-system)

Parent: [G05 pressure task](../../../graybox-coordination/G05-pressure.md) ·
[research protocol](../../../graybox-coordination/PROTOCOL.md).
Toolkit: [`toolkit/pressure/`](../../../graybox-mvp/public/final/toolkit/pressure/README.md)
· study page: `graybox-mvp/public/final/studies/g05-pressure/index.html`
· scene code: `graybox-mvp/public/final/studies/g05-pressure/lab.js`
· tests: `graybox-mvp/tests/pressure.test.mjs`,
`graybox-mvp/tests/g05-pressure-browser.mjs`.

This is a research delivery: **implemented and technically tested, not artistically
accepted**. Geometric approximation, no physical pressure units, no author acceptance.

## 1. Run it / reproduce

```bash
cd /Users/zhwei/Documents/dev/graybox-worktrees/g05-pressure
GRAYBOX_FINAL_PORT=4364 node scripts/preview-final.mjs
# page: http://127.0.0.1:4364/final/studies/g05-pressure/index.html
# clean stills: append ?ui=0  (HUD hidden; the evidence stills use this except one)

node --test graybox-mvp/tests/pressure.test.mjs
PLAYWRIGHT_MODULE=/Users/zhwei/Documents/dev/graybox/eyes/node_modules/playwright \
  node graybox-mvp/tests/g05-pressure-browser.mjs
```

The browser check regenerates every file in `shots/`, `video/`, `manifest.json`
and (post-capture) `configs/` is generated from the manifest. It needs the 4364
preview and the pre-installed Playwright/Chrome; no npm install in this worktree.

## 2. What was delivered

**Kernel** `toolkit/pressure/kernel.mjs` (v0.1.0, pure ES module, no THREE/DOM/global
state): deterministic, seeded geometry for three membrane presets with explicit
parameters, closed-manifold validation, fixed clamp boundaries, seams + real stitch
geometry, rigid contact projection, and a bounded geometric inflation solver.
`README.md` there documents the algorithm, the parameter domains, the approximation
boundaries and the API.

**Study page** `studies/g05-pressure/`: THREE adapter (`lab.js`) + HUD
(`index.html`). It owns all GPU resources and disposes them per rebuild; renders the
membrane parts and the rigid *study proxies* (ladder frame, portal, press pad, collar
rings, saddles/support rollers), exposes far/near/detail/orbit cameras, live stats,
preset switching, an animated **relaxed → inflated → constrained** sequence, and a
config JSON export. `window.pressureLab` is the test surface.

**Three presets (topology / boundary / contact all different):**

| preset | topology & boundary | rigid contact | key parameters |
| --- | --- | --- | --- |
| A `cushion` | closed quilted pad (top+bottom+skirt welded), no fixed boundary; floor + frame press are the constraints | lashed pale ladder frame (rails+rungs) presses down; floor flattens the bottom; four rust tie rods to floor plates | `panelsU/V`, `squareness`, `inflation`, `contact` |
| B `membrane` | closed bag pinched at a **pinned clamp rim** (front/back rim rings fixed to exact positions → zero drift) | rust clamp ring bolted to pale portal; rigid pale press pad on 3 steel spokes indents the front skin | `clamps`, `ringRadius`, `contact` |
| C `capsule` | **closed ovoid shell with a real cavity and open mouth** (wall thickness; inner lining visible; pinned rust collar rings at segment seams) | two wood roller cradles on steel brackets flatten the underside; rust mouth ring frames the opening | `segments`, `rings`, `mouth` |

**Reproducible configs:** [`configs/`](configs/) — one JSON per still with preset,
resolved params, camera state, viewport and kernel stats.

## 3. Actual results (this run)

Commands were actually run at the time of capture; numbers are copied from
[`manifest.json`](manifest.json). The evidence commit is
`73caacc33e65a809c54814336fde9343ea021389` on `study/g05-pressure` (pushed to
origin; the browser capture ran on this same working tree immediately before the
commit was created).

- `node --test graybox-mvp/tests/pressure.test.mjs` — **21 / 21 pass, 0 fail**.
- `PLAYWRIGHT_MODULE=… node graybox-mvp/tests/g05-pressure-browser.mjs` —
  **PASS, 158 / 158 checks, 0 failures**, 14 stills, one real 16.63 s video.
- Browser/version: see manifest `browser`, viewport 1440×960, DPR 1, headless Chrome.
- Page error log at capture: **none** (console errors, page errors and failed
  requests are asserted by the check).

Per-shot kernel stats (closed/manifold/oriented all true; residual penetration 0):

| still | preset | vertices | triangles | envelope vol (study u³) | fixed loops | seams / stitches |
| --- | --- | --- | --- | --- | --- | --- |
| `cushion-far/near/detail` | cushion | 8,698 | 15,592 | 1.355519 | 0 | 4 / 50 |
| `membrane-far/near/detail` | membrane | 6,146 | 10,848 | 0.907277 | 2 | 5 / 40 |
| `capsule-far/near/detail` | capsule | 7,874 | 10,848 | 18.436758 (material 1.87) | 2 | 9 / 136 |

Structural checks asserted for every still: `closed`, `manifold`, `oriented`,
positive envelope **and** material volume, zero non-finite vertices, zero degenerate
triangles, residual rigid penetration ≤ 1e-8, expected camera mode/position/FOV, and
non-blank PNG. Contact/volume tests: equal inflation ⇒ equal target volume; contact
0.05→0.95 keeps the solved volume within 1 % of target (volume is redistributed, not
lost) while contact vertices grow; fixed clamp/collar loops do not drift; in-page
kernel generation is bit-identical for repeated seeds; GPU geometries return to the
same per-preset count after cycling presets; stitch geometry toggles off with
`threads: 0`.

## 4. Evidence stills (absolute paths, all 1440×960 real renders)

All are clean renders (`?ui=0`) except `lab-ui-cushion-far.png`, which records the
lab HUD and live stats as a single UI reference.

- `/Users/zhwei/Documents/dev/graybox-worktrees/g05-pressure/docs/final/evidence/g05-pressure/shots/cushion-far.png`
- `…/shots/cushion-near.png`
- `…/shots/cushion-detail.png`
- `…/shots/membrane-far.png`
- `…/shots/membrane-near.png`
- `…/shots/membrane-detail.png`
- `…/shots/capsule-far.png`
- `…/shots/capsule-near.png`
- `…/shots/capsule-detail.png`
- `…/shots/lab-ui-cushion-far.png`
- `…/shots/cushion-sequence-relaxed.png` (inflation 0.18, contact 0)
- `…/shots/cushion-sequence-inflated.png` (inflation 1, contact 0)
- `…/shots/cushion-sequence-constrained.png` (inflation 1, contact 0.95)
- `…/shots/cushion-constrained.png` (sequence end state)

**Video (real capture, not a render of stills):**
`/Users/zhwei/Documents/dev/graybox-worktrees/g05-pressure/docs/final/evidence/g05-pressure/video/sequence-inflation-contact.webm`
— 16.63 s, 388 actual CDP screencast frames (resampled to 30 fps VP8), recorded while
the page animates inflation 0→1 then contact 0→0.95 on the cushion. During the
sequence the page uses a reduced sample/solver budget so the parameter motion stays
continuous; stills use the full documented budget. It is a recording of the real
HUD-driven sequence, not a GPU frame-rate measurement.

## 5. How the form is produced (short version)

Conditions, not noise: per-panel windows + shallow stitched seam creases and welts
(cushion); parameter-space grooves + welt bars + real 3D thread-bar stitches;
clamp-point radial pleats/pinches (membrane); segment-seam grooves, meridian grooves,
collar gathers (capsule). Geometric inflation solves one scalar amplitude until the
envelope volume matches `lerp(V(0), V(1), inflation)`; contact is resolved *inside*
every solve evaluation, so pressing removes volume locally and the free lobes bulge —
the squeeze/redistribution look. Press parts are placed against the contact-solved
silhouette (one correction pass) so the frame/pad is not swallowed; support parts are
placed once from the un-contacted shape. Contact projection is followed by a bounded
2-hop shoulder-smoothing pass and a re-projection; residual penetration is measured
and reported. Closure is audited per mesh (manifold edges, winding, signed volume,
finite values, degenerate triangles). The capsule is simultaneously **closed** (no
boundary edges), **positive material volume**, and **hollow** (positive cavity
volume) with a real mouth rim.

## 6. Iteration record (honest)

- **Round 1 — first real renders.** Cushion: frame swallowed by the inflated form,
  quilt pattern read as separated balloons, seam creases aliased into "cracks"
  because the groove was narrower than one grid cell. Membrane: press pad placement
  produced a cone-like wrap over the ball and a flat-looking disc. Capsule: fat
  cylinder with concrete-block cradles. Fixed: continuous pillow profile with a base
  sheet factor, wider seam creases sampled by several rows, frame placed from the
  contact-solved silhouette, volume solver changed to bounded false position, press
  disc replacing the wrapped ball, roller/saddle supports.
- **Round 2 — review pass.** Found and fixed a real sampling bug: the bilinear
  weights of the membrane/capsule surface samplers were ordered differently from the
  corner list, so every stitch sample was offset by up to one grid cell. That is why
  stitches appeared scattered on the bulges instead of on the seam centrelines.
  Stitches are now real 3D thread bars (small boxes, lit top face + contact shadow),
  smaller and sparser, dark-orange/brown on the cushion and warm grey on white cloth;
  the cushion rim stitch ring was removed (it read as debris), the capsule ring seams
  are fine grooves with sparse stitch dashes. Materials: desaturated painted-metal
  rust (roughness up, clearcoat down), stronger soft sheen on the orange cloth, finer
  plain-weave normal map on white membranes; the background got a pale plaster cut
  wall so objects no longer float in a white void. Capsule became an ellipsoidal
  ovoid with a smaller default mouth, real wall/inner lining and a mouth ring; the
  cradle is now a roller on steel brackets.
- **Known visual regressions / not solved** are listed in §7 rather than hidden.

## 7. Known limitations and failures

- **Stitch readability is still imperfect.** Sampling now follows the true seam
  centreline (bug fixed and verified by code), but on curved bulges some dashes still
  read as sparse specks at mid/far distance, especially where a seam is seen nearly
  edge-on. Cushion top seams read as a dotted stitched crease rather than as a
  raised welt with visible thread crossings; there are no stitch holes.
- **Capsule silhouette** is an ovoid with a large open mouth; from some angles it
  still reads as a truncated tube rather than a full capsule. The mouth could be
  smaller/more hatch-like, and the interior is only partly readable.
- **Contact is projective, not physical.** No self-collision, no sliding friction, no
  gravity sag solve, no thickness variation, no true cloth buckling. Compression
  folds are analytic functions of the contact/clamp layout. The roller/pad/frame can
  visually intersect the skin by a few mm at the hard contact rim (hidden by contact
  shadow); there is no deformation of the rigid host.
- **Rigid host parts are study proxies** (pale wood ladder, plaster portal, steel
  pad spokes, rust rings/collars, wood roller stands) — not G01/G03 output.
- **The lab is not an artist-approved composition**: cameras/lighting are research
  framing; the fill/rim balance and the plaster background are provisional.
- **Video is choppy at times** because geometry rebuilds are heavier than the render
  loop; a reduced budget is used during the sequence. It records continuous parameter
  change but is not 60 fps motion.
- **No performance benchmark**: generation is deterministic and bounded, adapter
  rebuilds dispose their GPU resources, but frame-time numbers in the HUD are
  indicative only.
- Zero-drift fixed boundaries are asserted for the membrane rim and pinned capsule
  collar rings; the cushion intentionally has **no fixed geometric boundary** (its
  constraint is the contact set), as documented.

## 8. Self-assessment against the G05 acceptance table

| item | status | note |
| --- | --- | --- |
| 膨胀 | pass (technical) | continuous monotone envelope volume/amplitude 0–1, no NaN, residual ≤ 0.3 %; visually the bulges read as inflation, but there is no gas/pressure model |
| 约束 | pass | membrane/capsule fixed loops are bit-identical across inflation (zero drift); seams keep stable parameter identities; cushion seams do not slide |
| 接触 | pass (technical) | residual penetration 0 to 1e-8 at all tested contact values; no visible interpenetration in stills; rigid hosts themselves are not deformed |
| 构造 | partial | seams, pleats, clamp gathers, press flats and bulges are distinguishable; stitch readability and some welt/ridge definition are still weak |
| 几何 | pass | all three meshes closed, manifold, consistently wound, positive envelope and material volume; capsule has a positive cavity; finite/indexed; budget enforced |
| 视觉 | partial | soft/full/loaded material feel is present (quilting, clamp pleats, flattening, squeeze bulges, contact shadow), no longer smooth primitives; but it is not yet at the flight-material orange-cushion/white-capsule level, stitches are sparse at distance, and the capsule reads partly as a tube |

No claim of artistic acceptance; taste is the author/reviewer's call.

## 9. Next steps (if continued)

1. Stitch/welt pass: reverse-engineer stitch placement from the final mesh's seam
   vertex rows (not a parametric sampler), add thread crossings and seam puckering so
   thread reads as thread at both near and far range; reduce capsule stitch count and
   align to groove centres.
2. Capsule: smaller hatch-like mouth, thicker rim with a visible inner lip, saddle
   contact that visibly wraps the shell; consider a second shell material (translucent
   or paper-lined).
3. Physical-feel pass: a cheap constraint relaxation for compression folds/buckling
   outside the contact patch (bounded iteration budget), and a contact-driven
   wrinkling field shared by all three presets.
4. Artist pass on cameras/light/composition against `flight-material.jpg` and
   `flight-shell.jpg`; current framing is research framing.
5. Compose with G01/G03 in a real room: the ladder/portal/saddles should eventually be
   replaced by actual assembly/strata output consuming the same anchors.
