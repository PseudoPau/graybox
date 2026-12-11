# Review V2 asset fixes (Blender) — reproducible derived-asset build.
#
#   /Applications/Blender.app/Contents/MacOS/Blender --background \
#     --python scripts/blender/fix-review-v2-assets.py -- <input.glb> <output.glb>
#
# Input: the supplied D070 GLB (sha256 a542340c…; recoverable from git history
# 7f26322:graybox-mvp/public/final/studies/world-review-v2/graybox-v2-patch.glb).
# Fixes applied (all in Blender, source untouched):
#  1. actor_lens_stand: moved down so it supports the ring's bottom rim (the rod
#     previously ran through the ring hole to its centre); bevelled + smooth.
#  2. actor_fence_* posts: bevelled + smooth (boxy posts -> rounded posts).
#  3. Water shore: the T_sediment boundary loop is Chaikin-smoothed into a
#     continuous waterline curve; a 5-point profile (waterline, wet edge, toe,
#     slope, bank top from the T_ground BVH) is swept along it; profiles are
#     smoothed along the loop and degenerate segments filtered. Two new objects:
#     author_shore_bank (dry, pale) and author_shore_wet (wet band, darker).
import bpy, math, sys
from mathutils import Vector
from mathutils.bvhtree import BVHTree
import bmesh

args=sys.argv[sys.argv.index('--')+1:] if '--' in sys.argv else []
src=args[0] if args else 'graybox-mvp/public/final/studies/world-review-v2/graybox-v2-patch.glb'
dst=args[1] if len(args)>1 else '/tmp/graybox-v2-fixed.glb'

bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
scene=bpy.context.scene

def bbox(o):
    vs=[o.matrix_world @ Vector(c) for c in o.bound_box]
    return Vector((min(v.x for v in vs),min(v.y for v in vs),min(v.z for v in vs))),Vector((max(v.x for v in vs),max(v.y for v in vs),max(v.z for v in vs)))

def smooth_obj(o,bevelw=0.0,seg=3):
    if bevelw:
        bpy.context.view_layer.objects.active=o
        b=o.modifiers.new('bevel','BEVEL'); b.width=bevelw; b.segments=seg
        bpy.ops.object.modifier_apply(modifier=b.name)
    for p in o.data.polygons: p.use_smooth=True

# --- 1) ring stand ---
lens=bpy.data.objects['actor_lens']; stand=bpy.data.objects['actor_lens_stand']
lz=bbox(lens); sz=bbox(stand)
stand.location.z += lz[0].z - sz[1].z   # stand top touches ring bottom rim
smooth_obj(stand,0.25,4)

# --- 2) fence posts ---
for i in range(8):
    o=bpy.data.objects.get('actor_fence_%d'%i)
    if o: smooth_obj(o,0.35,3)

# --- 3) shore bank + wet band ---
water=bpy.data.objects['T_sediment']; ground=bpy.data.objects['T_ground']; shore=bpy.data.objects.get('T_sedge')
def bvh(o):
    bm=bmesh.new(); bm.from_mesh(o.data); bm.transform(o.matrix_world); t=BVHTree.FromBMesh(bm); bm.free(); return t
gtree=bvh(ground)
stree=bvh(shore) if shore else None

# --- 2b) fence: relocate the whole run onto the land side (posts were in the water) ---
fence_objs=[bpy.data.objects.get('actor_fence_%d'%i) for i in range(8)]
fence_objs=[o for o in fence_objs if o]
for wname in ['actor_fence_wire_14','actor_fence_wire_35']:
    o=bpy.data.objects.get(wname)
    if o: fence_objs.append(o)
if fence_objs:
    import math
    def surf_z(tree,x,y):
        hit=tree.ray_cast(Vector((x,y,3000.0)),Vector((0,0,-1.0)),20000.0) if tree else None
        return hit[0].z if hit and hit[0] is not None else None
    wtree=bvh(T_sediment) if (T_sediment:=bpy.data.objects.get('T_sediment')) else None
    votes=[]
    for o in [bpy.data.objects.get('actor_fence_%d'%i) for i in range(8)]:
        if not o: continue
        vs=[o.matrix_world @ Vector(c) for c in o.bound_box]
        cx=sum(v.x for v in vs)/8; cy=sum(v.y for v in vs)/8
        wz=surf_z(wtree,cx,cy)
        if wz is None: continue
        for k in range(16):
            ang=k*math.pi/8; R=28.0
            x=cx+math.cos(ang)*R; y=cy+math.sin(ang)*R
            gz=surf_z(gtree,x,y)
            sz=surf_z(wtree,x,y)
            land = (gz is not None and gz> wz+1.0) and (sz is None or sz < gz-0.5)
            if land: votes.append((math.cos(ang),math.sin(ang),wz,gz))
    if votes: votes=votes[:16]  # keep sample bounded
    if votes:
        n=len(votes); dx=sum(v[0] for v in votes)/n; dy=sum(v[1] for v in votes)/n
        L=math.hypot(dx,dy) or 1; dx/=L; dy/=L
        DIST=45.0
        off=Vector((dx*DIST,dy*DIST,0))
        for o in fence_objs: o.location += off
        print('FENCE relocated by',round(off.x,1),round(off.y,1),'votes',n)
    else:
        print('FENCE relocation skipped (no land vote)')

mw=water.matrix_world
edges={}
for p in water.data.polygons:
    vs=list(p.vertices)
    for a,b in zip(vs,vs[1:]+vs[:1]):
        k=(min(a,b),max(a,b)); edges[k]=edges.get(k,0)+1
bverts=set(); adj={}
for (a,b),c in edges.items():
    if c==1:
        bverts.add(a); bverts.add(b)
        adj.setdefault(a,[]).append(b); adj.setdefault(b,[]).append(a)
seen=set(); loops=[]
for s in bverts:
    if s in seen: continue
    loop=[s]; cur=s; prev=None; seen.add(cur)
    while True:
        nxts=[x for x in adj.get(cur,[]) if x!=prev]
        if not nxts: break
        nxt=nxts[0]
        if nxt==loop[0] or nxt in seen: break
        loop.append(nxt); seen.add(nxt); prev=cur; cur=nxt
    if len(loop)>=8: loops.append(loop)

def chaikin(pts,it=2):
    for _ in range(it):
        nx=[]
        for k in range(len(pts)):
            a=pts[k]; b=pts[(k+1)%len(pts)]
            nx.append([0.75*a[0]+0.25*b[0],0.75*a[1]+0.25*b[1]])
            nx.append([0.25*a[0]+0.75*b[0],0.25*a[1]+0.75*b[1]])
        pts=nx
    return pts

bankV=[]; bankF=[]; wetV=[]; wetF=[]
for loop in loops:
    pts=[mw @ water.data.vertices[i].co for i in loop]
    if len(pts)<8: continue
    sm=chaikin([(p.x,p.y) for p in pts],3)
    # uniform arc-length resample (~1.6 units) for even bank quads
    def resample(poly,step=1.6):
        pts2=poly+[poly[0]];total=0.0;out=[]
        for a,b in zip(pts2,pts2[1:]): total+=math.hypot(b[0]-a[0],b[1]-a[1])
        if total<=0: return poly
        count=max(24,int(total/step));s2=total/count;acc=0.0
        out=[poly[0]];cur=0;pos=0.0
        while len(out)<count:
            a=pts2[cur];b=pts2[cur+1];seg=math.hypot(b[0]-a[0],b[1]-a[1])
            if acc+seg>=s2:
                t=(s2-acc)/seg;x=a[0]+(b[0]-a[0])*t;y=a[1]+(b[1]-a[1])*t
                out.append([x,y]);acc=0.0;pos+=s2;pts2=[ ]+pts2
                # restart from the new point
                remaining=[ [x,y] ]+pts2[cur+1:]
                pts2=remaining;cur=0
            else:
                acc+=seg;cur+=1
                if cur>=len(pts2)-1: break
        return out
    sm=resample(sm,1.6)
    n=len(sm)
    # signed area decides loop orientation (outward direction consistent)
    area=0
    for k in range(n):
        a=sm[k]; b=sm[(k+1)%n]; area+=a[0]*b[1]-b[0]*a[1]
    sgn=1 if area>0 else -1
    prof=[]
    for k in range(n):
        x,y=sm[k]
        a=sm[(k-1)%n]; b=sm[(k+1)%n]
        tx=b[0]-a[0]; ty=b[1]-a[1]; L=math.hypot(tx,ty) or 1; tx/=L; ty/=L
        wp=min(pts,key=lambda p:(p.x-x)**2+(p.y-y)**2)
        wz=wp.z
        # host-side detection: try both candidate normals, keep the one whose
        # sampled ground/shore surface sits at/above the water (the land side).
        # Do not trust loop winding alone (CCW left normal is inward).
        cand=[(ty,-tx),(-ty,tx)]
        ox,oy,off=cand[0][0],cand[0][1],0.9
        gz=None;best=-1e9
        for (nx,ny) in cand:
            hb=gtree.ray_cast(Vector((x+nx*off,y+ny*off,3000.0)),Vector((0,0,-1.0)),20000.0)
            hs=stree.ray_cast(Vector((x+nx*off,y+ny*off,3000.0)),Vector((0,0,-1.0)),20000.0) if stree else None
            hz=hb[0].z if hb[0] is not None else None
            sz=hs[0].z if (hs and hs[0] is not None) else None
            top=max([v for v in (hz,sz) if v is not None], default=None)
            if top is not None and top>best:
                best=top;ox,oy=nx,ny;gz=top
        if gz is None:
            gz=wz+1.0
            ox,oy=(-ty*sgn,tx*sgn)
        hit=gtree.ray_cast(Vector((x+ox*2.2,y+oy*2.2,3000.0)),Vector((0,0,-1.0)),20000.0)
        gz2=hit[0].z if hit[0] is not None else gz
        if stree:
            hs=stree.ray_cast(Vector((x+ox*2.2,y+oy*2.2,3000.0)),Vector((0,0,-1.0)),20000.0)
            if hs[0] is not None: gz2=max(gz2,hs[0].z)
        gz=max(gz,gz2)
        prof.append([x,y,ox,oy,wz,gz])
    # smooth the water/bank heights along the loop (circular moving average)
    def smooth_series(idx,rad=4):
        vals=[p[idx] for p in prof]
        out=[]
        for i in range(len(vals)):
            acc=0.0;cnt=0
            for d in range(-rad,rad+1):
                acc+=vals[(i+d)%len(vals)];cnt+=1
            out.append(acc/cnt)
        return out
    wzs=smooth_series(4,6); gzs=smooth_series(5,6)
    for i in range(n):
        prof[i][4]=wzs[i]; prof[i][5]=gzs[i]
    # limit bank-top height jumps along the loop (no spikes)
    for i in range(1,n):
        if abs(prof[i][5]-prof[i-1][5])>2.0: prof[i][5]=prof[i-1][5]+(2.0 if prof[i][5]>prof[i-1][5] else -2.0)
    n=len(prof)
    if n<6: continue
    b0=len(bankV); w0=len(wetV)
    # one declared cross-section; STRIDE is derived from its length (never hard-coded)
    def cross_section(x,y,ox,oy,wz,gz):
        H=max(gz-wz,0.9)            # real bank height above the water
        return [
            (x,y,wz),
            (x+ox*0.22,y+oy*0.22,wz+0.05),
            (x+ox*0.50,y+oy*0.50,wz+0.18*H),
            (x+ox*0.95,y+oy*0.95,wz+0.62*H),
            (x+ox*1.45,y+oy*1.45,wz+0.92*H),
            (x+ox*1.95,y+oy*1.95,wz+1.04*H),
            (x+ox*2.30,y+oy*2.30,wz+H+0.06),
        ]
    STRIDE=len(cross_section(0,0,1,0,0,1))   # 7
    for (x,y,ox,oy,wz,gz) in prof:
        cs=cross_section(x,y,ox,oy,wz,gz)
        bankV.extend(cs)
        wetV.append((x,y,wz+0.005))
        wetV.append((x+ox*0.22,y+oy*0.22,wz+0.05))
    for k in range(n):
        k2=(k+1)%n
        if (prof[k][4]-prof[k][5])**2>1e6: continue
        for r in range(STRIDE-1):            # faces per strip = stride-1
            a=b0+STRIDE*k+r; b=b0+STRIDE*k2+r
            c=b0+STRIDE*k2+r+1; d=b0+STRIDE*k+r+1
            bankF.append((a,b,c,d))
        wetF.append((w0+2*k,w0+2*k2,w0+2*k2+1,w0+2*k+1))
    assert len(bankV)==(len(prof))*STRIDE, 'cross-section stride mismatch'

def add_mesh(name,verts,faces,color):
    me=bpy.data.meshes.new(name)
    me.from_pydata([Vector(v) for v in verts],[],faces); me.validate(); me.update()
    ob=bpy.data.objects.new(name,me); scene.collection.objects.link(ob)
    m=bpy.data.materials.new(name+'_mat'); m.use_nodes=True
    bsdf=m.node_tree.nodes['Principled BSDF']
    bsdf.inputs['Base Color'].default_value=(*color,1); bsdf.inputs['Roughness'].default_value=0.95
    me.materials.append(m)
    for p in me.polygons: p.use_smooth=True
    return ob

def validate_mesh(name,verts,faces):
    used=set()
    for f in faces: used.update(f)
    unused=len(verts)-len(used)
    degenerate=sum(1 for f in faces if len(set(f))<len(f))
    ecount={}
    for f in faces:
        for a,b in zip(f,f[1:]+f[:1]):
            k=(min(a,b),max(a,b)); ecount[k]=ecount.get(k,0)+1
    boundary=sum(1 for v in ecount.values() if v==1)
    nonmanifold=sum(1 for v in ecount.values() if v>2)
    print('VALIDATE',name,'verts',len(verts),'faces',len(faces),'unusedVerts',unused,
          'degenerateFaces',degenerate,'boundaryEdges',boundary,'nonManifoldEdges',nonmanifold)
    return unused==0 and degenerate==0 and nonmanifold==0

ok_bank=validate_mesh('author_shore_bank',bankV,bankF)
ok_wet=validate_mesh('author_shore_wet',wetV,wetF)
add_mesh('author_shore_bank',bankV,bankF,(0.86,0.82,0.72))
add_mesh('author_shore_wet',wetV,wetF,(0.62,0.66,0.64))
print('BANK verts',len(bankV),'faces',len(bankF),'WET verts',len(wetV),'faces',len(wetF),'valid',ok_bank and ok_wet)

# --- D079 integrated +6..+3 ensemble (G01 cut / G02 tension skin / G03 tower) ---
import math
from mathutils import Vector
datum=bpy.data.objects.get('MS02_F01_pale_continuous_datum')
dtree=bvh(datum) if datum else None
def ground_z(x,y):
    if dtree:
        h=dtree.ray_cast(Vector((x,y,3000.0)),Vector((0,0,-1.0)),20000.0)
        if h[0] is not None: return h[0].z
    return -309.5
def new_mat(name,color,metallic=0.0,rough=0.9,vertex_color=False):
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; bsdf=nt.nodes['Principled BSDF']
    if vertex_color:
        ca=nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name='Col'
        nt.links.new(ca.outputs['Color'],bsdf.inputs['Base Color'])
    else:
        bsdf.inputs['Base Color'].default_value=(*color,1)
    bsdf.inputs['Metallic'].default_value=metallic
    bsdf.inputs['Roughness'].default_value=rough
    return m
mat_metal=new_mat('d079_painted_metal',(0.12,0.15,0.13),0.55,0.42)
mat_skin=new_mat('d079_woven_skin',(0.86,0.80,0.66),0.0,0.92)
mat_cut=new_mat('d079_mineral_cut',(0.8,0.8,0.8),0.0,0.9,vertex_color=True)
# water read: make the flat water surfaces watery (low roughness, teal)
for wn in ['MS02_W01_level_water_intersection','T_sediment']:
    wo=bpy.data.objects.get(wn)
    if wo:
        wm=bpy.data.materials.new('d079_water_'+wn); wm.use_nodes=True
        bs=wm.node_tree.nodes['Principled BSDF']
        bs.inputs['Base Color'].default_value=(0.10,0.22,0.26,1)
        bs.inputs['Metallic'].default_value=0.0
        bs.inputs['Roughness'].default_value=0.06
        bs.inputs['IOR'].default_value=1.33
        wo.data.materials.clear(); wo.data.materials.append(wm)
        for pp in wo.data.polygons: pp.use_smooth=True
# wet shore darker
shore_wet=bpy.data.objects.get('author_shore_wet')
if shore_wet and shore_wet.data.materials:
    m=shore_wet.data.materials[0]; nt=m.node_tree
    if nt:
        nt.nodes['Principled BSDF'].inputs['Base Color'].default_value=(0.45,0.50,0.48,1)
        nt.nodes['Principled BSDF'].inputs['Roughness'].default_value=0.72
# ---- G03 tower assembly at existing A01 tower ----
parts_metal=[]
def box_obj(name,center,size,rot=(0,0,0)):
    bpy.ops.mesh.primitive_cube_add(size=1, location=center)
    o=bpy.context.active_object; o.name=name; o.scale=size; o.rotation_euler=rot
    o.data.materials.append(mat_metal); parts_metal.append(o); return o
def bar(name,p0,p1,thick):
    p0=Vector(p0);p1=Vector(p1);d=p1-p0;L=d.length
    mid=(p0+p1)/2;z=Vector((0,0,1))
    if d.length<1e-6: return
    axis=z.cross(d.normalized())
    if axis.length<1e-6: rot=(0,0,0)
    else:
        axis.normalize(); ang=z.angle(d.normalized()); q=__import__('mathutils').Quaternion(axis,ang); rot=q.to_euler()
    bpy.ops.mesh.primitive_cube_add(size=1, location=mid)
    o=bpy.context.active_object; o.name=name; o.scale=(thick,thick,L); o.rotation_euler=rot
    o.data.materials.append(mat_metal); parts_metal.append(o); return o
posts=[(675,-3685),(925,-3685),(925,-3915),(675,-3915)]
# base plates at the actual ground
for i,(x,y) in enumerate(posts):
    gz=ground_z(x,y)
    box_obj('d079_base_%d'%i,(x,y,gz+6),(170,170,14))
# platform above the upper ring
plat_z=470
box_obj('d079_platform',(800,-3800,plat_z),(330,330,16))
for i,(x,y) in enumerate(posts):
    box_obj('d079_plat_leg_%d'%i,(x,y,plat_z-8),(34,34,26))
# cross bracing in two bays
for (a,b) in [((675,-3685),(925,-3915)),((925,-3685),(675,-3915))]:
    bar('d079_brace_lo_a',(a[0],a[1],150),(b[0],b[1],330),16)
    bar('d079_brace_lo_b',(b[0],b[1],150),(a[0],a[1],330),16)
    bar('d079_brace_hi_a',(a[0],a[1],560),(b[0],b[1],690),14)
# railing
for p0,p1 in [((650,-3950,plat_z+40),(950,-3950,plat_z+40)),((650,-3650,plat_z+40),(950,-3650,plat_z+40)),
              ((650,-3950,plat_z+40),(650,-3650,plat_z+40)),((950,-3950,plat_z+40),(950,-3650,plat_z+40))]:
    bar('d079_rail',p0,p1,10)
# pipe interface from the platform to the left mass wall (x=-861)
pipe_y=-3800; pipe_z=plat_z+40
p0=Vector((640,pipe_y,pipe_z)); p1=Vector((-880,pipe_y,pipe_z+12))
bar('d079_pipe',p0,p1,26)
for hx in [250,-150,-550]:
    gz=ground_z(hx,pipe_y)
    bar('d079_pipe_support',(hx,pipe_y,gz),(hx,pipe_y,pipe_z-20),12)
bpy.ops.object.select_all(action='DESELECT')
for o in parts_metal: o.select_set(True)
bpy.context.view_layer.objects.active=parts_metal[0]
bpy.ops.object.join(); tower=bpy.context.active_object; tower.name='d079_tower_assembly'
# ---- G02 anchored tension skin between tower top and left mass wall ----
ANCHOR_LIFT=float(__import__('os').environ.get('D079_ANCHOR_LIFT','0'))
import bmesh
# anchor lines: A on tower top (x 640..720, y -3800, z 700+lift), B on left mass wall (x -861, y -3650..-3900, z 660+lift)
sag=130.0
nx,ny=22,9
verts=[];faces=[];cols=[]
for j in range(ny):
    ty=j/(ny-1)
    ax=640+80*ty; az=700+ANCHOR_LIFT
    bx=-861; bz=660+ANCHOR_LIFT
    by=-3650-250*ty  # spread along the wall
    for i in range(nx):
        tx=i/(nx-1)
        # interpolate along x from A to B; y stays near line average, z sags
        x=ax*(1-tx)+bx*tx
        y=(-3800)*(1-tx)+by*tx
        z=(az*(1-tx)+bz*tx)-sag*math.sin(math.pi*tx)*(0.6+0.4*ty)
        verts.append((x,y,z))
        k=0.06*math.sin(i*1.3+j*0.7)
        cols.append((0.86+k,0.80+k,0.66+k,1))
for j in range(ny-1):
    for i in range(nx-1):
        a=j*nx+i;b=a+1;c=a+nx+1;d=a+nx
        faces.append((a,b,c,d))
me=bpy.data.meshes.new('d079_tension_skin'); me.from_pydata(verts,[],faces); me.validate(); me.update()
skin=bpy.data.objects.new('d079_tension_skin',me); scene.collection.objects.link(skin)
colattr=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(cols): colattr.data[i].color=c
me.materials.append(mat_skin)
# edge ropes + fine fibres + clamps (metal)
parts_rope=[]
for edge in [0,ny-1]:
    pts=[Vector(verts[edge*nx+i]) for i in range(nx)]
    for i in range(nx-1):
        bar('d079_edge_rope',pts[i],pts[i+1],7)
for j in range(1,ny-1,2):
    pts=[Vector(verts[j*nx+i]) for i in range(nx)]
    for i in range(0,nx-1,2):
        o=None
        p0,p1=pts[i],pts[i+1]
        d=p1-p0; mid=(p0+p1)/2
        bpy.ops.mesh.primitive_cylinder_add(radius=2.5, depth=d.length if d.length>0 else 1, location=mid)
        o=bpy.context.active_object; o.name='d079_fibre'
        if d.length>1e-6:
            z=Vector((0,0,1)); axis=z.cross(d.normalized())
            if axis.length>1e-6:
                axis.normalize(); o.rotation_mode='QUATERNION'; o.rotation_quaternion=__import__('mathutils').Quaternion(axis,z.angle(d.normalized()))
        o.data.materials.append(mat_metal); parts_rope.append(o)
# clamps at both anchor lines
for j in range(ny):
    for k in [0,nx-1]:
        p=Vector(verts[j*nx+k])
        bpy.ops.mesh.primitive_cube_add(size=1, location=p)
        o=bpy.context.active_object; o.name='d079_clamp'; o.scale=(26,26,26)
        o.data.materials.append(mat_metal); parts_rope.append(o)
if parts_rope:
    bpy.ops.object.select_all(action='DESELECT')
    for o in parts_rope: o.select_set(True)
    bpy.context.view_layer.objects.active=parts_rope[0]
    bpy.ops.object.join(); ropes=bpy.context.active_object; ropes.name='d079_tension_ropes'
# ---- G01 layered cut on the left mass wall (x=-861), facing the corridor ----
cutV=[];cutF=[];cutC=[]
palette=[(0.97,0.96,0.93),(0.93,0.86,0.69),(0.90,0.55,0.58),(0.55,0.54,0.21),(0.82,0.55,0.22),(0.31,0.52,0.66),(0.76,0.26,0.29)]
base_z=ground_z(-830,-4000)
z=base_z+4
for li in range(7):
    th=26+18*((li*7)%3)
    x0=-872; x1=-800+18*math.sin(li*1.7)
    y0=-4560+40*math.sin(li*0.9); y1=-3380-30*math.sin(li*1.3)
    col=palette[li%len(palette)]
    b=len(cutV)
    cutV += [(x0,y0,z),(x1,y0,z),(x1,y1,z),(x0,y1,z),(x0,y0,z+th),(x1,y0,z+th),(x1,y1,z+th),(x0,y1,z+th)]
    cutF += [(b,b+1,b+2),(b,b+2,b+3),(b+4,b+6,b+5),(b+4,b+7,b+6),(b,b+4,b+5),(b,b+5,b+1),(b+1,b+5,b+6),(b+1,b+6,b+2),(b+2,b+6,b+7),(b+2,b+7,b+3),(b+3,b+7,b+4),(b+3,b+4,b)]
    for _ in range(8): cutC.append((col[0],col[1],col[2],1))
    z+=th
me2=bpy.data.meshes.new('d079_layered_cut'); me2.from_pydata(cutV,[],cutF); me2.validate(); me2.update()
cut=bpy.data.objects.new('d079_layered_cut',me2); scene.collection.objects.link(cut)
ca2=me2.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(cutC): ca2.data[i].color=c
me2.materials.append(mat_cut)
print('D079 ensemble built: tower/ridge/skin/cut; anchorLift',ANCHOR_LIFT)

# --- D080 Batch A: subtract old blockout, re-form with procedural layers/water ---
def drop_prefix(prefixes,label):
    removed=[]
    for o in list(bpy.data.objects):
        if o.type!='MESH': continue
        n=o.name
        if any(n==p or n.startswith(p) for p in prefixes):
            removed.append(n); bpy.data.objects.remove(o,do_unlink=True)
    print('D080 drop',label,len(removed))
drop_prefix(['d079_'],'d079 add-ons')
drop_prefix(['MS02_S01_','MS02_S02_'],'old skins')
drop_prefix(['MS02_C01_','MS02_C02_'],'old cut bands')
drop_prefix(['MS02_F02_','MS02_F03_'],'old crest/shelf overlays')
drop_prefix(['MS02_L_','MS02_R_'],'old smooth masses')
drop_prefix(['MS02_W01'],'old water plane')
drop_prefix(['T_sediment','T_sedge'],'old shore bands')
drop_prefix(['author_shore_'],'old shore bank trials')
drop_prefix(['actor_fence_','actor_gate_','actor_lamp_'],'weak actors')
drop_prefix(['T_stone_','T_bent_edge_'],'generic stones / bent edges')
drop_prefix(['T_east_cleft_','T_exit_shelf_','T_left_spur_','T_west_plateau_','T_witness_bluff_'],'old terrain props')
drop_prefix(['actor_windsock_','actor_cloth_'],'weak wind props')
drop_prefix(['T_lifted_local_landmark','T_scrub_patch_','T_tension_edge_','T_tensioned_skin','T_threshold_datum','T_tie_'],'old sheets/ties')
drop_prefix(['MS02_R01_','MS02_R02_'],'old registration traces')
drop_prefix(['actor_chair_'],'weak chair')
drop_prefix(['MS02_B01'],'charcoal sample')
# ---- P01 eroded mesa masses: stacked irregular plateaus, strata on vertical cliff walls ----
import math
def hashf2(n):
    v=math.sin(n*127.1+311.7)*43758.5453; return v-math.floor(v)
STRATA_MUTED=[(0.86,0.82,0.72),(0.76,0.62,0.45),(0.62,0.42,0.34),(0.72,0.56,0.36),(0.48,0.44,0.34),(0.82,0.68,0.48),(0.58,0.52,0.44)]
mat_mesa=new_mat('d081_mesa_strata',(0.8,0.8,0.8),0.0,0.93,vertex_color=True)
def mesa_mass(name,cx,cy,zbase,plateaus,n_pts,rx,ry,clip_x,clip_dir,seed):
    V=[];F=[];C=[]
    for li,(rs,hf,offx,offy) in enumerate(plateaus):
        ztop=zbase+hf
        pts=[]
        for k in range(n_pts):
            a=2*math.pi*k/n_pts
            rr=rs*(1.0+0.13*math.sin(a*3+seed+li*2.1)+0.07*math.sin(a*7+seed*1.7+li*0.9))
            x=cx+offx+rx*rr*math.cos(a)
            y=cy+offy+ry*rr*math.sin(a)
            if clip_dir<0: x=min(x,clip_x-25*hashf2(seed+li+k*1.1))
            else: x=max(x,clip_x+25*hashf2(seed+li+k*1.1))
            pts.append((x,y))
        n=len(pts)
        # cliff wall with 5 strata bands
        bands=5
        for b in range(bands):
            zb=zbase+(ztop-zbase)*(b/bands); zt=zbase+(ztop-zbase)*((b+1)/bands)
            col=STRATA_MUTED[(b+li*2+int(seed))%len(STRATA_MUTED)]
            for k in range(n):
                k2=(k+1)%n; x0,y0=pts[k]; x1,y1=pts[k2]
                base=len(V)
                V.extend([(x0,y0,zb),(x1,y1,zb),(x1,y1,zt),(x0,y0,zt)])
                for _ in range(4): C.append((col[0]*(0.92+0.08*hashf2(seed*k+b)),col[1]*(0.92+0.08*hashf2(seed*k+b+1)),col[2]*(0.92+0.08*hashf2(seed*k+b+2)),1))
                F.extend([(base,base+1,base+2),(base,base+2,base+3)])
        # top plate
        base=len(V); topcol=(0.92,0.89,0.80)
        V.append((cx+offx,cy+offy,ztop)); C.append((*topcol,1))
        for (x,y) in pts: V.append((x,y,ztop)); C.append((topcol[0]*(0.94+0.06*hashf2(x+y)),topcol[1]*(0.94+0.06*hashf2(x*1.3+y)),topcol[2]*0.97,1))
        for k in range(1,n-1): F.append((base,base+k,base+k+1))
    me=bpy.data.meshes.new(name); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
    ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
    for i,c in enumerate(C): ca.data[i].color=c
    me.materials.append(mat_mesa)
    return ob
# left: three staggered plateaus ascending to the west; right: two broad plateaus
mesa_mass('d080_canyon_left',-2550,-5600,-330,[(1.00,520,0,0),(0.72,950,-380,260),(0.46,1380,-720,500)],44,2500,3400,-1150,-1,3.7)
mesa_mass('d080_canyon_right',3050,-5600,-330,[(1.00,430,0,0),(0.66,860,420,320),(0.40,1240,760,540)],36,1800,3000,1350,1,7.1)
# rock spires / broken blocks on the basin floor and ledges
V=[];F=[];C=[]
rock_mat=new_mat('d081_rock',(0.56,0.52,0.44),0.0,0.88,vertex_color=True)
for i in range(70):
    u=hashf2(i*3.3+1.1); v=hashf2(i*7.7+2.2); w=hashf2(i*1.3+3.3)
    side=-1 if u<0.5 else 1
    x=side*(-1100-1500*u) if side<0 else (1200+1500*u)
    y=-2300-6500*v
    z=surface_z(x,y) if 'surface_z' in globals() else ground_z(x,y)
    r=18+60*w; h=40+260*v; seg=6
    base=len(V); ring=[]
    for k in range(seg):
        a=2*math.pi*k/seg; ring.append(len(V)); V.append((x+r*math.cos(a)*(0.7+0.5*hashf2(i+k)),y+r*math.sin(a)*(0.7+0.5*hashf2(i+k+7)),z))
    top=len(V); V.append((x+30*(u-0.5),y+30*(v-0.5),z+h))
    for k in range(seg): F.append((ring[k],ring[(k+1)%seg],top))
    F.append(tuple(reversed(ring)))
    tone=[(0.56,0.52,0.44),(0.62,0.56,0.46),(0.50,0.48,0.42),(0.66,0.58,0.50)][int(w*4)%4]
    for _ in range(seg+1): C.append((tone[0]*(0.9+0.2*hashf2(i)),tone[1]*(0.9+0.2*hashf2(i+1)),tone[2]*(0.9+0.2*hashf2(i+2)),1))
me=bpy.data.meshes.new('d081_rock_spires'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_rock_spires',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(rock_mat)
# ---- A02 shared-boundary water/bank (single profile each) ----
mat_water=new_mat('d080_water',(0.05,0.12,0.16),0.0,0.045)
mat_bank=new_mat('d080_bank',(0.78,0.76,0.68),0.0,0.92,vertex_color=True)
def build_band(name_water,name_bank,y0,y1,zlevel,centerline,halfwidth,bank_out,bank_rise,steps=90,seed=1.0):
    wV=[];wF=[];bV=[];bF=[];bC=[]
    L=[];R=[]
    for i in range(steps+1):
        t=i/steps; y=y0+(y1-y0)*t
        c=centerline(y); w=halfwidth(y)
        L.append((c-w-6*math.sin(t*9+seed),y,zlevel-0.8))
        R.append((c+w+6*math.sin(t*11+seed*2),y,zlevel-0.8))
    # water surface quads
    for i in range(steps):
        b=len(wV); wV.extend([L[i],R[i],L[i+1],R[i+1]]); wF.extend([(b,b+1,b+3),(b,b+3,b+2)])
    # banks: from each edge outward+up (share the exact wet edge)
    for side,pts,own in [(-1,L,None),(1,R,None)]:
        for i in range(steps):
            x0,yy,z0=pts[i]; x1,y1b,z1=pts[i+1]
            ox=side*bank_out; oy=0
            bx0=x0+ox; bx1=x1+ox
            b=len(bV)
            bV.extend([(x0,yy,z0),(bx0,yy,z0+bank_rise),(x1,y1b,z1),(bx1,y1b,z1+bank_rise)])
            for k,c in enumerate([(0.55,0.62,0.60),(0.86,0.83,0.74),(0.55,0.62,0.60),(0.86,0.83,0.74)]): bC.append((c[0],c[1],c[2],1))
            bF.extend([(b,b+2,b+3),(b,b+3,b+1)])
    for nm,V,F,mat in [(name_water,wV,wF,mat_water)]:
        me=bpy.data.meshes.new(nm); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
        ob=bpy.data.objects.new(nm,me); bpy.context.scene.collection.objects.link(ob); me.materials.append(mat)
        for pp in me.polygons: pp.use_smooth=True
    me=bpy.data.meshes.new(name_bank); me.from_pydata([Vector(v) for v in bV],[],bF); me.validate(); me.update()
    ob=bpy.data.objects.new(name_bank,me); bpy.context.scene.collection.objects.link(ob)
    ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
    for i,c in enumerate(bC): ca.data[i].color=c
    me.materials.append(mat_bank)
    for pp in me.polygons: pp.use_smooth=True
# approach water strip (replaces T_sediment/T_sedge) — single profile
build_band('d080_stream_water','d080_stream_bank',-2254,-5,-3.0,
           lambda y:-430-70*math.sin(y*0.0016+0.3),
           lambda y:110+30*math.sin(y*0.004+1.0)+140*math.exp(-((y+900)/300)**2),
           95,4.0,120,1.3)
# macro pool (replaces MS02_W01) — single organic profile
poolV=[];poolF=[];banV=[];banF=[];banC=[]
cx,cy=-810,-4738
N=110
loop=[]
for k in range(N):
    a=2*math.pi*k/N
    rr=1.0+0.10*math.sin(a*3.1+2.0)+0.06*math.sin(a*7.3+0.7)
    loop.append((cx+620*math.cos(a)*rr, cy+2150*math.sin(a)*rr))
for k in range(N):
    k2=(k+1)%N
    b=len(poolV); poolV.extend([(cx,cy,-579.2),(*loop[k],-579.2),(*loop[k2],-579.2)]); poolF.append((b,b+1,b+2))
for k in range(N):
    k2=(k+1)%N
    x0,y0=loop[k]; x1,y1=loop[k2]
    # per-point outward normal from the smoothed loop (avoids radial folding)
    def outnorm(i):
        a=loop[(i-1)%N]; b=loop[(i+1)%N]
        tx=b[0]-a[0]; ty=b[1]-a[1]; L=math.hypot(tx,ty) or 1
        ox=-ty/L; oy=tx/L
        if (loop[i][0]-cx)*ox+(loop[i][1]-cy)*oy<0: ox,oy=-ox,-oy
        return ox*95,oy*95
    o0=outnorm(k); o1=outnorm(k2)
    b=len(banV); banV.extend([(x0,y0,-580.2),(x0+o0[0],y0+o0[1],-309.5),(x1,y1,-580.2),(x1+o1[0],y1+o1[1],-309.5)])
    for c in [(0.55,0.62,0.60),(0.86,0.83,0.74),(0.55,0.62,0.60),(0.86,0.83,0.74)]: banC.append((c[0],c[1],c[2],1))
    banF.extend([(b,b+1,b+3),(b,b+3,b+2)])
# (old macro pool omitted: replaced by the stream pond in D081 layout)
me=bpy.data.meshes.new('d080_pool_water'); me.from_pydata([Vector(v) for v in poolV],[],poolF); me.validate(); me.update()
ob=bpy.data.objects.new('d080_pool_water',me); bpy.context.scene.collection.objects.link(ob); me.materials.append(mat_water)
for pp in me.polygons: pp.use_smooth=True
me=bpy.data.meshes.new('d080_pool_bank'); me.from_pydata([Vector(v) for v in banV],[],banF); me.validate(); me.update()
ob=bpy.data.objects.new('d080_pool_bank',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(banC): ca.data[i].color=c
me.materials.append(mat_bank)
for pp in me.polygons: pp.use_smooth=True
print('D080 Batch A re-form built')

# --- D081 Phase A: composite landscape — vessels, settlement, vegetation, giant silhouette ---
import math
def hashv(n):
    v=math.sin(n*127.1+311.7)*43758.5453; return v-math.floor(v)
def make_vc_mat(name,rough=0.9,metal=0.0):
    m=bpy.data.materials.new(name); m.use_nodes=True
    nt=m.node_tree; bs=nt.nodes['Principled BSDF']
    ca=nt.nodes.new('ShaderNodeVertexColor'); ca.layer_name='Col'
    nt.links.new(ca.outputs['Color'],bs.inputs['Base Color'])
    bs.inputs['Roughness'].default_value=rough; bs.inputs['Metallic'].default_value=metal
    return m
mat_ceramic=make_vc_mat('d081_ceramic',0.12,0.0)
mat_settle=make_vc_mat('d081_settlement',0.65,0.05)
mat_plant=make_vc_mat('d081_plant',0.85,0.0)
mat_paper=make_vc_mat('d081_paper_cutout',0.95,0.0)
# --- giant ceramic vessels (lathe profiles), one merged mesh ---
pot_profiles=[
 [(0.0,0.0),(210,0),(285,24),(390,120),(480,285),(450,450),(345,585),(240,645),(264,705),(210,750)],
 [(0.0,0.0),(135,0),(180,18),(255,84),(306,186),(285,294),(210,375),(150,420),(168,456),(132,486)],
 [(0.0,0.0),(90,0),(120,12),(165,60),(186,126),(168,192),(120,240),(84,270),(96,294),(72,312)],
]
pot_centers=[(-420,-3650),(520,-3100),(1180,-4300)]
V=[];F=[];C=[]
for pi,(prof,(cx,cy)) in enumerate(zip(pot_profiles,pot_centers)):
    base=ground_z(cx,cy)+2
    seg=40; ringmap=[]
    for (r,z) in prof:
        ring=[]
        for k in range(seg):
            a=2*math.pi*k/seg
            ring.append(len(V))
            V.append((cx+r*math.cos(a),cy+r*math.sin(a),base+z))
        ringmap.append(ring)
    for i in range(len(prof)-1):
        a=ringmap[i]; b=ringmap[i+1]
        for k in range(seg):
            k2=(k+1)%seg
            F.append((a[k],a[k2],b[k2],b[k]))
    # cap bottom + top ring close
    for k in range(1,seg-1):
        F.append((ringmap[0][0],ringmap[0][k+1],ringmap[0][k]))
        F.append((ringmap[-1][0],ringmap[-1][k],ringmap[-1][k+1]))
    for _ in V: pass
    tone=[(0.92,0.84,0.70),(0.82,0.58,0.52),(0.70,0.66,0.58)][pi%3]
    for ri,(r,z) in enumerate(prof):
        for k in range(seg):
            c=(tone[0]*(0.9+0.1*hashv(pi*7+ri)),tone[1]*(0.9+0.1*hashv(pi*5+ri)),tone[2]*(0.9+0.1*hashv(pi*3+ri)))
            C.append((c[0],c[1],c[2],1))
me=bpy.data.meshes.new('d081_vessels'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_vessels',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_ceramic); 
for pp in me.polygons: pp.use_smooth=True
# --- settlements: clustered stacked boxes along both canyon ledges, merged ---
def canyon_bvh():
    trees=[]
    for nm in ['d080_canyon_left','d080_canyon_right']:
        o=bpy.data.objects.get(nm)
        if o:
            vs=[o.matrix_world @ vv.co for vv in o.data.vertices]
            polys=[[i for i in pp.vertices] for pp in o.data.polygons]
            trees.append(BVHTree.FromPolygons(vs,polys,all_triangles=False))
    return trees
ctrees=canyon_bvh()
def surface_z(x,y):
    for t in ctrees:
        h=t.ray_cast(Vector((x,y,3000.0)),Vector((0,0,-1.0)),20000.0)
        if h[0] is not None: return h[0].z
    return ground_z(x,y)
V=[];F=[];C=[]
settle_id=0
for side in [-1,1]:
    for cluster in range(7):
        cy=-2600-520*cluster-200*hashv(cluster*3.3+side)
        for n in range(11):
            u=hashv(n*7.1+cluster*3.7+side*11)
            v=hashv(n*3.3+cluster*5.1+side*7)
            w=hashv(n*1.7+cluster*9.1+side*3)
            x=(side*(-1080-260*u)) if side<0 else (1090+260*u)
            y=cy+240*(v-0.5)
            z=surface_z(x,y)
            if z is None: continue
            sx=30+54*u; sy=30+54*v; sz=40+130*w
            base=len(V)
            x0,x1=x-sx/2,x+sx/2; y0,y1=y-sy/2,y+sy/2; z0,z1=z+1,z+sz
            V.extend([(x0,y0,z0),(x1,y0,z0),(x1,y1,z0),(x0,y1,z0),(x0,y0,z1),(x1,y0,z1),(x1,y1,z1),(x0,y1,z1)])
            F.extend([(base,base+1,base+2),(base,base+2,base+3),(base+4,base+6,base+5),(base+4,base+7,base+6),
                      (base,base+4,base+5),(base,base+5,base+1),(base+1,base+5,base+6),(base+1,base+6,base+2),
                      (base+2,base+6,base+7),(base+2,base+7,base+3),(base+3,base+7,base+4),(base+3,base+4,base)])
            tone=[(0.86,0.82,0.72),(0.78,0.74,0.64),(0.88,0.80,0.70),(0.72,0.68,0.60)][int(u*4)%4]
            for _ in range(8): C.append((tone[0],tone[1],tone[2],1))
            settle_id+=1
me=bpy.data.meshes.new('d081_settlement'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_settlement',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_settle)
for pp in me.polygons: pp.use_smooth=False
# --- vegetation / fungus clusters: cones+spheres stalks, merged ---
V=[];F=[];C=[]
def add_cone(cx,cy,cz,r,h,seg=7,tone=(0.55,0.60,0.35)):
    base=len(V); ring=[]
    for k in range(seg):
        a=2*math.pi*k/seg; ring.append(len(V)); V.append((cx+r*math.cos(a),cy+r*math.sin(a),cz))
    tip=len(V); V.append((cx,cy,cz+h))
    for k in range(seg):
        F.append((ring[k],ring[(k+1)%seg],tip))
    F.append(tuple(reversed(ring)))
    for _ in range(seg+1): C.append((tone[0]*(0.85+0.3*hashv(cx*0.1+cy)),tone[1]*(0.85+0.3*hashv(cy*0.1+cz)),tone[2]*(0.85+0.3*hashv(cx+cz)),1))
for i in range(260):
    u=hashv(i*3.3+1.1); v=hashv(i*7.7+2.2); w=hashv(i*1.3+3.3)
    side=-1 if u<0.5 else 1
    x=(side<0)*(-950-420*u) + (side>0)*(1080+420*u)
    y=-2400-6200*v
    z=surface_z(x,y)
    if z is None: z=ground_z(x,y)
    tone=[(0.52,0.58,0.34),(0.62,0.55,0.30),(0.45,0.52,0.38),(0.70,0.62,0.48)][int(w*4)%4]
    for q in range(3):
        qx=x+(hashf2(i*3.1+q)-0.5)*40; qy=y+(hashf2(i*5.7+q)-0.5)*40
        qz=surface_z(qx,qy) if 'surface_z' in globals() else z
        if qz is None: qz=z
        add_cone(qx,qy,qz+1,4+9*hashf2(i+q),10+34*w,7,tone)
    if w>0.55:
        add_cone(x+10,y+6,z+0.5,3+5*u,6+14*v,6,(0.70,0.60,0.50))
me=bpy.data.meshes.new('d081_flora'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_flora',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_plant)
# --- giant 2D animal silhouette (paper cutout bull) standing at distance ---
bull_pts=[(0,0),(120,0),(150,20),(300,10),(340,60),(320,130),(260,150),(230,210),(150,220),(120,260),(80,260),(70,210),(40,205),(30,160),(-20,150),(-30,90),(-10,60)]
V=[];F=[];C=[]
bx,by,bz=240,-2150,0
zbase=surface_z(bx,by) or ground_z(bx,by)
scale=6.5
front=len(V)
for (px,py) in bull_pts: V.append((bx+px*scale,by,zbase+py*scale+2))
back=len(V)
for (px,py) in bull_pts: V.append((bx+px*scale,by+34,zbase+py*scale+2))
for k in range(1,len(bull_pts)-1): F.append((front,front+k,front+k+1))
for k in range(1,len(bull_pts)-1): F.append((back,back+k+1,back+k))
n=len(bull_pts)
for k in range(n):
    k2=(k+1)%n
    F.append((front+k,front+k2,back+k2,back+k))
for _ in V: C.append((0.10,0.10,0.10,1))
me=bpy.data.meshes.new('d081_bull_silhouette'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_bull_silhouette',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_paper)
# ground strata slabs to break the empty floor
V=[];F=[];C=[]
for i in range(90):
    u=hashf2(i*3.7+0.3); v=hashf2(i*5.1+1.7); w=hashf2(i*9.3+2.9)
    x=(u-0.5)*2600; y=-2600-6800*v
    z=surface_z(x,y) if 'surface_z' in globals() else ground_z(x,y)
    if z is None: z=ground_z(x,y)
    rx=40+120*u; ry=30+90*w; th=4+10*v
    n=7; base=len(V); ring=[]
    for k in range(n):
        a=2*math.pi*k/n; rr=1+0.35*(hashf2(i*2.1+k)-0.5)
        ring.append(len(V)); V.append((x+rx*rr*math.cos(a),y+ry*rr*math.sin(a),z+th))
    for k in range(n): V.append((x+rx*(1+0.3*(hashf2(i+k)-0.5))*math.cos(2*math.pi*k/n),y+ry*(1+0.3*(hashf2(i+k+3)-0.5))*math.sin(2*math.pi*k/n),z))
    top=[len(V)-n+k for k in range(n)]
    for k in range(n):
        k2=(k+1)%n
        F.append((ring[k],ring[k2],top[k2],top[k]))
    F.append(tuple(reversed(ring)))
    tone=[(0.86,0.82,0.72),(0.80,0.74,0.62),(0.74,0.68,0.56),(0.90,0.86,0.76)][int(w*4)%4]
    for _ in range(2*n): C.append((tone[0],tone[1],tone[2],1))
me=bpy.data.meshes.new('d081_ground_slabs'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_ground_slabs',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(rock_mat)
# corridor growth frames: curved arches with hanging strands (enclosing interior)
V=[];F=[];C=[]
frame_mat=new_mat('d081_frame',(0.82,0.74,0.62),0.0,0.85,vertex_color=True)
def add_tube(path,radius,col,seg=6):
    for i in range(len(path)-1):
        p0=Vector(path[i]); p1=Vector(path[i+1]); d=p1-p0; L=d.length
        if L<1e-3: continue
        up=Vector((0,0,1)) if abs(d.normalized().z)<0.9 else Vector((1,0,0))
        u=d.normalized().cross(up).normalized(); v=u.cross(d.normalized()).normalized()
        r0=len(V)
        for sgn in (-1,1):
            for k in range(seg):
                a=2*math.pi*k/seg
                V.append(tuple(p0+u*(math.cos(a)*radius)+v*(math.sin(a)*radius)))
        r1=len(V)
        for k in range(seg):
            a=2*math.pi*k/seg
            V.append(tuple(p1+u*(math.cos(a)*radius)+v*(math.sin(a)*radius)))
        for k in range(seg):
            k2=(k+1)%seg
            F.extend([(r0+k,r0+k2,r1+k2),(r0+k,r1+k2,r1+k)])
        for _ in range(2*seg): C.append((col[0],col[1],col[2],1))
for i in range(7):
    y=-2800-620*i
    zbase=ground_z(0,y)+2
    height=380+160*hashf2(i*3.1)
    pts=[]
    for k in range(13):
        t=k/12.0
        x=-880+1970*t
        z=zbase+height*math.sin(math.pi*t)*(0.85+0.15*math.sin(t*7+i))
        pts.append((x,y,z))
    add_tube(pts,6.0,(0.78,0.70,0.58))
    # hanging strands from the arch
    for j in range(3,10):
        x=-880+1970*(j/12.0); zz=zbase+height*math.sin(math.pi*(j/12.0))*0.9
        L=90+160*hashf2(i*7+j)
        for k in range(2):
            V.extend([(x+2*k,y,zz),(x+2*k+8*(hashf2(i+j+k)-0.5),y+4,L+zz*0.0)])
        # single thin strand as 2-vertex line -> use tiny tube
        add_tube([(x,y,zz),(x+6*(hashf2(i+j)-0.5),y,zz-L)],1.5,(0.66,0.58,0.46))
me=bpy.data.meshes.new('d081_corridor_frames'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_corridor_frames',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(frame_mat)
# corridor frame feet: solid bases at the two ends of each arch
mat_feet=new_mat('d081_feet',(0.78,0.72,0.58),0.0,0.85,vertex_color=True)
feetV=[];feetF=[];feetC=[]
for i in range(7):
    fy=-700-330*i
    for fx in (-880,1090):
        gy=(tsurf(fx,fy) if 'tsurf' in globals() else -3)
        b=len(feetV); s2=38
        feetV.extend([(fx-s2,fy-s2,gy),(fx+s2,fy-s2,gy),(fx+s2,fy+s2,gy),(fx-s2,fy+s2,gy),(fx-s2,fy-s2,gy+60),(fx+s2,fy-s2,gy+60),(fx+s2,fy+s2,gy+60),(fx-s2,fy+s2,gy+60)])
        feetF.extend([(b,b+1,b+2),(b,b+2,b+3),(b+4,b+6,b+5),(b+4,b+7,b+6),(b,b+4,b+5),(b,b+5,b+1),(b+1,b+5,b+6),(b+1,b+6,b+2),(b+2,b+6,b+7),(b+2,b+7,b+3),(b+3,b+7,b+4),(b+3,b+4,b)])
        for _ in range(8): feetC.append((0.78,0.72,0.58,1))
me=bpy.data.meshes.new('d081_frame_feet'); me.from_pydata([Vector(v) for v in feetV],[],feetF); me.validate(); me.update()
ob=bpy.data.objects.new('d081_frame_feet',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(feetC): ca.data[i].color=c
me.materials.append(mat_feet)
# D081 layout: move the composite along the travel axis so it is experienced at +6..+3
def shift_y(objnames,dy):
    for n in objnames:
        o=bpy.data.objects.get(n)
        if o: o.location.y += dy
shift_y(['d080_canyon_left','d080_canyon_right'],4541)
shift_y(['d081_rock_spires','d081_settlement','d081_flora','d081_ground_slabs','d081_corridor_frames'],2100)
shift_y(['d081_vessels'],2300)
shift_y(['d081_bull_silhouette'],350)
# drop old macro pool (now behind the +5 camera)
for nm in ['d080_pool_water','d080_pool_bank']:
    o=bpy.data.objects.get(nm)
    if o: bpy.data.objects.remove(o,do_unlink=True)
print('D081 layout applied: composite now along +6..+3')

# --- D081 approach band: paper strata, fibres, rivulets, micro communities at +2..0 ---
import math
def hash3(n):
    v=math.sin(n*127.1+311.7)*43758.5453; return v-math.floor(v)
mat_paperband=new_mat('d081_paper_band',(0.90,0.87,0.78),0.0,0.92,vertex_color=True)
mat_fibre=new_mat('d081_fibre',(0.72,0.66,0.54),0.0,0.9,vertex_color=True)
_tg=bpy.data.objects.get('T_ground'); tground=bvh(_tg) if _tg else None
def tsurf(x,depth):
    if tground:
        h=tground.ray_cast(Vector((x,depth,3000.0)),Vector((0,0,-1.0)),20000.0)
        if h[0] is not None: return h[0].z
    return -1.0
# flat paper strata sheets, lateral only (keep the square sight-line clear)
V=[];F=[];C=[]
for i in range(46):
    u=hash3(i*3.1+0.7); v=hash3(i*7.3+1.9); w=hash3(i*1.7+2.6)
    side=-1 if u<0.5 else 1
    x=side*(12+240*u)
    depth=-(5+88*v)
    base_y=tsurf(x,depth)
    rx=10+34*u; rz=6+22*v
    n=6; base=len(V)
    for k in range(n):
        a=2*math.pi*k/n; rr=1+0.4*(hash3(i*2.3+k)-0.5)
        px=x+rx*rr*math.cos(a); pd=depth+rz*rr*math.sin(a)
        V.append((px, pd, tsurf(px,pd)+0.5+1.2*w+0.15*math.sin(a*3)))
    for k in range(1,n-1): F.append((base,base+k,base+k+1))
    for _ in range(n): C.append((0.92*(0.95+0.05*hash3(i)),0.88*(0.95+0.05*hash3(i+1)),0.78,1))
me=bpy.data.meshes.new('d081_paper_strata'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_paper_strata',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_paperband)
# fibre arcs: thin curved tubes at low height, lateral
V=[];F=[];C=[]
def add_fibre(points,r,col):
    for i2 in range(len(points)-1):
        p0=Vector(points[i2]);p1=Vector(points[i2+1]);d=p1-p0;L=d.length
        if L<1e-4: continue
        up=Vector((0,0,1)); u=d.normalized().cross(up).normalized(); v=u.cross(d.normalized()).normalized()
        seg=5;r0=len(V)
        for sgn in (1,):
            for k in range(seg):
                a=2*math.pi*k/seg
                V.append(tuple(p0+u*(math.cos(a)*r)+v*(math.sin(a)*r)))
        r1=len(V)
        for k in range(seg):
            a=2*math.pi*k/seg
            V.append(tuple(p1+u*(math.cos(a)*r)+v*(math.sin(a)*r)))
        for k in range(seg):
            k2=(k+1)%seg
            F.extend([(r0+k,r0+k2,r1+k2),(r0+k,r1+k2,r1+k)])
        for _ in range(2*seg): C.append((col[0],col[1],col[2],1))
for i in range(26):
    u=hash3(i*5.1+0.3); v=hash3(i*3.7+1.1); w=hash3(i*9.1+2.2)
    side=-1 if u<0.5 else 1
    x0=side*(10+180*u); d0=-(8+80*v)
    pts=[]
    for k in range(7):
        t=k/6.0
        px=x0+side*26*t+6*math.sin(t*5+i); pd=d0+10*t
        pts.append((px, pd, tsurf(px,pd)+0.8+6*w*math.sin(math.pi*t)))
    add_fibre(pts,0.5+0.9*w,(0.74,0.66,0.52))
me=bpy.data.meshes.new('d081_approach_fibres'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_approach_fibres',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_fibre)
# lateral micro communities + rivulets near the approach
V=[];F=[];C=[]
for i in range(40):
    u=hash3(i*2.7+1.3); v=hash3(i*6.1+0.5); w=hash3(i*4.4+2.8)
    side=-1 if u<0.5 else 1
    x=side*(14+200*u); depth=-(6+86*v)
    r=1.2+4*w; h=1.5+7*v
    gy=tsurf(x,depth)
    base=len(V); ring=[]
    for k in range(5):
        a=2*math.pi*k/5; ring.append(len(V)); V.append((x+r*math.cos(a), depth+r*math.sin(a), gy+0.3+0.4*hash3(i+k)))
    tip=len(V); V.append((x,depth,gy+0.8+h))
    for k in range(5): F.append((ring[k],ring[(k+1)%5],tip))
    F.append(tuple(reversed(ring)))
    for _ in range(6): C.append((0.62,0.60,0.40,1))
me=bpy.data.meshes.new('d081_approach_micro'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_approach_micro',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_plant)
print('D081 approach band built')

# --- D081 pass 5: near-square band, river treatment, +5 relation fixes, more PCG ---
import math
def hv(n):
    v=math.sin(n*127.1+311.7)*43758.5453; return v-math.floor(v)
def river_c(z): return -430-70*math.sin(z*0.0016+0.3)
def river_w(z): return 110+30*math.sin(z*0.004+1.0)+140*math.exp(-((z-900)/300)**2)
# helper: merge simple prisms/rocks/cones into one mesh
def build_mesh(name, V, F, C, mat, smooth=False):
    me=bpy.data.meshes.new(name); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
    ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
    for i,c in enumerate(C): ca.data[i].color=c
    me.materials.append(mat)
    for pp in me.polygons: pp.use_smooth=smooth
    return ob
def rock_prism(V,F,C,x,y,z,r,h,seg,col):
    base=len(V); ring=[]
    for k in range(seg):
        a=2*math.pi*k/seg; rr=r*(0.65+0.7*hv(x*0.1+y*0.2+k))
        ring.append(len(V)); V.append((x+rr*math.cos(a),y+rr*math.sin(a),z))
    tip=len(V); V.append((x+r*0.3*(hv(x)-0.5),y+r*0.3*(hv(y)-0.5),z+h))
    for k in range(seg): F.append((ring[k],ring[(k+1)%seg],tip))
    F.append(tuple(reversed(ring)))
    for _ in range(seg+1): C.append((col[0],col[1],col[2],1))
# 1) NEAR-SQUARE BAND: paper strata / fibres / micro at z_gltf 3..14, lateral only
mat_paper2=new_mat('d081_paper2',(0.92,0.89,0.80),0.0,0.93,vertex_color=True)
V=[];F=[];C=[]
def zsurf_approach(x, depth):
    # T_ground raycast (approach ground) in Blender coords: (x, depth, height)
    o=bpy.data.objects.get('T_ground')
    if o:
        h=Vector((x,depth,3000.0)); hit=o.ray_cast(h,Vector((0,0,-1.0)),20000.0) if False else None
    # reuse tground BVH from the approach band section if present
    try:
        if tground:
            hh=tground.ray_cast(Vector((x,depth,3000.0)),Vector((0,0,-1.0)),20000.0)
            if hh[0] is not None: return hh[0].z
    except Exception: pass
    return -6.0
for i in range(34):
    u=hv(i*3.3+0.2); v=hv(i*7.7+1.1); w=hv(i*1.9+2.5)
    side=-1 if u<0.5 else 1
    x=side*(4+60*u); depth=-(3+27*v)
    gy=zsurf_approach(x,depth)
    rx=3+9*u; rz=2.5+6*v
    n=5; base=len(V)
    for k in range(n):
        a=2*math.pi*k/n; rr=1+0.45*(hv(i*2.2+k)-0.5)
        px=x+rx*rr*math.cos(a); pd=depth+rz*rr*math.sin(a)
        V.append((px,pd,zsurf_approach(px,pd)+0.25+0.5*w))
    for k in range(1,n-1): F.append((base,base+k,base+k+1))
    for _ in range(n): C.append((0.92,0.88,0.78,1))
for i in range(16):
    u=hv(i*5.3+0.7); v=hv(i*3.1+2.2)
    side=-1 if u<0.5 else 1
    x0=side*(5+46*u); d0=-(4+26*v)
    pts=[]
    for k in range(5):
        t=k/4.0; px=x0+side*10*t+2*math.sin(t*4+i); pd=d0+3*t
        pts.append((px,pd,zsurf_approach(px,pd)+0.6+3*v*math.sin(math.pi*t)))
    for i2 in range(len(pts)-1):
        p0=Vector(pts[i2]);p1=Vector(pts[i2+1]);d=p1-p0;L=d.length
        if L<1e-4: continue
        upa=Vector((0,0,1)); uu=d.normalized().cross(upa).normalized(); vv=uu.cross(d.normalized()).normalized()
        seg=4;r=0.5+0.8*hv(i+i2)
        r0=len(V)
        for sgn in (1,):
            for k in range(seg):
                a=2*math.pi*k/seg; V.append(tuple(p0+uu*(math.cos(a)*r)+vv*(math.sin(a)*r)))
        r1=len(V)
        for k in range(seg):
            a=2*math.pi*k/seg; V.append(tuple(p1+uu*(math.cos(a)*r)+vv*(math.sin(a)*r)))
        for k in range(seg):
            k2=(k+1)%seg; F.extend([(r0+k,r0+k2,r1+k2),(r0+k,r1+k2,r1+k)])
        for _ in range(2*seg): C.append((0.74,0.66,0.52,1))
build_mesh('d081_near_square_band',V,F,C,mat_paper2)
# 2) RIVER TREATMENT: bank rocks, reeds, foam lines, crossings, islands (z_gltf 10..2100)
V=[];F=[];C=[]
mat_river_rock=new_mat('d081_river_rock',(0.52,0.50,0.44),0.0,0.9,vertex_color=True)
for i in range(150):
    u=hv(i*3.7+0.1); v=hv(i*5.9+1.4); w=hv(i*2.3+2.7)
    side=-1 if u<0.5 else 1
    z=10+2090*v
    half=river_w(z)
    x=river_c(z)+side*(half+6+50*u)
    depth=-z
    gy=tsurf(x,depth) if 'tsurf' in globals() else -3
    r=2.5+7*w; h=4+16*v
    col=[(0.52,0.50,0.44),(0.60,0.55,0.46),(0.46,0.46,0.40)][int(w*3)%3]
    rock_prism(V,F,C,x,depth,gy-1.5,r,h,6,col)
me=bpy.data.meshes.new('d081_river_rocks'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_river_rocks',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_river_rock)
# reeds along banks (thin cones)
V=[];F=[];C=[]
for i in range(220):
    u=hv(i*1.7+0.3); v=hv(i*4.1+1.9); w=hv(i*8.3+2.1)
    side=-1 if u<0.5 else 1
    z=8+2090*v
    half=river_w(z)
    x=river_c(z)+side*(half-8-60*u)
    depth=-z
    gy=tsurf(x,depth) if 'tsurf' in globals() else -3
    blade=3+9*w; seg=3
    base=len(V); ring=[]
    for k in range(seg):
        a=2*math.pi*k/seg; ring.append(len(V)); V.append((x+(0.8+1.2*u)*math.cos(a), depth+(0.8+1.2*u)*math.sin(a), gy-0.5))
    tip=len(V); V.append((x+2*(hv(i)-0.5), depth+2*(hv(i+1)-0.5), gy+blade))
    for k in range(seg): F.append((ring[k],ring[(k+1)%seg],tip))
    for _ in range(seg+1): C.append((0.55*(0.8+0.4*hv(i)),0.62*(0.8+0.3*hv(i+1)),0.38,1))
me=bpy.data.meshes.new('d081_reeds'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_reeds',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_plant)
# foam lines along the stream surface
mat_foam=new_mat('d081_foam',(0.90,0.94,0.92),0.0,0.6,vertex_color=True)
V=[];F=[];C=[]
for i in range(46):
    u=hv(i*2.9+0.6); v=hv(i*6.7+1.2)
    z0=20+2060*v
    half=river_w(z0)
    side=-1 if u<0.5 else 1
    x0=river_c(z0)+side*(half*0.25+0.5*half*u)
    seg=6; pts=[]
    for k in range(seg):
        t=k/(seg-1)
        z=z0+60*t; x=x0+side*8*math.sin(t*4+i)+4*(hv(i+k)-0.5)
        pts.append((x,-z,-2.6))
    for k in range(seg-1):
        p0=Vector(pts[k]);p1=Vector(pts[k+1]);d=p1-p0;L=d.length
        if L<1e-4: continue
        upa=Vector((0,0,1)); uu=d.normalized().cross(upa).normalized(); vv=uu.cross(d.normalized()).normalized()
        r=0.25+0.5*hv(i)
        r0=len(V)
        for sgn in (1,):
            for q in range(3):
                a=2*math.pi*q/3; V.append(tuple(p0+uu*(math.cos(a)*r)+vv*(math.sin(a)*r)))
        r1=len(V)
        for q in range(3):
            a=2*math.pi*q/3; V.append(tuple(p1+uu*(math.cos(a)*r)+vv*(math.sin(a)*r)))
        for q in range(3):
            q2=(q+1)%3; F.extend([(r0+q,r0+q2,r1+q2),(r0+q,r1+q2,r1+q)])
        for _ in range(6): C.append((0.92,0.95,0.93,1))
me=bpy.data.meshes.new('d081_foam'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_foam',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_foam)
# river crossings: 4 thicker frames over the water with base blocks
mat_frame2=new_mat('d081_frame2',(0.80,0.72,0.58),0.0,0.85,vertex_color=True)
for ci,z in enumerate([420,820,1220,1620]):
    depth=-z; gy=tsurf(-520,depth) if 'tsurf' in globals() else -3
    pts=[]
    zc=z; hw=river_w(zc)+120; xl=river_c(zc)-hw; xr=river_c(zc)+hw
    for k in range(11):
        t=k/10.0
        x=xl+(xr-xl)*t
        hh=gy+180+80*math.sin(math.pi*t)*(0.7+0.3*math.sin(ci*2.1+t*5))
        pts.append((x,depth,hh))
    V=[];F=[];C=[]
    for k in range(len(pts)-1):
        p0=Vector(pts[k]);p1=Vector(pts[k+1]);d=p1-p0;L=d.length
        if L<1e-4: continue
        upa=Vector((0,0,1)); uu=d.normalized().cross(upa).normalized(); vv=uu.cross(d.normalized()).normalized()
        r=5.0; seg=6
        r0=len(V)
        for q in range(seg):
            a=2*math.pi*q/seg; V.append(tuple(p0+uu*(math.cos(a)*r)+vv*(math.sin(a)*r)))
        r1=len(V)
        for q in range(seg):
            a=2*math.pi*q/seg; V.append(tuple(p1+uu*(math.cos(a)*r)+vv*(math.sin(a)*r)))
        for q in range(seg):
            q2=(q+1)%seg; F.extend([(r0+q,r0+q2,r1+q2),(r0+q,r1+q2,r1+q)])
        for _ in range(2*seg): C.append((0.82,0.74,0.60,1))
    # base blocks at both feet
    for fx in (xl,xr):
        fgy=tsurf(fx,depth) if 'tsurf' in globals() else gy
        b=len(V); s=26
        V.extend([(fx-s,depth-s,fgy),(fx+s,depth-s,fgy),(fx+s,depth+s,fgy),(fx-s,depth+s,fgy),(fx-s,depth-s,fgy+22),(fx+s,depth-s,fgy+22),(fx+s,depth+s,fgy+22),(fx-s,depth+s,fgy+22)])
        F.extend([(b,b+1,b+2),(b,b+2,b+3),(b+4,b+6,b+5),(b+4,b+7,b+6),(b,b+4,b+5),(b,b+5,b+1),(b+1,b+5,b+6),(b+1,b+6,b+2),(b+2,b+6,b+7),(b+2,b+7,b+3),(b+3,b+7,b+4),(b+3,b+4,b)])
        for _ in range(8): C.append((0.76,0.70,0.56,1))
    me=bpy.data.meshes.new('d081_river_cross_%d'%ci); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
    ob=bpy.data.objects.new('d081_river_cross_%d'%ci,me); bpy.context.scene.collection.objects.link(ob)
    ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
    for i,c in enumerate(C): ca.data[i].color=c
    me.materials.append(mat_frame2)
# islands in the river
mat_island=new_mat('d081_island',(0.80,0.74,0.62),0.0,0.9,vertex_color=True)
for ii,z in enumerate([560,1000,1450]):
    depth=-z; cx=river_c(z)+(60 if ii%2==0 else -80)
    V=[];F=[];C=[]
    r=44+30*hv(ii*3.1); n=8
    for k in range(n):
        a=2*math.pi*k/n; rr=1+0.3*(hv(ii*2.1+k)-0.5)
        V.append((cx+r*rr*math.cos(a),depth+r*1.6*rr*math.sin(a),-2.0))
    for k in range(1,n-1): F.append((0,k,k+1))
    for _ in range(n): C.append((0.82,0.76,0.64,1))
    # small vegetation on island
    for q in range(6):
        px=cx+30*(hv(ii*5+q)-0.5); pd=depth+20*(hv(ii*7+q+1)-0.5)
        b=len(V); seg=3
        for k in range(seg):
            a=2*math.pi*k/seg; V.append((px+1.5*math.cos(a),pd+1.5*math.sin(a),-1.6))
        tip=len(V); V.append((px,pd,-1.6+5+6*hv(ii*3+q+2)))
        for k in range(seg): F.append((b+k,b+(k+1)%seg,tip))
        for _ in range(seg+1): C.append((0.55,0.62,0.36,1))
    me=bpy.data.meshes.new('d081_island_%d'%ii); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
    ob=bpy.data.objects.new('d081_island_%d'%ii,me); bpy.context.scene.collection.objects.link(ob)
    ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
    for i,c in enumerate(C): ca.data[i].color=c
    me.materials.append(mat_island)
# 3) +5 relation fixes: vessel plinths + ropes to frames/cliff; frame feet plates
for pi,(cx,cy) in enumerate([(-420,-3650),(520,-3100),(1180,-4300)]):
    o=bpy.data.objects.get('d081_vessels')
# vessel plinths + tie-down ropes/stakes (make the giant pots relate to the ground)
mat_plinth=new_mat('d081_plinth',(0.62,0.58,0.48),0.0,0.9,vertex_color=True)
mat_rope2=new_mat('d081_rope',(0.72,0.64,0.50),0.0,0.85,vertex_color=True)
V=[];F=[];C=[]
for (cx,czgltf) in [(-420,3650),(520,3100),(1180,4300)]:
    depth=-czgltf; gy=tsurf(cx,depth) if 'tsurf' in globals() else -300
    n=20; rad=520
    ring=[];ringT=[]
    for k in range(n):
        a=2*math.pi*k/n
        x=cx+rad*math.cos(a); d=depth+rad*math.sin(a)
        ring.append(len(V)); V.append((x,d,gy-6))
    for k in range(n):
        a=2*math.pi*k/n
        x=cx+(rad-40)*math.cos(a); d=depth+(rad-40)*math.sin(a)
        ringT.append(len(V)); V.append((x,d,gy+8))
    for k in range(n):
        k2=(k+1)%n
        F.extend([(ring[k],ring[k2],ringT[k2]),(ring[k],ringT[k2],ringT[k])])
    for _ in range(2*n): C.append((0.60,0.56,0.46,1))
me=bpy.data.meshes.new('d081_vessel_plinths'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_vessel_plinths',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_plinth)
# ropes + stakes: 3 ropes per vessel from rim to ground stakes
V=[];F=[];C=[]
for (cx,czgltf) in [(-420,3650),(520,3100),(1180,4300)]:
    depth=-czgltf; gy=tsurf(cx,depth) if 'tsurf' in globals() else -300
    for q in range(3):
        a=math.pi*2*q/3+0.4
        rimx=cx+380*math.cos(a); rimd=depth+380*math.sin(a); rimy=gy+520
        stx=cx+700*math.cos(a); std=depth+700*math.sin(a); sty=tsurf(stx,std) if 'tsurf' in globals() else gy
        # stake
        b=len(V); s=10
        V.extend([(stx-s,std-s,sty),(stx+s,std-s,sty),(stx+s,std+s,sty),(stx-s,std+s,sty),(stx-s,std-s,sty+120),(stx+s,std-s,sty+120),(stx+s,std+s,sty+120),(stx-s,std+s,sty+120)])
        F.extend([(b,b+1,b+2),(b,b+2,b+3),(b+4,b+6,b+5),(b+4,b+7,b+6),(b,b+4,b+5),(b,b+5,b+1),(b+1,b+5,b+6),(b+1,b+6,b+2),(b+2,b+6,b+7),(b+2,b+7,b+3),(b+3,b+7,b+4),(b+3,b+4,b)])
        for _ in range(8): C.append((0.70,0.62,0.48,1))
        # rope tube (4-sided)
        p0=Vector((rimx,rimd,rimy)); p1=Vector((stx,std,sty+110)); d=p1-p0; L=d.length
        upa=Vector((0,0,1)); uu=d.normalized().cross(upa).normalized(); vv=uu.cross(d.normalized()).normalized()
        seg=4; r=3.0; r0=len(V)
        for sgn in (1,):
            for k in range(seg):
                aa=2*math.pi*k/seg; V.append(tuple(p0+uu*(math.cos(aa)*r)+vv*(math.sin(aa)*r)))
        r1=len(V)
        for k in range(seg):
            aa=2*math.pi*k/seg; V.append(tuple(p1+uu*(math.cos(aa)*r)+vv*(math.sin(aa)*r)))
        for k in range(seg):
            k2=(k+1)%seg; F.extend([(r0+k,r0+k2,r1+k2),(r0+k,r1+k2,r1+k)])
        for _ in range(2*seg): C.append((0.72,0.64,0.50,1))
me=bpy.data.meshes.new('d081_vessel_ties'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_vessel_ties',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_rope2)
print('D081 pass5: near-square band, river rocks/reeds/foam/crossings/islands, plinths, ties')

# --- D081 pass 6: path-side colonnade, paper stacks, arches, micro communities (+4..+2) ---
import math
def hv6(n):
    v=math.sin(n*127.1+311.7)*43758.5453; return v-math.floor(v)
mat_col=new_mat('d081_colonnade',(0.72,0.66,0.54),0.0,0.9,vertex_color=True)
mat_paper3=new_mat('d081_paper3',(0.90,0.86,0.76),0.0,0.93,vertex_color=True)
mat_arch=new_mat('d081_arch',(0.78,0.70,0.56),0.0,0.86,vertex_color=True)
V=[];F=[];C=[]
# tapered pillars along both path sides
for i in range(120):
    u=hv6(i*3.1+0.4); v=hv6(i*7.3+1.8); w=hv6(i*1.7+2.9)
    side=-1 if u<0.5 else 1
    x=side*(24+220*u)
    z=140+2180*v
    depth=-z
    gy=tsurf(x,depth) if 'tsurf' in globals() else -2
    h=28+150*w; r=2.5+9*v
    seg=6; base=len(V); rb=[]; rt=[]
    for k in range(seg):
        a=2*math.pi*k/seg
        rb.append(len(V)); V.append((x+r*math.cos(a),depth+r*math.sin(a),gy-1.5))
    for k in range(seg):
        a=2*math.pi*k/seg
        rr=r*(0.35+0.3*hv6(i+k))
        rt.append(len(V)); V.append((x+rr*math.cos(a),depth+rr*math.sin(a),gy+h))
    for k in range(seg):
        k2=(k+1)%seg
        F.extend([(rb[k],rb[k2],rt[k2]),(rb[k],rt[k2],rt[k])])
    F.append(tuple(reversed(rb)))
    for _ in range(len(V)-base): C.append((0.74*(0.85+0.3*hv6(i)),0.66*(0.85+0.3*hv6(i+1)),0.52,1))
me=bpy.data.meshes.new('d081_path_pillars'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_path_pillars',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_col)
# paper stacks / flat plates near the path
V=[];F=[];C=[]
for i in range(70):
    u=hv6(i*2.7+1.2); v=hv6(i*5.9+0.6); w=hv6(i*8.1+2.4)
    side=-1 if u<0.5 else 1
    x=side*(14+120*u); z=70+2100*v; depth=-z
    gy=tsurf(x,depth) if 'tsurf' in globals() else -2
    n=6; base=len(V)
    for k in range(n):
        a=2*math.pi*k/n; rr=6+16*w
        V.append((x+rr*math.cos(a),depth+rr*1.4*math.sin(a),gy+0.4+1.2*hv6(i+k)))
    for k in range(1,n-1): F.append((base,base+k,base+k+1))
    for _ in range(n): C.append((0.90,0.86,0.76,1))
me=bpy.data.meshes.new('d081_path_paper'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_path_paper',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_paper3)
# arches crossing the rail at height (clearance well above the camera)
V=[];F=[];C=[]
for ci,z in enumerate([320,680,1040,1400,1760]):
    depth=-z; gy=tsurf(0,depth) if 'tsurf' in globals() else -2
    xl=-430+60*(hv6(ci)-0.5); xr=430+60*(hv6(ci+3)-0.5)
    for k in range(14):
        t=k/13.0
        # build as two pillars + a horizontal beam tube
        pass
    # left & right posts
    for px in (xl,xr):
        b=len(V); s2=9
        V.extend([(px-s2,depth-s2,gy),(px+s2,depth-s2,gy),(px+s2,depth+s2,gy),(px-s2,depth+s2,gy),(px-s2,depth-s2,gy+165),(px+s2,depth-s2,gy+165),(px+s2,depth+s2,gy+165),(px-s2,depth+s2,gy+165)])
        F.extend([(b,b+1,b+2),(b,b+2,b+3),(b+4,b+6,b+5),(b+4,b+7,b+6),(b,b+4,b+5),(b,b+5,b+1),(b+1,b+5,b+6),(b+1,b+6,b+2),(b+2,b+6,b+7),(b+2,b+7,b+3),(b+3,b+7,b+4),(b+3,b+4,b)])
        for _ in range(8): C.append((0.80,0.72,0.58,1))
    # beam tube from xl to xr at gy+165
    p0=Vector((xl,depth,gy+165)); p1=Vector((xr,depth,gy+165)); d=p1-p0; L=d.length
    up=Vector((0,0,1)); uu=d.normalized().cross(up).normalized(); vv=uu.cross(d.normalized()).normalized()
    seg=5; r=6.0; r0=len(V)
    for k in range(seg):
        a=2*math.pi*k/seg; V.append(tuple(p0+uu*(math.cos(a)*r)+vv*(math.sin(a)*r)))
    r1=len(V)
    for k in range(seg):
        a=2*math.pi*k/seg; V.append(tuple(p1+uu*(math.cos(a)*r)+vv*(math.sin(a)*r)))
    for k in range(seg):
        k2=(k+1)%seg; F.extend([(r0+k,r0+k2,r1+k2),(r0+k,r1+k2,r1+k)])
    for _ in range(2*seg): C.append((0.78,0.70,0.56,1))
me=bpy.data.meshes.new('d081_path_arches'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_path_arches',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_arch)
print('D081 pass6: path-side colonnade, paper stacks, arches')

# --- D081 pass 7: threshold composition around the Black Square (0..-0.9) ---
import math
mat_thresh=new_mat('d081_threshold',(0.88,0.84,0.74),0.0,0.92,vertex_color=True)
V=[];F=[];C=[]
# low paper plates on the ground right around the square, lateral only
for i in range(44):
    u=math.sin(i*127.1+311.7)*43758.5453; u=u-math.floor(u)
    v=math.sin(i*63.7+911.3)*24634.6345; v=v-math.floor(v)
    w=math.sin(i*211.1+510.7)*13421.2345; w=w-math.floor(w)
    side=-1 if u<0.5 else 1
    x=side*(2.8+13*u)
    z=3.2+13*v
    depth=-z
    gy=(tsurf(x,depth) if 'tsurf' in globals() else -2)
    n=5; base=len(V)
    for k in range(n):
        a=2*math.pi*k/n; rr=0.8+2.6*w
        V.append((x+rr*math.cos(a),depth+rr*1.3*math.sin(a),gy+0.15+0.5*hv6(i+k)))
    for k in range(1,n-1): F.append((base,base+k,base+k+1))
    for _ in range(n): C.append((0.90,0.86,0.76,1))
# small vertical paper stacks/fibre posts at the square's sides (below its top edge)
for i in range(18):
    u=hv6(i*3.9+0.8); v=hv6(i*7.1+2.3)
    side=-1 if u<0.5 else 1
    x=side*(3.2+7*u); z=3.4+10*v; depth=-z
    gy=tsurf(x,depth) if 'tsurf' in globals() else -2
    h=2+7*v; r=0.6+1.2*u; seg=4; base=len(V); rb=[]; rt=[]
    for k in range(seg):
        a=2*math.pi*k/seg
        rb.append(len(V)); V.append((x+r*math.cos(a),depth+r*math.sin(a),gy))
    for k in range(seg):
        a=2*math.pi*k/seg
        rt.append(len(V)); V.append((x+r*0.4*math.cos(a),depth+r*0.4*math.sin(a),gy+h))
    for k in range(seg):
        k2=(k+1)%seg
        F.extend([(rb[k],rb[k2],rt[k2]),(rb[k],rt[k2],rt[k])])
    for _ in range(len(V)-base): C.append((0.84,0.78,0.66,1))
me=bpy.data.meshes.new('d081_threshold_band'); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
ob=bpy.data.objects.new('d081_threshold_band',me); bpy.context.scene.collection.objects.link(ob)
ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
for i,c in enumerate(C): ca.data[i].color=c
me.materials.append(mat_thresh)
print('D081 pass7: threshold band around the square')

bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_apply=True)
import os
print('EXPORTED',dst,os.path.getsize(dst))
