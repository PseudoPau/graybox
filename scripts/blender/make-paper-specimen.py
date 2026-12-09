# Study 001 / E4 — DCC (Blender) paper-geology specimen.
#
#   /Applications/Blender.app/Contents/MacOS/Blender --background \
#     --python scripts/blender/make-paper-specimen.py
#
# Builds a 13-sheet stacked specimen with real thickness and an irregular front
# edge, renders matched near/far stills (same camera positions/FOV as the lab),
# and exports a GLB for the optional B-route comparison. Outputs go to E4_OUT
# (default /tmp/study001-e4). This is an optional, separate DCC sample; it is
# not part of the S5 material comparison and does not change the kernel.

import bpy
import math
import os

OUT = os.environ.get('E4_OUT', '/tmp/study001-e4')
os.makedirs(OUT, exist_ok=True)

bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene

try:
    bpy.ops.preferences.addon_enable(module='cycles')
except Exception:
    pass
scene.render.engine = 'CYCLES'
scene.cycles.samples = 48
scene.cycles.use_denoising = True
scene.render.resolution_x = 1280
scene.render.resolution_y = 800
scene.render.resolution_percentage = 100
scene.render.film_transparent = False
scene.view_settings.view_transform = 'AgX'

W, D = 12.0, 5.0
S, R = 44, 10
LAYERS = 13
SPACING = 0.34
THICK = 0.22
PALETTE = [
    (0.88, 0.85, 0.80), (0.80, 0.69, 0.55), (0.78, 0.67, 0.62),
    (0.63, 0.71, 0.75), (0.84, 0.66, 0.68), (0.91, 0.89, 0.83),
]

NORMAL_IMG = None
ROUGH_IMG = None


def height(x, y):
    # shared slow relief, same shape family as the kernel
    return 0.34 * (0.52 * math.sin(x * 0.22 + y * 0.22)
                   + 0.25 * math.sin(x * 0.63 - y * 0.63)
                   + 0.10 * math.sin(x * 1.6 + y * 1.6))


def front_offset(x, layer):
    # irregular front edge; front faces -Y (towards the camera)
    return (0.55 * math.sin(x * 0.45 + layer * 1.3)
            + 0.28 * math.sin(x * 1.1 - layer * 0.7)
            + 0.18 * math.sin(x * 2.3 + 0.9))


def make_normal_image(name, size=256):
    img = bpy.data.images.new(name, size, size, alpha=False)
    px = [0.0] * (size * size * 4)
    for y in range(size):
        for x in range(size):
            u = x / size
            v = y / size
            hx = 0.5 * math.cos(u * math.pi * 8) * math.sin(v * math.pi * 3)
            hy = 0.5 * math.cos(v * math.pi * 8) * math.sin(u * math.pi * 3)
            gx, gy = -hx * 0.35, -hy * 0.35
            ln = math.sqrt(gx * gx + gy * gy + 1.0)
            nx, ny, nz = gx / ln, gy / ln, 1.0 / ln
            i = (y * size + x) * 4
            px[i] = nx * 0.5 + 0.5
            px[i + 1] = ny * 0.5 + 0.5
            px[i + 2] = nz * 0.5 + 0.5
            px[i + 3] = 1.0
    img.pixels = px
    return img


def make_rough_image(name, size=256):
    img = bpy.data.images.new(name, size, size, alpha=False)
    px = [0.0] * (size * size * 4)
    for y in range(size):
        for x in range(size):
            u = x / size
            v = y / size
            r = 0.62 + 0.20 * (0.5 + 0.5 * math.sin(u * 23 + v * 17)) + 0.10 * (0.5 + 0.5 * math.sin(u * 61 - v * 47))
            i = (y * size + x) * 4
            px[i] = px[i + 1] = px[i + 2] = r
            px[i + 3] = 1.0
    img.pixels = px
    return img


def save_image(img, path):
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()


def planar_uv(mesh):
    layer = mesh.uv_layers.new(name='UVMap')
    for poly in mesh.polygons:
        for li in poly.loop_indices:
            co = mesh.vertices[mesh.loops[li].vertex_index].co
            layer.data[li].uv = ((co.x + 6.0) / 12.0, (co.y + 2.6) / 5.2)

def build_sheet(layer):
    verts = []
    faces = []
    for j in range(R + 1):
        v = j / R
        for i in range(S + 1):
            u = i / S
            x = (u - 0.5) * W
            y_back = D * 0.5
            y_front = -D * 0.5 - front_offset(x, layer)
            y = y_back + (y_front - y_back) * v
            fold = 0.05 * math.sin(u * 5.0 + v * 3.0 + layer)
            curl = 0.20 * (v ** 5) * (0.55 + 0.45 * math.sin(u * 7.0 + layer))
            z = layer * SPACING + height(x, y) + fold + curl
            verts.append((x, y, z))
    for j in range(R):
        for i in range(S):
            a = j * (S + 1) + i
            b = a + 1
            c = a + S + 1
            d = c + 1
            faces.append((a, b, d, c))
    mesh = bpy.data.meshes.new('sheet-%02d' % layer)
    mesh.from_pydata(verts, [], faces)
    mesh.update()
    obj = bpy.data.objects.new('sheet-%02d' % layer, mesh)
    scene.collection.objects.link(obj)
    mod = obj.modifiers.new('thickness', 'SOLIDIFY')
    mod.thickness = THICK
    mod.offset = 0.0
    mod.use_even_offset = True
    mat = bpy.data.materials.new('mat-%02d' % layer)
    mat.use_nodes = True
    bsdf = mat.node_tree.nodes.get('Principled BSDF')
    c = PALETTE[layer % len(PALETTE)]
    bsdf.inputs['Base Color'].default_value = (c[0], c[1], c[2], 1.0)
    bsdf.inputs['Roughness'].default_value = 0.86
    bsdf.inputs['Metallic'].default_value = 0.0
    planar_uv(mesh)
    nodes = mat.node_tree.nodes
    links = mat.node_tree.links
    ntex = nodes.new('ShaderNodeTexImage')
    ntex.image = NORMAL_IMG
    ntex.interpolation = 'Linear'
    nmap = nodes.new('ShaderNodeNormalMap')
    nmap.inputs['Strength'].default_value = 0.55
    links.new(ntex.outputs['Color'], nmap.inputs['Color'])
    links.new(nmap.outputs['Normal'], bsdf.inputs['Normal'])
    rtex = nodes.new('ShaderNodeTexImage')
    rtex.image = ROUGH_IMG
    rtex.interpolation = 'Linear'
    links.new(rtex.outputs['Color'], bsdf.inputs['Roughness'])
    obj.data.materials.append(mat)
    return obj


NORMAL_IMG = make_normal_image('gb-normal')
ROUGH_IMG = make_rough_image('gb-rough')
save_image(NORMAL_IMG, os.path.join(OUT, 'gb-normal.png'))
save_image(ROUGH_IMG, os.path.join(OUT, 'gb-rough.png'))
sheets = [build_sheet(l) for l in range(LAYERS)]

# ground plane (subtle, receives shadow) -----------------------------------
ground_mesh = bpy.data.meshes.new('ground')
ground_mesh.from_pydata(
    [(-40, -40, -0.05), (40, -40, -0.05), (40, 40, -0.05), (-40, 40, -0.05)],
    [],
    [(0, 1, 2, 3)],
)
ground = bpy.data.objects.new('ground', ground_mesh)
scene.collection.objects.link(ground)
gmat = bpy.data.materials.new('ground-mat')
gmat.use_nodes = True
gbsdf = gmat.node_tree.nodes.get('Principled BSDF')
gbsdf.inputs['Base Color'].default_value = (0.93, 0.92, 0.88, 1.0)
gbsdf.inputs['Roughness'].default_value = 1.0
ground.data.materials.append(gmat)

# lights -------------------------------------------------------------------
world = bpy.data.worlds.new('world')
world.use_nodes = True
world.node_tree.nodes['Background'].inputs['Color'].default_value = (0.95, 0.94, 0.91, 1.0)
world.node_tree.nodes['Background'].inputs['Strength'].default_value = 0.55
scene.world = world

key_data = bpy.data.lights.new('key', 'AREA')
key_data.energy = 700
key_data.size = 9
key = bpy.data.objects.new('key', key_data)
key.location = (-6, -10, 14)
scene.collection.objects.link(key)

fill_data = bpy.data.lights.new('fill', 'AREA')
fill_data.energy = 220
fill_data.size = 12
fill = bpy.data.objects.new('fill', fill_data)
fill.location = (9, -6, 7)
scene.collection.objects.link(fill)

# camera: matches the lab near / far framing (three Y-up -> blender Z-up) ----
cam_data = bpy.data.cameras.new('cam')
cam_data.sensor_width = 36
cam = bpy.data.objects.new('cam', cam_data)
scene.collection.objects.link(cam)
scene.camera = cam


def aim(camera, position, target, vertical_fov_deg):
    camera.location = position
    direction = [target[i] - position[i] for i in range(3)]
    # track -Z to the target, +Y up
    from mathutils import Vector
    quat = Vector(direction).to_track_quat('-Z', 'Y')
    camera.rotation_mode = 'QUATERNION'
    camera.rotation_quaternion = quat
    # vertical FOV -> focal length (sensor fit horizontal, aspect 1.6)
    aspect = scene.render.resolution_x / scene.render.resolution_y
    h_fov = 2 * math.atan(math.tan(math.radians(vertical_fov_deg / 2)) * aspect)
    camera.data.lens = 36 / (2 * math.tan(h_fov / 2))


# three (0,2.7,9.6) -> blender (0,-9.6,2.7); target (0,2.25,0) -> (0,0,2.25)
aim(cam, (0, -9.6, 2.7), (0, 0, 2.25), 40)
scene.render.filepath = os.path.join(OUT, 'blender-near.png')
bpy.ops.render.render(write_still=True)

# three (0,4.7,25) -> blender (0,-25,4.7), vertical fov 32
aim(cam, (0, -25, 4.7), (0, 0, 2.25), 32)
scene.render.filepath = os.path.join(OUT, 'blender-far.png')
bpy.ops.render.render(write_still=True)

# GLB export (Y-up by the glTF exporter) ------------------------------------
for obj in bpy.context.selected_objects:
    obj.select_set(False)
for obj in sheets:
    obj.select_set(True)
glb = os.path.join(OUT, 'paper-specimen.glb')
bpy.ops.export_scene.gltf(
    filepath=glb,
    export_format='GLB',
    use_selection=True,
    export_apply=True,
    export_yup=True,
)

print('E4_OK', os.path.getsize(glb), 'blender-near.png', 'blender-far.png')
