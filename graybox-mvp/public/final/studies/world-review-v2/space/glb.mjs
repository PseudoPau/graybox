// D082 — minimal, dependency-free GLB reader / append-only writer.
//
// The variant keeps every byte of the frozen D081 asset (accessors, buffer
// views, materials, node graph) and appends new meshes. Existing nodes can be
// left out of the scene graph without touching their data, so the baseline
// asset stays byte-identical and the variant remains reversible.

const MAGIC = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;

export function srgbToLinear(c) {
  return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
}
export function hexLinear(hex) {
  const h = hex.replace('#', '');
  return [0, 2, 4].map((i) => srgbToLinear(parseInt(h.slice(i, i + 2), 16) / 255));
}
export function mix(a, b, t) {
  return a.map((v, i) => v + (b[i] - v) * t);
}

export function computeNormals(positions, indices, smooth = true) {
  const nor = new Float32Array(positions.length);
  if (smooth) {
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
      const ux = positions[b] - positions[a], uy = positions[b + 1] - positions[a + 1], uz = positions[b + 2] - positions[a + 2];
      const vx = positions[c] - positions[a], vy = positions[c + 1] - positions[a + 1], vz = positions[c + 2] - positions[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { nor[k] += nx; nor[k + 1] += ny; nor[k + 2] += nz; }
    }
  } else {
    for (let i = 0; i < indices.length; i += 3) {
      const a = indices[i] * 3, b = indices[i + 1] * 3, c = indices[i + 2] * 3;
      const ux = positions[b] - positions[a], uy = positions[b + 1] - positions[a + 1], uz = positions[b + 2] - positions[a + 2];
      const vx = positions[c] - positions[a], vy = positions[c + 1] - positions[a + 1], vz = positions[c + 2] - positions[a + 2];
      const nx = uy * vz - uz * vy, ny = uz * vx - ux * vz, nz = ux * vy - uy * vx;
      for (const k of [a, b, c]) { nor[k] += nx; nor[k + 1] += ny; nor[k + 2] += nz; }
    }
  }
  for (let i = 0; i < nor.length; i += 3) {
    const l = Math.hypot(nor[i], nor[i + 1], nor[i + 2]) || 1;
    nor[i] /= l; nor[i + 1] /= l; nor[i + 2] /= l;
  }
  return nor;
}

// Convenience accumulators for composed meshes.
export class MeshBuilder {
  constructor() {
    this.pos = []; this.col = []; this.idx = [];
  }
  vertex(p, c) {
    this.pos.push(p[0], p[1], p[2]);
    this.col.push(c[0], c[1], c[2]);
    return this.pos.length / 3 - 1;
  }
  tri(a, b, c) { this.idx.push(a, b, c); }
  quad(a, b, c, d) { this.idx.push(a, b, c, a, c, d); }
  // add a flat-shaded triangle with one colour
  flatTri(p0, p1, p2, c) {
    const a = this.vertex(p0, c), b = this.vertex(p1, c), d = this.vertex(p2, c);
    this.tri(a, b, d);
  }
  flatQuad(p0, p1, p2, p3, c) {
    const a = this.vertex(p0, c), b = this.vertex(p1, c), d = this.vertex(p2, c), e = this.vertex(p3, c);
    this.quad(a, b, d, e);
  }
  get empty() { return this.idx.length === 0; }
  geometry() {
    return {
      positions: Float32Array.from(this.pos),
      colors: Float32Array.from(this.col),
      indices: Uint32Array.from(this.idx),
    };
  }
}
