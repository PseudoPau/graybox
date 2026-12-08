import './passage.js';

const focus = document.querySelector('.viewfinder');
const magnification = document.querySelector('.magnification');
const multiplier = document.querySelector('#multiplier');
const power = document.querySelector('#power');
const rail = document.querySelector('.scale-track');
const hint = document.querySelector('.key-hint');
const motion = document.querySelector('#motion');

const telemetry = document.querySelector('#telemetry');
const fields = {
  fps: document.querySelector('#t-fps'),
  ms: document.querySelector('#t-ms'),
  p95: document.querySelector('#t-p95'),
  calls: document.querySelector('#t-calls'),
  tris: document.querySelector('#t-tris'),
  scale: document.querySelector('#t-scale'),
  position: document.querySelector('#t-position'),
  mode: document.querySelector('#t-mode'),
};
const graph = document.querySelector('#t-graph');
const graphContext = graph.getContext('2d');
const samples = [];
const telemetryStore = 'graybox.telemetry';
const debugParam = new URLSearchParams(location.search).get('debug');
let telemetryVisible = debugParam === '1' || (debugParam !== '0' && localStorage.getItem(telemetryStore) !== 'off');
telemetry.hidden = !telemetryVisible;

function setTelemetry(visible) {
  telemetryVisible = visible;
  telemetry.hidden = !visible;
  try {
    localStorage.setItem(telemetryStore, visible ? 'on' : 'off');
  } catch {}
}

function drawGraph() {
  const dpr = Math.min(2, devicePixelRatio || 1);
  const width = graph.clientWidth;
  const height = graph.clientHeight;
  if (!width || !height) return;
  if (graph.width !== Math.round(width * dpr) || graph.height !== Math.round(height * dpr)) {
    graph.width = Math.round(width * dpr);
    graph.height = Math.round(height * dpr);
  }
  graphContext.setTransform(dpr, 0, 0, dpr, 0, 0);
  graphContext.clearRect(0, 0, width, height);
  const budget = 1000 / 60;
  const scale = height / (budget * 2.6);
  graphContext.strokeStyle = '#f4f0dd24';
  graphContext.lineWidth = 1;
  graphContext.beginPath();
  graphContext.moveTo(0, height - budget * scale + .5);
  graphContext.lineTo(width, height - budget * scale + .5);
  graphContext.stroke();
  const step = width / 64;
  samples.forEach((ms, index) => {
    const value = Math.min(height, Math.max(1, ms * scale));
    graphContext.fillStyle = ms > budget * 1.9 ? '#e0795f' : ms > budget * 1.12 ? '#f5d180' : '#d8d2bd8c';
    graphContext.fillRect(index * step, height - value, Math.max(1, step - .5), value);
  });
}

let lastTelemetry = -Infinity;
let previousPosition = world.position;
let lastMovement = -Infinity;
let frame;

function updateMagnification(position) {
  const exponent = position * 1.5;
  const useExponent = exponent < -2 || exponent >= 3;
  const value = useExponent ? '10' : (10 ** exponent).toFixed(2);
  const superscript = exponent.toFixed(2).replace('-', '−');
  multiplier.textContent = value;
  power.hidden = !useExponent;
  power.textContent = useExponent ? superscript : '';
  const spokenValue = useExponent ? `10 的 ${exponent.toFixed(2)} 次方` : value;
  magnification.setAttribute('aria-label', `相对倍率 ${spokenValue} 倍`);
  rail.style.setProperty('--position', `${50 + position * (50 / 6)}%`);
}

function updateTelemetry(now) {
  if (!telemetryVisible || now - lastTelemetry < 130) return;
  lastTelemetry = now;
  const stats = world.stats?.();
  if (!stats) return;
  fields.fps.textContent = stats.fps ? stats.fps.toFixed(1) : '--';
  fields.ms.textContent = stats.ms ? stats.ms.toFixed(1) : '--';
  fields.p95.textContent = stats.p95 ? stats.p95.toFixed(1) : '--';
  fields.calls.textContent = stats.calls;
  fields.tris.textContent = stats.triangles >= 1000 ? `${Math.round(stats.triangles / 1000)}k` : String(stats.triangles);
  fields.scale.textContent = `${stats.scale.toFixed(2)}×`;
  fields.position.textContent = `e ${stats.position.toFixed(2)}`;
  fields.mode.textContent = stats.boost
    ? '加速'
    : motion.textContent === '继续运动'
      ? '运动暂停'
      : '巡航';
  telemetry.dataset.state = stats.fps && stats.fps < 50 ? 'low' : 'ok';
  samples.push(stats.ms);
  if (samples.length > 64) samples.shift();
  drawGraph();
}

function updateFocus(now) {
  const position = world.position;
  if (position !== previousPosition) {
    lastMovement = now;
    previousPosition = position;
    hint.hidden = true;
    updateMagnification(position);
  }
  const age = now - lastMovement;
  const state = age < 100 ? 'moving' : age < 460 ? 'settled' : 'rest';
  if (state !== focus.dataset.state) focus.dataset.state = state;
  const boost = String(world.boosting);
  if (boost !== focus.dataset.boost) focus.dataset.boost = boost;
  updateTelemetry(now);
  frame = requestAnimationFrame(updateFocus);
}

motion.addEventListener('click', () => {
  motion.setAttribute('aria-pressed', String(motion.textContent === '继续运动'));
});
window.addEventListener('keydown', event => {
  if (event.target.matches?.('input,textarea,[contenteditable="true"]')) return;
  if (event.key.toLowerCase() === 'p') setTelemetry(!telemetryVisible);
});
window.addEventListener('pagehide', () => cancelAnimationFrame(frame), { once: true });
updateMagnification(previousPosition);
updateTelemetry(performance.now());
frame = requestAnimationFrame(updateFocus);
