# D081 PBR texture production: generate tiling base/roughness/normal maps and apply
# them to the key material families of the current candidate GLB.
# usage: Blender --background --python scripts/blender/d081-textures.py -- <in.glb> <out.glb>
import bpy, bmesh, math, sys, os, random
from mathutils import noise as mnoise
args=sys.argv[sys.argv.index('--')+1:]
src,dst=args[0],args[1]
bpy.ops.wm.read_factory_settings(use_empty=True)
bpy.ops.import_scene.gltf(filepath=src)
TEXDIR=os.path.join(os.path.dirname(os.path.dirname(os.path.dirname(os.path.abspath(__file__)))),'graybox-mvp/public/final/studies/world-review-v2/assets/d081/textures')
os.makedirs(TEXDIR,exist_ok=True)
SIZE=384
def smooth(t): return t*t*(3-2*t)
def vnoise(x,y,seed=0):
    xi,yi=int(math.floor(x)),int(math.floor(y)); xf,yf=x-xi,y-yi
    def h(a,b):
        n=math.sin((a*127.1+b*311.7+seed*74.7))*43758.5453
        return n-math.floor(n)
    a=h(xi,yi); b=h(xi+1,yi); c=h(xi,yi+1); d=h(xi+1,yi+1)
    u,v=smooth(xf),smooth(yf)
    return a*(1-u)*(1-v)+b*u*(1-v)+c*(1-u)*v+d*u*v
def fbm(x,y,oct=4,seed=0):
    amp,fr,val=0.5,1.0,0.0
    for o in range(oct):
        val+=amp*vnoise(x*fr,y*fr,seed+o*13); amp*=0.5; fr*=2.0
    return val
def gray(f):
    return lambda u,v: (f(u,v),)*3
def gen(name,fn):
    img=bpy.data.images.new(name,width=SIZE,height=SIZE,alpha=False)
    px=[0.0]*(SIZE*SIZE*4)
    for y in range(SIZE):
        for x in range(SIZE):
            r,g,b=fn(x/SIZE,y/SIZE); i=(y*SIZE+x)*4
            px[i]=r; px[i+1]=g; px[i+2]=b; px[i+3]=1.0
    img.pixels[:]=px
    img.filepath_raw=os.path.join(TEXDIR,name+'.png'); img.file_format='PNG'; img.save()
    img.pack()
    return img
def normal_from_h(hfn,strength=2.2):
    def fn(u,v):
        e=1.0/SIZE
        hx=hfn(u+e,v)-hfn(u-e,v); hy=hfn(u,v+e)-hfn(u,v-e)
        nx,ny,nz=-hx*strength,-hy*strength,1.0
        L=math.sqrt(nx*nx+ny*ny+nz*nz)
        return (nx/L*0.5+0.5, ny/L*0.5+0.5, nz/L*0.5+0.5)
    return fn
# rock / strata: layered horizontal bands + mottle
def rock_h(u,v): return fbm(u*3.0,v*3.0,4,11)*0.6+0.4*math.sin(v*38+2.0*fbm(u*2,v*2,2,3))
def rock_fn(u,v):
    base=(0.46+0.10*fbm(u*4,v*4,4,7))
    band=0.5+0.5*math.sin(v*26+3*fbm(u*2,v*2,3,5))
    r=base*0.95; g=base*0.80*(0.9+0.1*band); b=base*0.62
    return (r,g*(0.92+0.08*band),b)
rock_rough=lambda u,v: 0.78+0.18*fbm(u*6,v*6,3,21)
# ceramic glaze: soft mottle, subtle crack lines
def cer_h(u,v): return fbm(u*5,v*5,3,31)*0.5+fbm(u*13,v*13,2,41)*0.2
def cer_fn(u,v):
    m=fbm(u*5,v*5,3,31); c=0.74+0.10*m
    return (c, c*0.92, c*0.82)
cer_rough=lambda u,v: 0.12+0.12*fbm(u*9,v*9,3,51)
# plaster/settlement
def set_h(u,v): return fbm(u*6,v*6,4,61)
def set_fn(u,v):
    m=fbm(u*6,v*6,4,61); c=0.68+0.14*m
    return (c, c*0.95, c*0.84)
set_rough=lambda u,v: 0.62+0.25*fbm(u*8,v*8,3,71)
# water ripple normal (independent of base colour)
def wat_h(u,v): return 0.5*math.sin(u*44+3*v)+0.5*math.sin(v*37+2*u)+0.4*fbm(u*8,v*8,3,91)
# paper fibre
def pap_h(u,v): return fbm(u*9,v*9,4,101)*0.7+0.3*math.sin(v*70+fbm(u*3,v*3,2,103))
def pap_fn(u,v):
    m=fbm(u*9,v*9,4,101); c=0.80+0.08*m
    return (c,c*0.98,c*0.90)
pap_rough=lambda u,v: 0.80+0.15*fbm(u*10,v*10,3,111)
print('generating textures...')
imgs={
 'rock_base':gen('rock_base',rock_fn),'rock_rough':gen('rock_rough',gray(rock_rough)),'rock_norm':gen('rock_norm',normal_from_h(rock_h,2.6)),
 'cer_base':gen('cer_base',cer_fn),'cer_rough':gen('cer_rough',gray(cer_rough)),'cer_norm':gen('cer_norm',normal_from_h(cer_h,0.6)),
 'set_base':gen('set_base',set_fn),'set_rough':gen('set_rough',gray(set_rough)),'set_norm':gen('set_norm',normal_from_h(set_h,1.2)),
 'wat_norm':gen('wat_norm',normal_from_h(wat_h,3.0)),
 'pap_base':gen('pap_base',pap_fn),'pap_rough':gen('pap_rough',gray(pap_rough)),'pap_norm':gen('pap_norm',normal_from_h(pap_h,0.9)),
}
def textured(name,base,rough,norm,metal=0.0):
    m=bpy.data.materials.new(name); m.use_nodes=True; nt=m.node_tree; bs=nt.nodes['Principled BSDF']
    bs.inputs['Metallic'].default_value=metal
    tb=nt.nodes.new('ShaderNodeTexImage'); tb.image=imgs[base]
    vc=nt.nodes.new('ShaderNodeVertexColor'); vc.layer_name='Col'
    mix=nt.nodes.new('ShaderNodeMixRGB'); mix.blend_type='MULTIPLY'; mix.inputs[0].default_value=1.0
    nt.links.new(tb.outputs['Color'],mix.inputs[1]); nt.links.new(vc.outputs['Color'],mix.inputs[2])
    nt.links.new(mix.outputs[0],bs.inputs['Base Color'])
    tr=nt.nodes.new('ShaderNodeTexImage'); tr.image=imgs[rough]; nt.links.new(tr.outputs['Color'],bs.inputs['Roughness'])
    tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=imgs[norm]; tn.image.colorspace_settings.name='Non-Color'
    nm=nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=1.0
    nt.links.new(tn.outputs['Color'],nm.inputs['Color']); nt.links.new(nm.outputs['Normal'],bs.inputs['Normal'])
    return m
def has_col(o): return bool(o.data.color_attributes.get('Col'))
# 1) UV unwrap target objects
targets={
 'd080_canyon_left':'d081_mesa_strata','d080_canyon_right':'d081_mesa_strata',
 'd081_rock_spires':'d081_rock','d081_ground_slabs':'d081_rock','d081_river_rocks':'d081_river_rock',
 'd081_vessels':'d081_ceramic','d081_settlement':'d081_settlement',
 'd081_foam':'d081_foam','d081_paper_band':'d081_paper_band','d081_paper_strata':'d081_paper2',
 'd081_reeds':'d081_plant','d081_approach_micro':'d081_plant',
 'd080_stream_water':'d080_water','d080_stream_bank':'d080_bank',
}
newmats={}
for fam,(base,rough,norm) in {
 'd081_mesa_strata':('rock_base','rock_rough','rock_norm'),
 'd081_rock':('rock_base','rock_rough','rock_norm'),
 'd081_river_rock':('rock_base','rock_rough','rock_norm'),
 'd081_ceramic':('cer_base','cer_rough','cer_norm'),
 'd081_settlement':('set_base','set_rough','set_norm'),
 'd081_paper_band':('pap_base','pap_rough','pap_norm'),
 'd081_paper2':('pap_base','pap_rough','pap_norm'),
 'd080_water':(None,None,'wat_norm'),
 'd080_bank':('pap_base','pap_rough','pap_norm'),
}.items():
    if base is None:
        # water: keep colour/roughness, add ripple normal only
        m=bpy.data.materials.new(fam+'_tex'); m.use_nodes=True; nt=m.node_tree; bs=nt.nodes['Principled BSDF']
        bs.inputs['Base Color'].default_value=(0.05,0.12,0.16,1); bs.inputs['Roughness'].default_value=0.06
        tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=imgs[norm]; tn.image.colorspace_settings.name='Non-Color'
        nm=nt.nodes.new('ShaderNodeNormalMap'); nm.inputs['Strength'].default_value=1.4
        nt.links.new(tn.outputs['Color'],nm.inputs['Color']); nt.links.new(nm.outputs['Normal'],bs.inputs['Normal'])
        newmats[fam]=m; continue
    newmats[fam]=textured(fam+'_tex',base,rough,norm)
print('materials:',list(newmats))
for oname,old in targets.items():
    o=bpy.data.objects.get(oname)
    if not o: continue
    bpy.ops.object.select_all(action='DESELECT'); o.select_set(True); bpy.context.view_layer.objects.active=o
    bpy.ops.object.mode_set(mode='EDIT'); bpy.ops.mesh.select_all(action='SELECT')
    try: bpy.ops.uv.smart_project(angle_limit=math.radians(66),island_margin=0.03)
    except Exception as e: print('UV fail',oname,e)
    bpy.ops.object.mode_set(mode='OBJECT')
    if old=='d080_water':
        o.data.materials.clear(); o.data.materials.append(newmats['d080_water'])
        for p in o.data.polygons: p.use_smooth=True
        print('textured',oname,'water-normal'); continue
    if old in newmats:
        if not has_col(o):
            # strip vertex-colour multiply if no Col attribute
            mat=newmats[old]
            # build simple textured variant without VC
            name=old+'_tex'
            simple=bpy.data.materials.new(name+'_nvc'); simple.use_nodes=True; nt=simple.node_tree; bs=nt.nodes['Principled BSDF']
            tb=nt.nodes.new('ShaderNodeTexImage'); tb.image=imgs[{'d081_mesa_strata':'rock_base','d081_rock':'rock_base','d081_river_rock':'rock_base','d081_ceramic':'cer_base','d081_settlement':'set_base','d081_paper_band':'pap_base','d081_paper2':'pap_base','d080_bank':'pap_base'}[old]]
            nt.links.new(tb.outputs['Color'],bs.inputs['Base Color'])
            tr=nt.nodes.new('ShaderNodeTexImage'); tr.image=imgs[{'d081_mesa_strata':'rock_rough','d081_rock':'rock_rough','d081_river_rock':'rock_rough','d081_ceramic':'cer_rough','d081_settlement':'set_rough','d081_paper_band':'pap_rough','d081_paper2':'pap_rough','d080_bank':'pap_rough'}[old]]
            nt.links.new(tr.outputs['Color'],bs.inputs['Roughness'])
            tn=nt.nodes.new('ShaderNodeTexImage'); tn.image=imgs[{'d081_mesa_strata':'rock_norm','d081_rock':'rock_norm','d081_river_rock':'rock_norm','d081_ceramic':'cer_norm','d081_settlement':'set_norm','d081_paper_band':'pap_norm','d081_paper2':'pap_norm','d080_bank':'pap_norm'}[old]]; tn.image.colorspace_settings.name='Non-Color'
            nm=nt.nodes.new('ShaderNodeNormalMap'); nt.links.new(tn.outputs['Color'],nm.inputs['Color']); nt.links.new(nm.outputs['Normal'],bs.inputs['Normal'])
            mat=simple
        o.data.materials.clear(); o.data.materials.append(mat)
        for p in o.data.polygons: p.use_smooth = True if old in ('d081_ceramic','d080_water') else p.use_smooth
        print('textured',oname,'with',mat.name)
bpy.ops.export_scene.gltf(filepath=dst, export_format='GLB', export_apply=True, export_image_format='AUTO')
print('EXPORTED',dst,os.path.getsize(dst))
