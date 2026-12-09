import * as THREE from '../../../../exhibition/vendor/three.module.js';

// One reversible axis: progress 0..1 on a path, W/S or wheel, stop anywhere.
// Every scene uses the same input semantics; nothing here knows about a scene.

const clamp = (v, lo, hi) => Math.max(lo, Math.min(hi, v));

export function createRig({camera, path, lookAt, speed = .08, smoothing = 6}) {
  const points = path.map(p => new THREE.Vector3(...p));
  const curve = new THREE.CatmullRomCurve3(points);
  curve.tension = .35;

  let progress = 0;
  let wheel = 0;
  let lookXs = 0, lookYs = 0;
  const keys = new Set();
  const desired = new THREE.Vector3();
  const target = new THREE.Vector3();
  const ahead = new THREE.Vector3();

  function step(dt) {
    const input = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
    progress = clamp(progress + input * dt * speed + wheel * dt, 0, 1);
    wheel *= Math.exp(-dt * 9);
    lookXs *= Math.exp(-dt * 3);
    lookYs *= Math.exp(-dt * 3);

    desired.copy(curve.getPoint(progress));
    if (!camera.position.lengthSq()) camera.position.copy(desired);
    else camera.position.lerp(desired, 1 - Math.exp(-dt * smoothing));

    curve.getPoint(clamp(progress + .1, 0, 1), ahead);
    const returned = lookAt(progress, ahead, target);
    if (returned && returned.isVector3) target.copy(returned);
    target.x += lookXs * .12;
    target.y += lookYs * .08;
    camera.lookAt(target);
  }

  function onKey(event, down) {
    const key = event.key.toLowerCase();
    if (['w', 's', 'arrowup', 'arrowdown'].includes(key)) {
      event.preventDefault();
      if (down) keys.add(key); else keys.delete(key);
    }
    if (down && key === 'r') progress = 0;
  }
  const keydown = e => onKey(e, true);
  const keyup = e => onKey(e, false);
  const blur = () => keys.clear();
  const wheelHandler = e => {
    e.preventDefault();
    wheel = clamp(wheel + e.deltaY * .0016, -.9, .9);
  };
  const pointer = e => {
    if (e.pointerType === 'touch') return;
    lookXs = -(e.clientX / innerWidth - .5) * 1.1;
    lookYs = -(e.clientY / innerHeight - .5) * .7;
  };

  addEventListener('keydown', keydown);
  addEventListener('keyup', keyup);
  addEventListener('blur', blur);

  function bind(canvas) {
    canvas.addEventListener('wheel', wheelHandler, {passive: false});
    canvas.addEventListener('pointermove', pointer);
  }

  function dispose() {
    removeEventListener('keydown', keydown);
    removeEventListener('keyup', keyup);
    removeEventListener('blur', blur);
  }

  return {
    bind, dispose, step, curve,
    get progress() { return progress; },
    set progress(value) { progress = clamp(value, 0, 1); },
    position: p => points[Math.floor(clamp(p, 0, 1) * (points.length - 1))],
  };
}
