# Iteration 07 — two square / field scenes

2026-12-05. Author correction: the square is the absolute centre, its size varies, and primary form/line/layout/colour must precede PCG enrichment. Malevich is a reference for relationships, not a target abstraction to copy. Scope: two scenes for confirmation before full-axis propagation. Later instructions authorize continuing and pushing this completed version to GitHub’s existing development branch; no main merge or public deployment.

## Experience

[Two-scene review](http://127.0.0.1:4350/final/index.html?study=field). Same existing W/↑ inward, S/↓ outward and wheel axis. Limited observation recenters. No additional controls or scale jumps. This comparison URL is separate from the preserved default World.

1. **Suspended field / 0:** central square, authored side 1.65, surrounded by a platform, tall cut wall, transverse beam, separate muted green plane, ochre material piece and spatial lines. Platform/wall are still; the beam slides slowly; the green plane separates more quickly as scale changes. Seeded seams stay on their host surfaces.
2. **Material cut / −1:** central square, authored side 1.25, beside an irregular material bank, cut shelves and a narrower upright. Existing deterministic terrain detail is retained, with fewer floating slabs. Seeded local marks enrich the authored host surfaces.

The square grows as approached, opens into four physical edge pieces, and exposes a smaller nested square/place that grows during continued approach. On reverse, the process reconstructs. The square is an object with depth, not an HTML crosshair or a constant-size camera overlay. Different base proportions and actual perspective give different visible sizes. Neutral centre is shared; finite observation produces bounded parallax.

## Code and boundaries

- `field-config.js`: two authored layouts, square proportions, geometry, colours, line positions, motion offsets/rates and bounded detail budgets. Seeds cannot choose or move this base.
- `field-model.js`: local host detail and pure scale-derived relationships/opening. No time, visit history or accumulating transform.
- `field-scene.js`: existing shared box/materials/textures and layer lifecycle. Detail objects are children of their host, following its actual transform.
- `config.js`: `field` study, two scenes, −1…+0.55, existing runtime. The nineteen-scene default is not replaced before art review. Existing studies remain.
- `app.js`: accurate two-scene label, bounds, instructions and About. No final-boundary/public-board claim in this study.

The first transparent whole-box transition showed a large warm back surface obscuring the interior. Actual screenshot inspection caught it; replaced it with four open-centre physical pieces and front-facing ink on both sides. The centre opening now reveals the nested square directly. This is an engineering correction, not author approval of the remaining composition.

## Checks / state

`final-field.test.mjs` verifies different square proportions, scale coverage, seed-independent base, host-local bounded detail, static/moving response bounds, continuous and reversible opening. `final-field-browser.mjs` uses real input at both scenes and fractional positions, checks actual host transforms, square centre/equal projected sides/changing size, finite observation/recentering, reading suspension, study bounds and return.

Actual screenshots and reports are in [iteration 07 evidence](evidence/iteration-07/README.md). The neutral square is about 286 px at entry and 217 px at the second scene in the 1440×960 sample; it becomes about 71 px at the outer study limit. These are local samples, not a fixed-size rule or device certification.

The two-scene palette, terrain and response remain provisional for author experience review. Whole-World propagation, map reorganization, real public messaging and release remain outstanding. No third-party art scans, extra runtime dependencies or new navigation mechanism.
