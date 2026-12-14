# Graybox · unified preview integration

- Branch: `integration/graybox-unified-preview`
- Snapshot merge: remote `8086864` (local worktree merge `f6f1959`; Codex `9aa061e` + DSH art snapshot)
- Integration content: T02 pure-line default, existing scene-catalogue entry, page and real-flight evidence; local protected worktree commits include `7b2f092` / `9a38b4d`
- Codex baseline: `codex/d085-integration` `9aa061ef8c282f48265126caafb5259253d68d19`
- DSH source: `dsh/d085-experience` `4b3266c0b792d2af1c27910c32b9d9e8d92f939b` (local evidence tip `b5ff55a`, code identical to remote)
- Library assets: `dsh/d085-library` `d41f24010c43c70ec3d9557f24d5a142869444fb`; 68 works / 71 parts; content identical to art snapshot (verified with `git diff`).

## Branch audit

### 已集成
| branch | commit | why |
|---|---|---|
| `codex/d085-integration` | `9aa061e` | latest stable D085 core; contains the braking/reversal fixes and all earlier D083–D085 ancestry |
| `dsh/d085-experience` | `4b3266c` | DSH art snapshot: P03/P04 chosen assets, T01–T04 art candidates, studio instruments, 36 collectibles after B-003 removal |
| `dsh/d085-library` | `d41f240` | 68 works / 71 parts; runtime content equal to art snapshot; library tree has no diff |
| `codex/d084-integration`, `codex/d084-experience`, `dsh/d084-production`, `codex/d083-tide` | `05120168`, `3b804057`, `0476c249`, `3fa46776` | ancestors of the Codex D085 baseline; already included |
| earlier `final-edition-slice`, `gbg-101`, genesis, `archive/genesis-slice-001`, `dev/genesis` | — | already ancestors/history of the base; no separate runtime to add |
| older `explore-authored-exhibition`, `explore-integrated-agent`, `explore-scale-route`, `spark-split` | — | behind/ancestor of D085 base; included as history, not as new runtime |

### 保留为备选 / 未纳入
| branch | commit | status |
|---|---|---|
| `codex/d082-narrative` | `3cafbf2c` | parallel D082 world-review narrative; diverged 7 ahead / 58 behind D085; retained, not integrated |
| `dsh/d082-space` | `c0e3aa29` | parallel D082 world-review space; diverged 8 / 58, 300 files; older world line, retained |
| `dsh/d085-space` (local) | `fc918c5` | paused artwork WIP: A-001 cantilever, T01 boulders, T03 riverbed field, T02/T04 adjustments; not pushed and not integrated |
| `codex/world-building-system` | `5206775e` | only `docs/CREATIVE-FRAMEWORK.md` ahead, no runtime change; retained as docs reference |
| `codex/editorial-home-v1` | `c783a64` | 6 ahead / 345 behind; editorial/site work, not runtime; excluded by scope |

### 暂不纳入（独立项目 / 网站）
- `study/g02-tension`, `study/g03-assembly`, `study/g04-fold`, `study/g05-pressure`: Morphogenesis experiments, explicitly excluded.
- Newer Atlas/website work: `codex/explore-design-archive` (24 ahead), `codex/explore-scale-flight` (1 ahead), `codex/editorial-home-v1` (6 ahead); older `explore-authored-exhibition`, `explore-integrated-agent`, `explore-scale-route` are already ancestors of the D085 base. `codex/explore-studio` has no remote ref; only a local worktree.
- `codex/editorial-homepage-v1` is local-only; remote branch absent; not integrated.

### 已被替代 / 待解决 / 冲突与处理
- **已被明确替代**：无。D082 是并行 world-review 线，保留为备选；D084 及其祖先不是被替代，而是已进入 D085 基线。
- **待解决的设计冲突（不是技术冲突）**：T03 平面色域是否最终改用河床耦合场；T04/B-004 是否用连续膜面重做并迁移 B-004；A-001 是否采用支撑/张力/风带；T02 进一步实体→表面→骨架→投影演化。
- **技术冲突**：无残留。唯一冲突是生成的 `LivingArchive.html`，已从源重建。
- Only conflict: generated `studies/d085/LivingArchive.html`. Resolved by rebuilding from the merged sources; no hand-edit.
- `archive.template` auto-merged. Codex braking/reversal and DSH art helpers coexist; Codex tests pass.
- No technical branch conflicts remain. Remaining items are design decisions, not merge conflicts:
  - T03 color fields (the current stage still uses flat color planes);
  - T04 fiber/B-004 (the current candidate still shows the 14.6–15 loop mass; the B-004 hoops have been shrunk);
  - A-001 support/tension (only the earlier shrink is in this snapshot; the paused WIP support is not integrated).
- T02 pure-line default is applied in the remote snapshot (`artRules.t02.structure=0, recursive=0`), as decided in the art-direction review. T01 remains dense (`mist=1`).

## Verification

Commands (from `studies/d085`):

```sh
node integration/build.cjs
node contracts/check.cjs 71
node smoke.cjs
```

Results:
- build: pass
- check: `68 works 71 parts`
- smoke: 6 PASS, including `overlapping directions and blur` and `braking and reversal at 12/30/60/120 Hz`
- Real browser (Chrome headless, ANGLE Metal, 1440×900):
  - forward flight reached `pos 17.86`, reverse reached `pos 0.2117`; only favicon 404, no JS errors
  - A-010 real click → reload retained → reset cleared → next voyage retained **and** arrival did not auto-open the book; manual open worked
  - video: `evidence/integration-preview/full-flight.webm`
  - interaction JSON: `evidence/integration-preview/interaction.json`
  - stops/contact sheet and before/after sheet in `evidence/integration-preview/`
- Performance: HTML 17.1 MB; headless ANGLE Metal load 3.2–3.6 s; 49.5–60.5 fps across runs (variance from concurrent headless sessions). No stable regression established.
- Entry: <http://127.0.0.1:8019/LivingArchive.html> when running `python3 -m http.server 8019` from `studies/d085`.

## Known issues in this snapshot
1. **T04 / B-004**: current 14.6–15 area still contains B-004 loop geometry; T04 fiber candidate is not accepted. Membrane prototype and B-004 relocation remain next-round design work.
2. **T03**: current stage color fields are flat planes; terrain-coupled action field is in the paused WIP, not integrated.
3. **A-001**: still a suspended object without the new support/tension rig; support exists only in the paused WIP.
4. **T02**: pure-line default applied; the deeper entity→surface→skeleton/projection morph is not implemented.
5. **T01**: dense landscape default; floating collectible tools remain; further embed/erosion work is paused.
6. **Scale/continuity**: no new geometry seams introduced by the merge; full flight passed.

## Codex handoff
- Integration branch keeps Codex's core motion/input code; DSH changes are in `integration/banks.js`, `integration/inside.js`, `integration/works.cjs`, and generated HTML.
- No core navigation/collection APIs were refactored. Art rule toggles remain under `?debug=1` (`window.__dsh.rule`).
- P03/P04 library assets are included; P03/P04 are not yet placed in all scene roles.
