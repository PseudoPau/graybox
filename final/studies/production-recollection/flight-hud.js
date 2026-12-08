import './passage.js';

const focus = document.querySelector('.viewfinder');
const magnification = document.querySelector('.magnification');
const multiplier = document.querySelector('#multiplier');
const power = document.querySelector('#power');
const rail = document.querySelector('.scale-track');
const hint = document.querySelector('.key-hint');
const motion = document.querySelector('#motion');
const debug = document.querySelector('.flight-debug');
debug.hidden = new URLSearchParams(location.search).get('debug') !== '1';
let sampleStart = performance.now();
let sampleFrames = 0;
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

function updateFocus(now) {
  if (!debug.hidden) {
    sampleFrames++;
    if (now - sampleStart >= 750) {
      debug.textContent = `${Math.round(sampleFrames * 1000 / (now - sampleStart))} FPS`;
      sampleFrames = 0;
      sampleStart = now;
    }
  }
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
  frame = requestAnimationFrame(updateFocus);
}

motion.addEventListener('click', () => {
  motion.setAttribute('aria-pressed', String(motion.textContent === '继续运动'));
});
window.addEventListener('pagehide', () => cancelAnimationFrame(frame), { once: true });
updateMagnification(previousPosition);
frame = requestAnimationFrame(updateFocus);
