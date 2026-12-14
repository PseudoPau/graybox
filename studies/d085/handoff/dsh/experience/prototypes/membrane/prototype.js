import * as THREE from 'three';
import { createMembrane, stageParams, MEMBRANE_STAGES } from '../../../../../integration/membrane.js';

const renderer = new THREE.WebGLRenderer({ antialias: true });
renderer.setSize(window.innerWidth, window.innerHeight);
renderer.setPixelRatio(Math.min(devicePixelRatio, 1.5));
renderer.toneMapping = THREE.ACESFilmicToneMapping;
renderer.toneMappingExposure = 1.08;
document.getElementById('stage').appendChild(renderer.domElement);

const scene = new THREE.Scene();
scene.background = new THREE.Color(0x1a2022);
scene.fog = new THREE.FogExp2(0x1a2022, .035);
const camera = new THREE.PerspectiveCamera(38, window.innerWidth / window.innerHeight, .05, 80);
camera.position.set(0, 2.8, 11.6);
camera.lookAt(0, 0, 0);

scene.add(new THREE.HemisphereLight(0xfff4e2, 0x233238, 2.1));
const key = new THREE.DirectionalLight(0xffe1b8, 3.2); key.position.set(-4, 7, 5); scene.add(key);
const rim = new THREE.DirectionalLight(0x91c8c1, 2.0); rim.position.set(5, 2, -4); scene.add(rim);
const floor = new THREE.Mesh(new THREE.CircleGeometry(7.5, 64), new THREE.MeshStandardMaterial({ color: 0x263033, roughness: .95 }));
floor.rotation.x = -Math.PI / 2; floor.position.y = -2.35; scene.add(floor);

let membrane = createMembrane(THREE, stageParams(.78), { fibers: 12 });
membrane.group.scale.setScalar(1.12);
scene.add(membrane.group);

let value = .78;
function apply(t) {
  value = Math.max(0, Math.min(1, t));
  const p = stageParams(value);
  membrane.rebuild(p);
  document.getElementById('slider').value = String(value);
  document.getElementById('readout').textContent = `${p.name}  ·  wrap ${(p.wrap / Math.PI).toFixed(2)}π  ·  fold ${p.fold.toFixed(2)}  ·  flare ${p.flare.toFixed(2)}`;
  document.getElementById('ticks').innerHTML = MEMBRANE_STAGES.map((s, i) => `<span data-t="${i / (MEMBRANE_STAGES.length - 1)}">${s.name}</span>`).join('');
}
document.getElementById('slider').addEventListener('input', e => apply(Number(e.target.value)));
document.getElementById('ticks').addEventListener('click', e => { const t = e.target?.dataset?.t; if (t !== undefined) apply(Number(t)); });
window.addEventListener('resize', () => { camera.aspect = window.innerWidth / window.innerHeight; camera.updateProjectionMatrix(); renderer.setSize(window.innerWidth, window.innerHeight); });
window.__proto = { setT: apply, getT: () => value, stages: MEMBRANE_STAGES };
const q = new URLSearchParams(location.search).get('t');
apply(q === null ? .78 : Number(q));
renderer.render(scene, camera);
function loop() { requestAnimationFrame(loop); membrane.group.rotation.y = Math.sin(performance.now() * .00018) * .12; renderer.render(scene, camera); }
loop();
