import * as THREE from '../../../exhibition/vendor/three.module.js';
import { buildLetterScene } from './letter-scene.js';
import { stepSeconds } from './letter-physics.js';

const study = document.querySelector('.letter-study');
const stage = study.querySelector('.letter-stage');
const controls = study.querySelector('.letter-controls');
const status = study.querySelector('[role="status"]');
const reducedMotion = matchMedia('(prefers-reduced-motion: reduce)');

function showStudy(renderer) {
  const built = buildLetterScene();
  const scene = built.scene;
  const camera = new THREE.PerspectiveCamera(44, 1, 0.04, 30);
  renderer.setPixelRatio(Math.min(devicePixelRatio, 1.65));
  renderer.shadowMap.enabled = true;
  renderer.shadowMap.type = THREE.PCFSoftShadowMap;
  renderer.outputColorSpace = THREE.SRGBColorSpace;
  renderer.domElement.setAttribute('aria-label', '深处的信件三维模型');
  renderer.domElement.setAttribute('role', 'img');
  stage.replaceChildren(renderer.domElement);

  const viewpoints = {
    overview: { desktop: [0.47, 2.48, 6.15], narrow: [0.49, 2.44, 6.85], target: [0.02, 1.02, -0.92] },
    wet: { desktop: [1.55, 0.94, 2.38], narrow: [1.68, 1.02, 2.64], target: [0.39, 0.06, 1.05] },
    stack: { desktop: [-0.17, 1.17, 2.10], narrow: [-0.06, 1.27, 2.19], target: [-1.83, 0.28, 0.77] },
  };
  let view = 'overview', inView = false, frame = 0, last = 0, debt = 0, time = 1.5;
  const pause = controls.querySelector('[data-pause]');
  let paused = reducedMotion.matches;

  function render() {
    renderer.render(scene, camera);
  }

  function resize() {
    const width = stage.clientWidth, height = stage.clientHeight;
    if (!width || !height) return;
    camera.aspect = width / height;
    camera.position.set(...viewpoints[view][width < 600 ? 'narrow' : 'desktop']);
    camera.lookAt(...viewpoints[view].target);
    camera.updateProjectionMatrix();
    renderer.setSize(width, height, false);
    render();
  }

  function animate(now) {
    debt += last ? Math.min((now - last) / 1000, 0.035) : 0;
    last = now;
    while (debt >= stepSeconds) {
      time += stepSeconds;
      built.step(time);
      debt -= stepSeconds;
    }
    built.sync();
    built.ripples.forEach((ripple, i) => {
      ripple.position.z = 0.023 * Math.sin(time * 1.2 + i);
    });
    render();
    frame = requestAnimationFrame(animate);
  }

  function updatePlayback() {
    pause.setAttribute('aria-pressed', String(paused));
    pause.textContent = paused ? '继续动态' : '暂停动态';
    if (inView && !paused && !document.hidden) {
      if (!frame) frame = requestAnimationFrame(animate);
    } else {
      cancelAnimationFrame(frame);
      frame = last = debt = 0;
    }
  }

  controls.addEventListener('click', (event) => {
    const button = event.target.closest('button');
    if (!button) return;
    if (button === pause) {
      paused = !paused;
      updatePlayback();
      return;
    }
    view = button.dataset.view;
    for (const choice of controls.querySelectorAll('[data-view]')) {
      choice.setAttribute('aria-pressed', String(choice === button));
    }
    resize();
  });
  new ResizeObserver(resize).observe(stage);
  new IntersectionObserver(([entry]) => {
    inView = entry.isIntersecting;
    updatePlayback();
  }).observe(stage);
  document.addEventListener('visibilitychange', updatePlayback);
  reducedMotion.addEventListener('change', (event) => {
    paused = event.matches;
    updatePlayback();
  });
  controls.hidden = false;
  status.hidden = true;
  resize();
}

try {
  showStudy(new THREE.WebGLRenderer({ antialias: true, powerPreference: 'low-power' }));
} catch (error) {
  stage.hidden = true;
  status.textContent = '当前浏览器无法打开三维试样。下方可展开原构图分镜。';
  console.error(error);
}
