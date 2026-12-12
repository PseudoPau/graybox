// D082 — Node-only GLB reader / append-only writer.
import fs from 'node:fs';
import { computeNormals, hexLinear } from './glb.mjs';

const MAGIC = 0x46546c67;
const JSON_CHUNK = 0x4e4f534a;
const BIN_CHUNK = 0x004e4942;

export class Glb {
  constructor(json, bin) {
    this.json = json;
    this.bin = Buffer.from(bin);
    this.added = [];
  }
  static load(file) {
    const bytes = fs.readFileSync(file);
    const dv = new DataView(bytes.buffer, bytes.byteOffset, bytes.byteLength);
    if (dv.getUint32(0, true) !== MAGIC) throw new Error('not a GLB: ' + file);
    const jsonLen = dv.getUint32(12, true);
    const json = JSON.parse(new TextDecoder().decode(bytes.subarray(20, 20 + jsonLen)));
    const binStart = 20 + jsonLen + 8;
    const binLen = dv.getUint32(20 + jsonLen, true);
    const bin = bytes.subarray(binStart, binStart + binLen);
    return new Glb(json, bin);
  }

  // Remove a named node (and its descendants) from the scene graph. The mesh
  // data remains in the document, so the variant is additive and reversible.
  hideNodes(names) {
    // The runtime loader walks every mesh node in the document (not only the
    // scene roots), so hiding must neutralize the whole subtree: clear mesh
    // and child references while keeping indices stable.
    const drop = new Set(names);
    const j = this.json;
    const dead = new Set();
    const collect = (i) => {
      if (dead.has(i)) return;
      dead.add(i);
      for (const c of j.nodes[i]?.children || []) collect(c);
    };
    j.nodes.forEach((n, i) => { if (drop.has(n.name)) collect(i); });
    for (const i of dead) {
      const n = j.nodes[i];
      n.mesh = undefined;
      n.children = [];
      if (n.name) n.name = 'D082_hidden_' + n.name;
    }
    for (const scene of j.scenes || []) {
      scene.nodes = (scene.nodes || []).filter((i) => !dead.has(i));
    }
    for (const node of j.nodes || []) {
      if (node.children) node.children = node.children.filter((i) => !dead.has(i));
    }
    return this;
  }

  addMaterial(name, { base = '#ffffff', roughness = 0.9, metallic = 0, doubleSided = true, emissive = null, alpha = 1 } = {}) {
    const j = this.json;
    j.materials = j.materials || [];
    const m = {
      name,
      pbrMetallicRoughness: {
        baseColorFactor: [...hexLinear(base), alpha],
        metallicFactor: metallic,
        roughnessFactor: roughness,
      },
      doubleSided,
    };
    if (emissive) {
      m.emissiveFactor = hexLinear(emissive);
    }
    if (alpha < 1) m.alphaMode = 'BLEND';
    j.materials.push(m);
    return j.materials.length - 1;
  }

  _bufferView(bytes, target) {
    const j = this.json;
    j.bufferViews = j.bufferViews || [];
    const pad = (4 - (this.bin.length % 4)) % 4;
    if (pad) this.bin = Buffer.concat([this.bin, Buffer.alloc(pad)]);
    const offset = this.bin.length;
    this.bin = Buffer.concat([this.bin, Buffer.from(bytes)]);
    j.bufferViews.push({ buffer: 0, byteOffset: offset, byteLength: bytes.byteLength, target });
    return j.bufferViews.length - 1;
  }

  addAccessor(array, { componentType, type, target, minMax = false }) {
    const j = this.json;
    const sizes = { 5120: 1, 5121: 1, 5122: 2, 5123: 2, 5125: 4, 5126: 4 };
    const comps = { SCALAR: 1, VEC2: 2, VEC3: 3, VEC4: 4 };
    const bytes = Buffer.from(array.buffer, array.byteOffset, array.byteLength);
    const bv = this._bufferView(bytes, target);
    const a = { bufferView: bv, componentType, count: array.length / comps[type], type };
    if (minMax && type === 'VEC3') {
      const min = [Infinity, Infinity, Infinity], max = [-Infinity, -Infinity, -Infinity];
      for (let i = 0; i < array.length; i += 3) {
        for (let k = 0; k < 3; k++) {
          min[k] = Math.min(min[k], array[i + k]);
          max[k] = Math.max(max[k], array[i + k]);
        }
      }
      a.min = min; a.max = max;
    }
    j.accessors.push(a);
    return j.accessors.length - 1;
  }

  // Add one mesh node built from plain typed arrays. `colors` is rgb floats
  // already in linear space (use shade()/hexLinear()).
  addMesh(name, { positions, normals = null, colors, indices, material = 0, smooth = true }) {
    if (!(positions instanceof Float32Array)) positions = Float32Array.from(positions);
    if (!(colors instanceof Float32Array)) colors = Float32Array.from(colors);
    if (!(indices instanceof Uint32Array)) indices = Uint32Array.from(indices);
    if (!normals) normals = computeNormals(positions, indices, smooth);
    const j = this.json;
    const pos = this.addAccessor(positions, { componentType: 5126, type: 'VEC3', target: 34962, minMax: true });
    const nor = this.addAccessor(normals, { componentType: 5126, type: 'VEC3', target: 34962 });
    const col = this.addAccessor(colors, { componentType: 5126, type: 'VEC3', target: 34962 });
    const idx = this.addAccessor(indices, { componentType: 5125, type: 'SCALAR', target: 34963 });
    const mesh = {
      name,
      primitives: [{ attributes: { POSITION: pos, NORMAL: nor, COLOR_0: col }, indices: idx, material, mode: 4 }],
    };
    j.meshes = j.meshes || [];
    j.meshes.push(mesh);
    j.nodes = j.nodes || [];
    j.nodes.push({ name, mesh: j.meshes.length - 1 });
    const node = j.nodes.length - 1;
    j.scenes[j.scene || 0].nodes.push(node);
    this.added.push({ name, tris: indices.length / 3, verts: positions.length / 3 });
    return node;
  }

  stats() {
    return this.added.reduce((s, a) => ({ tris: s.tris + a.tris, verts: s.verts + a.verts, nodes: s.nodes + 1 }), { tris: 0, verts: 0, nodes: 0 });
  }

  save(file) {
    const j = this.json;
    const binLen = this.bin.length;
    j.buffers = j.buffers || [{}];
    j.buffers[0] = { byteLength: binLen };
    j.bufferViews = j.bufferViews || [];
    for (const bv of j.bufferViews) if (bv.buffer === 0) bv.buffer = 0;
    let json = Buffer.from(JSON.stringify(j), 'utf8');
    const jsonPad = (4 - (json.length % 4)) % 4;
    if (jsonPad) json = Buffer.concat([json, Buffer.alloc(jsonPad, 0x20)]);
    const binPad = (4 - (binLen % 4)) % 4;
    const bin = binPad ? Buffer.concat([this.bin, Buffer.alloc(binPad)]) : this.bin;
    const total = 12 + 8 + json.length + 8 + bin.length;
    const head = Buffer.alloc(12 + 8);
    head.writeUInt32LE(MAGIC, 0);
    head.writeUInt32LE(2, 4);
    head.writeUInt32LE(total, 8);
    head.writeUInt32LE(json.length, 12);
    head.writeUInt32LE(JSON_CHUNK, 16);
    const binHead = Buffer.alloc(8);
    binHead.writeUInt32LE(bin.length, 0);
    binHead.writeUInt32LE(BIN_CHUNK, 4);
    fs.writeFileSync(file, Buffer.concat([head, json, binHead, bin]));
    return { file, bytes: total, jsonBytes: json.length, binBytes: bin.length };
  }
}

