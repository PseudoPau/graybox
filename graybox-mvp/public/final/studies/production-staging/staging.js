import * as THREE from 'three';
import {OrbitControls} from '../../../exhibition/vendor/OrbitControls.js';
import {createStaging} from './staging-scene.js';

// Isolated B staging study: one table at readable distance. The composition
// itself lives in staging-scene.js and is placed back into the flight scene.

const scene = new THREE.Scene();
scene.background = new THREE.Color(0xe9e3d6);
scene.fog = new THREE.Fog(0xe9e3d6, 16, 46);

const camera = new THREE.PerspectiveCamera(48, innerWidth / innerHeight, .05, 120);
camera.position.set(5.2, 3.1, 7.0);

const renderer = new THREE.WebGLRenderer({antialias: true});
renderer.setPixelRatio(Math.min(devicePixelRatio, 2));
renderer.setSize(innerWidth, innerHeight, false);
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
document.body.appendChild(renderer.domElement);

const controls = new OrbitControls(camera, renderer.domElement);
controls.target.set(0, 1.7, 0);
controls.enableDamping = true;
controls.dampingFactor = .07;
controls.minDistance = 3;
controls.maxDistance = 18;
controls.maxPolarAngle = 1.47;
controls.update();

const light = new THREE.HemisphereLight(0xfff5df, 0x6c7b66, .85);
scene.add(light);
const key = new THREE.DirectionalLight(0xfff0cf, 2.5);
key.position.set(-4.5, 8, 5.5);
key.castShadow = true;
key.shadow.mapSize.set(2048, 2048);
Object.assign(key.shadow.camera, {left: -9, right: 9, top: 9, bottom: -6, near: .5, far: 26});
key.shadow.bias = -.0006;
scene.add(key);
const fill = new THREE.DirectionalLight(0xe8ebd8, .75);
fill.position.set(4, 2.5, -5);
scene.add(fill);

const materials = [];
const floor = new THREE.Mesh(new THREE.PlaneGeometry(66, 66), new THREE.MeshLambertMaterial({color: 0xded8c6}));
floor.rotation.x = -Math.PI / 2;
floor.receiveShadow = true;
scene.add(floor);
const grid = new THREE.GridHelper(48, 48, 0xb9b3a1, 0xcfc9b8);
grid.material.opacity = .35;
grid.material.transparent = true;
grid.position.y = .002;
scene.add(grid);

const staging = createStaging({THREE, materials});
scene.add(staging.group);

const clock = new THREE.Clock();
let frames = 0, last = performance.now();
const counts = document.querySelector('#counts');

addEventListener('resize', () => {
  camera.aspect = innerWidth / innerHeight;
  camera.updateProjectionMatrix();
  renderer.setSize(innerWidth, innerHeight, false);
});

function tick() {
  const time = clock.getElapsedTime();
  staging.sheet.position.y = .92 + .42 + Math.sin(time * .7) * .018;
  staging.sheet.rotation.z = .18 + Math.sin(time * .5) * .012;
  controls.update();
  renderer.render(scene, camera);
  frames++;
  const now = performance.now();
  if (now - last > 900) {
    counts.textContent = `${(frames * 1000 / (now - last)).toFixed(0)} fps · ${renderer.info.render.calls} calls · ${Math.round(renderer.info.render.triangles / 1000)}k tri`;
    frames = 0;
    last = now;
  }
  requestAnimationFrame(tick);
}
tick();
