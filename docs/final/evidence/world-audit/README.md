# P1 / D032 complete-world actual run — +9 → −9 and back

2026-12-09 · World Integration Agent · branch `codex/world-building-system` · base `cdda46b`
Script: [audit-world-19.cjs](../../../scripts/audit-world-19.cjs) ·
Manifest + stills in this folder · Target: `production-recollection/world.html`

## Method

Real keyboard input, not setters: the page is loaded, positioned at the +9 end
(`setPosition(-6)` as the start), then **W is held** while the exponent is
polled; one still + the world's own `stats()` are captured as each integer scale
is crossed. Then **S is held** back and three reverse marks are captured, and the
return to the +9 end is asserted. Scale mapping used: `e = −state · 2/3`
(internal −6…6 → state +9…−9).

Environment: system Chrome 158 headless, 1280×800, macOS 15.8.3, preview on
4350.

## Result

- **19 / 19 integer scales captured inward with real W** in 127.4 s.
- Reverse with real S returned to exponent **−5.98** in 129.6 s; 3 reverse stills.
- **Zero console/page errors**.
- fps stayed 59.9 except **30.0 at −2 (印迹与纤维) and −3 (材料内部)**.
- Triangle count peaks at **+4 (424,926)**; draw calls peak at +4 (255).
- Textures grow inward 7 → 24 and geometries 319 → 560 (source media loading).

| state | stage | fps | calls | triangles | textures | geometries |
| --- | --- | --- | --- | --- | --- | --- |
| +9 | A / 世界的整体与作用场 | 59.9 | 164 | 139,182 | 7 | 319 |
| +8 | A / 世界的整体与作用场 | 59.9 | 170 | 139,228 | 7 | 325 |
| +7 | A / 地形与聚集网络 | 59.9 | 194 | 140,794 | 7 | 356 |
| +6 | A / 地形与聚集网络 | 59.9 | 201 | 133,884 | 7 | 380 |
| +5 | C / 地貌中的构造群 | 59.9 | 220 | 137,064 | 7 | 397 |
| +4 | C / 地貌中的构造群 | 59.9 | 255 | 424,926 | 7 | 403 |
| +3 | C / 地貌中的构造群 | 59.9 | 214 | 418,198 | 7 | 403 |
| +2 | C / 地貌中的构造群 | 59.9 | 195 | 417,716 | 7 | 403 |
| +1 | B / 叠合黑面与视差缝隙 | 59.9 | 186 | 423,690 | 7 | 403 |
| 0 | B / 叠合黑面与视差缝隙 | 59.9 | 173 | 421,892 | 7 | 403 |
| −1 | B / 叠合黑面与视差缝隙 | 59.9 | 164 | 417,128 | 7 | 403 |
| −2 | B → D / 材料缝隙 | **30.0** | 132 | 312,756 | 7 | 403 |
| −3 | D / 层间物质 | **30.0** | 128 | 305,064 | 7 | 403 |
| −4 | E / 位移与截取 | 59.5 | 130 | 226,252 | 7 | 427 |
| −5 | E / 位移与截取 | 59.9 | 151 | 193,928 | 11 | 469 |
| −6 | E → F / 规则与生成 | 59.9 | 171 | 140,656 | 17 | 523 |
| −7 | F / 运动中的表征 | 59.9 | 146 | 84,448 | 22 | 540 |
| −8 | F / 运动中的表征 | 59.9 | 37 | 64,896 | 22 | 544 |
| −9 | F / Reference Book | 59.9 | 26 | 12,672 | 24 | 560 |

Stills: `inward-9.jpg` … `inward-m9.jpg` (one per scale), `reverse-e4.jpg`,
`reverse-e0.jpg`, `reverse-em4.jpg`. Per-scale exponent, stage and stats are in
`manifest.json`.

## What this pass measured vs what it did not

Measured: runnability of every scale, real-input forward/return, per-scale
stage, fps/draw calls/triangles/textures/geometries, console errors.

Not measured here: art-direction fidelity against the flight storyboard (needs
visual judgement against the reference frames), motion continuity beyond the
captured marks, mobile/hardware performance. The 30 fps dip at −2/−3 is a real
observation but its cause is not diagnosed in this pass.

## Limits

Headless fps/counters are diagnostic, not a hardware performance promise. No
world files were changed; this is an audit only.
