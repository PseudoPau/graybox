import * as THREE from '../../../exhibition/vendor/three.module.js';

// Enterable subspaces inside the continuous world. Each is a small place the
// flight passes: walk in with W, the camera leaves the world axis and follows
// the subspace's own path, then S or Esc puts you back where you were.

export function attachSubspaces({camera, installations, onExit}) {
  const list = [
    {
      id: 'letter',
      name: '湿信',
      anchor: [0, 0, 4.6],
      radius: 1.25,
      portal: 6.4,
      exit: 3.2,
      enterExponent: .36,
      exitExponent: .62,
      speed: .5,
      path: [[0, .45, 6.4], [0, .3, 5.6], [0, .16, 4.6], [0, .12, 3.9], [0, .1, 3.2]],
      look: p => [0, .18 + (p < .5 ? .06 : -.02), 4.6 - (p - .5) * 1.2],
    },
    {
      id: 'grey',
      name: '墙缝',
      anchor: [1.3, -.35, -5.6],
      radius: 5.5,
      speed: .5,
      path: [[1.3, .2, -2.4], [1.3, .05, -4.4], [1.3, .0, -5.8], [1.3, .1, -7.6]],
      look: p => (p < .55 ? [1.3, .4, -6.2] : [1.3, .3, -8.6]),
    },
    {
      id: 'hill',
      name: '山丘',
      anchor: [12, 2, 220],
      radius: 26,
      speed: .35,
      path: [[20, 9, 246], [17, 6.4, 236], [14.2, 4.8, 228], [12.7, 4.2, 220.5]],
      look: p => (p < .5 ? [13, 4.5, 222] : [11.5, 4.2, 219]),
    },
  ];

  let active = null;
  let progress = 0;
  let wheel = 0;
  const keys = new Set();
  const position = new THREE.Vector3();
  const target = new THREE.Vector3();
  const curves = list.map(s => new THREE.CatmullRomCurve3(s.path.map(p => new THREE.Vector3(...p))));

  const prompt = document.createElement('div');
  prompt.className = 'subspace-prompt';
  prompt.style.cssText = 'position:fixed;left:50%;bottom:96px;transform:translateX(-50%);padding:8px 14px;'
    + 'background:#0f1517cc;color:#ece7d8;font:11px/1.4 ui-monospace,monospace;letter-spacing:.08em;'
    + 'border:1px solid #ece7d836;pointer-events:none;opacity:0;transition:opacity .2s;z-index:20';
  document.body.append(prompt);

  function nearest() {
    let best = null, bestDistance = Infinity;
    for (const s of list) {
      const d = camera.position.distanceTo(new THREE.Vector3(...s.anchor));
      if (d < s.radius && d < bestDistance) { best = s; bestDistance = d; }
    }
    return best;
  }

  function enter(s) {
    active = s;
    progress = 0;
    prompt.textContent = `${s.name} · W 穿过 · S 退回`;
  }

  function exit() {
    active = null;
    progress = 0;
  }

  let wasBeforePortal = null;
  function maybeEnter() {
    if (active) return;
    for (const s of list) {
      const z = camera.position.z;
      if (Math.abs(camera.position.x) < s.radius && Math.abs(camera.position.y) < s.radius) {
        if (z <= s.portal && z >= s.exit) { enter(s); progress = Math.max(0, Math.min(1, (s.portal - z) / (s.portal - s.exit))); return; }
      }
    }
  }

  function update(dt) {
    if (!active) maybeEnter();
    if (active) {
      const input = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
      progress = Math.max(0, Math.min(1, progress + input * dt * active.speed + wheel * dt));
      wheel *= Math.exp(-dt * 9);
      if (progress <= .001 && input < 0) { const s = active; exit(); if (onExit) onExit(s, 'out'); return; }
      if (progress >= .999) { const s = active; exit(); if (onExit) onExit(s, 'in'); return; }
      const curve = curves[list.indexOf(active)];
      curve.getPoint(progress, position);
      const look = active.look(progress);
      target.set(...look);
    } else {
      const near = nearest();
      if (near) {
        prompt.textContent = `前方 ${near.name}`;
        prompt.style.opacity = near && camera.position.distanceTo(new THREE.Vector3(...near.anchor)) < near.radius ? '1' : '0';
      } else {
        prompt.style.opacity = '0';
      }
    }
  }

  function apply(camera3) {
    if (!active) return;
    camera3.position.copy(position);
    camera3.lookAt(target);
  }

  function onKey(event, down) {
    const key = event.key.toLowerCase();
    if (['w', 's', 'arrowup', 'arrowdown'].includes(key)) {
      if (down) keys.add(key); else keys.delete(key);
    }
    if (!down) return;
    if (key === 'escape') exit();

  }
  addEventListener('keydown', e => onKey(e, true));
  addEventListener('keyup', e => onKey(e, false));
  addEventListener('blur', () => { keys.clear(); exit(); });

  return {
    list,
    update,
    apply,
    get active() { return active ? active.id : null; },
    get progress() { return progress; },
    enter: id => { const s = list.find(x => x.id === id); if (s) enter(s); },
    exit,
  };
}
