# WB02 / DCC capability test — Blender → GLB → web

2026-12-09 · owner DSH · branch `codex/world-building-system` · base `f8c391a`
Plan: [D048 WB02](../../D048-WORLD-BACKBONE-COMPOSITE-SPACE.md) · fixture:
[visual-lab](../../../graybox-mvp/public/final/studies/visual-lab/index.html) ·
script: [make-paper-specimen.py](../../../scripts/blender/make-paper-specimen.py)

Bounded pipeline trial, not proof that DCC is better and not a rebuild of the
diorama. The fixture is the existing Visual Lab plus one authored specimen.

## Environment

| item | value |
| --- | --- |
| Blender | **4.2.9 LTS, x86_64** (`/Applications/Blender.app`, MD5 of the dmg `e8b969d78520c9ebc5b23d8b999eef02` verified) |
| note | the author's `blender-5.3.1-macos-arm64.dmg` cannot run on this Intel i9; Blender 5.x ships no macOS x86_64 build |
| Cycles | bundled addon; must be `addon_enable('cycles')` in `--background` |
| GLTFLoader | official `GLTFLoader.js` + `utils/BufferGeometryUtils.js` from `three@0.180.0` examples, vendored under `public/exhibition/vendor/addons/`, MIT |
| three | existing vendored `three.module.js` r180; the lab page maps the bare `three` specifier to it via an import map, so one instance is used |
| run | `Blender --background --python scripts/blender/make-paper-specimen.py`, then the lab's "Blender GLB（E4）" specimen |

## Specimen and export

13 stacked sheets, real thickness (solid-ify 0.22), irregular front edge,
planar UVs, base colour per sheet, one 256² normal map (strength 0.55) and one
256² roughness map wired through image-texture nodes. Export
`export_format='GLB'`, `export_apply`, `export_yup`.

| check | result |
| --- | --- |
| GLB size | 1.89 MB (with the two maps embedded) |
| glTF contents | 13 materials, 2 images, 26 textures; each material has `normalTexture` and `pbrMetallicRoughness.metallicRoughnessTexture` |
| meshes / triangles | 13 / 25,688 (kernel at the same setting: 13 / 65,520) |
| axes + scale | GLB bounds `x −6.01…6.02`, `y −0.33…4.42`, `z −2.52…3.50` vs kernel `x −6…6`, `y −0.34…4.41`, `z −2.5…2.95` — width/height match, depth +0.57 from the larger Blender front offset |
| maps loaded | renderer textures 1 (kernel) → 3 (GLB) |
| load / disposal | loads via the lab adapter, cached as a kept asset, no console/page errors; per-frame disposal of the cached root is skipped on purpose |
| screenshot | lab near/far stills plus Cycles near/far reference renders |
| effort | script + fixtures ≈ 40 min wall clock; Blender headless run ≈ 1 min for 13 sheets + 2 Cycles stills + GLB |

## What transfers and what does not

- Geometry, transforms, units (metres, Y-up after glTF conversion), base
  colours, normal and roughness maps transfer. Static mesh data is editable
  offline but **not** editable at runtime; there are no geometry nodes in the
  export and no shader graph is claimed to survive.
- The Blender shader network is deliberately simple (image textures + normal
  map + roughness), because complex node graphs do not export losslessly.
- Alpha/transmission, procedural displacements, and dynamic modifiers would
  need baking or re-authoring for the web.

## Evidence

`evidence/study-001/e4/` — `blender-near.png`, `blender-far.png` (Cycles),
`gb-normal.png`, `gb-rough.png`; lab stills `E4-blender-glb-near/far.png` in
`evidence/study-001/s5-s6/`; the GLB itself at
`graybox-mvp/public/final/studies/visual-lab/paper-specimen.glb`.

## Limitations / not claimed

Not a quality or time comparison against the kernel; no baked AO/lightmaps; no
author aesthetic judgement; performance numbers are headless diagnostics only.
