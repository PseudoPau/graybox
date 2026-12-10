# Orthographic section of the slitted alternative at web z = 0, built as an
# explicit section model (wall layer bands, ground profile, water, low membrane)
# so the section reads clearly without relying on a Boolean result.
import bpy, math, os
from mathutils import Vector
OUT = '/tmp/d063'
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

def P(x, y, z): return (x, -z, y)
def V(x, y, z): return Vector(P(x, y, z))

clay = bpy.data.materials.new('clay'); clay.use_nodes = True
clay.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.87, 0.86, 0.83, 1)
clay.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.95
ink = bpy.data.materials.new('ink'); ink.use_nodes = True
ink.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.15, 0.15, 0.14, 1)
water = bpy.data.materials.new('water'); water.use_nodes = True
water.node_tree.nodes['Principled BSDF'].inputs['Base Color'].default_value = (0.55, 0.70, 0.72, 1)
water.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.2
water.node_tree.nodes['Principled BSDF'].inputs['Alpha'].default_value = 1.0

def rect(name, x0, x1, y0, y1, mat, z=0.0):
    me = bpy.data.meshes.new(name)
    me.from_pydata([P(x0, y0, z), P(x1, y0, z), P(x1, y1, z), P(x0, y1, z)], [], [(0, 1, 2, 3)])
    me.validate()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    ob.data.materials.append(mat)
    return ob

# wall layer bands (same thickness rule as the slit build)
def layers_for(x0, x1, top, n=9):
    base = -0.9
    ths = [0.85 + 0.35 * (0.5 + 0.5 * math.sin(i * 1.9 + 0.4)) for i in range(n)]
    k = (top - base) / sum(ths)
    y = base
    for i in range(n):
        th = ths[i] * k
        rect(f'L{i:02d}', x0, x1, y, y + th, clay)
        y += th
    return y

layers_for(-28.0, -13.0, 10.5)
layers_for(-9.5, 6.0, 9.2)
# slit ground profile at z=0
def split_ground(x):
    if -13.4 <= x <= -9.1:
        c = -11.25
        d = abs(x - c) / 1.75
        return -1.9 * max(0.0, 1.0 - d * d) ** 1.2
    return 0.0
xs = [-15.0 + k * 0.1 for k in range(80)]
poly = [(x, split_ground(x), 0.0) for x in xs] + [(xs[-1], -4.0, 0.0), (xs[0], -4.0, 0.0)]
me = bpy.data.meshes.new('ground-sec')
me.from_pydata([P(*p) for p in poly], [], [tuple(range(len(poly)))])
me.validate()
gob = bpy.data.objects.new('ground-sec', me); scene.collection.objects.link(gob)
me.materials.append(clay)
# water fill at level -0.85 between the walls
rect('water-sec', -13.0, -9.5, -2.2, -0.85, water)
# low membrane crossing the slit at ~y 4.3
rect('membrane-sec', -13.0, -9.5, 4.25, 4.35, clay)
# contact lines between layers (ink)
for i, x0, x1, top in [(0, -28, -13, 10.5), (1, -9.5, 6, 9.2)]:
    pass
# world + lights
w = bpy.data.worlds.new('w'); w.use_nodes = True
w.node_tree.nodes['Background'].inputs['Color'].default_value = (0.95, 0.95, 0.96, 1)
w.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.9
scene.world = w
d = bpy.data.lights.new('key', 'SUN'); d.energy = 3.2; d.angle = math.radians(6)
ob = bpy.data.objects.new('key', d); scene.collection.objects.link(ob)
ob.rotation_mode = 'QUATERNION'
ob.rotation_quaternion = (Vector((0,0,0)) - V(-20, 40, 22)).normalized().to_track_quat('-Z','Y')
# orthographic camera looking down -z at the section plane
cd = bpy.data.cameras.new('sec'); cd.type = 'ORTHO'; cd.ortho_scale = 36
cam = bpy.data.objects.new('sec', cd); scene.collection.objects.link(cam)
cam.location = V(-11.0, 3.2, 22.0)
cam.rotation_mode = 'QUATERNION'
_d = V(-11.0, 3.2, 0.0) - cam.location
cam.rotation_quaternion = _d.to_track_quat('-Z', 'Y')
scene.camera = cam
scene.render.engine = 'CYCLES'; scene.cycles.samples = 48; scene.cycles.use_denoising = True
scene.view_settings.view_transform = 'Standard'; scene.view_settings.exposure = -0.2
scene.render.resolution_x = 1200; scene.render.resolution_y = 900
scene.render.filepath = os.path.join(OUT, 'B-slitted-section.png')
bpy.ops.render.render(write_still=True)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'B-slitted-section.blend'))
print('SECTION_OK')
