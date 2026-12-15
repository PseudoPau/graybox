// D087 P1 · a small flock of folded-paper birds. Existing paper/ink language, no new artwork asset.
export function createPaperFlocks(T) {
  const group = new T.Group(); group.name = 'D087-paper-birds'
  const shape = new T.Shape()
  shape.moveTo(0, .18); shape.lineTo(.15, .08); shape.lineTo(.55, .015); shape.lineTo(.14, -.075); shape.lineTo(.10, -.34); shape.lineTo(0, -.27); shape.lineTo(-.10, -.34); shape.lineTo(-.14, -.075); shape.lineTo(-.55, .015); shape.lineTo(-.15, .08); shape.closePath()
  const geo = new T.ShapeGeometry(shape)
  const specs = [
    [-3.4, 3.8, 52.0, .82, 0xb85232, .25], [-1.8, 4.4, 56.0, .66, 0xe9d4af, -.4], [-3.9, 4.7, 58.0, .58, 0xe9d4af, .8],
    [2.4, 3.6, 53.0, .74, 0x6a9a92, -.7], [1.2, 4.2, 57.0, .62, 0xe9d4af, .5], [3.7, 4.6, 58.0, .52, 0x2c2a2f, -.25]
  ]
  for (const [x, y, at, s, color, rot] of specs) {
    const m = new T.Mesh(geo, new T.MeshBasicMaterial({ color, side: T.DoubleSide, transparent: true, opacity: .92, fog: false }))
    m.position.set(x, y, -at); m.scale.setScalar(s); m.rotation.set(-.28, rot, .08); m.userData = { x, y, rot }
    group.add(m)
  }
  return group
}
