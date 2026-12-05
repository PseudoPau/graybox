# Iteration 06 — actual runtime evidence

2026-12-05. Author direction: Malevich’s *Suprematism: 34 Drawings*, preferably PCG. World composition study only; no final art acceptance or release.

- `node --test graybox-mvp/tests/final-model.test.mjs graybox-mvp/tests/final-suprematist.test.mjs`: **13/13 pass**. Eleven existing movement/observation/depth checks, plus two composition checks covering seeded generation/build order, family/budget bounds, macro sparsity, central clearance throughout unfolding, continuity and reconstruction.
- [World report](world-result.json): **PASS**, five grouped checks, real keyboard journey across +9…−9 and return. At samples, generated counts and first-three actual mesh transforms per visible layer match the seed/scale model. Exact macro reconstruction, boundary reversal, ledger reading suspension and lazy retirement pass. Zero console/page/HTTP errors. Maximum six resident layers; sampled maximum 211 draw calls, not an FPS/GPU benchmark.
- [Observation report](observation-result.json): **PASS**, normal and reduced-motion contexts; entry square reconstructs below 0.001 px and observing does not change exponent.
- Syntax and `git diff --check` pass. Map, backend and preserved historical slice suites were not rerun for this World-only composition change; previous results remain in earlier evidence.

Inspected actual screenshots: [entry](entry.png), [terrain +3](terrain.png), [megastructure +6](megastructure.png), [macro boundary +9](macro-boundary.png). Positions near 3/6 are settled real-input samples, not exact-coordinate injected screenshots. See report for the actual exponents. The new diagonal/counterweight reads clearly at +6; terrain retains its bank and occlusion at +3; +9 is sparser. These are engineering observations, not author acceptance. Full-resolution original-book visual inspection remains incomplete; [source limits](../../ITERATION-06-SUPREMATISM.md) are explicit.
