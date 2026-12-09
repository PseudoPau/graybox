import * as THREE from '../../../exhibition/vendor/three.module.js';

// Enterable subspaces inside the continuous world. Each is a small place the
// flight passes: walk in with W, the camera leaves the world axis and follows
// the subspace's own path, then S or Esc puts you back where you were.

export function attachSubspaces({camera, installations}) {
  const list = [
    {
      id: 'letter',
      name: '湿信',
      anchor: [1.5, -.15, 6.0],
      radius: 4.6,
      speed: .55,
      path: [[2.9, .75, 8.4], [2.4, .45, 7.4], [2.0, .22, 6.7], [1.75, .12, 6.25]],
      look: p => {
        if (p < .35) return [1.6, .12, 6.0];
        if (p < .75) return [1.5, .14, 6.0];
        return [1.35, .12, 5.85];
      },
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
    prompt.textContent = `${s.name} · W/S 前进后退 · S 到起点再按一次退出`;
  }

  function exit() {
    active = null;
    progress = 0;
  }

  function update(dt) {
    if (active) {
      const input = (keys.has('w') || keys.has('arrowup') ? 1 : 0) - (keys.has('s') || keys.has('arrowdown') ? 1 : 0);
      progress = Math.max(0, Math.min(1, progress + input * dt * active.speed + wheel * dt));
      wheel *= Math.exp(-dt * 9);
      if (progress <= .001 && input < 0) { exit(); return; }
      const curve = curves[list.indexOf(active)];
      curve.getPoint(progress, position);
      const look = active.look(progress);
      target.set(...look);
    } else {
      const near = nearest();
      if (near) {
        prompt.textContent = `按 E 进入 ${near.name}`;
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
    if (key === 'e') {
      if (active) exit();
      else {
        const near = nearest();
        if (near) enter(near);
      }
    }
    if (key === 's' && active && progress < .02) exit();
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
