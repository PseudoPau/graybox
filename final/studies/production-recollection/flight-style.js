import { climate } from './world-model.js';

const smooth = t => {
  t = Math.max(0, Math.min(1, t));
  return t * t * (3 - 2 * t);
};

// Frame the site obliquely in A, then descend along its eastern edge.
// The offset vanishes before the black square's established approach.
export function exteriorFraming(e, distance) {
  const site = smooth((-e - .55) / 2.7);
  const survey = smooth((-e - 3.2) / 2);
  const side = site * (1 - .68 * survey);
  return {
    x: distance * .15 * side,
    y: distance * (.095 * site + .22 * survey),
    pitch: -(.075 * site + .205 * survey),
    yaw: .19 * side,
  };
}

// Scale units per second. Scene bands affect input speed, never camera geometry.
export function flightSpeed(e, boost) {
  const foothill = 1 - smooth(Math.abs(e + 3.75) / .60);
  const seam = 1 - smooth(Math.abs(e - .75) / .36);
  const event = 1 - smooth(Math.abs(e - 3.5) / 1.05);
  const reading = smooth((e - 5.4) / .5);
  const ordinary = 1 - Math.max(.16 * foothill, .24 * seam, .28 * event, .32 * reading);
  const open = 1 - Math.max(foothill, seam, event, reading);
  return ordinary * (boost ? 1.45 + 1.05 * open : 1);
}

const light = [
  [0x142b42, 0x314a62, 0xc5e3f2, 0x3b5665, 0xffe3bf, 1.48, 1.04],
  [0xdfe9ec, 0xd6e5ec, 0xeaf5ff, 0x829ca3, 0xffeed8, 1.44, 1.09],
  [0xe3e4e5, 0xdde3e5, 0xe9f2fa, 0xa6a1a1, 0xffe2b7, 1.25, 1.10],
  [0xdad8d9, 0xc8cfd5, 0xd6e4fa, 0x626e78, 0xffdfaf, .99, 1.15],
  [0x405665, 0x637784, 0xa6c6de, 0x354553, 0xffc990, .75, 1.04],
  [0xd1e1e8, 0xdae6ed, 0xd8ebf5, 0x708d9f, 0xffdec5, 1.03, 1.07],
  [0xe9e8df, 0xe5e9eb, 0xe7f0f6, 0x829298, 0xffe7c9, 1.18, 1.07],
  [0xe2e4e9, 0xe2e6eb, 0xe8eef9, 0x8294a1, 0xf9e8d4, 1.25, 1.08],
];
const anchors = climate.map(({e, reach}, i) => {
  const [bg, fog, hemi, ground, sun, ambient, exposure] = light[i];
  return {e, reach, bg, fog, hemi, ground, sun, ambient, exposure};
});
anchors.splice(2, 0, {
  e:-3.65, reach:18500, bg:0xc9dde3, fog:0xc9dde3,
  hemi:0xe8f0f4, ground:0x75878c, sun:0xffe4bf, ambient:1.18, exposure:1.04,
});

export function flightClimate(e) {
  let i = 0;
  while (i < anchors.length - 2 && e > anchors[i + 1].e) i++;
  const a = anchors[i], b = anchors[i + 1];
  return {a, b, q:smooth((e - a.e) / (b.e - a.e))};
}

export const sectionEvents = [
  {id:'release', section:0, u:.62, span:.13, start:2.42, end:2.92, depth:-2.2, color:0xa33f59},
  {id:'separation', section:1, u:.44, span:.11, start:2.84, end:3.38, depth:-3.1, color:0xb15e37},
  {id:'projection', section:2, u:.60, span:.14, start:3.22, end:3.85, depth:-4.6, color:0x396e8b},
];

export function eventProgress(event, e) {
  return smooth((e - event.start) / (event.end - event.start));
}
