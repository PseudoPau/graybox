import { createStage } from './stage.js';
import { createRig } from './rig.js';

// One entry point for every scene: the scene module supplies the path, the
// stops and its own geometry; this module owns the renderer, the input rig,
// the HUD and the frame loop.

export function boot(scene, host) {
  const stage = createStage(host, scene);
  const built = scene.build(stage) || {};
  const pathValue = typeof built.path === 'function' ? built.path() : built.path;
  const path = pathValue || (typeof scene.path === 'function' ? scene.path(built) : scene.path);
  const rig = createRig({
    camera: stage.camera,
    path,
    lookAt: built.lookAt || scene.lookAt,
    speed: scene.speed || .08,
  });
  rig.bind(stage.renderer.domElement);

  const modeLabel = document.querySelector('#mode');
  const bar = document.querySelector('#progress');
  const readout = document.querySelector('#position');

  let last = 0;
  let time = 0;

  function frame(now) {
    const dt = last ? Math.min((now - last) / 1000, .05) : 0;
    last = now;
    time += dt;
    rig.step(dt);
    built.update?.(time, dt, rig.progress);

    const p = rig.progress;
    const stop = [...(scene.stops || [])].reverse().find(s => p >= s.at);
    if (modeLabel) modeLabel.textContent = stop ? stop.name : '外部';
    if (bar) bar.style.width = `${(p * 100).toFixed(1)}%`;
    if (readout) readout.textContent = p.toFixed(2);

    stage.renderer.render(stage.scene, stage.camera);
    requestAnimationFrame(frame);
  }
  requestAnimationFrame(frame);

  window[scene.id] = {
    get progress() { return rig.progress; },
    set progress(value) { rig.progress = value; },
    get camera() { return stage.camera.position.toArray(); },
    stage, rig,
  };
  return {stage, rig};
}
