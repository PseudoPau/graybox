// Graybox G04 — deterministic procedural textures for the Fold study page.
//
// Everything here is generated from a fixed seed with a local PRNG: no external
// images, no Math.random(). The study adapter wraps these canvases in
// THREE.CanvasTexture and owns their disposal.
//
// Two print designs exist for evidence:
//   * testPrint   - coordinate grid, numbers, colour patches, pink square,
//                   "GRAYBOX / FOLD" label. Its UV grid must bend with the sheet.
//   * inkTest     - the same registration language printed on black ink.
//   * landscape   - pale watercolour geography ("printed landscape") used on the
//                   rolled exterior and on the distant backdrop.
//   * backPrint   - the paper back of the black ink sheet, with the pink mark
//                   that becomes visible on the peeled flap.
// Paper grain, ink grain and torn-edge strata are scalar/colour helpers.

const PALETTE = {
  paper: '#ece7db',
  paperWarm: '#efe6d4',
  ink: '#141210',
  pink: '#c7a6a0',
  pinkDeep: '#b5867f',
  blue: '#a7bac1',
  sand: '#c9b998',
  sage: '#77836a',
  rust: '#b05a38',
  graphite: '#5f5b52',
  graphiteSoft: '#8a8375',
};

function rng(seed) {
  let a = seed | 0;
  return () => {
    a = (a + 0x6d2b79f5) | 0;
    let t = Math.imul(a ^ (a >>> 15), 1 | a);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

function noiseTile(size, seed, contrast = 1) {
  const canvas = document.createElement('canvas');
  canvas.width = canvas.height = size;
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const r = rng(seed);
  for (let i = 0; i < size * size; i++) {
    const v = 128 + (r() - 0.5) * 110 * contrast;
    img.data[i * 4] = img.data[i * 4 + 1] = img.data[i * 4 + 2] = v;
    img.data[i * 4 + 3] = 255;
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

function grain(ctx, w, h, seed, alpha = 0.28, tiles = 4) {
  const tile = noiseTile(128, seed);
  const pattern = ctx.createPattern(tile, 'repeat');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.globalCompositeOperation = 'overlay';
  const scale = Math.max(w, h) / (tiles * 128);
  ctx.scale(scale, scale);
  ctx.fillStyle = pattern;
  ctx.fillRect(0, 0, (w / scale), (h / scale));
  ctx.restore();
}

function fibres(ctx, w, h, seed, count = 120) {
  const r = rng(seed);
  ctx.save();
  ctx.lineCap = 'round';
  for (let i = 0; i < count; i++) {
    const x = r() * w;
    const y = r() * h;
    const len = 8 + r() * 46;
    const dx = (r() - 0.5) * 8;
    const warm = r();
    ctx.strokeStyle = warm > 0.5 ? 'rgba(255,252,244,0.20)' : 'rgba(124,116,102,0.14)';
    ctx.lineWidth = 0.6 + r() * 0.9;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.quadraticCurveTo(x + len * 0.4, y + dx, x + len, y + dx * 1.6);
    ctx.stroke();
  }
  ctx.restore();
}

function softBlob(ctx, x, y, r, colour, alpha) {
  const g = ctx.createRadialGradient(x, y, 0, x, y, r);
  g.addColorStop(0, colour);
  g.addColorStop(1, 'rgba(255,255,255,0)');
  ctx.save();
  ctx.globalAlpha = alpha;
  ctx.fillStyle = g;
  ctx.beginPath();
  ctx.arc(x, y, r, 0, Math.PI * 2);
  ctx.fill();
  ctx.restore();
}

function makeCanvas(w, h) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}

// ------------------------------------------------------------- test print ---

export function makeTestPrint() {
  const w = 1600;
  const h = 1920;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, w, h);
  softBlob(ctx, w * 0.24, h * 0.3, w * 0.5, '#d8c4bd', 0.25);
  softBlob(ctx, w * 0.78, h * 0.62, w * 0.55, '#b9c8cd', 0.2);
  softBlob(ctx, w * 0.5, h * 0.92, w * 0.6, '#d3c5a4', 0.18);
  grain(ctx, w, h, 11, 0.3);
  fibres(ctx, w, h, 12, 170);

  const m = 96;
  const iw = w - m * 2;
  const ih = h - m * 2;
  const gx = m;
  const gy = m;

  // fine coordinate grid
  ctx.save();
  ctx.strokeStyle = 'rgba(104,98,86,0.34)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i <= 20; i++) {
    const x = gx + (iw * i) / 20;
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x, gy + ih);
    ctx.stroke();
  }
  for (let j = 0; j <= 24; j++) {
    const y = gy + (ih * j) / 24;
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx + iw, y);
    ctx.stroke();
  }
  ctx.strokeStyle = 'rgba(84,78,68,0.5)';
  ctx.lineWidth = 1.8;
  for (let i = 0; i <= 10; i++) {
    const x = gx + (iw * i) / 10;
    ctx.beginPath();
    ctx.moveTo(x, gy);
    ctx.lineTo(x, gy + ih);
    ctx.stroke();
  }
  for (let j = 0; j <= 12; j++) {
    const y = gy + (ih * j) / 12;
    ctx.beginPath();
    ctx.moveTo(gx, y);
    ctx.lineTo(gx + iw, y);
    ctx.stroke();
  }
  ctx.restore();

  // numbers along the top and left (v is measured from the bottom of the sheet)
  ctx.save();
  ctx.fillStyle = PALETTE.graphiteSoft;
  ctx.font = '600 22px ui-monospace, monospace';
  for (let i = 0; i <= 10; i++) {
    const x = gx + (iw * i) / 10;
    ctx.fillText((i / 10).toFixed(1), x - 18, gy - 22);
    ctx.fillText((i / 10).toFixed(1), x - 18, gy + ih + 40);
  }
  for (let j = 0; j <= 12; j++) {
    const y = gy + (ih * j) / 12;
    ctx.fillText((1 - j / 12).toFixed(2), gx - 62, y + 7);
  }
  ctx.restore();

  // diagonal registration guide and a large printed square / circle
  ctx.save();
  ctx.strokeStyle = 'rgba(140,90,80,0.5)';
  ctx.setLineDash([14, 12]);
  ctx.lineWidth = 2;
  ctx.beginPath();
  ctx.moveTo(gx, gy + ih * 0.78);
  ctx.lineTo(gx + iw, gy + ih * 0.28);
  ctx.stroke();
  ctx.setLineDash([]);
  ctx.strokeStyle = 'rgba(62,58,50,0.75)';
  ctx.lineWidth = 5;
  ctx.strokeRect(gx + iw * 0.08, gy + ih * 0.09, iw * 0.24, iw * 0.24);
  ctx.beginPath();
  ctx.arc(gx + iw * 0.72, gy + ih * 0.3, iw * 0.12, 0, Math.PI * 2);
  ctx.stroke();
  ctx.restore();

  // colour patches
  const patches = [PALETTE.pink, PALETTE.blue, PALETTE.sand, PALETTE.sage, PALETTE.rust, PALETTE.ink];
  const pw = iw / 8.4;
  ctx.save();
  for (let i = 0; i < patches.length; i++) {
    const x = gx + iw * 0.08 + i * pw * 1.18;
    const y = gy + ih * 0.56;
    ctx.fillStyle = patches[i];
    ctx.fillRect(x, y, pw, pw * 0.72);
    ctx.strokeStyle = 'rgba(40,38,33,0.45)';
    ctx.lineWidth = 1.5;
    ctx.strokeRect(x, y, pw, pw * 0.72);
    ctx.fillStyle = PALETTE.graphite;
    ctx.font = '600 18px ui-monospace, monospace';
    ctx.fillText(['PINK', 'BLUE', 'SAND', 'SAGE', 'RUST', 'INK'][i], x, y + pw * 0.72 + 24);
  }
  ctx.restore();

  // the pink mark that ends up on the peeled flap (lower-right of the UV sheet)
  ctx.save();
  const psX = gx + iw * 0.78;
  const psY = gy + ih * 0.86;
  const psS = iw * 0.12;
  ctx.fillStyle = '#d6a3a8';
  ctx.fillRect(psX, psY, psS, psS);
  ctx.strokeStyle = 'rgba(122,64,66,0.7)';
  ctx.lineWidth = 2;
  ctx.strokeRect(psX, psY, psS, psS);
  ctx.fillStyle = 'rgba(70,56,52,0.85)';
  ctx.font = '700 30px ui-monospace, monospace';
  ctx.fillText('GRAYBOX / FOLD', gx + iw * 0.035, gy + ih * 0.955);
  ctx.font = '600 22px ui-monospace, monospace';
  ctx.fillStyle = 'rgba(90,84,72,0.8)';
  ctx.fillText('G04 · PRINTED SURFACE · UV LOCKED TO GEOMETRY', gx + iw * 0.035, gy + ih * 0.995);
  ctx.restore();

  // registration crosses
  ctx.save();
  ctx.strokeStyle = 'rgba(150,62,44,0.75)';
  ctx.lineWidth = 2;
  for (const [cx, cy] of [
    [gx, gy],
    [gx + iw, gy],
    [gx, gy + ih],
    [gx + iw, gy + ih],
    [gx + iw * 0.5, gy + ih * 0.5],
  ]) {
    ctx.beginPath();
    ctx.moveTo(cx - 16, cy);
    ctx.lineTo(cx + 16, cy);
    ctx.moveTo(cx, cy - 16);
    ctx.lineTo(cx, cy + 16);
    ctx.stroke();
  }
  ctx.restore();
  return canvas;
}

// --------------------------------------------------------------- ink test ---

export function makeInkTest() {
  const w = 1600;
  const h = 1920;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PALETTE.ink;
  ctx.fillRect(0, 0, w, h);
  grain(ctx, w, h, 21, 0.5);
  const m = 96;
  const iw = w - m * 2;
  const ih = h - m * 2;
  ctx.save();
  ctx.strokeStyle = 'rgba(196,186,166,0.30)';
  ctx.lineWidth = 1.2;
  for (let i = 0; i <= 20; i++) {
    const x = m + (iw * i) / 20;
    ctx.beginPath();
    ctx.moveTo(x, m);
    ctx.lineTo(x, m + ih);
    ctx.stroke();
  }
  for (let j = 0; j <= 24; j++) {
    const y = m + (ih * j) / 24;
    ctx.beginPath();
    ctx.moveTo(m, y);
    ctx.lineTo(m + iw, y);
    ctx.stroke();
  }
  ctx.fillStyle = 'rgba(206,196,176,0.55)';
  ctx.font = '600 24px ui-monospace, monospace';
  for (let i = 0; i <= 10; i++) ctx.fillText((i / 10).toFixed(1), m + (iw * i) / 10 - 18, m - 24);
  for (let j = 0; j <= 12; j++) ctx.fillText((1 - j / 12).toFixed(2), m - 64, m + (ih * j) / 12 + 8);
  ctx.restore();
  ctx.save();
  ctx.fillStyle = 'rgba(214,163,168,0.75)';
  ctx.fillRect(m + iw * 0.78, m + ih * 0.86, iw * 0.12, iw * 0.12);
  ctx.strokeStyle = 'rgba(150,90,92,0.8)';
  ctx.lineWidth = 2;
  ctx.strokeRect(m + iw * 0.78, m + ih * 0.86, iw * 0.12, iw * 0.12);
  ctx.fillStyle = 'rgba(210,200,182,0.7)';
  ctx.font = '700 34px ui-monospace, monospace';
  ctx.fillText('GRAYBOX / FOLD', m + iw * 0.04, m + ih * 0.955);
  ctx.restore();
  return canvas;
}

// -------------------------------------------------------------- ink surface ---

// Nearly black, but with real screen-printed ink unevenness so the black face
// catches raking light like paper rather than like a void.
export function makeInkSurface() {
  const w = 1600;
  const h = 1920;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#0e0d0c';
  ctx.fillRect(0, 0, w, h);
  softBlob(ctx, w * 0.28, h * 0.34, w * 0.46, '#14120f', 0.55);
  softBlob(ctx, w * 0.72, h * 0.66, w * 0.5, '#080807', 0.7);
  softBlob(ctx, w * 0.5, h * 0.9, w * 0.4, '#12100e', 0.4);
  grain(ctx, w, h, 21, 0.4);
  // sparse ink fibres and tiny specks
  const r = rng(22);
  ctx.save();
  for (let i = 0; i < 340; i++) {
    ctx.strokeStyle = r() > 0.6 ? 'rgba(38,34,30,0.45)' : 'rgba(22,20,18,0.6)';
    ctx.lineWidth = 0.5 + r() * 1.1;
    const x = r() * w;
    const y = r() * h;
    const len = 6 + r() * 40;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (r() - 0.5) * 5);
    ctx.stroke();
  }
  for (let i = 0; i < 90; i++) {
    ctx.fillStyle = 'rgba(56,50,43,0.3)';
    ctx.fillRect(r() * w, r() * h, 1 + r() * 2, 1 + r() * 2);
  }
  ctx.restore();
  return canvas;
}

// -------------------------------------------------------------- landscape ---

export function makeLandscape() {
  const w = 2048;
  const h = 1024;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const r = rng(77);

  // sky: pale lavender/rose into warm paper
  const sky = ctx.createLinearGradient(0, 0, 0, h * 0.62);
  sky.addColorStop(0, '#cfcedd');
  sky.addColorStop(0.42, '#ded7e2');
  sky.addColorStop(0.78, '#e9e2df');
  sky.addColorStop(1, '#f0eadb');
  ctx.fillStyle = sky;
  ctx.fillRect(0, 0, w, h * 0.68);

  // soft clouds
  ctx.save();
  ctx.filter = 'blur(30px)';
  for (let i = 0; i < 7; i++) {
    const y = h * (0.06 + r() * 0.3);
    const x = r() * w;
    ctx.fillStyle = i % 2 ? 'rgba(255,252,246,0.6)' : 'rgba(186,181,204,0.4)';
    ctx.beginPath();
    ctx.ellipse(x, y, 220 + r() * 380, 26 + r() * 54, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // layered hills with more silhouette variation than a smooth band
  const hill = (baseY, amp, colour, alpha, blur, freq) => {
    ctx.save();
    ctx.filter = `blur(${blur}px)`;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(-20, h);
    let x = -20;
    ctx.lineTo(x, baseY + Math.sin(x * freq) * amp * 0.5);
    for (; x <= w + 40; x += 26) {
      const y = baseY + Math.sin(x * freq + 0.7) * amp * 0.55 + Math.sin(x * freq * 2.7 + 2.1) * amp * 0.22 + (r() - 0.5) * amp * 0.3;
      ctx.lineTo(x, y);
    }
    ctx.lineTo(w + 20, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  hill(h * 0.44, 44, '#a49dbb', 0.9, 10, 0.0021);
  hill(h * 0.475, 34, '#8e9a8c', 0.82, 7, 0.0028);
  hill(h * 0.505, 26, '#b3a887', 0.72, 6, 0.0036);
  hill(h * 0.53, 18, '#87977f', 0.65, 5, 0.0048);

  // vertical brush marks inside the hills so the wrap does not read as stripes
  ctx.save();
  ctx.filter = 'blur(1.4px)';
  for (let i = 0; i < 160; i++) {
    const x = r() * w;
    const y0 = h * (0.45 + r() * 0.075);
    const len = 10 + r() * 46;
    ctx.strokeStyle = r() > 0.5 ? 'rgba(255,252,242,0.22)' : 'rgba(106,112,100,0.20)';
    ctx.lineWidth = 1 + r() * 3.2;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x + (r() - 0.5) * 8, y0 + len);
    ctx.stroke();
  }
  ctx.restore();

  // scrub / tree marks on the hill line
  ctx.save();
  for (let i = 0; i < 80; i++) {
    const x = r() * w;
    const y = h * (0.5 + r() * 0.035);
    const s = 1.5 + r() * 4.5;
    ctx.fillStyle = r() > 0.4 ? 'rgba(96,104,90,0.5)' : 'rgba(126,130,112,0.4)';
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.7, s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // pale shallow water, with only a few washes
  ctx.save();
  const water = ctx.createLinearGradient(0, h * 0.55, 0, h);
  water.addColorStop(0, '#a9bfbd');
  water.addColorStop(0.4, '#9bb3b1');
  water.addColorStop(1, '#8ea5a4');
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.moveTo(-10, h * 0.56);
  for (let x = 0; x <= w + 20; x += 24) ctx.lineTo(x, h * 0.56 + Math.sin(x * 0.009 + 1.1) * 8 + (r() - 0.5) * 7);
  ctx.lineTo(w + 10, h + 10);
  ctx.lineTo(-10, h + 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.filter = 'blur(4px)';
  for (let i = 0; i < 9; i++) {
    const y = h * (0.6 + r() * 0.36);
    ctx.fillStyle = i % 2 ? 'rgba(226,230,222,0.28)' : 'rgba(139,158,157,0.2)';
    ctx.fillRect(0, y, w, 4 + r() * 10);
  }
  // pale reflected hills in the water
  ctx.fillStyle = 'rgba(178,176,196,0.22)';
  ctx.fillRect(0, h * 0.575, w, h * 0.07);
  ctx.restore();

  // shallow shoreline ledges (paper-tectonic language, low contrast)
  ctx.save();
  ctx.strokeStyle = 'rgba(112,104,90,0.22)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) {
    const y = h * (0.64 + i * 0.055);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 70) ctx.lineTo(x, y + Math.sin(x * 0.004 + i * 1.3) * 5);
    ctx.stroke();
  }
  ctx.restore();

  grain(ctx, w, h, 31, 0.24, 5);
  return canvas;
}

// A washed, low-contrast copy of the landscape: this is what the rolled shell's
// exterior is printed with, so the space reads as pale watercolour on paper
// rather than as a flat poster.
export function makeWashedLandscape(base) {
  const w = base.width;
  const h = base.height;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.drawImage(base, 0, 0);
  ctx.save();
  ctx.globalAlpha = 0.52;
  ctx.fillStyle = PALETTE.paper;
  ctx.fillRect(0, 0, w, h);
  ctx.restore();
  grain(ctx, w, h, 33, 0.2, 5);
  return canvas;
}

// Portrait printed landscape for the Folded Image hero: a pale watercolour
// geography on paper, not a calibration chart. The test grid stays available
// through the print selector as UV evidence.
export function makeLandscapePrint() {
  const w = 1500;
  const h = 1900;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  const r = rng(91);

  // paper margin + painterly sky
  ctx.fillStyle = '#ece7db';
  ctx.fillRect(0, 0, w, h);
  const m = 76;
  ctx.save();
  ctx.beginPath();
  ctx.rect(m, m, w - m * 2, h - m * 2);
  ctx.clip();
  const sky = ctx.createLinearGradient(0, m, 0, h * 0.62);
  sky.addColorStop(0, '#cdcede');
  sky.addColorStop(0.4, '#ddd8e3');
  sky.addColorStop(0.72, '#e8e3e1');
  sky.addColorStop(1, '#f0ead9');
  ctx.fillStyle = sky;
  ctx.fillRect(0, m, w, h - m * 2);
  ctx.save();
  ctx.filter = 'blur(36px)';
  for (let i = 0; i < 8; i++) {
    const y = h * (0.08 + r() * 0.3);
    const x = w * (0.08 + r() * 0.86);
    ctx.fillStyle = i % 2 ? 'rgba(255,252,246,0.6)' : 'rgba(185,181,203,0.42)';
    ctx.beginPath();
    ctx.ellipse(x, y, 120 + r() * 280, 24 + r() * 50, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // layered hills with irregular silhouettes
  const hill = (baseY, amp, colour, alpha, blur, freq) => {
    ctx.save();
    ctx.filter = `blur(${blur}px)`;
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.beginPath();
    ctx.moveTo(0, h);
    for (let x = 0; x <= w + 40; x += 24) {
      const y = baseY + Math.sin(x * freq + 0.6) * amp * 0.55 + Math.sin(x * freq * 2.8 + 1.9) * amp * 0.22 + (r() - 0.5) * amp * 0.22;
      if (x === 0) ctx.lineTo(0, y);
      else ctx.lineTo(x, y);
    }
    ctx.lineTo(w + 40, h);
    ctx.closePath();
    ctx.fill();
    ctx.restore();
  };
  hill(h * 0.44, 62, '#9b92b2', 0.92, 14, 0.0016);
  hill(h * 0.475, 48, '#85957e', 0.8, 9, 0.0021);
  hill(h * 0.51, 38, '#a99c7c', 0.7, 7, 0.0027);
  hill(h * 0.545, 24, '#798b6c', 0.62, 5, 0.0037);

  // vertical brush marks inside the hills
  ctx.save();
  ctx.filter = 'blur(1.6px)';
  for (let i = 0; i < 200; i++) {
    const x = r() * w;
    const y0 = h * (0.45 + r() * 0.08);
    const len = 14 + r() * 54;
    ctx.strokeStyle = r() > 0.5 ? 'rgba(255,252,242,0.22)' : 'rgba(100,108,96,0.2)';
    ctx.lineWidth = 1 + r() * 3;
    ctx.beginPath();
    ctx.moveTo(x, y0);
    ctx.lineTo(x + (r() - 0.5) * 10, y0 + len);
    ctx.stroke();
  }
  ctx.restore();

  // scrub marks and a few darker accents on the ridge line
  ctx.save();
  for (let i = 0; i < 110; i++) {
    const x = r() * w;
    const y = h * (0.5 + r() * 0.05);
    const s = 1.6 + r() * 4.6;
    ctx.fillStyle = r() > 0.45 ? 'rgba(92,102,88,0.5)' : 'rgba(122,126,106,0.38)';
    ctx.beginPath();
    ctx.ellipse(x, y, s * 0.7, s, 0, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.restore();

  // pale shallow water
  ctx.save();
  const water = ctx.createLinearGradient(0, h * 0.56, 0, h);
  water.addColorStop(0, '#a5bcba');
  water.addColorStop(0.45, '#94adab');
  water.addColorStop(1, '#889f9e');
  ctx.fillStyle = water;
  ctx.beginPath();
  ctx.moveTo(-10, h * 0.565);
  for (let x = 0; x <= w + 20; x += 26) ctx.lineTo(x, h * 0.565 + Math.sin(x * 0.008 + 1.2) * 9 + (r() - 0.5) * 7);
  ctx.lineTo(w + 10, h + 10);
  ctx.lineTo(-10, h + 10);
  ctx.closePath();
  ctx.fill();
  ctx.restore();
  ctx.save();
  ctx.filter = 'blur(5px)';
  for (let i = 0; i < 10; i++) {
    const y = h * (0.6 + r() * 0.36);
    ctx.fillStyle = i % 2 ? 'rgba(228,231,222,0.26)' : 'rgba(136,155,153,0.18)';
    ctx.fillRect(0, y, w, 4 + r() * 10);
  }
  ctx.fillStyle = 'rgba(174,174,196,0.2)';
  ctx.fillRect(0, h * 0.58, w, h * 0.06);
  ctx.restore();

  // pale shoreline ledges (paper tectonic) and a couple of soft paper boats/planes
  ctx.save();
  ctx.strokeStyle = 'rgba(108,100,86,0.2)';
  ctx.lineWidth = 1.4;
  for (let i = 0; i < 5; i++) {
    const y = h * (0.66 + i * 0.05);
    ctx.beginPath();
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 60) ctx.lineTo(x, y + Math.sin(x * 0.005 + i * 1.2) * 5);
    ctx.stroke();
  }
  ctx.restore();
  ctx.save();
  for (let i = 0; i < 2; i++) {
    const x = w * (0.24 + i * 0.42);
    const y = h * (0.78 + i * 0.06);
    ctx.fillStyle = 'rgba(242,238,228,0.9)';
    ctx.strokeStyle = 'rgba(90,84,72,0.4)';
    ctx.lineWidth = 2;
    ctx.beginPath();
    ctx.moveTo(x - 34, y);
    ctx.lineTo(x + 34, y);
    ctx.lineTo(x + 12, y + 18);
    ctx.lineTo(x - 12, y + 18);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
  }
  ctx.restore();
  ctx.restore(); // print area clip

  grain(ctx, w, h, 92, 0.22, 5);
  // print caption in the paper margin (not calibration data)
  ctx.fillStyle = 'rgba(74,68,58,0.72)';
  ctx.font = '600 24px ui-monospace, monospace';
  ctx.fillText('GRAYBOX · FOLDED IMAGE', m, h - m * 0.42);
  ctx.font = '600 20px ui-monospace, monospace';
  ctx.fillStyle = 'rgba(94,86,74,0.62)';
  ctx.fillText('PRINTED SURFACE · UV LOCKED TO GEOMETRY', m + 30, h - m * 0.42 - 30);
  return canvas;
}

// --------------------------------------------------------------- back print ---

export function makeBackPrint() {
  const w = 1024;
  const h = 1024;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = PALETTE.paperWarm;
  ctx.fillRect(0, 0, w, h);
  softBlob(ctx, w * 0.3, h * 0.4, w * 0.5, '#e2d2c6', 0.35);
  grain(ctx, w, h, 41, 0.24);
  fibres(ctx, w, h, 42, 90);
  ctx.save();
  ctx.fillStyle = '#d29a9f';
  ctx.fillRect(w * 0.86, h * 0.74, w * 0.11, w * 0.11);
  ctx.strokeStyle = 'rgba(122,64,66,0.6)';
  ctx.lineWidth = 2;
  ctx.strokeRect(w * 0.86, h * 0.74, w * 0.11, w * 0.11);
  ctx.fillStyle = 'rgba(70,58,50,0.8)';
  ctx.font = '700 32px ui-monospace, monospace';
  ctx.fillText('GRAYBOX / FOLD', w * 0.5, h * 0.8);
  ctx.font = '600 21px ui-monospace, monospace';
  ctx.fillStyle = 'rgba(90,82,70,0.72)';
  ctx.fillText('PAPER BACK · PRINTED MARK', w * 0.5, h * 0.84);
  ctx.restore();
  return canvas;
}

// ------------------------------------------------------------ torn rim band ---

export function makeRimTexture() {
  const w = 1024;
  const h = 160;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#efe6d6';
  ctx.fillRect(0, 0, w, h);
  const band = (v0, v1, colour, alpha) => {
    ctx.save();
    ctx.globalAlpha = alpha;
    ctx.fillStyle = colour;
    ctx.fillRect(0, h * v0, w, h * (v1 - v0));
    ctx.restore();
  };
  band(0.18, 0.3, '#d9b9b4', 0.55);
  band(0.47, 0.54, '#bcc9cf', 0.5);
  band(0.72, 0.8, '#d6c7a8', 0.5);
  band(0.87, 0.92, '#cbb3a3', 0.35);
  // fibre streaks run along the torn edge
  const r = rng(53);
  ctx.save();
  for (let i = 0; i < 220; i++) {
    const y = r() * h;
    const x = r() * w;
    const len = 20 + r() * 120;
    ctx.strokeStyle = r() > 0.5 ? 'rgba(255,253,246,0.35)' : 'rgba(120,110,96,0.22)';
    ctx.lineWidth = 0.6 + r() * 1.2;
    ctx.beginPath();
    ctx.moveTo(x, y);
    ctx.lineTo(x + len, y + (r() - 0.5) * 4);
    ctx.stroke();
  }
  ctx.restore();
  grain(ctx, w, h, 54, 0.3);
  return canvas;
}

// ------------------------------------------------------------- paper grain ---

export function makeBump(size, seed, contrast, base, lowAmp = 1) {
  const canvas = makeCanvas(size, size);
  const ctx = canvas.getContext('2d');
  const img = ctx.createImageData(size, size);
  const r = rng(seed);
  for (let y = 0; y < size; y++) {
    for (let x = 0; x < size; x++) {
      // fine grain + a soft low frequency blotch to avoid a machine-flat look
      const low = (Math.sin(x * 0.055 + y * 0.031) * 6 + Math.sin(x * 0.013 - y * 0.021) * 9) * lowAmp;
      const v = base + low + (r() - 0.5) * contrast;
      const i = (y * size + x) * 4;
      img.data[i] = img.data[i + 1] = img.data[i + 2] = Math.max(0, Math.min(255, v));
      img.data[i + 3] = 255;
    }
  }
  ctx.putImageData(img, 0, 0);
  return canvas;
}

// ---------------------------------------------------------------- floor ---

export function makeFloorTexture() {
  const w = 1024;
  const h = 1024;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#e9e6da';
  ctx.fillRect(0, 0, w, h);
  softBlob(ctx, w * 0.3, h * 0.4, w * 0.55, '#cdd6d3', 0.3);
  softBlob(ctx, w * 0.72, h * 0.7, w * 0.5, '#ded2c4', 0.25);
  softBlob(ctx, w * 0.55, h * 0.2, w * 0.4, '#c9c8d1', 0.2);
  grain(ctx, w, h, 61, 0.2, 4);
  // faint pale water streaks like the reference shell-floor sheen
  ctx.save();
  ctx.filter = 'blur(6px)';
  const r = rng(62);
  for (let i = 0; i < 18; i++) {
    ctx.strokeStyle = i % 2 ? 'rgba(220,226,222,0.5)' : 'rgba(170,182,180,0.28)';
    ctx.lineWidth = 2 + r() * 10;
    ctx.beginPath();
    const y = r() * h;
    ctx.moveTo(0, y);
    for (let x = 0; x <= w; x += 80) ctx.lineTo(x, y + Math.sin(x * 0.01 + i) * 10);
    ctx.stroke();
  }
  ctx.restore();
  return canvas;
}

// -------------------------------------------------- hanging drawing sheets ---

export function makeDrawingSheet(variant = 0) {
  const w = 1024;
  const h = 768;
  const canvas = makeCanvas(w, h);
  const ctx = canvas.getContext('2d');
  ctx.fillStyle = '#efe7d7';
  ctx.fillRect(0, 0, w, h);
  grain(ctx, w, h, 71 + variant, 0.26);
  const r = rng(90 + variant);
  const draw = (fn) => {
    // a hand-drawn double stroke
    for (let pass = 0; pass < 2; pass++) {
      ctx.save();
      ctx.strokeStyle = `rgba(58,54,46,${0.7 - pass * 0.22})`;
      ctx.lineWidth = 3.4 - pass * 1.0;
      ctx.translate((r() - 0.5) * 4, (r() - 0.5) * 4);
      fn();
      ctx.restore();
    }
  };
  ctx.save();
  if (variant % 3 === 0) {
    draw(() => {
      ctx.beginPath();
      ctx.arc(w * 0.42, h * 0.46, h * 0.27, 0, Math.PI * 2);
      ctx.stroke();
    });
    draw(() => {
      ctx.strokeRect(w * 0.58, h * 0.3, h * 0.33, h * 0.33);
    });
  } else if (variant % 3 === 1) {
    draw(() => {
      ctx.strokeRect(w * 0.3, h * 0.28, h * 0.42, h * 0.42);
    });
    draw(() => {
      ctx.beginPath();
      ctx.moveTo(w * 0.22, h * 0.8);
      ctx.lineTo(w * 0.78, h * 0.36);
      ctx.stroke();
    });
  } else {
    draw(() => {
      ctx.beginPath();
      ctx.arc(w * 0.5, h * 0.48, h * 0.3, 0, Math.PI * 2);
      ctx.stroke();
    });
    draw(() => {
      ctx.beginPath();
      ctx.moveTo(w * 0.5 - h * 0.3, h * 0.48);
      ctx.lineTo(w * 0.5 + h * 0.3, h * 0.48);
      ctx.moveTo(w * 0.5, h * 0.48 - h * 0.3);
      ctx.lineTo(w * 0.5, h * 0.48 + h * 0.3);
      ctx.stroke();
    });
  }
  ctx.fillStyle = 'rgba(62,58,50,0.85)';
  ctx.font = '600 24px ui-monospace, monospace';
  ctx.fillText(variant % 2 ? 'GRAYBOX · CIRCLE / SQUARE' : 'GRAYBOX · FOLD', 46, h - 42);
  ctx.restore();
  return canvas;
}

export function createTextureCanvases() {
  return {
    testPrint: makeTestPrint(),
    inkTest: makeInkTest(),
    inkSurface: makeInkSurface(),
    landscape: makeLandscape(),
    landscapeWashed: makeWashedLandscape(makeLandscape()),
    landscapePrint: makeLandscapePrint(),
    backPrint: makeBackPrint(),
    rim: makeRimTexture(),
    paperBump: makeBump(512, 101, 46, 128),
    inkBump: makeBump(512, 102, 30, 128, 0.12),
    floor: makeFloorTexture(),
    drawing: [makeDrawingSheet(0), makeDrawingSheet(1), makeDrawingSheet(2)],
  };
}

export { PALETTE };
