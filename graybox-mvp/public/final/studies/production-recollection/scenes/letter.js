import * as THREE from '../../../../exhibition/vendor/three.module.js';
import { buildLetterScene } from '../letter-scene.js';
import { rows, columns, stepSeconds, waterLevel } from '../letter-physics.js';

// Scene script: inside the wet letter. The path is computed from the built
// paper, so the camera always walks the actual fold instead of a proxy curve.

const smooth = t => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
const clock = { time: 2.2, debt: 0 };

function build(stage) {
  const {scene} = stage;
  const built = buildLetterScene({entry: true});
  scene.background = built.scene.background;
  scene.fog = built.scene.fog;

  // Move the paper scene into the stage scene: one scene, one renderer.
  for (const child of [...built.scene.children]) scene.add(child);

  const wetMesh = built.meshes.get(built.wetPaper);
  if (wetMesh) {
    wetMesh.material.emissive = new THREE.Color('#8a6437');
    wetMesh.material.emissiveIntensity = 0;
  }
  const hemi = scene.children.find(child => child.isHemisphereLight) || null;

  // Fold line and outer lip drawn from the same nodes as the mesh.
  const creaseGeometry = new THREE.BufferGeometry();
  const creasePositions = new Float32Array((rows + 1) * 3);
  creaseGeometry.setAttribute('position', new THREE.BufferAttribute(creasePositions, 3).setUsage(THREE.DynamicDrawUsage));
  const crease = new THREE.Line(creaseGeometry, new THREE.LineBasicMaterial({color: '#5d4130', transparent: true, opacity: .55}));
  crease.frustumCulled = false;
  scene.add(crease);

  const lipGeometry = new THREE.BufferGeometry();
  const lipPositions = new Float32Array((rows + 1) * 3);
  lipGeometry.setAttribute('position', new THREE.BufferAttribute(lipPositions, 3).setUsage(THREE.DynamicDrawUsage));
  const lip = new THREE.Line(lipGeometry, new THREE.LineBasicMaterial({color: '#f0c583', transparent: true, opacity: .8}));
  lip.frustumCulled = false;
  scene.add(lip);

  const gateway = new THREE.PointLight('#ffd7a2', 0, 1.8, 2);
  scene.add(gateway);

  const surface = (u, v) => new THREE.Vector3(...built.surface(u, v));

  function updateLines() {
    const creasePos = creaseGeometry.attributes.position;
    for (let j = 0; j <= rows; j++) {
      const v = j / rows;
      const u = Math.max(0, Math.min(1, .5 + (.42 * v - .27)));
      const point = surface(u, v);
      creasePos.setXYZ(j, point.x, point.y + .0015, point.z);
    }
    creasePos.needsUpdate = true;
    creaseGeometry.setDrawRange(0, rows + 1);
    creaseGeometry.computeBoundingSphere();

    const lipPos = lipGeometry.attributes.position;
    for (let j = 0; j <= rows; j++) {
      const point = surface(1, j / rows);
      lipPos.setXYZ(j, point.x, point.y + .002, point.z);
    }
    lipPos.needsUpdate = true;
    lipGeometry.setDrawRange(0, rows + 1);
    lipGeometry.computeBoundingSphere();
  }
  updateLines();

  const outward = () => {
    const a = surface(.9, .5), b = surface(1, .5);
    const d = b.sub(a).setY(0);
    return d.lengthSq() < 1e-10 ? new THREE.Vector3(1, 0, 0) : d.normalize();
  };

  function update(t, dt, progress) {
    const frozen = progress > .52;
    if (!frozen) {
      clock.debt += dt || 0;
      while (clock.debt >= stepSeconds) {
        clock.time += stepSeconds;
        built.step(clock.time);
        clock.debt -= stepSeconds;
      }
      built.sync();
    }
    updateLines();

    const inside = smooth((progress - .5) / .3);
    if (hemi) hemi.intensity = 1.72 - .62 * inside;
    if (wetMesh) wetMesh.material.emissiveIntensity = .38 * inside;
    const edge = surface(1, .5);
    gateway.position.copy(edge).addScaledVector(outward(), .1).add(new THREE.Vector3(0, .08, 0));
    gateway.intensity = .9 + 2.6 * inside;
    if (scene.fog) {
      scene.fog.near = 7 - 4.6 * inside;
      scene.fog.far = 21 - 12 * inside;
    }
  }

  function path() {
    const a0 = new THREE.Vector3(1.55, .94, 2.38);
    const edge = surface(1, .5);
    const out = outward();
    const a1 = edge.clone().addScaledVector(out, .55).add(new THREE.Vector3(0, .30, 0));
    const a2 = edge.clone().addScaledVector(out, .13).add(new THREE.Vector3(0, .05, 0));
    const a3 = surface(.95, .5); a3.y = Math.max(a3.y - .15, waterLevel + .12);
    const a4 = surface(.88, .5); a4.y = Math.max(a4.y - .17, waterLevel + .09);
    return [a0, a1, a2, a3, a4].map(p => p.toArray());
  }

  function lookAt(p, ahead, target) {
    const stamp = surface(.84, .09);
    const rim = surface(1, .62);
    const alongFold = surface(1.005, .97);
    const opening = surface(1.07, .38);
    target.copy(ahead);
    if (p < .10) target.lerp(stamp, 1 - smooth(p / .10) * .9);
    else if (p < .44) target.lerp(rim.clone().add(new THREE.Vector3(0, -.02, 0)), .35 + .55 * smooth((p - .10) / .3));
    else {
      target.lerp(alongFold.clone().add(new THREE.Vector3(0, .01, 0)), smooth((p - .44) / .18) * .9);
      target.lerp(opening.clone().add(new THREE.Vector3(0, .12, 0)), smooth((p - .62) / .3) * .95);
    }
    target.y += .004;
    return target;
  }

  return {update, path, lookAt, built, surface};
}

export default {
  id: 'letterSlice',
  stops: [
    {at: 0, name: '外部'},
    {at: .3, name: '折边'},
    {at: .8, name: '纸内'},
  ],
  fog: {color: '#a7b9b6', near: 7, far: 21},
  background: '#a7b9b6',
  fov: 52,
  near: .006,
  far: 40,
  speed: .085,
  build,
};
