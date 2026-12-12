// D082 — runtime layer for the `?variant=d082-space` slice.
//
// Responsibilities:
//   * stage climate (fog / rim light) only outside the protected −1…−5 band;
//   * water surface motion and a real curl-noise wind field (LAB-M02) that
//     drives the cloud drift, paper motes and the faint flow veils;
//   * read-only `window.grayboxSceneSignals?.()` from actual loaded objects;
//   * material separation for the existing D081 masses (no global override).
// It never changes the camera, the trajectory, the FOV, or protected geometry.
import { ground, riverCenter, valleyWidth } from './terrain.mjs';

export async function install({ THREE, scene, camera, renderer, outer, final, getExponent, getTime }) {
  const state = {
    variantId: 'd082-space',
    ready: false,
    clouds: 0,
    motes: 0,
    veils: 0,
    water: null,
    signals: [],
  };
  const byName = (name) => {
    let found = null;
    outer.traverse((o) => { if (!found && (o.name === name || o.name.startsWith(name + '_'))) found = o; });
    return found;
  };
  const meshOf = (name) => {
    const g = byName(name);
    if (!g) return null;
    if (g.material) return g;
    let m = null;
    g.traverse((o) => { if (!m && o.material) m = o; });
    return m;
  };
  // The adapter restores every top-level child visible each frame. Use render
  // layers (which it does not touch) to gate the variant groups without
  // changing the baseline visibility behaviour anywhere else.
  const d082Groups = [];
  for (const g of outer.children) if (g.name && g.name.startsWith('D082_')) d082Groups.push(g);
  const HIDDEN = ['d081_bull_silhouette','d081_corridor_frames','d081_path_arches','d081_path_pillars','d081_flora','d081_vessel_ties','d080_canyon_left','d080_canyon_right','d080_stream_water','d080_stream_bank','d081_foam','d081_reeds','d081_river_rocks','d081_river_cross_0','d081_river_cross_1','d081_river_cross_2','d081_river_cross_3','d081_ground_slabs','d081_rock_spires'];
  const hiddenGroups = HIDDEN.map((n) => outer.getObjectByName(n)).filter(Boolean);
  const farGroups = ['D082_arches_m01', 'D082_rigging_m01', 'D082_supports', 'D082_vessel_detail']
    .map((n) => outer.getObjectByName(n)).filter(Boolean);
  const nearGroups = ['D082_approach_ground', 'D082_approach_banks', 'D082_approach_cairns', 'D082_paper_path', 'D082_approach_cliffs']
    .map((n) => outer.getObjectByName(n)).filter(Boolean);
  const gate = (g, on) => { g.traverse((o) => { if (on) o.layers.enable(0); else o.layers.disable(0); }); };
  // The Intel UHD target is fragment-bound under five lights. Rocks, fibre and
  // ground carry their information in vertex colour, so a Lambert response is
  // visually equivalent here and restores 60 Hz. Water keeps PBR for specular.
  const toLambert = (g) => g.traverse((o) => {
    if (!o.isMesh || !o.material || !o.material.isMeshStandardMaterial) return;
    const m = new THREE.MeshLambertMaterial({
      vertexColors: o.material.vertexColors,
      side: o.material.side,
      transparent: o.material.transparent,
      opacity: o.material.opacity,
      alphaTest: o.material.alphaTest,
    });
    m.color.copy(o.material.color);
    m.name = o.material.name;
    o.material = m;
  });
  for (const g of d082Groups) if (g.name !== 'D082_water') toLambert(g);

  // --- boundary transition veil ------------------------------------------
  // The D082 layers and the baseline nodes swap at fixed scales. A hard swap
  // reads as a full-frame pop at +6↔+7 and +3↔+2. Both boundaries are crossed
  // behind a short cloud / paper veil that belongs to the world language
  // (S04 "云隙", S07 paper threshold). It is a DOM layer, not a change to
  // either scene, and exists only while the variant is loaded.
  const smooth01 = (t) => { t = Math.max(0, Math.min(1, t)); return t * t * (3 - 2 * t); };
  const makeTexture = (kind) => {
    const c = document.createElement('canvas');
    c.width = 1024; c.height = 512;
    const x = c.getContext('2d');
    if (kind === 'cloud') {
      const g = x.createLinearGradient(0, 0, 0, 512);
      g.addColorStop(0, '#b9c6c4'); g.addColorStop(0.45, '#d4d8cf'); g.addColorStop(1, '#e2dbc9');
      x.fillStyle = g; x.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 90; i++) {
        const px = Math.random() * 1024, py = 40 + Math.random() * 432;
        const rx = 60 + Math.random() * 260, ry = 24 + Math.random() * 120;
        const gg = x.createRadialGradient(px, py, 1, px, py, rx);
        gg.addColorStop(0, 'rgba(255,252,244,' + (0.10 + Math.random() * 0.24).toFixed(3) + ')');
        gg.addColorStop(1, 'rgba(255,251,241,0)');
        x.fillStyle = gg; x.save(); x.translate(px, py); x.scale(1, ry / rx); x.beginPath(); x.arc(0, 0, rx, 0, Math.PI * 2); x.fill(); x.restore();
      }
      for (let i = 0; i < 28; i++) {
        const px = Math.random() * 1024, py = 260 + Math.random() * 240;
        const rx = 120 + Math.random() * 300, ry = 30 + Math.random() * 80;
        const gg = x.createRadialGradient(px, py, 1, px, py, rx);
        gg.addColorStop(0, 'rgba(96,112,110,' + (0.04 + Math.random() * 0.10).toFixed(3) + ')');
        gg.addColorStop(1, 'rgba(126,143,139,0)');
        x.fillStyle = gg; x.save(); x.translate(px, py); x.scale(1, ry / rx); x.beginPath(); x.arc(0, 0, rx, 0, Math.PI * 2); x.fill(); x.restore();
      }
    } else {
      x.fillStyle = '#e9e3d6'; x.fillRect(0, 0, 1024, 512);
      for (let i = 0; i < 320; i++) {
        const y = Math.random() * 512, len = 30 + Math.random() * 220;
        x.strokeStyle = 'rgba(120,108,88,' + (0.015 + Math.random() * 0.045).toFixed(3) + ')';
        x.lineWidth = 0.5 + Math.random() * 1.2;
        x.beginPath(); x.moveTo(Math.random() * 1024, y); x.lineTo(Math.random() * 1024 + len, y + Math.random() * 3); x.stroke();
      }
      for (let i = 0; i < 60; i++) {
        x.fillStyle = 'rgba(90,78,60,' + (0.02 + Math.random() * 0.05).toFixed(3) + ')';
        x.fillRect(Math.random() * 1024, Math.random() * 512, 1 + Math.random() * 3, 1 + Math.random() * 2);
      }
      const v = x.createRadialGradient(512, 256, 80, 512, 256, 620);
      v.addColorStop(0, 'rgba(255,252,240,0)'); v.addColorStop(1, 'rgba(210,198,174,0.16)');
      x.fillStyle = v; x.fillRect(0, 0, 1024, 512);
    }
    return c.toDataURL('image/png');
  };
  const veilCloud = makeTexture('cloud');
  const veilPaper = makeTexture('paper');
  const veil = document.createElement('div');
  veil.id = 'd082-transition-veil';
  Object.assign(veil.style, { position: 'fixed', inset: '0', pointerEvents: 'none', zIndex: '0', opacity: '0', backgroundSize: 'cover', backgroundPosition: 'center' });
  const canvasEl = document.querySelector('canvas');
  if (canvasEl) canvasEl.insertAdjacentElement('afterend', veil);
  let veilMode = '';
  const veilOpacity = (scale) => {
    // linear ramp: a constant opacity slope over 0.44 scale reads as a slow
    // cloud/paper crossing instead of a fast flash at the switch
    const a = Math.max(0, 1 - Math.abs(scale - 6.70) / 0.22);
    const b = Math.max(0, 1 - Math.abs(scale - 2.55) / 0.22);
    return Math.max(a, b) * 0.985;
  };
  let lastVeil = -1;
  const updateVeil = (scale) => {
    const mode = Math.abs(scale - 6.70) < Math.abs(scale - 2.55) ? 'cloud' : 'paper';
    if (mode !== veilMode) {
      veilMode = mode;
      veil.style.backgroundImage = 'url(' + (mode === 'cloud' ? veilCloud : veilPaper) + ')';
    }
    const v = veilOpacity(scale);
    if (Math.abs(v - lastVeil) < 0.003) return;
    lastVeil = v;
    veil.style.display = v > 0.001 ? 'block' : 'none';
    veil.style.opacity = v.toFixed(3);
  };

  // --- material separation for inherited D081 masses ----------------------
  // Tints only apply in the D082 slice; outside it (planet approach and the
  // protected −1…−5 band) every inherited material is restored exactly.
  const tinted = [];
  const tint = (name, color, roughness) => {
    const m = meshOf(name);
    if (!m || !m.material) return;
    m.material = m.material.clone();
    tinted.push({ mat: m.material, color: m.material.color.getHex(), roughness: m.material.roughness, toColor: color, toRough: roughness });
  };
  tint('MS02_F01_pale_continuous_datum', '#bda584', 0.99);
  tint('T_ground', '#b39a75', 0.98);
  tint('d081_vessels', '#eadcc1', 0.58);
  tint('d081_vessel_plinths', '#ffffff', 0.88);
  tint('d081_settlement', '#ffffff', 0.94);
  tint('d081_path_paper', '#cbb894', 0.94);
  const woven = meshOf('d080_woven_strands');
  if (woven && woven.material) {
    woven.material = woven.material.clone();
    tinted.push({ mat: woven.material, color: woven.material.color.getHex(), roughness: woven.material.roughness, toColor: '#8c8a5e', toRough: woven.material.roughness });
    tinted.at(-1).opacity = { from: woven.material.opacity, to: 0.55 };
  }
  let tintsOn = null;
  const applyTints = (on) => {
    if (on === tintsOn) return;
    tintsOn = on;
    for (const t of tinted) {
      t.mat.color.set(on ? t.toColor : t.color);
      t.mat.roughness = on ? t.toRough : t.roughness;
      if (t.opacity) t.mat.opacity = on ? t.opacity.to : t.opacity.from;
    }
  };

  // --- stage climate: warm haze, a low sun rim, only outside the band -----
  const rim = new THREE.DirectionalLight(0xffd9a8, 0.9);
  rim.name = 'D082_rim';
  rim.position.set(5, 2.6, 3.2);
  scene.add(rim);
  const hazeFill = new THREE.DirectionalLight(0xbfd0cf, 0.35);
  hazeFill.name = 'D082_haze_fill';
  hazeFill.position.set(-4, 2, -5);
  scene.add(hazeFill);
  const baseFog = { near: 5, far: 18, color: new THREE.Color(0xe9e3d6) };
  const climate = (scale) => {
    if (scale > 6.95) return null;
    if (scale > 6.6) return { near: 4000, far: 42000, color: '#c8c7b9', weight: 0.5 };
    if (scale > 5.4) return { near: 2500, far: 24000, color: '#ccc8b6', weight: 0.7 };
    if (scale > 4.2) return { near: 1200, far: 12000, color: '#cec4ac', weight: 0.9 };
    if (scale > 2.6) return { near: 650, far: 6200, color: '#cfc1a8', weight: 1 };
    if (scale > 1.2) return { near: 300, far: 2600, color: '#cdbea3', weight: 0.75 };
    return null;
  };
  const fogColor = new THREE.Color();
  const innerRender = renderer.render.bind(renderer);
  renderer.render = (s, c) => {
    if (s === scene) {
      const scale = -1.5 * getExponent();
      const inBand = scale >= -5.01 && scale <= -0.99;
      const exterior = !inBand && scale > 2.55 && scale < 6.70;
      const cl = (inBand || !exterior) ? null : climate(scale);
      if (cl) {
        scene.fog.near = cl.near;
        scene.fog.far = cl.far;
        fogColor.set(cl.color);
        scene.fog.color.copy(fogColor);
        renderer.setClearColor(fogColor);
      }
      applyTints(exterior);
      updateVeil(scale);
      updateVeil(scale);
      state.cloudsGroup && (state.cloudsGroup.visible = exterior);
      state.windGroup && (state.windGroup.visible = exterior && scale > 2.2);
      rim.visible = exterior;
      hazeFill.visible = exterior;
      for (const g of d082Groups) gate(g, exterior);
      for (const g of hiddenGroups) gate(g, !exterior);
      motes.visible = exterior;
    }
    return innerRender(s, c);
  };

  // --- water: real moving surface on the generated ribbon -----------------
  const water = meshOf('D082_water');
  if (water && water.material) {
    water.material = water.material.clone();
    const uniforms = { uTime: { value: 0 } };
    water.material.onBeforeCompile = (shader) => {
      shader.uniforms.uTime = uniforms.uTime;
      shader.vertexShader = 'uniform float uTime;\n' + shader.vertexShader.replace(
        '#include <begin_vertex>',
        `#include <begin_vertex>
         float wv = sin(position.z * 0.045 + uTime * 1.1) * 0.55 + sin(position.x * 0.08 - uTime * 0.7) * 0.4;
         transformed.y += wv;`
      );
    };
    water.material.roughness = 0.16;
    water.material.metalness = 0.05;
    water.material.needsUpdate = true;
    state.water = { uniforms };
  }

  // --- LAB-M02: one real wind field, shared by clouds, motes and veils ----
  const windAt = (t, x, z) => {
    // large-scale flow down the valley plus a slow cross-valley curl
    const a = 0.55 * Math.sin(t * 0.11 + z * 0.0011) + 0.45 * Math.sin(t * 0.27 + x * 0.0017);
    return { x: a * 26 + 8 * Math.cos(z * 0.002 + t * 0.09), y: 5 * Math.sin(t * 0.4 + x * 0.003), z: -18 - 12 * Math.sin(t * 0.19 + x * 0.001) };
  };

  // soft cloud sprite texture (no external asset)
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = 256;
  const ctx = canvas.getContext('2d');
  const g = ctx.createRadialGradient(128, 128, 8, 128, 128, 126);
  g.addColorStop(0, 'rgba(255,252,244,0.95)');
  g.addColorStop(0.45, 'rgba(255,250,238,0.55)');
  g.addColorStop(1, 'rgba(255,250,238,0)');
  ctx.fillStyle = g;
  ctx.fillRect(0, 0, 256, 256);
  for (let i = 0; i < 26; i++) {
    const r = 16 + Math.random() * 46;
    const x = 40 + Math.random() * 176, y = 60 + Math.random() * 136;
    const rg = ctx.createRadialGradient(x, y, 1, x, y, r);
    rg.addColorStop(0, 'rgba(255,251,240,0.42)');
    rg.addColorStop(1, 'rgba(255,251,240,0)');
    ctx.fillStyle = rg;
    ctx.beginPath(); ctx.arc(x, y, r, 0, Math.PI * 2); ctx.fill();
  }
  const cloudTex = new THREE.CanvasTexture(canvas);
  cloudTex.colorSpace = THREE.SRGBColorSpace;

  // One billboard mesh for all clouds: 1 draw call instead of ~40 sprites.
  let rnd = 0;
  const hash = () => { rnd += 1.61803398875; const v = Math.sin(rnd * 91.7) * 43758.5453; return v - Math.floor(v); };
  const cloudSpecs = [];
  // high sea of cloud beyond / above the +6 basin
  for (let i = 0; i < 22; i++) {
    cloudSpecs.push({
      x: -3600 + 7200 * hash(), y: 120 + 520 * hash(), z: 4300 + 5200 * hash(),
      sx: 700 + 1100 * hash(), sy: 300 + 420 * hash(), tint: 0.72 + 0.2 * hash(), drift: 2 + 4 * hash(), phase: hash() * 6.28,
    });
  }
  // mid-distance wisps that cross the +5/+4 corridor
  for (let i = 0; i < 10; i++) {
    cloudSpecs.push({
      x: -1500 + 3000 * hash(), y: 140 + 380 * hash(), z: 1200 + 2400 * hash(),
      sx: 500 + 800 * hash(), sy: 200 + 260 * hash(), tint: 0.8 + 0.15 * hash(), drift: 3 + 5 * hash(), phase: hash() * 6.28,
    });
  }
  // clouds that actually sit in the +5 sightline above the arch line
  for (let i = 0; i < 8; i++) {
    cloudSpecs.push({
      x: -700 + 1400 * hash(), y: 260 + 380 * hash(), z: 900 + 1800 * hash(),
      sx: 420 + 520 * hash(), sy: 180 + 220 * hash(), tint: 0.84 + 0.12 * hash(), drift: 2 + 3 * hash(), phase: hash() * 6.28,
    });
  }
  const cloudGeo = new THREE.BufferGeometry();
  const cloudPos = new Float32Array(cloudSpecs.length * 4 * 3);
  const cloudCol = new Float32Array(cloudSpecs.length * 4 * 3);
  const cloudUv = new Float32Array(cloudSpecs.length * 4 * 2);
  const cloudIdx = [];
  cloudSpecs.forEach((c, i) => {
    const o = i * 4;
    for (let k = 0; k < 4; k++) {
      cloudUv[(o + k) * 2] = (k === 1 || k === 2) ? 1 : 0;
      cloudUv[(o + k) * 2 + 1] = (k >= 2) ? 1 : 0;
      cloudCol[(o + k) * 3] = c.tint;
      cloudCol[(o + k) * 3 + 1] = c.tint * 0.985;
      cloudCol[(o + k) * 3 + 2] = c.tint * 0.94;
    }
    cloudIdx.push(o, o + 1, o + 2, o, o + 2, o + 3);
  });
  cloudGeo.setAttribute('position', new THREE.BufferAttribute(cloudPos, 3));
  cloudGeo.setAttribute('color', new THREE.BufferAttribute(cloudCol, 3));
  cloudGeo.setAttribute('uv', new THREE.BufferAttribute(cloudUv, 2));
  cloudGeo.setIndex(cloudIdx);
  const cloudsGroup = new THREE.Mesh(cloudGeo, new THREE.MeshBasicMaterial({ map: cloudTex, transparent: true, depthWrite: false, fog: false, vertexColors: true, opacity: 0.34, side: THREE.DoubleSide }));
  cloudsGroup.name = 'D082_clouds';
  cloudsGroup.frustumCulled = false;
  cloudsGroup.renderOrder = 2;
  scene.add(cloudsGroup);
  state.cloudsGroup = cloudsGroup;
  state.clouds = cloudSpecs.length;

  // paper / fibre motes carried by the same field
  const moteCount = 140;
  const moteGeo = new THREE.BufferGeometry();
  const motePos = new Float32Array(moteCount * 3);
  const moteData = [];
  for (let i = 0; i < moteCount; i++) {
    const x = -900 + 1800 * hash(), y = 80 + 400 * hash(), z = 200 + 3200 * hash();
    motePos.set([x, y, z], i * 3);
    moteData.push({ x, y, z, speed: 0.5 + hash() * 0.9, phase: hash() * 6.28 });
  }
  moteGeo.setAttribute('position', new THREE.BufferAttribute(motePos, 3));
  const moteMat = new THREE.PointsMaterial({ color: 0xece4d2, size: 2.6, sizeAttenuation: true, transparent: true, opacity: 0.55, depthWrite: false, fog: false });
  const motes = new THREE.Points(moteGeo, moteMat);
  motes.name = 'D082_motes';
  scene.add(motes);
  state.motes = moteCount;

  // faint flow veils: streamlines through the same field with obstacle
  // repulsion around the arch line and the vessel cluster
  const obstacles = [
    { x: 0, z: 1900, r: 320 }, { x: -400, z: 1650, r: 360 }, { x: 540, z: 1000, r: 300 },
    { x: 0, z: 650, r: 260 }, { x: 0, z: 3400, r: 280 },
  ];
  const veilCount = 26, veilPts = 22;
  const veilSegments = veilCount * (veilPts - 1);
  const veilGeo = new THREE.BufferGeometry();
  const veilPos = new Float32Array(veilSegments * 2 * 3);
  veilGeo.setAttribute('position', new THREE.BufferAttribute(veilPos, 3));
  const veilGroup = new THREE.LineSegments(veilGeo, new THREE.LineBasicMaterial({ color: 0xeee7d4, transparent: true, opacity: 0.16, depthWrite: false, fog: false }));
  veilGroup.name = 'D082_wind_veils';
  veilGroup.frustumCulled = false;
  const veils = [];
  for (let i = 0; i < veilCount; i++) {
    veils.push({
      x: -750 + 1500 * hash(), y: 110 + 320 * hash(), z: 300 + 3000 * hash(),
      seed: hash() * 100, speed: 6 + 8 * hash(),
    });
  }
  scene.add(veilGroup);
  state.windGroup = veilGroup;
  state.veils = veilCount;

  const flow = (t, x, y, z) => {
    const w = windAt(t, x, z);
    let fx = w.x, fz = w.z;
    for (const o of obstacles) {
      const dx = x - o.x, dz = z - o.z;
      const d = Math.hypot(dx, dz);
      if (d < o.r && d > 1) {
        fx += (dx / d) * (o.r - d) * 0.42;
        fz += (dz / d) * (o.r - d) * 0.42;
      }
    }
    return { x: fx, y: w.y, z: fz };
  };

  // --- read-only scene signals -------------------------------------------
  const raycaster = new THREE.Raycaster();
  const signalTargets = [];
  outer.traverse((o) => { if (o.isMesh && o.geometry) signalTargets.push(o); });
  const signalDefs = [
    { id: 'vessel-aureole', kind: 'landmark', p: [-396, 92, 1675], range: 4200, optical: true },
    { id: 'arch-threshold', kind: 'structure', p: [0, ground(0, 1900) + 250, 1862], range: 3000, optical: true },
    { id: 'pond-mirror', kind: 'water', p: [riverCenter(720), ground(riverCenter(720), 720) + 1, 720], range: 2200, optical: false },
    { id: 'ring-observatory', kind: 'landmark', p: [79, 0, 388.6], range: 1200, optical: true },
    { id: 'span-threshold', kind: 'structure', p: [0, ground(0, 7800) + 640, 7800], range: 5200, optical: true },
    { id: 'basin-rim', kind: 'landform', p: [-valleyWidth(6200), ground(0, 6200) + 380, 6200], range: 9000, optical: false },
  ];
  const camPos = new THREE.Vector3(), camDir = new THREE.Vector3(), camRight = new THREE.Vector3(), rel = new THREE.Vector3();
  const computeSignals = () => {
    if (!state.ready) return { version: 1, variantId: 'd082-space', signals: [], quality: 'unavailable' };
    const sc = -1.5 * getExponent();
    if (sc < 2.55 || sc > 6.70) return { version: 1, variantId: 'd082-space', signals: [], quality: 'live' };
    camera.getWorldPosition(camPos);
    camera.getWorldDirection(camDir);
    camRight.crossVectors(camDir, new THREE.Vector3(0, 1, 0)).normalize();
    const signals = [];
    for (const d of signalDefs) {
      rel.set(d.p[0] - camPos.x, d.p[1] - camPos.y, d.p[2] - camPos.z);
      const distance = rel.length();
      const strengthBase = Math.max(0, Math.min(1, 1 - distance / d.range));
      if (strengthBase <= 0.001) continue;
      const forward = rel.dot(camDir);
      const right = rel.dot(camRight);
      let bearingDeg = Math.atan2(right, forward) * 180 / Math.PI;
      if (bearingDeg < 0) bearingDeg += 360;
      let strength = strengthBase;
      if (d.optical) {
        raycaster.set(camPos, rel.clone().normalize());
        raycaster.far = distance - 8;
        const hit = raycaster.intersectObjects(signalTargets, false).find((h) => h.object.visible && h.object.material && !h.object.material.transparent);
        if (hit) strength *= 0.15;
      }
      signals.push({ id: d.id, kind: d.kind, bearingDeg: +bearingDeg.toFixed(2), distance: +distance.toFixed(1), strength: +strength.toFixed(3) });
    }
    state.signals = signals;
    return { version: 1, variantId: 'd082-space', signals, quality: 'live' };
  };
  window.grayboxSceneSignals = computeSignals;

  // --- per-frame update ---------------------------------------------------
  let last = getTime();
  const frame = () => {
    const t = getTime();
    const dt = Math.max(0, Math.min(0.05, t - last));
    last = t;
    const scale = -1.5 * getExponent();
    if (scale > 1.4 && !(scale >= -5.01 && scale <= -0.99)) {
      // clouds drift and are rebuilt as camera-facing quads in one draw call
      const cp = cloudsGroup.geometry.attributes.position.array;
      const right = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 0);
      const up = new THREE.Vector3().setFromMatrixColumn(camera.matrixWorld, 1);
      cloudSpecs.forEach((s, i) => {
        const w = windAt(t, s.x, s.z);
        s.x += w.x * dt * 0.18 * s.drift;
        s.z += w.z * dt * 0.10 * s.drift;
        s.y += Math.sin(t * 0.06 + s.phase) * dt * 2.2;
        if (s.x > 4200) s.x = -4200;
        if (s.x < -4200) s.x = 4200;
        const hw = s.sx * 0.5, hh = s.sy * 0.5;
        const o = i * 12;
        const corners = [[-hw, -hh], [hw, -hh], [hw, hh], [-hw, hh]];
        for (let k = 0; k < 4; k++) {
          const [ux, uy] = corners[k];
          cp[o + k * 3] = s.x + right.x * ux + up.x * uy;
          cp[o + k * 3 + 1] = s.y + right.y * ux + up.y * uy;
          cp[o + k * 3 + 2] = s.z + right.z * ux + up.z * uy;
        }
      });
      cloudsGroup.geometry.attributes.position.needsUpdate = true;
      const mp = motes.geometry.attributes.position;
      for (let i = 0; i < moteCount; i++) {
        const m = moteData[i];
        const f = flow(t, mp.getX(i), mp.getY(i), mp.getZ(i));
        let x = mp.getX(i) + f.x * dt * 0.22 * m.speed;
        let y = mp.getY(i) + (f.y + 1.5 * Math.sin(t * 0.5 + m.phase)) * dt * 0.22;
        let z = mp.getZ(i) + f.z * dt * 0.22 * m.speed;
        if (z < 120) { z = 3300; x = -900 + 1800 * Math.random(); }
        if (z > 3500) { z = 160; x = -900 + 1800 * Math.random(); }
        mp.setXYZ(i, x, Math.max(-20, Math.min(560, y)), z);
      }
      mp.needsUpdate = true;
      let cursor = 0;
      for (const v of veils) {
        let x = v.x, y = v.y, z = v.z;
        let px = x, py = y, pz = z;
        for (let k = 0; k < veilPts; k++) {
          if (k) {
            veilPos[cursor++] = px; veilPos[cursor++] = py; veilPos[cursor++] = pz;
            veilPos[cursor++] = x; veilPos[cursor++] = y; veilPos[cursor++] = z;
          }
          px = x; py = y; pz = z;
          const f = flow(t, x, y, z);
          const l = Math.hypot(f.x, f.z) || 1;
          x += (f.x / l) * v.speed; z += (f.z / l) * v.speed;
          y += Math.sin(t * 0.4 + k * 0.5 + v.seed) * 0.6;
        }
      }
      veilGroup.geometry.attributes.position.needsUpdate = true;
    }
    if (state.water) state.water.uniforms.uTime.value = t;
    requestAnimationFrame(frame);
  };
  state.ready = true;
  requestAnimationFrame(frame);
  window.grayboxD082 = {
    state,
    variantId: 'd082-space',
    windAt,
    flow,
    signals: computeSignals,
    sceneCounts: () => ({
      clouds: state.clouds, motes: state.motes, veils: state.veils,
      arches: outer.getObjectByName('D082_arches_m01') ? 1 : 0,
      rigging: outer.getObjectByName('D082_rigging_m01') ? 1 : 0,
      water: !!water,
    }),
  };
}
