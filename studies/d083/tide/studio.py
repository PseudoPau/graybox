"""Local fixed-scene renderer. Queue files contain values only."""
from pathlib import Path
import os, time, json, hashlib, re, fcntl, traceback, math, stat
ROOT=Path(__file__).resolve().parent
CAM={'room':((1.86,-2.43,1.43),(0,0,.83),36)}
DEFAULT={'scene':'tide','camera':'room','samples':8,'sun':2.5,'sky':.46,'grain':.16,'angle':-45,'bevel':.003,'look':'paper'}
def validate(d):
    if type(d)!=dict or d.keys()-DEFAULT.keys(): raise ValueError('unexpected fields')
    d={**DEFAULT,**d}
    if not re.fullmatch('[a-z][a-z0-9-]{0,30}',d['scene']) or d['camera'] not in CAM or d['look'] not in ('raw','paper','clay'):raise ValueError('preset')
    if type(d['samples'])!=int or d['samples'] not in (4,8,16,32):raise ValueError('samples')
    for key,l,h in [('sun',0,6),('sky',.1,2),('grain',0,.5),('bevel',0,.008),('angle',-80,80)]:
        if type(d[key]) not in (float,int) or not l<=d[key]<=h:raise ValueError(key)
    return d

def model(name):
    p=ROOT/'assets'/(name+'.json')
    if p.resolve()!=p or not stat.S_ISREG(p.lstat().st_mode) or p.stat().st_size>32000000:raise ValueError('asset')
    batches=json.loads(p.read_bytes())
    if type(batches)!=list or not 1<=len(batches)<=256:raise ValueError('count')
    total=0
    for label,color,verts,faces in batches:
        if not re.fullmatch('[A-Za-z0-9_-]{1,48}',label):raise ValueError('label')
        total+=len(verts)+len(faces)
        if total>2000000 or len(verts)%3 or len(faces)%3 or len(color)!=3:raise ValueError('size')
        if any(type(x) not in (float,int) or not -50<=x<=50 for x in verts+color):raise ValueError('position')
        if any(type(i)!=int or not 0<=i<len(verts)//3 for i in faces):raise ValueError('index')
    return batches

def once(root,render):
    for src in sorted((root/'queue').glob('*.json')):
        if not re.fullmatch('[a-z0-9][a-z0-9-]{0,47}',src.stem):continue
        out=root/'renders'/src.stem
        try:out.mkdir()
        except FileExistsError:continue
        try:
            mode=src.lstat()
            if not stat.S_ISREG(mode.st_mode) or mode.st_size>1024:raise ValueError('invalid file')
            d=validate(json.loads(src.read_bytes()))
            (out/'job.json').write_text(json.dumps(d,indent=2))
            print('Starting',src.stem,flush=True)
            start=time.monotonic()
            render(d,out)
            (out/'DONE').write_text('%.2f s'% (time.monotonic()-start))
            print('Ready:',out,flush=True)
        except Exception:
            (out/'ERROR').write_text(traceback.format_exc())
            traceback.print_exc()
        return True
    return False

def construct(d):
    for label,color,v,f in model(d['scene']):
        me=bpy.data.meshes.new(label)
        me.from_pydata([(x,-z,y) for x,y,z in zip(*[iter(v)]*3)],[],list(zip(*[iter(f)]*3)))
        me.update()
        o=bpy.data.objects.new(label,me)
        bpy.context.scene.collection.objects.link(o)
        mat=bpy.data.materials.new(label);mat.use_nodes=True
        mat.diffuse_color=(*color,1);me.materials.append(mat)
        tree=mat.node_tree
        bs=next(n for n in tree.nodes if n.type=='BSDF_PRINCIPLED')
        bs.inputs['Base Color'].default_value=(*color,1)
        if d['look']=='clay' and not label.startswith('Light'):
            bs.inputs['Base Color'].default_value=(.78,.78,.78,1)
        if label.startswith('Light'):
            bs.inputs['Emission Color'].default_value=(*color,1)
            bs.inputs['Emission Strength'].default_value=1.3
            o.visible_shadow=False
        if d['look']!='paper':continue
        water=label.startswith('Water')
        metal='Gold' in label
        bs.inputs['Roughness'].default_value=.09 if water else .32 if metal else .79
        bs.inputs['Metallic'].default_value=.66 if water else .4 if metal else 0
        if label.startswith('Light'):
            bs.inputs['Emission Color'].default_value=(*color,1)
            bs.inputs['Emission Strength'].default_value=1.2
        if label.startswith('Board'):
            mod=o.modifiers.new('Fold','BEVEL');mod.width=d['bevel'];mod.segments=2
        noise=tree.nodes.new('ShaderNodeTexNoise')
        tree.links.new(tree.nodes.new('ShaderNodeTexCoord').outputs['Object'],noise.inputs['Vector'])
        noise.inputs['Scale'].default_value=6 if water else 145
        noise.inputs['Detail'].default_value=2
        bump=tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value=d['grain']
        bump.inputs['Distance'].default_value=.008 if water else .002
        tree.links.new(noise.outputs['Fac'],bump.inputs['Height'])
        tree.links.new(bump.outputs['Normal'],bs.inputs['Normal'])

def draw(d,out):
    from mathutils import Vector
    bpy.ops.wm.read_factory_settings(use_empty=True)
    construct(d)
    s=bpy.context.scene
    s.world=bpy.data.worlds.new('Paper')
    s.world.color=tuple(d['sky']*x for x in (.56,.76,1))
    loc,aim,lens=CAM[d['camera']]
    bpy.ops.object.camera_add(location=loc)
    s.camera=bpy.context.object;s.camera.data.lens=lens
    s.camera.rotation_euler=(Vector(aim)-s.camera.location).to_track_quat('-Z','Y').to_euler()
    a=math.radians(d['angle'])
    bpy.ops.object.light_add(type='SUN',location=(5*math.sin(a),5*math.cos(a),2.75))
    sun=bpy.context.object;sun.rotation_euler=(-sun.location).to_track_quat('-Z','Y').to_euler()
    sun.data.energy=d['sun'];sun.data.angle=.055;sun.data.color=(1,.88,.71)
    s.view_settings.look='AgX - Medium High Contrast'
    s.render.engine='CYCLES';s.cycles.device='CPU';s.cycles.samples=d['samples'];s.cycles.use_denoising=True
    s.render.resolution_x=1100;s.render.resolution_y=700;s.render.resolution_percentage=100
    s.render.filepath=str(out/'frame.png')
    bpy.ops.wm.save_as_mainfile(filepath=str(out/'scene.blend'))
    bpy.ops.render.render(write_still=True)
    if not (out/'frame.png').is_file():raise RuntimeError('render failed')

def main():
    if not bpy.app.background:raise RuntimeError('background only')
    for p in (ROOT/'renders',ROOT/'queue'):
        if p.is_symlink():raise ValueError('unexpected link')
        p.mkdir(exist_ok=True)
    with open(ROOT/'worker.lock','a') as lock:
        fcntl.flock(lock,fcntl.LOCK_EX|fcntl.LOCK_NB)
        idle=begin=time.monotonic();jobs=0
        while jobs<24 and time.monotonic()-idle<2700 and time.monotonic()-begin<14400:
            if (ROOT/'STOP').exists():break
            if once(ROOT,draw):
                jobs+=1;idle=time.monotonic()
            else:time.sleep(1)
if __name__=='__main__':
    import bpy
    main()
