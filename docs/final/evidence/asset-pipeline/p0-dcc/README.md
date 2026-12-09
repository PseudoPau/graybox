# P0 / DCC evidence completion — bound asset, data spaces, side UV, Cycles vs Web

2026-12-09 · World Integration Agent · branch `codex/world-building-system` · base `cdda46b`
Capture: [capture-dcc-evidence.cjs](../../../../scripts/capture-dcc-evidence.cjs) ·
Authoring: [make-paper-specimen.py](../../../../scripts/blender/make-paper-specimen.py) ·
Earlier WB02 log: [../README.md](../README.md)

## Bound asset and version

| item | value |
| --- | --- |
| GLB | `graybox-mvp/public/final/studies/visual-lab/paper-specimen.glb` |
| SHA-256 | `0335ba9f7633ed49f47205a717688c2feecf3ee5eb3ebcb3b4e918c6fd705f53` |
| size | 1,892,340 bytes (1.89 MB) |
| Blender | 4.2.9 LTS x86_64 |
| authoring script | `scripts/blender/make-paper-specimen.py` |
| loader | official `GLTFLoader` from `three@0.180.0` examples (MIT), vendored |
| three | vendored r180, import map keeps a single instance |
| meshes / triangles | 13 / 25,688 |
| maps | 13 materials, 2 images (normal + metallic-roughness), 26 textures |

## Data spaces (checked after load)

| map | three colorSpace | flipY | expected |
| --- | --- | --- | --- |
| normal | `''` (NoColorSpace → linear) | `false` | linear, glTF convention ✓ |
| roughness (metallicRoughness) | `''` (linear) | `false` | linear ✓ |
| base colour | factor only in this asset (no base-colour texture) | — | sRGB if authored as a map |

So the normal and roughness maps are interpreted as linear data, not decoded as
sRGB — the common failure mode for baked maps is not present here.

## Side UV (checked quantitatively)

Per-triangle UV-area / world-area ratio over all 25,688 triangles:

| statistic | value |
| --- | --- |
| p10 | ≈ 0 |
| median | 1.59e-2 |
| p90 | 1.62e-2 |
| extreme triangles (>8× or <⅛ median) | **2,808 / 25,688 ≈ 11%** |

The Blender specimen uses planar UVs; the solidified rim/side faces collapse to
near-zero UV area (p10 ≈ 0), so any texture on the rim is stretched or
degenerate. This is a real limitation of the current DCC specimen, not a loader
problem. Fix options: a second side UV channel, triplanar mapping (as the
material adapter already supports), or per-face axis UVs.

## Cycles vs Web comparison

Same asset, matched camera/FOV (vertical 40° near, 32° far at 1280×800).

| aspect | Blender Cycles (offline) | Web (three r180) |
| --- | --- | --- |
| lighting | two area lights + world background, AgX view transform | hemisphere + directional key/fill, ACES filmic |
| shadows | path-traced soft shadows and contact darkening | PCF soft shadow map, single key |
| material | Principled BSDF + normal 0.55 + roughness map | MeshStandardMaterial + normalMap/roughnessMap (linear) |
| result | physically softer gradients, real inter-sheet occlusion | flatter, cheaper; inter-sheet contact reads weaker |

Stills: `web-glb-near.png`, `web-glb-far.png` here; Cycles references
`../study-001/e4/blender-near.png`, `blender-far.png`; source maps
`gb-normal.png`, `gb-rough.png`.

No parity claim is made: the web side has no path-traced GI/AO, and its soft
shadow is a shadow map. The comparison shows the expected direction of the
difference, not a quality score.

## Limits

- No baked AO/lightmap in this asset; the side-UV defect above is unresolved in
  the DCC specimen.
- Headless capture only; no author art judgement.
