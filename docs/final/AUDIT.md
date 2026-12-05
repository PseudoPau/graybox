# Stage 00 audit — 2026-12-05

## Baseline and preservation

HEAD 7da76e9 on codex/eyes-playable; main 68c69a6. Working changes: README and .gitignore; untracked eyes/ and preview-eyes.command. Captured tracked binary diff, untracked archive/file list, HEAD and status at `/private/tmp/graybox-final-preservation-20261205/`; EYES node_modules/output/dist are ignored and not creative-source backup. Durable local Git source snapshot: `codex/archive-pre-final-20261205` at `827965b`, made with a separate index before modifying README. All originals remain in place. Created codex/final-edition-slice; no main mutation or remote push. This machine's Git predates `switch`; use checkout.

## Actual inventory / reuse

| Existing work | Finding | Final Edition use |
| --- | --- | --- |
| graybox-mvp/public/exhibition | Three.js + OrbitControls vendored, images, 14-source metadata, fixed Spark reader | Reuse renderer/vendor and source metadata; retain full old entry |
| scale-probe | Canvas continuous exponent, return navigation, geometric nesting | Reference for exponent math; do not inherit jumps, auto-tour, HUD or S-to-brake |
| genesis-world / entry / lab | Numerous tested passage, ecology, continuity and material studies | Preserve originals; archive real successes/failures; no ecology/gameplay import |
| eyes | Uncommitted TS/Three/Vite natural sandbox and older voxel trial | Preserve; existing Playwright supplies local test tooling only |
| assets, exhibition/assets | Coordinate map, poster, manual page, third-party reference images | Available source objects; previous verification/rights caveats remain; no new third-party artwork copied into slice |
| content/spark/graybox | Pinned source snapshot and manifest; eight writings | Evidence source, not live editing target; preserve original text |
| docs/genesis/evidence | Dated screenshots, logs, decisions, failed movement captures | Real archival material, about 343 MB; lazy-load selected objects later |
| explorations + local branches | Earlier Powers of Ten/room/scales, authored archive/flight directions | Retain routes/commits and include original questions, not invented results |
| PRODUCT/ARCHITECTURE/ROADMAP | Older market/Studio framing | Historical; root DESIGN now authoritative |

Disk observations: eyes ~120 MB including dependencies; graybox-mvp ~623 MB including generated/local artifacts; assets ~176 KB; docs ~343 MB. Do not ship these entire trees as a release bundle.

## Runtime and deployment

Existing dependency-free Node static service binds loopback:4320; root redirects to exhibition. README records GitHub Pages and origin/gh-pages exists; no deployment workflow in current checkout. No authenticated production inspection or deployment performed; branch existence and historical README do not prove current live health. Stage 01 uses same service with optional default entry, at loopback:4350; no remote dependency at runtime.

Static hosting suffices for art/archive. It cannot accept persisted public messages by itself. No backend selected or provisioned. Stage 04 must compare any existing account/service with lightweight function + database: real monthly cost/limits, secret ownership, allowed origins, server-side validation, moderation, per-client throttling, retention, backup and maintenance. Author chooses cost/permissions after concrete evaluation. No fake board in Stage 01.

## Cost and risks

Stage 00/01: no new package or service, no recurring cost; engineering scope is one isolated renderer, navigation model, configuration, UI, tests and local preview. Remaining effort is dominated by art iteration, source curation and public-board operations, not a framework rewrite. Full P0 delivery still spans Stages 02–05; no honest fixed completion date follows from code inspection alone.

| Risk | Mitigation / gate |
| --- | --- |
| Empty or repetitive nested transitions | Inspect intermediate views in motion; author evaluates actual slice before expanding |
| Motion discomfort / drift / accidental input | Bounded inertia/look, idle return, blur/dialog suspension, reduced-motion speed |
| Scale precision and clipping | Camera-relative scale, bounded visible detail, only nearby layers rendered |
| GPU cost | Shared geometry, seeded instancing, pixel-ratio cap, stop rendering when idle/hidden |
| Missing source material or ambiguous attribution | Source index, dated observed facts, explicit missing entries |
| Public abuse / backend lifecycle | No public-board claim until real service + moderation/rate-limit tests |
| Dirty history / competing Creative Direction | Isolated branch, preservation copy, root collaboration docs |

## Acceptance gates / task ledger

- [x] 00 Inventory, preserve dirty work, isolated branch, effective design and collaboration docs.
- [x] 01 Implementation: two adjacent anchors, one axis, keyboard/wheel/trackpad, inertia/reversal, finite recentering observation, depth and reversible generated transitions, onboarding, local entry.
- [ ] 01 Author experience acceptance: target readable, middle passage holds spatial continuity, stopping/reversing feels right, collage direction worth extending. Technical checks are recorded separately in STATUS.
- [ ] 02 Full seven-anchor configuration, final boundaries, board spatial shell; no premature claim of real submission.
- [ ] 03 Six-category spatial archive with rotation/pan/zoom, selection, focus, original reader, overview and provenance; explicit missing originals.
- [ ] 04 Shared board backend with validation/moderation/abuse checks; World/Map/About, verified Atlas/Spark links and standalone deploy configuration.
- [ ] 05 Performance/readability/stability, P0 end-to-end stranger journey, README/release record; author approval then publish/merge.

Each stage updates STATUS with executable entry, observed checks and unresolved issues. Do not proceed through the Stage 01 experience gate by assuming silence is acceptance.


## 2026-12-05 progress update / D012–D013

Author explicitly directs continued planned development; Stage 02 implementation proceeds without recording final aesthetic acceptance of the slice. Full-axis route, boundaries, lazy resources and ledger shell are implemented and technically checked. The Evidence Map first pass is implemented/checked but the author subsequently asks for restructuring later; preserve and park it. Public-message integration remains incomplete; a tested isolated Node draft is disabled by default. Prioritize differentiated foreground/middle composition and richer spatial references (Kulper), with actual art acceptance still open. Original audit checkboxes above describe the initial gate plan, not newly inferred approvals.
