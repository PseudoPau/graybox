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
drop_prefix(['T_lifted_local_landmark','T_scrub_patch_','T_tension_edge_','T_tensioned_skin','T_threshold_datum','T_tie_'],'old sheets/ties')
drop_prefix(['MS02_R01_','MS02_R02_'],'old registration traces')
drop_prefix(['actor_chair_'],'weak chair')
drop_prefix(['MS02_B01'],'charcoal sample')
# ---- P01 layered canyon masses (terraced contours, corridor cut shares the wall) ----
import math
def hashf(n): 
    v=math.sin(n*127.1+311.7)*43758.5453; return v-math.floor(v)
PAL=[(0.95,0.92,0.86),(0.90,0.84,0.70),(0.86,0.66,0.66),(0.68,0.66,0.42),(0.84,0.64,0.44),(0.50,0.62,0.68),(0.80,0.52,0.50),(0.84,0.60,0.50)]
mat_canyon=new_mat('d080_canyon_mineral',(0.8,0.8,0.8),0.0,0.92,vertex_color=True)
def terraced_mass(name,cx,cy,zbase,height,layers,rx0,rx1,ry0,ry1,clip_x,clip_dir,seed,corridor_jitter=40):
    V=[];F=[];C=[]
    rings=[]
    for i in range(layers):
        t=i/(layers-1)
        z=zbase+height*t+18*math.sin(i*2.3+seed)
        rx=rx0+(rx1-rx0)*(t**0.7); ry=ry0+(ry1-ry0)*(t**0.6)
        n=64; pts=[]
        for k in range(n):
            a=2*math.pi*k/n
            rr=1.0+0.10*math.sin(a*3+seed+i*0.7)+0.05*math.sin(a*7+i*1.3+seed*2)
            x=cx+rx*math.cos(a)*rr; y=cy+ry*math.sin(a)*rr
            if clip_dir<0: x=min(x,clip_x-corridor_jitter*(0.2+0.8*hashf(i*3.1+k)))
            else: x=max(x,clip_x+corridor_jitter*(0.2+0.8*hashf(i*3.1+k)))
            pts.append((x,y,z))
        rings.append(pts)
    # side bands between consecutive rings
    for i in range(layers-1):
        a=rings[i]; b=rings[i+1]; n=len(a); base=len(V)
        V.extend(a); V.extend(b)
        col=PAL[i%len(PAL)]
        for _ in range(2*n): C.append((col[0],col[1],col[2],1))
        for k in range(n):
            k2=(k+1)%n
            F.append((base+k, base+k2, base+n+k2, base+n+k))
    # top cap (fan)
    top=rings[-1]; ctop=(cx,cy,top[0][2]); base=len(V)
    V.append(ctop); col=PAL[(layers-1)%len(PAL)]
    C.append((col[0],col[1],col[2],1))
    n=len(top)
    for k in range(n):
        V.append(top[k]); C.append((col[0],col[1],col[2],1))
    for k in range(1,n-1): F.append((base, base+k, base+k+1))
    me=bpy.data.meshes.new(name); me.from_pydata([Vector(v) for v in V],[],F); me.validate(); me.update()
    ob=bpy.data.objects.new(name,me); bpy.context.scene.collection.objects.link(ob)
    ca=me.color_attributes.new(name='Col',type='FLOAT_COLOR',domain='POINT')
    for i,c in enumerate(C): ca.data[i].color=c
    me.materials.append(mat_canyon)
    return ob
# left: wide shallow terraces; right: fewer, steeper/wider bands (different rules)
terraced_mass('d080_canyon_left',-3030,-5841,-330,1620,26,2350,780,3500,1500,-905,-1,3.7)
terraced_mass('d080_canyon_right',3370,-5841,-330,1400,18,1750,650,3200,1400,1085,1,7.1)
# ---- A02 shared-boundary water/bank (single profile each) ----
mat_water=new_mat('d080_water',(0.05,0.12,0.16),0.0,0.045)
mat_bank=new_mat('d080_bank',(0.78,0.76,0.68),0.0,0.92,vertex_color=True)
def build_band(name_water,name_bank,y0,y1,zlevel,centerline,halfwidth,bank_out,bank_rise,steps=90,seed=1.0):
    wV=[];wF=[];bV=[];bF=[];bC=[]
    L=[];R=[]
    for i in range(steps+1):
        t=i/steps; y=y0+(y1-y0)*t
        c=centerline(y); w=halfwidth(y)
        L.append((c-w-6*math.sin(t*9+seed),y,zlevel))
        R.append((c+w+6*math.sin(t*11+seed*2),y,zlevel))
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
           lambda y:-520+250*math.sin(y*0.0037), lambda y:230+80*math.sin(y*0.0055+1.2),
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
    dx,dy=x0-cx,y0-cy; d=math.hypot(dx,dy) or 1; ox,oy=dx/d*220,dy/d*220
    b=len(banV); banV.extend([(x0,y0,-579.2),(x0+ox,y0+oy,-309.5),(x1,y1,-579.2),(x1+ox,y1+oy,-309.5)])
    for c in [(0.55,0.62,0.60),(0.86,0.83,0.74),(0.55,0.62,0.60),(0.86,0.83,0.74)]: banC.append((c[0],c[1],c[2],1))
    banF.extend([(b,b+1,b+3),(b,b+3,b+2)])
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

bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_apply=True)
import os
print('EXPORTED',dst,os.path.getsize(dst))
