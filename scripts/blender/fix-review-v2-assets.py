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

bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_apply=True)
import os
print('EXPORTED',dst,os.path.getsize(dst))
