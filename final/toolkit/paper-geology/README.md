# Paper Geology Kernel · v0.1

WP01 / Study 001. Dependency-free ES module, no renderer or global mutable state. Use in the browser or Node. This is a first technical candidate, not a visual acceptance.

```js
import {generatePaperGeology, PRESETS} from '/final/toolkit/paper-geology/kernel.mjs';
const specimen = generatePaperGeology({preset:'fractured', seed:812});
for (const layer of specimen.layers) {
  const geometry = new THREE.BufferGeometry();
  geometry.setAttribute('position', new THREE.BufferAttribute(layer.positions,3));
  geometry.setAttribute('uv', new THREE.BufferAttribute(layer.uvs,2));
  geometry.setIndex(new THREE.BufferAttribute(layer.indices,1));
  geometry.computeVertexNormals();
  const mesh = new THREE.Mesh(geometry,new THREE.MeshStandardMaterial({color:layer.color,roughness:.85}));
  mesh.castShadow = mesh.receiveShadow = true;
  group.add(mesh);
}
```

DSH owns the adapter, scene, controls and GPU disposal (remove old meshes, dispose their geometries and materials on regeneration). Index topology shares vertices across top/bottom/side edges; smooth normals may soften the crease; split normals/UV seams in renderer if needed. Top/bottom UVs span [0,1] and side UVs are degenerate along thickness; for side texture use triplanar or separate side UV mapping. No vertex AO or textures are supplied yet.

## Construction

Each sheet is a closed positive-thickness slab with a shared continuous height field H(x,z), deterministic local disturbances, and a bounded free-edge curl. For layer i, mid-surface y = i*spacing + H(x,z) + localFold + curl. Thickness is deterministic and at most 0.72*spacing. Local vertical perturbations are scaled by the remaining gap; the front boundary varies with a shared low-frequency profile, independent ledge drift, multiband noise and sparse triangular tear notches. At each x, interpolate z from a fixed back to that layer's variable front edge. Geometry consists of two gridded surfaces and the closed rim. This is a height-field specimen, not a physical erosion simulation; no undercut/cave, true folded-over curl, torn fibers or contact/AO implementation yet. Continuous field separation is intended, but discrete independently sampled layer meshes have not been exhaustively tested for geometric intersections. Camera collision is not implemented.

Presets: terraced (13 sheets), fractured (more damaged edge), delaminated (17 thinner sheets). Inspect DEFAULTS and PRESETS; option validation rejects invalid ranges rather than silently clamping. Width/depth are nominal units; actual front can extend beyond depth/2, use returned bounds. Layers run from bottom to top. Same seed and settings reproduce output. Use low samples/rows for live slider drags, restore full settings on release; the upper domain is a stress budget, not a mobile performance promise.

## Evidence, 2026-12-09

Before upload, the same JS function definitions were executed in an isolated V8 tool: all three presets passed reproducibility, finite-coordinate, index and oriented-manifold-edge checks (13/13/17 layers, 65,520/65,520/85,680 triangles). No browser, Node test runner, screenshot, visual comparison or GPU profiling ran. Run locally: `node --test graybox-mvp/tests/paper-geology.test.mjs`. This committed expanded suite adds outward volume, degeneracy, invalid input and budget checks; these additional assertions have not yet run. See [Study 001 plan](../../../../../docs/final/STUDY-001-PAPER-GEOLOGY.md) for scope, interface and DSH task.

Next: matched near/far lab renders against D042, examine silhouette hierarchy, shadow gaps and material. Do not promote this v0.1 to world runtime before actual review.
