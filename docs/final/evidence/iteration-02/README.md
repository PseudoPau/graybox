# Iteration 02 — actual runtime evidence

2026-12-05 · local Chrome · 1440×960, 390×844.

`browser-result.json`: 14 checks pass, no console/page/HTTP errors, full return reconstructs the same visible instance matrices. `model-result.txt`: seven tests pass. These are engineering results, not author experience acceptance.

Screenshots: 01 closed square and onboarding; 01b suspended place seen from outside; 01c unequal surface planes opening; 02 inside surface; 03 material decomposition; 04 fiber boundary; 05 attributed source preview; 06 returned outside boundary; 07 narrow-screen navigation; 08 preserved paper-study configuration.

Runtime review first found a distracting regular 64-cell grid. The delivered scene uses 12 seeded unequal thin planes and a quiet plaster-like background. Exact first-iteration source remains at commit `26f59c6`; the paper comparison uses the current shared renderer.

The sampled sparse outside view uses 10 draw calls, 242 triangles and 11 textures, with ~0.3 ms CPU render submission for the recorded frame. This is not the interior's peak workload or a GPU/FPS benchmark. No public deployment or main merge occurred.
