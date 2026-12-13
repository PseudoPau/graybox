// Interface exercise only. Never count as an asset.
export function create({THREE:T,id,seed,variant}) {
  const root=new T.Group(), geometry=new T.BoxGeometry(.12,.003,.02)
  const material=new T.MeshStandardMaterial({color:0xf0dfab})
  const mesh=new T.Mesh(geometry,material)
  mesh.position.y=.0015
  root.name=id
  root.add(mesh)
  return {root,anchors:{focus:mesh},update({time,dt,state}) {
    mesh.rotation.y=variant==='world'?Math.sin(time+seed)*.04:0
  },dispose(){geometry.dispose();material.dispose()}}
}
