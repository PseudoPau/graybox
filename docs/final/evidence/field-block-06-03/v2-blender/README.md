# D058 / Field Block v2 — Blender-authored pass (intermediate)

2026-12-10 · owner DSH · branch `codex/world-building-system` · base `11208b8` + D058
Script: [field-block-06-03-v2.py](../../../../scripts/blender/field-block-06-03-v2.py) ·
Model: `field-block-06-03-v2.blend` · GLB: `studies/field-block-06-03/v2/field-block-06-03-v2.glb` ·
Renders: `blender-hero.png`, `blender-detail-01.png`, `blender-detail-02.png` ·
Comparison: [index.html](index.html)

## Reference pack

The full pack `graybox-D057-field-reference-pack.zip` (3,127,925 bytes,
SHA-256 `73402d1b…`) was received, extracted to the repo root and verified
against `references/manifest.json` (field-target.png `40bc050b…`, five
finnegan-0*.webp). The target and all five Finnegan references were **viewed**
and used as the construction language source:
pale high-key plaster landscape; eroded masses with colored wavy strata; thin
sheets peeling off with real gaps and poles; green X-braced lattice tower;
translucent plates with real section profiles; sinuous level pool; black sample
block; fine contour/grain detail.

Third-party Finnegan screenshots are kept local only (not committed, no
republication license); the project-owned target is included for comparison.

## v1 archive

The D057 procedural version is preserved: tag `d057-v1-archive` (commit
`18cc0e9`) and `studies/field-block-06-03/archive-v1/` (scene + page copy). The
runtime, rail, validation tools and object IDs are kept for the web integration.

## What this pass built (Blender, sketch-and-render)

- F01 pale ground plane with a real opening for the sunken cut;
- F02 eroded massif with three ridge peaks and wavy colored strata bands;
- F03 eroded right mass with strata (the future stepped/field mass);
- C01 **real sunken layered pit** (four strata walls + floor) seen obliquely,
  replacing the D057 box stack;
- C02 continuous layered cut face along the +4→+3 rail side;
- S01 pale canopy and S02 pink skin: thin wavy sheets with warm/dark undersides,
  free-edge curl and poles whose tops are computed from the sheet surface so
  they meet the underside (no pole through the skin);
- S01/S02 separated from the terrain with visible gaps;
- A01 green X-braced lattice tower with instrument;
- R01/R02 translucent plates carrying **real bisected section curves** from the
  C01 pit wall and the F02 massif, plus scale ticks;
- W01 sinuous level water ribbon in the basin;
- B01 black sample block on a pale base with a green patch;
- pale rocks and small plants scattered; vertical sky gradient (dome);
- areas W01/S01/S02 use the actual pool/canopy/skin geometry, with independent
  motion to follow in the web pass.

Three Cycles renders from the same actual model (hero 1440×1080, two details
1280×960), 128 samples, denoised.

## Honest gap against the target (not acceptance)

This is an **intermediate DCC pass**, not target quality yet. What is still
below the reference:

| area | current state | needed |
| --- | --- | --- |
| strata | wavy bands read like fabric; stratal boundaries soft | sharper crinkled layer boundaries, per-layer displacement, eroded broken edges |
| surfaces | smooth/plastic; noise bump only | multi-scale displacement, roughness variation, calibrated AO/curvature detail |
| water | ribbon present but barely reads in the hero | verify visibility, stronger reflectance/refraction, bank/rim definition |
| ground | plain pale field | fine contour lines, print marks, subtle tonal variation, more believable micro-relief |
| light | pale blue sky and one key sun + fill; shadows still weak | softer high-key key with visible contact shadows and warm/cool bounce |
| composition | closer, but depth layering and foreground cut/pool relationship still weaker than target | refine camera + masses; make the +4→+3 advance follow C02 visibly |
| detail | few rocks/plants | richer foreground clusters and edge detail |

## Not done in this pass

- seven-stop camera re-organization and web import of the GLB (next step,
  runtime/rail/IDs retained);
- final material/lighting pass and author visual acceptance;
- comparison of the actual render against the web import (web pass pending).

No main merge, no deployment, no change to the formal world.
