import * as THREE from '../../../exhibition/vendor/three.module.js';

// Study 001 / S5 — triplanar material adapter for the generated recipe maps.
//
// The kernel's rim UVs are degenerate, so instead of splitting seams the lab
// maps every recipe in world space with triplanar weights. Geometry positions
// and triangle connectivity are untouched; only the shading changes.
//
// Ownership: the caller owns the textures (create once per recipe, dispose when
// the recipe changes). Each material owns nothing but its uniforms.

const TRIPLANAR_KEY = 'graybox-triplanar-v1';

function dataTexture(data, size, colorSpace) {
  const tex = new THREE.DataTexture(data, size, size, THREE.RGBAFormat);
  tex.wrapS = THREE.RepeatWrapping;
  tex.wrapT = THREE.RepeatWrapping;
  tex.magFilter = THREE.LinearFilter;
  tex.minFilter = THREE.LinearMipmapLinearFilter;
  tex.generateMipmaps = true;
  tex.colorSpace = colorSpace;
  tex.needsUpdate = true;
  return tex;
}

export function createRecipeTextures(maps) {
  if (!maps) return null;
  return {
    color: dataTexture(maps.color, maps.size, THREE.SRGBColorSpace),
    rough: dataTexture(maps.rough, maps.size, THREE.NoColorSpace),
    height: dataTexture(maps.height, maps.size, THREE.NoColorSpace),
  };
}

export function disposeRecipeTextures(textures) {
  if (!textures) return;
  for (const tex of Object.values(textures)) tex?.dispose?.();
}

export function createTriplanarMaterial({
  color,
  textures,
  mapping = 1.8,
  strength = 0.9,
  roughStrength = 0.9,
  bump = 0.25,
  vertexColors = false,
  flatShading = false,
}) {
  const material = new THREE.MeshStandardMaterial({
    color,
    roughness: 1,
    metalness: 0,
    side: THREE.DoubleSide,
    vertexColors,
    flatShading,
  });

  const uniforms = {
    uTriColor: { value: textures.color },
    uTriRough: { value: textures.rough },
    uTriHeight: { value: textures.height },
    uTriScale: { value: mapping },
    uTriStrength: { value: strength },
    uTriRoughStrength: { value: roughStrength },
    uTriBump: { value: bump },
  };
  material.userData.triplanar = uniforms;

  material.onBeforeCompile = (shader) => {
    Object.assign(shader.uniforms, uniforms);

    shader.vertexShader = shader.vertexShader
      .replace(
        '#include <common>',
        '#include <common>\nvarying vec3 vTriPos;\nvarying vec3 vTriNormal;',
      )
      .replace(
        '#include <beginnormal_vertex>',
        '#include <beginnormal_vertex>\nvTriNormal = normalize(mat3(modelMatrix) * objectNormal);',
      )
      .replace(
        '#include <begin_vertex>',
        '#include <begin_vertex>\nvTriPos = (modelMatrix * vec4(transformed, 1.0)).xyz;',
      );

    shader.fragmentShader = shader.fragmentShader
      .replace(
        '#include <common>',
        `#include <common>
varying vec3 vTriPos;
varying vec3 vTriNormal;
uniform sampler2D uTriColor;
uniform sampler2D uTriRough;
uniform sampler2D uTriHeight;
uniform float uTriScale;
uniform float uTriStrength;
uniform float uTriRoughStrength;
uniform float uTriBump;
vec3 triWeights(vec3 n) {
  vec3 w = pow(abs(n), vec3(4.0));
  return w / max(w.x + w.y + w.z, 1e-4);
}
vec3 triColorAt(vec3 p, vec3 n) {
  vec3 w = triWeights(n);
  return texture2D(uTriColor, p.zy * uTriScale).rgb * w.x
       + texture2D(uTriColor, p.xz * uTriScale).rgb * w.y
       + texture2D(uTriColor, p.xy * uTriScale).rgb * w.z;
}
float triRoughAt(vec3 p, vec3 n) {
  vec3 w = triWeights(n);
  return texture2D(uTriRough, p.zy * uTriScale).r * w.x
       + texture2D(uTriRough, p.xz * uTriScale).r * w.y
       + texture2D(uTriRough, p.xy * uTriScale).r * w.z;
}
float triHeightAt(vec3 p, vec3 n) {
  vec3 w = triWeights(n);
  return texture2D(uTriHeight, p.zy * uTriScale).r * w.x
       + texture2D(uTriHeight, p.xz * uTriScale).r * w.y
       + texture2D(uTriHeight, p.xy * uTriScale).r * w.z;
}`,
      )
      .replace(
        '#include <map_fragment>',
        'diffuseColor.rgb *= mix(vec3(1.0), triColorAt(vTriPos, normalize(vTriNormal)), uTriStrength);',
      )
      .replace(
        '#include <roughnessmap_fragment>',
        `float roughnessFactor = roughness;
roughnessFactor = mix(roughnessFactor, clamp(triRoughAt(vTriPos, normalize(vTriNormal)) * 1.3, 0.12, 1.0), uTriRoughStrength);`,
      )
      .replace(
        '#include <normal_fragment_begin>',
        `#include <normal_fragment_begin>
{
  const float triEps = 0.022;
  vec3 triN = normalize(vTriNormal);
  float triH0 = triHeightAt(vTriPos, triN);
  float triHx = triHeightAt(vTriPos + vec3(triEps, 0.0, 0.0), triN);
  float triHy = triHeightAt(vTriPos + vec3(0.0, triEps, 0.0), triN);
  float triHz = triHeightAt(vTriPos + vec3(0.0, 0.0, triEps), triN);
  vec3 triG = vec3(triHx - triH0, triHy - triH0, triHz - triH0) / triEps;
  vec3 triViewG = (viewMatrix * vec4(triG, 0.0)).xyz;
  triViewG -= dot(triViewG, normal) * normal;
  normal = normalize(normal - uTriBump * triViewG);
}`,
      );
  };

  material.customProgramCacheKey = () =>
    `${TRIPLANAR_KEY}-${vertexColors ? 'vc' : 'novc'}-${flatShading ? 'flat' : 'smooth'}`;

  return material;
}
