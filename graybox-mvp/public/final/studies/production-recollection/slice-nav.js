import * as THREE from '../../../exhibition/vendor/three.module.js';

// Shared one-axis navigation for the spatial-review section slices: a camera
// walks a path by surface coordinates, W/S or wheel, and can stop anywhere.
// The path is data; nothing is animated on its own.

export function createSlice({points, lookAt, fog, background = '#cfd6cf', fov = 52, near = .05, far = 240, speed = .085}) {
  const stage = document.querySelector('.slice-stage');
  const modeLabel = document.querySelector('#mode');
  const bar = document.querySelector('#progress');
  const readout = document.querySelector('#position');

  const renderer = new THREE.WebGLRenderer({antialias: true, powerPreference: 'low-power'});
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.75));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.toneMapping = THREE.ACESFilmicToneMapping;
  renderer.toneMappingExposure = 1.04;
  stage.replaceChildren(renderer.domElement);

  const scene = new THREE.Scene();
  scene.background = new THREE.Color(background);
  if (fog) scene.fog = new THREE.Fog(fog.color, fog.near, fog.far);

  const camera = new THREE.PerspectiveCamera(fov, 1, near, far);
  const curve = new THREE.CatmullRomCurve3(points.map(p => new THREE.Vector3(...p)));
  curve.tension = .35;

  const target = new THREE.Vector3();
  const desired = new THREE.Vector3();
  const keyLook = new THREE.Vector3();
  let progress = 0;
  let wheel = 0;
  let last = 0;
  let dt = 0;
  let frame = 0;
  let lookXs = 0, lookYs = 0;
  const keys = new Set();

  const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));
  const smooth = t => { t = clamp(t, 0, 1); return t * t * (3 - 2 * t); };

  lookAt = lookAt || (() => points[0]);
  const labels = [];

  function resize() {
    const width = stage.clientWidth || innerWidth;
    const height = stage.clientHeight || innerHeight;
    camera.aspect = width / height;
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
  }

  function step(now) {
    dt = last ? Math.min((now - last) / 1000, .05) : 0;
    last = now;
    const input = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
    progress = clamp(progress + input * dt * speed + wheel * dt, 0, 1);
    wheel *= Math.exp(-dt * 9);
    lookXs *= Math.exp(-dt * 3);
    lookYs *= Math.exp(-dt * 3);

    desired.copy(curve.getPoint(progress));
    if (!camera.position.lengthSq()) camera.position.copy(desired);
    else camera.position.lerp(desired, 1 - Math.exp(-dt * 6));

    const ahead = curve.getPoint(clamp(progress + .1, 0, 1));
    const anchor = lookAt(progress, ahead);
    target.copy(anchor);
    target.x += lookXs * .12;
    target.y += lookYs * .08;
    camera.lookAt(target);

    if (modeLabel) modeLabel.textContent = progress > .82 ? '纸内' : progress > .55 ? '折边' : progress > .18 ? '近岸' : '外部';
    if (bar) bar.style.width = `${(progress * 100).toFixed(1)}%`;
    if (readout) readout.textContent = progress.toFixed(2);
    renderer.render(scene, camera);
    frame = requestAnimationFrame(step);
  }

  addEventListener('keydown', event => {
    const key = event.key.toLowerCase();
    if (['w', 's', 'arrowup', 'arrowdown'].includes(key)) {
      event.preventDefault();
      keys.add(key);
    }
    if (key === 'r') progress = 0;
  });
  addEventListener('keyup', event => keys.delete(event.key.toLowerCase()));
  addEventListener('blur', () => keys.clear());
  addEventListener('resize', resize);
  renderer.domElement.addEventListener('wheel', event => {
    event.preventDefault();
    wheel = clamp(wheel + event.deltaY * .0016, -.9, .9);
  }, {passive: false});
  renderer.domElement.addEventListener('pointermove', event => {
    if (event.pointerType === 'touch') return;
    lookXs = -(event.clientX / innerWidth - .5) * 1.1;
    lookYs = -(event.clientY / innerHeight - .5) * .7;
  });

  resize();
  step(performance.now());

  return {
    scene, camera, renderer, curve,
    get progress() { return progress; },
    addStop(value, name) { labels.push({value, name}); },
    labels,
  };
}
