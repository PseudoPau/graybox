# Graybox engineering collaboration

## Read before work

Read `DESIGN.md`, the latest entries in `DECISIONS.md`, `STATUS.md`, then local instructions in the affected directory. These root documents govern Final Edition. Older PRODUCT/ARCHITECTURE/ROADMAP, Genesis and EYES documents remain historical evidence, not current product requirements.

## Authority and preservation

- Work on `codex/*`; never overwrite/merge main or publish without author approval.
- Preserve historical prototypes, assets, branches and user changes. Do not clean/reset/stash away unrelated work. Back up dirty work before structural changes.
- Routine engineering decisions are autonomous. Ask the author about consequential experience/art direction choices, paid services/account permissions, irreversible changes, publication and main merges.
- Creative Direction happens in the separate Graybox-chat project. Do not invent synchronization or treat unseen chat content as a decision. Transfer explicit author decisions into DESIGN and dated DECISIONS entries; flag conflicts for the author.
- No fabricated archives, sources, test results, acceptance or public messages. Distinguish implemented, technically tested, author accepted and released.

## Implementation

- Final Edition lives in `graybox-mvp/public/final/`. Reuse the existing vendored Three.js and static server. Keep old routes working.
- Use one scale exponent for World movement. Observation never changes navigation axis. No free roam, gameplay, shortcuts or generalized generation engine.
- The square is the compositional/axial centre; its size varies with scale and field. Author primary forms, lines, layout and colours before PCG. Seeded detail enriches existing hosts; it cannot choose a new primary composition or displace the centre. Latest scope is the Experience & Rhythm Pass: three adjacent reused fragments, two distinct reversible events, an authored scale-based score, no horizontal/core expansion, then author review before full-axis propagation.
- Put scene/artifact data in configuration. PCG is seeded and derived from scale, with reversible state. Share geometry/materials; bound GPU work and texture sizes; release resources.
- Do not add dependencies/services without checking existing capabilities. Public messages require real shared persistence, server validation/moderation and abuse controls; a local fixture is not a public backend.
- Test meaningful movement invariants and browser interactions; inspect screenshots at endpoints and intermediate positions. Do not claim aesthetic acceptance from automated tests.

## Documentation contract

- `DESIGN.md`: only currently effective design. Attribute provisional implementation choices explicitly.
- `DECISIONS.md`: append dated decisions with source, reason, effects and superseded decisions; never rewrite historical evidence.
- `STATUS.md`: actual stage, runnable entry, checks with commands/results, remaining work, known issues and pending author decisions. Update at every substantive delivery.
- `docs/final/`: engineering audit, task gates, playtest evidence and missing-source index. Archive observations without calling them author approval.
- When design changes, update DESIGN and DECISIONS together. When implementation/checks change, update STATUS. Keep README's current entry aligned without deleting history.

## Local commands

`node scripts/preview-final.mjs` — Final Edition at http://127.0.0.1:4350/.

`node --test graybox-mvp/tests/final-model.test.mjs` — navigation and deterministic generation checks.

`node --test graybox-mvp/tests/final-score.test.mjs` — score continuity/bounds, monotone visual travel, asynchronous peaks and phase coverage.

`node graybox-mvp/tests/final-rhythm-browser.mjs` — actual uniform-input journey/video, stopping inside events, reverse, host/representation transforms and boundaries.

`node --test graybox-mvp/tests/final-field.test.mjs` — two-scene authored base, variable square size, subordinate PCG and reversible opening.

`node graybox-mvp/tests/final-field-browser.mjs` — actual two-scene projections, fractional transitions, bounds, observation, reading and return.

`node --test graybox-mvp/tests/final-suprematist.test.mjs` — seeded composition bounds, central interval and reversible unfolding.

`node graybox-mvp/tests/final-browser.mjs` — browser checks (existing Playwright in eyes/node_modules; requires running preview and Chrome).

`node graybox-mvp/tests/final-perception-browser.mjs` — focused square registration/return/reduced-motion checks.

`node graybox-mvp/tests/final-world-browser.mjs` — full +9…−9 journey, all anchors, boundaries, ledger reading and resource retirement.

`node graybox-mvp/tests/final-map-browser.mjs` — checks the preserved first archive pass; further restructuring is deferred per the author's latest direction.

`node --test graybox-mvp/tests/final-ledger.test.mjs` — isolated persistence/moderation draft; requires a temporary loopback listener. Never add test entries to the author's actual store.

Default World is the full-axis development build. `?study=surface`, `square`, `paper`, `perception` retain earlier configurations; iteration 03's diagram-page expression is rejected. No study selector or scale jump in the main artwork. The latest author instruction advances Stage 02 implementation; composition acceptance is still open. Prioritize the author’s square-centred, authored-base-first correction; `?study=rhythm` is the current three-fragment / two-event test; `?study=field` preserves the earlier two scenes. Both await author art acceptance. The default full World retains iteration 06 for now. Kulper and Malevich remain references, with a less purely abstract intended expression; PCG enriches the authored scene; park Evidence Map restructuring. No passing check implies art acceptance or release approval.

Backend draft is opt-in (`GRAYBOX_ENABLE_LEDGER=true`), not wired to the reader and not a completed public service. Never commit runtime data or moderator keys. Hosting/fees/permissions and release require author decisions after concrete review.

The author explicitly authorizes uploading this completed review version to the existing GitHub development branch. Normal push only; no force push, main merge or public-site deployment.
