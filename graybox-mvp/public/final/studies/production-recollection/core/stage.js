import * as THREE from '../../../../exhibition/vendor/three.module.js';

// One stage for every scene: renderer, scene, camera, lights, resize. Scenes
// only add geometry and return an update hook; entries only mount a scene.

export function createStage(host, options = {}) {
  const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = options.exposure || 1.04;
  host.replaceChildren(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(options.background || '#cfd6cf');
  if (options.fog) scene.fog = new THREE.Fog(options.fog.color, options.fog.near, options.fog.far);

  const camera = new THREE.PerspectiveCamera(options.fov || 52, 1, options.near || .05, options.far || 240);

  const lights = {
    hemi: new THREE.HemisphereLight(options.sky || '#e9efe6', options.ground || '#5f6552', options.hemi || 1.35),
    sun: new THREE.DirectionalLight(options.sunColor || '#fff0d6', options.sun || 2.3),
  };
  lights.sun.position.set(-16, 24, 18);
  lights.sun.castShadow = true;
  lights.sun.shadow.mapSize.set(2048, 2048);
  Object.assign(lights.sun.shadow.camera, {
    left: options.shadow?.left ?? -30, right: options.shadow?.right ?? 30,
    top: options.shadow?.top ?? 26, bottom: options.shadow?.bottom ?? -20,
    near: 1, far: options.shadow?.far ?? 90,
  });
  lights.sun.shadow.bias = -.0007;
  scene.add(lights.hemi, lights.sun, lights.sun.target);

  function resize() {
    const width = host.clientWidth || innerWidth;
    const height = host.clientHeight || innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }
  addEventListener('resize', resize);
  resize();

  return {
    THREE, renderer, scene, camera, lights, host, resize,
    get width() { return host.clientWidth || innerWidth; },
    get height() { return host.clientHeight || innerHeight; },
  };
}
