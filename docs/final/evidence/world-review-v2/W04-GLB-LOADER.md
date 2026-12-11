# W04 — GLB loader fidelity upgrade (2026-12-11)

Candidate: `graybox-mvp/public/final/studies/world-review-v2/world.html` · adapter
`adapter.js` · fixture `fixture-w04.glb` · evidence `world-review-v2/evidence/w04/`.

## Audit of the actual assets

- 401 nodes / 400 meshes / 400 materials; **no textures or images** in the supplied
  GLB; 1 primitive per mesh; attributes POSITION+NORMAL only; node transforms: only
  the root `world` node has children, geometry is world-baked; `alphaMode` present
  on 5 materials; materials are baseColorFactor (linear) + metallic + roughness +
  doubleSided.
- Defects found in the old adapter (as D078 W04 predicted): only `primitives[0]`
  read; node transforms/hierarchy ignored; baseColorFactor fed to
  `Color.setRGB(..., SRGBColorSpace)` although glTF factors are **linear**; no
  UV/COLOR attribute handling; no textures; no shadow flags.

## Upgrade (tested, no framework rewrite)

- **Per-primitive build**: every primitive becomes its own mesh under a node group
  (`<node>_pN` when >1); per-primitive material.
- **Node TRS/hierarchy**: parent map + local matrices (matrix/TRS) composed into
  world matrices and baked into geometry; no assumption about baked transforms.
- **Colour correctness**: `baseColorFactor`/`emissiveFactor` interpreted as
  `LinearSRGBColorSpace`; `ColorManagement` working space respected.
- **Attributes**: POSITION/NORMAL/index; TEXCOORD_0 → `uv`; COLOR_0 → vertex
  colours (float or normalized ubyte/ushort).
- **Textures**: baseColorTexture loaded from GLB bufferViews via Blob URL,
  `map.colorSpace = SRGB`, `flipY=false`, cache + revoke; unsupported external
  URIs/extensions recorded in an explicit warning list.
- **Shadows (W05 first step)**: imported meshes get `castShadow`/`receiveShadow`,
  `shadowMap.needsUpdate=true` after build.
- Black-square pigment special case restored (`V2_black_square_full` → `#121416`,
  roughness 1); `?glb=` URL parameter for fixture testing; `?exposure=` tuning hook.

## Fixture verification (actual candidate path)

`fixture-w04.glb` (Blender-generated: 2 nodes — root translation + child scale —
1 mesh with **2 primitives**, 2 materials, a 64×64 checker texture). Loaded through
`world.html?ui=0&glb=fixture-w04.glb`: outer=1 group, 2 meshes
(`fixture_cube_p0` with `map` sRGB, `fixture_cube_p1` flat), node translation/scale
baked, **zero console/page errors or warnings**.
Evidence: `evidence/w04/fixture-multiprim-textured.png`.

## Colour-space A/B (current assets)

Linear interpretation brightens/warms the palette versus the old sRGB misinterpretation
(mean RGB at scale +2: 219.0/212.6/196.1 → 222.1/216.8/203.9). This is the
spec-correct reading; W05/W06 (tone mapping/exposure + material recipes) will
re-establish the intended material look — the `?exposure=` hook is available for
trials. Evidence: `evidence/w04/before-srgb-interpreted-scale2.png` vs
`linear-color-scale2.png`.
