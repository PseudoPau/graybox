import * as THREE from '../../../exhibition/vendor/three.module.js';
import { buildLetterScene } from './letter-scene.js';
import { columns, rows, stepSeconds, waterLevel } from './letter-physics.js';

// D033 entry experiment: approach the existing wet letter from the water,
// pass under its lifted fold and stop inside the wedge of paper.
// The camera path is sampled from the live paper mesh, so the fold the eye
// follows out there is the same edge that becomes the ceiling in here.

const stage = document.querySelector('.entry-stage');
const modeLabel = document.querySelector('#mode');
const progressBar = document.querySelector('#progress');
const positionLabel = document.querySelector('#position');

const renderer = new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' });
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
renderer.shadowMap.enabled = true;
renderer.shadowMap.type = THREE.PCFSoftShadowMap;
renderer.outputColorSpace = THREE.SRGBColorSpace;
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.06;
stage.replaceChildren(renderer.domElement);

const built = buildLetterScene({ entry: true });
const scene = built.scene;
const camera = new THREE.PerspectiveCamera(52, 1, 0.006, 40);
scene.fog = new THREE.Fog('#a7b9b6', 4.5, 16);

const UP = new THREE.Vector3(0, 1, 0);
const surface = (u, v) => new THREE.Vector3(...built.surface(u, v));

// The fold line: where the sheet starts to lift. It is sampled from the same
// nodes as the mesh, so it stays on the paper while it moves.
const creaseGeometry = new THREE.BufferGeometry();
const creasePositions = new Float32Array((rows + 1) * 3);
creaseGeometry.setAttribute('position', new THREE.BufferAttribute(creasePositions, 3).setUsage(THREE.DynamicDrawUsage));
const crease = new THREE.Line(creaseGeometry, new THREE.LineBasicMaterial({
  color: '#5d4130', transparent: true, opacity: .55, depthTest: true,
}));
crease.frustumCulled = false;
scene.add(crease);

// The outer lip: the same edge seen as a small object's rim from the water,
// then as the bright line of the opening from inside.
const lipGeometry = new THREE.BufferGeometry();
const lipPositions = new Float32Array((rows + 1) * 3);
lipGeometry.setAttribute('position', new THREE.BufferAttribute(lipPositions, 3).setUsage(THREE.DynamicDrawUsage));
const lip = new THREE.Line(lipGeometry, new THREE.LineBasicMaterial({
  color: '#f0c583', transparent: true, opacity: .8,
}));
lip.frustumCulled = false;
scene.add(lip);

// A small warm source sits outside the fold; from inside it reads as the way out.
const gateway = new THREE.PointLight('#ffd7a2', 0, 1.8, 2);
scene.add(gateway);

// Paper underside picks up a little light once the camera is inside, the way a
// backlit sheet glows through its fibres.
const wetMesh = built.meshes.get(built.wetPaper);
if (wetMesh) {
  wetMesh.material.emissive = new THREE.Color('#8a6437');
  wetMesh.material.emissiveIntensity = 0;
}
const hemi = scene.children.find((child) => child.isHemisphereLight);

let progress = 0;
let target = 0;
let time = 2.2;
let last = 0;
let debt = 0;
let frame = 0;
let pinned = false;
const keys = new Set();
let wheel = 0;
let lookX = 0, lookY = 0;

const clamp = (value, lo, hi) => Math.max(lo, Math.min(hi, value));
const smooth = (t) => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };
const mix = (a, b, t) => a.clone().lerp(b, t);

function outward() {
  const a = surface(.9, .45), b = surface(1, .45);
  const direction = new THREE.Vector3().subVectors(b, a).setY(0);
  return direction.lengthSq() < 1e-10 ? new THREE.Vector3(1, 0, 0) : direction.normalize();
}

function foldedHeight(u, v) {
  return built.surface(u, v)[1];
}

// Four anchors on the live mesh: the review's water view, outside the lifted
// corner, the rim itself, then the printed inner face just over the fold.
function anchors() {
  const out = outward();
  const edge = surface(1, .5);
  const a0 = new THREE.Vector3(1.55, .94, 2.38);
  const a1 = edge.clone().addScaledVector(out, .55).add(new THREE.Vector3(0, .30, 0));
  const a2 = edge.clone().addScaledVector(out, .13).add(new THREE.Vector3(0, .05, 0));
  const a3 = surface(.95, .5);
  a3.y = Math.max(a3.y - .15, waterLevel + .12);
  const a4 = surface(.88, .5);
  a4.y = Math.max(a4.y - .17, waterLevel + .09);
  return [a0, a1, a2, a3, a4];
}

const curve = new THREE.CatmullRomCurve3([new THREE.Vector3(), new THREE.Vector3(0, 0, 1), new THREE.Vector3(0, 1, 1), new THREE.Vector3(0, 1, 2), new THREE.Vector3(0, 2, 2)]);

function cameraPath() {
  curve.points = anchors();
  curve.curveType = 'catmullrom';
  curve.tension = .35;
  return curve;
}

function updateLip() {
  const position = lipGeometry.attributes.position;
  for (let j = 0; j <= rows; j++) {
    const point = surface(1, j / rows);
    position.setXYZ(j, point.x, point.y + .002, point.z);
  }
  position.needsUpdate = true;
  lipGeometry.setDrawRange(0, rows + 1);
  lipGeometry.computeBoundingSphere();
}

function updateCrease() {
  const position = creaseGeometry.attributes.position;
  let n = 0;
  for (let j = 0; j <= rows; j++) {
    const v = j / rows;
    // fold = u + .27 - .42 v, expressed on the 0..1 surface coordinate.
    const u = clamp(.5 + (.42 * v - .27), 0, 1);
    const point = surface(u, v);
    position.setXYZ(n++, point.x, point.y + .0015, point.z);
  }
  position.needsUpdate = true;
  creaseGeometry.setDrawRange(0, n);
  creaseGeometry.computeBoundingSphere();
}

const smoothedAnchors = null;
const lookTarget = new THREE.Vector3();
const desired = new THREE.Vector3();

function updateCamera(dt) {
  const path = cameraPath();
  const t = clamp(progress, 0, 1);
  desired.copy(path.getPoint(t));

  // Keep the eye above the water; over the fold it may only touch the surface.
  desired.y = Math.max(desired.y, waterLevel + .012);

  if (!camera.position.lengthSq() || dt === 0) camera.position.copy(desired);
  else camera.position.lerp(desired, 1 - Math.exp(-dt * 7));

  // The eye holds the stamp on the way in, tips down to the rim at the fold,
  // then settles on the far edge so the paper reads as ground with water past it.
  const ahead = path.getPoint(Math.min(1, t + .12));
  const stamp = surface(.84, .09);
  const rim = surface(1, .62);
  const alongFold = surface(1.005, .97);
  const opening = surface(1.07, .38);
  lookTarget.copy(ahead);
  if (t < .10) lookTarget.lerp(stamp, 1 - smooth(t / .10) * .9);
  else if (t < .44) lookTarget.lerp(rim.clone().add(new THREE.Vector3(0, -.02, 0)), .35 + .55 * smooth((t - .10) / .3));
  else {
    // Inside: turn back to the opening so the same lip reads as the doorway.
    lookTarget.lerp(alongFold.clone().add(new THREE.Vector3(0, .01, 0)), smooth((t - .44) / .18) * .9);
    lookTarget.lerp(opening.clone().add(new THREE.Vector3(0, .12, 0)), smooth((t - .62) / .3) * .95);
  }
  lookTarget.y += .004;

  const applyLook = lookTarget.clone();
  applyLook.x += lookX * .09;
  applyLook.y += lookY * .06;
  camera.lookAt(applyLook);
}

function updateLighting(dt) {
  const inside = smooth((progress - .5) / .3);
  if (hemi) hemi.intensity = 1.72 - .62 * inside;
  if (wetMesh) wetMesh.material.emissiveIntensity = .38 * inside;
  gateway.position.copy(surface(1.06, .45)).add(new THREE.Vector3(0, .08, 0));
  gateway.intensity = .9 + 2.6 * inside;

  const fog = scene.fog;
  fog.near = 7 - 4.6 * inside;
  fog.far = 21 - 12 * inside;
}

function updateHud() {
  progressBar.style.width = `${(progress * 100).toFixed(1)}%`;
  positionLabel.textContent = progress.toFixed(2);
  modeLabel.textContent = progress > .66 ? '纸内' : progress > .42 ? '折边' : '外部';
}

function resize() {
  const width = stage.clientWidth || innerWidth;
  const height = stage.clientHeight || innerHeight;
  camera.aspect = width / height;
  camera.updateProjectionMatrix();
  renderer.setSize(width, height, false);
}

function frameLoop(now) {
  const dt = last ? Math.min((now - last) / 1000, .05) : 0;
  last = now;

  const input = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
  const travel = input * dt * .16 + wheel * dt;
  wheel *= Math.exp(-dt * 9);
  progress = clamp(progress + travel, 0, 1);
  target = progress;

  // Freeze the paper once the eye is under the fold: the entry needs a stable
  // edge to stop and reverse on, while the exterior keeps its motion.
  pinned = progress > .52;
  if (!pinned) {
    debt += dt;
    while (debt >= stepSeconds) {
      time += stepSeconds;
      built.step(time);
      debt -= stepSeconds;
    }
    built.sync();
  }

  lookX *= Math.exp(-dt * 3);
  lookY *= Math.exp(-dt * 3);

  updateCrease();
  updateLip();
  updateCamera(dt);
  updateLighting(dt);
  updateHud();
  renderer.render(scene, camera);
  frame = requestAnimationFrame(frameLoop);
}

addEventListener('keydown', (event) => {
  const key = event.key.toLowerCase();
  if (['w', 's', 'arrowup', 'arrowdown'].includes(key)) {
    event.preventDefault();
    keys.add(key);
  }
  if (key === 'r') progress = 0;
});
addEventListener('keyup', (event) => keys.delete(event.key.toLowerCase()));
addEventListener('blur', () => keys.clear());
addEventListener('wheel', (event) => {
  event.preventDefault();
  wheel = clamp(wheel + event.deltaY * .0016, -.9, .9);
}, { passive: false });
renderer.domElement.addEventListener('pointermove', (event) => {
  if (event.pointerType === 'touch') return;
  lookX = -(event.clientX / innerWidth - .5) * .9;
  lookY = -(event.clientY / innerHeight - .5) * .6;
});
addEventListener('resize', resize);
document.addEventListener('visibilitychange', () => { last = 0; });

resize();
requestAnimationFrame(frameLoop);

// Exposed for the local check: read the state, never drive it.
window.letterEntry = {
  get progress() { return progress; },
  get pinned() { return pinned; },
  get camera() { return camera.position.toArray(); },
  get folded() { return foldedHeight(1, .45); },
  surface: (u, v) => built.surface(u, v),
};
