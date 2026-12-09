# Graybox World Atlas — the nineteen states and what actually exists

2026-12-09 · WB01 · owner DSH · branch `codex/world-building-system` · base `f8c391a`
Plan: [D048 / World Backbone](../../D048-WORLD-BACKBONE-COMPOSITE-SPACE.md)
Sources read for this audit: `DESIGN.md`, `DESIGN-CONSTITUTION.md`, `STATUS.md`,
`SCENE-REFERENCES.md`, `SCENE-INVENTORY.md`, `final/scenes.js`, the D032 world
model (`world-model.js`, `stage()`), the three contract slices, the +4→+3
diorama, the Visual Lab, the continuous scroll and the 24-frame flight storyboard.

P1 measured pass (2026-12-09): all nineteen integer states were actually run with real keyboard input, forward and back; see §6 and [evidence](../evidence/world-audit/README.md). Status vocabulary used below: **runnable** (entry opens), **inspected** (a run
was checked in a prior pass, evidence exists), **claimed** (docs only, not
independently re-verified in this audit), **untested** (no evidence found).
This is an audit, not an implementation pass; no formal world files changed.

## 1. The nineteen integer states

Names and shared relations come from `SCENE-REFERENCES.md` (the authored
mapping). The "runtime" column names the actual entry that covers the state. The
D032 complete world covers the whole axis through nine `stage()` bands, not
nineteen separate scenes; the three contract slices and the +4→+3 diorama are
higher-fidelity local pieces.

| # | state | name (SCENE-REFERENCES) | reference frame | runtime entry | status | shared relation | gap / priority |
| --- | --- | --- | --- | --- | --- | --- | --- |
| +9 | +9 | 已知世界的边界 | `+9 远场边界` | D032 world, A-far band | runnable (claim: legacy) | plan edge, survey line, red cross | storyboard surface language missing; **high** |
| +8 | +8 | 人造宇宙 | `+8 人造宇宙` | D032 world, A band | runnable (claim: legacy) | balanced plates, section band | low |
| +7 | +7 | 组织的外部 | `+7 组织的外部` | D032 world, A/C band | runnable (claim: legacy) | pipe + red collar, long annotation line | medium |
| +6 | +6 | 巨构 | `+6 巨构` | D032 world, C band | runnable (claim: legacy) | green tower, valley water, braces | medium |
| +5 | +5 | 空间的编织 | `+5 编织` | D032 world, C/B band | runnable (claim: legacy) | tension net tied to the tower brace | medium |
| +4 | +4 | 建筑的切面 | `+4 切面` | **diorama** (+4→+3) | runnable, provisional | slab, folded plate, exposed colour layers | storyboard asks for the colour-layer cut face; **high** |
| +3 | +3 | 材料地貌 | `+3 材料地貌` | **hill-slice** (contract) + diorama | runnable, contract slice | terrace, groove, cave mouth, seep, pale water, platform | author accepted composition at review level; **medium** |
| +2 | +2 | 峡谷与切层 | `+2 峡谷与切层` | **grey-slice** (contract) | runnable, contract slice | one water level, staggered walls, folded plate, braces | author accepted composition at review level; **medium** |
| +1 | +1 | 场所的外部 | `+1 场所的外部` | D032 world, B band | runnable (claim: legacy) | thin water, black square first appears | medium |
| 0 | 0 | 黑色方块 | `0 黑色方块` | D032 world, square band | runnable (claim: legacy) | black face, torn lower corner, pink stamp | **high** (the origin object) |
| −1 | −1 | 表面成为空间 | `−1 表面成为空间` | **letter-entry** (contract) | runnable, contract slice | fold edge → interior, shallow water, pendant light | author accepted composition at review level; **medium** |
| −2 | −2 | 印迹与纤维 | `−2 印迹与纤维` | D032 world, D band | runnable (claim: legacy) | ink fibres crossing the colour layer | medium |
| −3 | −3 | 材料内部 | `−3 材料内部` | D032 world, D band | runnable (claim: legacy) | colour bands, core, alcove | medium |
| −4 | −4 | 纤维的断面 | `−4 纤维断面` | D032 world, D/E band | runnable (claim: legacy) | fibre bundles, inclined cradle | low |
| −5 | −5 | 晶体与颗粒 | `−5 晶体与颗粒` | D032 world, E band | runnable (claim: legacy) | sample rack, rocks, inflatable | medium |
| −6 | −6 | 表征与符号 | `−6 表征与符号` | D032 world, E/F band | runnable (claim: legacy) | red notes, wireframe, torn drawing | medium |
| −7 | −7 | 残余的痕迹 | `−7 残余痕迹` | D032 world, F band | runnable (claim: legacy) | stains, paper-shard tunnel | low |
| −8 | −8 | 最后的表面 | `−8 最后的表面` | D032 world, F band | runnable (claim: legacy) | landscape mural on one curved shell | medium |
| −9 | −9 | 留言处 | `−9 安静的阅读处` | D032 world, Reference Book band | runnable (claim: legacy) | quiet niche, reading | **high** (endpoint) |

Fractional transitions in the storyboard (+/−0.5, −1.5, −6.35, −6.7, −7.5) are
not states; they are frames for the continuity checks. Only +4→+3 has a
dedicated runnable study (the diorama).

## 2. What this audit found

1. **The axis is complete in one place only.** The D032 complete world
   (`studies/production-recollection/world.html`, reachable from
   `hud-world.html`) covers +9…−9 continuously, but its visual language is the
   D030–D032 one, not the flight-storyboard language approved for the new work.
2. **Three states are contract slices** (hill +3, grey +2, letter −1) with
   author-reviewed composition; one more (+4→+3) has a provisional diorama.
   The remaining states exist only inside the legacy complete world.
3. **The flight storyboard is a visual target, not a runtime inventory.** It was
   made as AI-assisted stills and has no per-state scene requirement; using it to
   define nineteen scenes would be a rewrite, not a completion.
4. **Discrepancies to record, not smooth over:**
   - The DeepSeek-era nineteen plates (`scene-plates-review.html`) and the
     flight storyboard disagree on framing and continuity; the author rejected
     the plates as a route.
   - The diorama's +4 framing passes the cut face on the left; the storyboard has
     it filling from the right. D045 keeps the straight path, so this stays open.
   - The D032 world and the HUD entry show the same world but different
     instrumentation; the HUD is the current entry.
5. **The material language is the real gap, not scene count.** S7 review of
   Study 001 is explicit: distribution of complexity and convincing matter are
   unsolved; that limits perceived quality across all nineteen states.

## 3. Minimal route to full-axis coverage without a rewrite

- Keep the D032 complete world as the axis backbone; do not re-author nineteen
  scenes.
- Promote the existing reviewed slices (hill +3, grey +2, letter −1) and the
  diorama (+4→+3) as the quality reference for their bands.
- Close the visual gap by **material/composition upgrades inside the existing
  world**, not by new entries: Study 001 material work (bounded to one targeted
  round per D048) and Study 002 Composite Space for the spatial experiment.
- Treat the reference frames as art direction. Record per-state fidelity honestly
  instead of claiming completion.

## 4. Reusable content (what can be kept as-is)

| asset | what it gives | reuse note |
| --- | --- | --- |
| `production-recollection/world.html` + `hud-world.html` | full +9…−9 axis, reversible flight, stops | keep as backbone; upgrade in place |
| `hill-slice.html` / `grey-slice.html` / `letter-entry.html` | reviewed local compositions | keep as contract slices and quality reference |
| `diorama.html` | +4→+3 colour-layer cut face | provisional; do not promote without author review |
| `toolkit/paper-geology` | deterministic stacked-sheet generator | v0.1 kept; v0.2 is a candidate by ChatGPT |
| `toolkit/materials` + Visual Lab | recipes, triplanar adapter, capture checks, travel rail | keep; S7 says one targeted improvement round |
| flight storyboard / continuous scroll | art direction and continuity reference | reference only, not runtime requirements |
| D030/D031 worlds, P0.1/BDE/material/continuum studies | historical evidence | keep read-only |

## 5. P1 measured verification (2026-12-09)

Ran `production-recollection/world.html` with real input: W held from the +9 end
to the −9 end (127.4 s), then S held back (129.6 s, returned to exponent −5.98).
One still and the world's own stats per integer scale; zero console/page errors.

| finding | detail |
| --- | --- |
| all 19 states runnable | yes, measured this pass; one still per scale in `evidence/world-audit/` |
| stage bands | A (world field) → A (terrain/network) → C (constructed groups) → B (black face/parallax seam) → B→D → D (inter-layer matter) → E (displacement/section) → E→F → F (moving representation) → F / Reference Book |
| performance dip | **fps 30.0 at −2 and −3** (else 59.9); cause not diagnosed |
| geometry peak | 424,926 triangles and 255 draw calls at +4 |
| inward growth | textures 7 → 24, geometries 319 → 560 as source media load |
| end | Reference Book at 6.0; reverse reached −5.98 (the +9 end) |

This confirms runnability and gives per-scale numbers; it does **not** judge
art-direction fidelity against the flight storyboard (needs visual review), nor
prove motion continuity between marks. The atlas table's "claim: legacy" entries
are now measured-run but still legacy in visual language.

## 6. Limitations of this audit

Runnability of all nineteen states was measured in the P1 pass (§6). Art-direction
fidelity was not judged; prior passes had not re-opened every legacy state, so `runnable`
states are marked "claim: legacy" unless they were checked today. Qualitative
fidelity statements are comparisons against the storyboard language, not an
author review. No new tests or world changes were made here.
