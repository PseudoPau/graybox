// D087 P1 · underwater industrial layer. One system: drowned rail, bank survey marks,
// mooring tension and a distant collapse. No random part piles.
export function createUnderwaterWorks(T) {
  const group = new T.Group(); group.name = 'D087-underwater-works'
  const mat = (color, roughness = .8, metalness = 0) => new T.MeshStandardMaterial({ color, roughness, metalness, side: T.DoubleSide })
  const wood = mat(0x4c3b2d), dark = mat(0x26323a, .74, .18), rust = mat(0xb85232, .72, .12), cream = mat(0xe9d4af, .86), brass = mat(0xb69661, .6, .3)
  const box = (m, w, h, d, x, y, z, rz = 0, ry = 0) => { const o = new T.Mesh(new T.BoxGeometry(w, h, d), m); o.position.set(x, y, z); o.rotation.z = rz; o.rotation.y = ry; group.add(o); return o }
  const cable = (m, points, r = .018) => { const o = new T.Mesh(new T.TubeGeometry(new T.CatmullRomCurve3(points.map(p => new T.Vector3(...p))), 16, r, 5, false), m); group.add(o); return o }
  const ball = (m, x, y, z, a) => { const o = new T.Mesh(new T.SphereGeometry(1, 12, 8), m); o.position.set(x, y, z); o.scale.setScalar(a); group.add(o); return o }
  const Z7 = -14 * 7, Z8 = -14 * 8, Z9 = -14 * 9

  // 7 · rail ties: the two yellow rails finally have a track under them.
  for (let k = 0; k < 12; k++) {
    const zLocal = 6.2 - k * 1.08
    const yRail = -2.56 + (7 - zLocal) / 14 * 1.13
    box(wood, 2.32, .065, .16, 0, yRail - .105, Z7 + zLocal, 0, .015 * Math.sin(k * 1.7))
    box(dark, .12, .03, .18, -.7, yRail - .045, Z7 + zLocal)
    box(dark, .12, .03, .18, .7, yRail - .045, Z7 + zLocal)
  }
  // 7 · two bank survey posts (paired with marks at 8) measure the waterline.
  for (const [x, zLocal, h] of [[-6.1, 1.5, 2.9], [6.15, -2.1, 2.7]]) {
    const z = Z7 + zLocal, base = -2.81
    box(dark, .085, h, .085, x, base + h / 2, z)
    box(wood, .32, .07, .32, x, base + .035, z)
    for (const yy of [-1.28, -1.08]) box(cream, .135, .04, .09, x, yy, z)
    box(rust, .15, .07, .15, x, base + h + .035, z)
  }
  // 7/8 · bank marks and mooring tension: wheels are tied to the banks, not floating objects.
  for (const [x, zLocal] of [[-6.5, 2.0], [6.7, -1.0]]) {
    const z = Z8 + zLocal; box(dark, .085, 2.7, .085, x, -1.43, z); box(cream, .135, .04, .09, x, -1.2, z); box(rust, .15, .07, .15, x, 0.0, z)
  }
  for (const [hx, hy, hz, ax, ay, az] of [[4.3, .13, -1, 6.7, -2.2, 2], [-4.6, -.8, -3, -6.5, -2.3, -2], [-3.0, -.61, 0, -5.9, -2.2, 1.5]]) {
    const zSec = hz === 0 ? Z7 : Z8
    cable(brass, [[hx, hy, zSec + hz], [hx * .88, hy * .55 + ay * .45, (zSec + hz + zSec + az) / 2], [ax, ay, zSec + az]], .010)
  }
  // local dynamics: only the small floats sway; structure is static.
  group.userData.sway = []
  return group
}
