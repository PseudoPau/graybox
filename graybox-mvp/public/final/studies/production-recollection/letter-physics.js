// Local position-based paper. The rest shape records creases left by handling.
export const columns = 10;
export const rows = 8;
export const stepSeconds = 1 / 90;
export const waterLevel = 0.04;
export const vertex = (i, j) => j * (columns + 1) + i;

export function seededRandom(seed) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0;
    return seed / 4294967296;
  };
}

export function bank(x, z) {
  const channel = x - (0.42 + 0.18 * Math.sin(z * 0.78));
  const bankEdge = channel < 0 ? -channel / 1.26 : channel / 0.95;
  const shelf = Math.min(0.72, Math.max(0, bankEdge - 0.58));
  return -0.17 + 0.54 * shelf + shelf * (0.065 * Math.sin(x * 3.8 + z) + 0.035 * Math.cos(z * 4.1));
}

export function createPaper(spec) {
  const nodes = [], links = [];
  const { x, y, z, width, height, yaw, kind, crease } = spec;
  const hanging = kind === 'wire' || kind === 'wall';
  const cos = Math.cos(yaw), sin = Math.sin(yaw);

  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      const u = i / columns - 0.5, v = j / rows;
      const fold = Math.max(0, u + 0.27 - 0.42 * v);
      const corner = Math.max(0, 1.8 * v + 1.6 * u - 1.62);
      const curl = width * (0.44 * (crease * fold * fold + spec.corner * corner * corner) + 0.075 * u * v);
      const across = u * width;
      const down = v * height;
      const depth = hanging ? curl : down - height / 2;
      const position = [
        x + across * cos - depth * sin,
        hanging ? y - down + width * u * spec.skew : y + curl,
        z + across * sin + depth * cos,
      ];
      const fixed = hanging && j === 0 && spec.pins.includes(i);
      if (kind === 'wall') position[2] = Math.max(position[2], spec.wallFace + 0.004);
      nodes.push({ position, previous: [...position], fixed });
    }
  }

  function addLink(i, j, di, dj, stiffness) {
    if (i + di > columns || j + dj > rows || i + di < 0) return;
    const a = nodes[vertex(i, j)], b = nodes[vertex(i + di, j + dj)];
    const length = Math.hypot(...a.position.map((value, axis) => value - b.position[axis]));
    links.push({ a, b, length, stiffness });
  }

  for (let j = 0; j <= rows; j++) {
    for (let i = 0; i <= columns; i++) {
      addLink(i, j, 1, 0, 0.98);
      addLink(i, j, 0, 1, 0.98);
      addLink(i, j, 1, 1, 0.65);
      addLink(i, j, -1, 1, 0.65);
      addLink(i, j, 2, 0, 0.40);
      addLink(i, j, 0, 2, 0.40);
      if (hanging) {
        addLink(i, j, 4, 0, 0.29);
        addLink(i, j, 0, 4, 0.36);
      }
    }
  }

  // A signed crease resists flattening or flipping. Distant nodes remain free.
  const bends = [];
  const bendAxis = hanging ? 2 : 1;
  for (let j = 1; j < rows; j++) {
    for (let i = 1; i < columns; i++) {
      const middle = nodes[vertex(i, j)];
      const neighbors = [nodes[vertex(i - 1, j)], nodes[vertex(i + 1, j)],
        nodes[vertex(i, j - 1)], nodes[vertex(i, j + 1)]];
      const mean = () => neighbors.reduce((sum, node) => sum + node.position[bendAxis], 0) / 4;
      bends.push({ middle, mean, rest: middle.position[bendAxis] - mean() });
    }
  }

  return { spec, nodes, links, bends, bendAxis };
}

export function stepPaper(paper, time, support = bank) {
  const { spec, nodes, links, bends, bendAxis } = paper;
  const bound = spec.kind === 'wire' || spec.kind === 'wall';
  const wet = spec.kind === 'water';
  const dt2 = stepSeconds * stepSeconds;

  for (const node of nodes) {
    if (node.fixed) continue;
    const [x, y, z] = node.position;
    const breeze = Math.sin(time * 2.7 + x * 1.4) + 0.42 * Math.sin(time * 4.9 - z * 2);
    const surface = waterLevel + 0.006 * Math.sin(z * 6 - time * 2);
    const buoyancy = wet ? Math.max(0, surface - y + 0.007) * 410 : 0;
    const force = bound ? [breeze * 0.33, -3.6, breeze * 1.42] : [0, -5 + buoyancy, 0];
    const damping = wet ? 0.87 : 0.965;
    for (let axis = 0; axis < 3; axis++) {
      const current = node.position[axis];
      node.position[axis] += (current - node.previous[axis]) * damping + force[axis] * dt2;
      node.previous[axis] = current;
    }
  }

  for (let iteration = 0; iteration < 7; iteration++) {
    for (const { middle, mean, rest } of bends) {
      if (!middle.fixed) middle.position[bendAxis] += (mean() + rest - middle.position[bendAxis]) * (wet ? 0.27 : 0.16);
    }


    for (const { a, b, length, stiffness } of links) {
      const weight = Number(!a.fixed) + Number(!b.fixed);
      if (!weight) continue;
      const dx = b.position[0] - a.position[0], dy = b.position[1] - a.position[1], dz = b.position[2] - a.position[2];
      const distance = Math.hypot(dx, dy, dz);
      if (distance < 1e-8) continue;
      const correction = (distance - length) * stiffness / (distance * weight);
      if (!a.fixed) {
        a.position[0] += dx * correction;
        a.position[1] += dy * correction;
        a.position[2] += dz * correction;
      }
      if (!b.fixed) {
        b.position[0] -= dx * correction;
        b.position[1] -= dy * correction;
        b.position[2] -= dz * correction;
      }
    }

    for (const { position, previous, fixed } of nodes) {
      if (fixed) continue;
      if (spec.kind === 'wall' && position[2] < spec.wallFace) {
        position[2] = previous[2] = spec.wallFace;
      }
      if (bound) continue;
      const base = support(position[0], position[2]) + 0.006;
      if (position[1] < base) {
        position[1] = previous[1] = base;
        previous[0] += (position[0] - previous[0]) * 0.86;
        previous[2] += (position[2] - previous[2]) * 0.86;
      }
    }
  }
}

// Bake settled paper triangles into a small height field so later sheets can
// rest on the earlier ones. This is a one-way drop, not general cloth collision.
export function createStackSupport() {
  const size = 184, cell = 0.014, left = -3.25, near = -0.6;
  const heights = new Float32Array(size * size).fill(-Infinity);
  const at = (x, z) => {
    const i = Math.round((x - left) / cell), j = Math.round((z - near) / cell);
    const deposited = i >= 0 && i < size && j >= 0 && j < size ? heights[j * size + i] : -Infinity;
    return Math.max(bank(x, z), deposited);
  };

  function addTriangle(a, b, c) {
    const [ax, ay, az] = a.position, [bx, by, bz] = b.position, [cx, cy, cz] = c.position;
    const det = (bz - cz) * (ax - cx) + (cx - bx) * (az - cz);
    if (Math.abs(det) < 1e-8) return;
    const i0 = Math.max(0, Math.ceil((Math.min(ax, bx, cx) - left) / cell));
    const i1 = Math.min(size - 1, Math.floor((Math.max(ax, bx, cx) - left) / cell));
    const j0 = Math.max(0, Math.ceil((Math.min(az, bz, cz) - near) / cell));
    const j1 = Math.min(size - 1, Math.floor((Math.max(az, bz, cz) - near) / cell));
    for (let j = j0; j <= j1; j++) {
      for (let i = i0; i <= i1; i++) {
        const x = left + i * cell, z = near + j * cell;
        const u = ((bz - cz) * (x - cx) + (cx - bx) * (z - cz)) / det;
        const v = ((cz - az) * (x - cx) + (ax - cx) * (z - cz)) / det;
        if (u < 0 || v < 0 || u + v > 1) continue;
        const index = j * size + i;
        heights[index] = Math.max(heights[index], u * ay + v * by + (1 - u - v) * cy);
      }
    }
  }
  return {
    at,
    record(nodes) {
      for (let j = 0; j < rows; j++) {
        for (let i = 0; i < columns; i++) {
          const a = nodes[vertex(i, j)], b = nodes[vertex(i + 1, j)];
          const c = nodes[vertex(i, j + 1)], d = nodes[vertex(i + 1, j + 1)];
          addTriangle(a, b, c);
          addTriangle(b, d, c);
        }
      }
    },
  };
}
