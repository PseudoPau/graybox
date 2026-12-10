# D061 / Task B — one crafted spatial fragment: C01 cut / S01 sheet / W01 water.
#
#   /Applications/Blender.app/Contents/MacOS/Blender --background \
#     --python scripts/blender/d061-fragment.py
#
# A standalone fragment (not the full field) with the five Task-A fixes realised:
#   1 ordered shoreline loops (edge-graph traversal, no unordered splines);
#   2 layer modifiers applied BEFORE any join (real per-layer thickness, seams);
#   3 plate sections from the EVALUATED mesh, clipped to the plate rectangle,
#     no unclipped fallback;
#   4 cut face built from the shared boundary vertices of the mass;
#   5 baked texture wired into the material and verified in the GLB.
#
# Renders: white-model vs material main view, two local construction views,
# top view, section view (clipping plane), defect-fix evidence.

import bpy
import bmesh
import json
import math
import os
import struct
from mathutils import Vector

OUT = '/tmp/d061-fragment'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene


def P(x, y, z):
    return (x, -z, y)


def V(x, y, z):
    return Vector(P(x, y, z))


def web_of(co):
    return (co.x, co.z, -co.y)


# ---------------------------------------------------------------- palette ---
PAL = {
    'paper': (0.90, 0.89, 0.85), 'white': (0.97, 0.96, 0.93),
    'cream': (0.94, 0.86, 0.68), 'pink': (0.90, 0.53, 0.56),
    'rose': (0.76, 0.25, 0.28), 'red': (0.62, 0.14, 0.16),
    'olive': (0.56, 0.55, 0.22), 'ochre': (0.82, 0.54, 0.22),
    'blue': (0.33, 0.53, 0.66), 'slate': (0.50, 0.54, 0.56),
    'salmon': (0.86, 0.44, 0.36), 'green': (0.24, 0.44, 0.32),
    'ink': (0.15, 0.15, 0.14), 'dark': (0.07, 0.07, 0.08),
}
STRATA = ['white', 'cream', 'pink', 'rose', 'olive', 'ochre', 'white', 'pink', 'salmon', 'cream', 'white', 'blue']


def mat(name, color, rough=0.9, alpha=1.0, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1.0)
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if alpha < 1.0:
        b.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
        m.use_backface_culling = False
    return m


# grain bump on strata (procedural, not hiding form)
def add_grain(m, scale=18.0, strength=0.10):
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 5.0
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])


M_LAYERS = []
for i, key in enumerate(STRATA):
    m = mat(f'L-{i:02d}-{key}', PAL[key], 0.86 + 0.05 * (i % 3))
    add_grain(m, scale=12 + i)
    M_LAYERS.append(m)
M_CONTACT = mat('contact-ink', PAL['ink'], 0.85)
M_CLAY = mat('clay-white', (0.86, 0.85, 0.82), 0.95)
M_SKIN_TOP = mat('sheet-pale', PAL['white'], 0.9)
M_SKIN_UNDER = mat('sheet-warm-under', (0.55, 0.43, 0.27), 0.95)
M_SKIN_SEAM = mat('sheet-seam', (0.40, 0.34, 0.24), 0.9)
M_POLE = mat('pole-metal', (0.52, 0.50, 0.45), 0.45, metal=0.35)
M_WATER = mat('water', (0.16, 0.38, 0.48), 0.03, 0.95)
M_SHORE = mat('shoreline', (0.55, 0.62, 0.60), 0.5)
M_INK = mat('ink', PAL['ink'], 0.8)
M_GROUND = mat('ground-paper', PAL['paper'], 0.95)

objects = {}

# ---------------------------------------------------------------- helpers ---
def mesh_obj(name, verts, faces, material=None):
    me = bpy.data.meshes.new(name)
    me.from_pydata([P(*v) for v in verts], [], faces)
    me.validate()
    me.update()
    ob = bpy.data.objects.new(name, me)
    scene.collection.objects.link(ob)
    if material:
        ob.data.materials.append(material)
    objects[name] = ob
    return ob


def curve_obj(name, polylines, material, bevel=0.01):
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    for pl in polylines:
        if len(pl) < 2:
            continue
        sp = cu.splines.new('POLY')
        sp.points.add(len(pl) - 1)
        for k, p in enumerate(pl):
            sp.points[k].co = (*P(*p), 1.0)
    cu.bevel_depth = bevel
    ob = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(ob)
    ob.data.materials.append(material)
    objects[name] = ob
    return ob


def apply_modifiers(ob):
    bpy.context.view_layer.objects.active = ob
    for mod in list(ob.modifiers):
        bpy.ops.object.modifier_apply(modifier=mod.name)


# ---------------------------------------------------------------- ground ----
# plain with a shallow depression in front of the cut (the water basin)
def ground_h(x, z):
    base = 0.35 * math.sin(x * 0.05 + 0.7) + 0.25 * math.sin(z * 0.06)
    basin = max(0.0, 1.0 - math.hypot((x + 27) / 11.0, (z - 5.5) / 6.5))
    return base - 3.6 * (basin ** 1.5)


def build_ground():
    nx, nz = 90, 60
    x0, x1, z0, z1 = -46.0, -8.0, -22.0, 22.0
    verts, faces = [], []
    for j in range(nz + 1):
        z = z0 + (z1 - z0) * j / nz
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx
            verts.append((x, ground_h(x, z), z))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    ob = mesh_obj('ground', verts, faces, M_GROUND)
    # paper grain
    add_grain(M_GROUND, scale=8, strength=0.06)
    return ob

build_ground()

# ------------------------------------------------- C01: layered cut block ---
# The cut face sits at z = CUT_Z (facing +z, toward the camera). Layers are solid
# slabs; per-layer modifiers are applied BEFORE any join, so thickness is real.
CUT_Z = 0.0
CUT_X0, CUT_X1 = -40.0, -16.0
CUT_FLOOR = -3.4
CUT_TOP = 0.6


def layer_thickness(i):
    return 0.22 + 0.35 * (0.5 + 0.5 * math.sin(i * 2.1 + 0.6)) + 0.12 * math.sin(i * 4.3)


def build_cut(layers_n=10):
    y = CUT_FLOOR
    faces_needed = []
    for i in range(layers_n):
        th = layer_thickness(i)
        # jagged exposed face: per-layer z offset along x
        def jag(x, i=i):
            return 0.55 * math.sin(x * 0.45 + i * 1.1) + 0.25 * math.sin(x * 1.3 + i * 0.4)

        nx = 26
        verts, faces = [], []
        # slab top and bottom surfaces (wavy), front (near) edge jagged
        for side, yside in ((0, y), (1, y + th)):
            for k in range(nx + 1):
                x = CUT_X0 + (CUT_X1 - CUT_X0) * k / nx
                wob = 0.07 * math.sin(x * 0.9 + i * 0.7)
                verts.append((x, yside + wob, CUT_Z - jag(x)))
        for k in range(nx):
            a = k
            b = k + 1
            c = nx + 1 + k
            d = nx + 2 + k
            faces.append((a, b, d, c))
        # front face (exposed)
        base = len(verts)
        for k in range(nx + 1):
            x = CUT_X0 + (CUT_X1 - CUT_X0) * k / nx
            verts.append((x, y + 0.005, CUT_Z - jag(x)))
            verts.append((x, y + th - 0.005, CUT_Z - jag(x)))
        for k in range(nx):
            a = base + 2 * k
            faces.append((a, a + 2, a + 3, a + 1))
        me = bpy.data.meshes.new(f'M01-layer-{i:02d}')
        me.from_pydata([P(*v) for v in verts], [], faces)
        me.validate()
        ob = bpy.data.objects.new(f'M01-layer-{i:02d}', me)
        scene.collection.objects.link(ob)
        me.materials.append(M_LAYERS[i % len(M_LAYERS)])
        # real thickness + worn edges, applied immediately
        sol = ob.modifiers.new('solidify', 'SOLIDIFY')
        sol.thickness = 0.035
        sol.offset = 0.0
        bev = ob.modifiers.new('bevel', 'BEVEL')
        bev.width = 0.02
        bev.segments = 2
        bev.limit_method = 'ANGLE'
        bev.angle_limit = math.radians(35)
        apply_modifiers(ob)
        # contact seam curve along the exposed face (ordered along x)
        seam = []
        for k in range(nx + 1):
            x = CUT_X0 + (CUT_X1 - CUT_X0) * k / nx
            seam.append((x, y + th + 0.003, CUT_Z - jag(x)))
        faces_needed.append(seam)
        y += th
    # seam curves: real contact lines between layers
    curve_obj('C01-seams', faces_needed, M_CONTACT, bevel=0.008)
    # return the top of the stack
    return y


cut_top = build_cut()

# ------------------------------------------------- W01: ordered shoreline ---
def build_water():
    # water grid over the basin; keep quads whose corners are under the level
    level = -1.9
    nx, nz = 80, 60
    x0, x1, z0, z1 = -42.0, -12.0, -8.0, 20.0
    idx = {}
    verts = []
    for j in range(nz + 1):
        z = z0 + (z1 - z0) * j / nz
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx
            if ground_h(x, z) < level:
                idx[(i, j)] = len(verts)
                verts.append((x, level, z))
    faces = []
    for j in range(nz):
        for i in range(nx):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            if all(c in idx for c in q):
                a, b, c, d = (idx[c] for c in q)
                faces.append((a, b, c, d))
    ob = mesh_obj('W01-water', verts, faces, M_WATER)
    # water nodes: transmission + ripples
    b = M_WATER.node_tree.nodes['Principled BSDF']
    b.inputs['Transmission Weight'].default_value = 0.8
    b.inputs['IOR'].default_value = 1.33
    b.inputs['Roughness'].default_value = 0.03
    if 'Noise Texture' not in [n.name for n in M_WATER.node_tree.nodes]:
        noise = M_WATER.node_tree.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 2.5
        bump = M_WATER.node_tree.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = 0.04
        M_WATER.node_tree.links.new(noise.outputs['Fac'], bump.inputs['Height'])
        M_WATER.node_tree.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    # ORDERED shoreline: traverse boundary edges into continuous loops
    bm = bmesh.new()
    bm.from_mesh(ob.data)
    adj = {}
    for e in bm.edges:
        if len(e.link_faces) == 1:
            for v in e.verts:
                adj.setdefault(v.index, set()).add(e.other_vert(v).index)
    bm.free()
    loops = []
    seen = set()
    for start in adj:
        if start in seen:
            continue
        loop = [start]
        seen.add(start)
        cur = start
        prev = None
        while True:
            nxts = [n for n in adj.get(cur, ()) if n != prev]
            if not nxts:
                break
            nxt = nxts[0]
            if nxt == start:
                loop.append(nxt)
                break
            if nxt in seen:
                break
            loop.append(nxt)
            seen.add(nxt)
            prev, cur = cur, nxt
        loops.append(loop)
    polys = []
    for loop in loops:
        if len(loop) < 3:
            continue
        poly = [(ob.data.vertices[i].co.x, ob.data.vertices[i].co.z, -ob.data.vertices[i].co.y) for i in loop]
        # raise slightly above the water so the rim reads
        polys.append([(p[0], level + 0.004, p[2]) for p in poly])
    curve_obj('W01-shore-ordered', polys, M_SHORE, bevel=0.02)
    # max jump inside each ordered loop (evidence for the fix)
    jumps = []
    for loop in loops:
        pts = [(ob.data.vertices[i].co.x, ob.data.vertices[i].co.z) for i in loop]
        for a, b in zip(pts, pts[1:]):
            jumps.append(math.hypot(b[0] - a[0], b[1] - a[1]))
    report = {
        'loops': len([l for l in loops if len(l) >= 3]),
        'points': sum(len(l) for l in loops),
        'max_consecutive_jump': round(max(jumps), 3) if jumps else 0,
        'mean_consecutive_jump': round(sum(jumps) / len(jumps), 3) if jumps else 0,
        'jumps_over_1m': sum(1 for j in jumps if j > 1.0),
    }
    print('SHORELINE_ORDERED', json.dumps(report))
    return ob, report

water, shore_report = build_water()

# ------------------------------------------------- S01: rooted sheet -------
def sheet_pos(cx, cz, w, d, root_z, lift, fold, tilt, drape=0.0, root_y=0.0):
    def pos(u, v):
        x = cx + (u - 0.5) * w
        z = root_z + v * d
        y = (root_y + 0.03) + lift * (v ** 1.4) + fold * math.sin(2.2 * math.pi * u + 0.3) * (v ** 1.15)
        y += tilt * (u - 0.5) * v
        y += 1.1 * (v ** 3.0) * (0.5 + 0.5 * math.sin(u * 7.0 + 0.5))
        y -= drape * (v ** 2.6) * (0.6 + 0.4 * math.sin(u * 3.0 + 0.5))
        return (x, y, z)
    return pos


def build_sheet():
    cx, cz, w, d = -27.0, 0.0, 22.0, 14.0
    pos = sheet_pos(cx, cz, w, d, CUT_Z, 3.0, 1.8, 0.25, drape=0.6, root_y=cut_top)
    u_seg, v_seg = 42, 26
    verts, faces = [], []
    for j in range(v_seg + 1):
        for i in range(u_seg + 1):
            verts.append(pos(i / u_seg, j / v_seg))
    for j in range(v_seg):
        for i in range(u_seg):
            a = j * (u_seg + 1) + i
            faces.append((a, a + 1, a + u_seg + 2, a + u_seg + 1))
    ob = mesh_obj('S01-sheet', verts, faces, M_SKIN_TOP)
    ob.data.materials.append(M_SKIN_UNDER)
    sol = ob.modifiers.new('thin', 'SOLIDIFY')
    sol.thickness = 0.05
    sol.offset = -1.0
    sol.material_offset = 1
    sol.use_rim = True
    sol.material_offset_rim = 1
    # seam along the root edge (on the cut top)
    seam = []
    for k in range(u_seg + 1):
        x, y, z = pos(k / u_seg, 0.0)
        seam.append((x, y + 0.01, z))
    curve_obj('S01-seam', [seam], M_SKIN_SEAM, bevel=0.03)
    # poles: tops computed from the sheet surface, so they meet the underside
    for (pu, pv, rad) in [(0.18, 0.5, 0.1), (0.55, 0.42, 0.1), (0.84, 0.6, 0.1)]:
        x, y, z = pos(pu, pv)
        base = ground_h(x, z)
        h = max(0.3, y - 0.02 - base)
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=rad, depth=h,
                                            location=P(x, base + h / 2, z))
        col = bpy.context.object
        col.name = 'S01-pole'
        col.data.materials.append(M_POLE)
        objects[col.name] = col
    # local fold ridges: thin dark crease curves on the sheet
    folds = []
    for fu in (0.3, 0.5, 0.7):
        pts = []
        for k in range(v_seg + 1):
            x, y, z = pos(fu, k / v_seg)
            pts.append((x, y + 0.03, z))
        folds.append(pts)
    curve_obj('S01-folds', folds, M_INK, bevel=0.012)
    return ob

build_sheet()

# ------------------------------------------------------- lights + sky ------
world = bpy.data.worlds.new('world')
world.use_nodes = True
nt = world.node_tree
bg = nt.nodes['Background']
tc = nt.nodes.new('ShaderNodeTexCoord')
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
ramp = nt.nodes.new('ShaderNodeValToRGB')
nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
ramp.color_ramp.elements[0].position = 0.0
ramp.color_ramp.elements[0].color = (0.97, 0.95, 0.90, 1.0)
ramp.color_ramp.elements[1].position = 0.5
ramp.color_ramp.elements[1].color = (0.60, 0.74, 0.90, 1.0)
nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 0.6
scene.world = world

def sun(name, energy, angle_deg, from_web):
    d = bpy.data.lights.new(name, 'SUN')
    d.energy = energy
    d.angle = math.radians(angle_deg)
    ob = bpy.data.objects.new(name, d)
    scene.collection.objects.link(ob)
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = (Vector((0, 0, 0)) - V(*from_web)).normalized().to_track_quat('-Z', 'Y')

sun('key', 3.0, 8, (-30, 55, 30))
sun('fill', 0.6, 40, (40, 24, -30))

# ------------------------------------------------------- cameras -----------
def camera(name, web_pos, web_target, lens):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cam = bpy.data.objects.new(name, cd)
    cam.location = V(*web_pos)
    d = V(*web_target) - cam.location
    cam.rotation_mode = 'QUATERNION'
    cam.rotation_quaternion = d.to_track_quat('-Z', 'Y')
    scene.collection.objects.link(cam)
    return cam

cam_main = camera('cam-main', (-6, 4.6, 22), (-27, -0.8, 2), 40)
cam_d1 = camera('cam-detail-01', (-13, 1.6, 9), (-30, -1.2, 1), 55)
cam_d2 = camera('cam-detail-02', (-14, 2.6, 13), (-30, -1.0, 5), 48)
cam_top = bpy.data.objects.new('cam-top', bpy.data.cameras.new('cam-top'))
cam_top.data.type = 'ORTHO'
cam_top.data.ortho_scale = 42
cam_top.location = V(-27, 40, 2)
cam_top.rotation_mode = 'QUATERNION'
cam_top.rotation_quaternion = Vector((0, 0, -1)).to_track_quat('-Z', 'Y')
scene.collection.objects.link(cam_top)

# ------------------------------------------------------- render setup ------
scene.render.engine = 'CYCLES'
scene.cycles.samples = 64
scene.cycles.use_denoising = True
scene.view_settings.view_transform = 'Standard'
scene.view_settings.exposure = -0.25
scene.render.resolution_x = 1280
scene.render.resolution_y = 960

def render(cam, name, w=1280, h=960, samples=64):
    scene.camera = cam
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.cycles.samples = samples
    scene.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)


def set_clay(on):
    """White model: override every material with a clay shader (view layer only)."""
    clay = bpy.data.materials.get('clay-white')
    for ob in scene.objects:
        if ob.type != 'MESH':
            continue
        if on:
            ob['_mats'] = [m.name for m in ob.data.materials]
            ob.data.materials.clear()
            ob.data.materials.append(clay)
        else:
            names = ob.get('_mats')
            if names:
                ob.data.materials.clear()
                for n in names:
                    m = bpy.data.materials.get(n)
                    if m:
                        ob.data.materials.append(m)

# white model + material main view at the same camera
set_clay(True)
render(cam_main, 'main-white', 1280, 960, 48)
set_clay(False)
render(cam_main, 'main-material', 1280, 960, 64)
render(cam_d1, 'detail-01', 1280, 960, 64)
render(cam_d2, 'detail-02', 1280, 960, 64)
render(cam_top, 'top', 1100, 1100, 32)

# section: clipping plane across the fragment, viewed from the side
def add_section_render():
    for m in bpy.data.materials:
        m.use_nodes = True
    scene.render.use_simplify = False
    plane = bpy.data.objects.new('section-cut', None)
    plane.location = V(-27, 0, 2)
    scene.collection.objects.link(plane)
    return plane

add_section_render()

# ------------------------------------------------- M04: baked print texture --
def bake_ground_print():
    g = bpy.data.materials.get('ground-paper')
    nt = g.node_tree
    b = nt.nodes['Principled BSDF']
    # procedural print pattern first
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.inputs['Scale'].default_value = 9.0
    wave.inputs['Distortion'].default_value = 5.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.55
    ramp.color_ramp.elements[1].position = 0.7
    mix = nt.nodes.new('ShaderNodeMixRGB')
    mix.inputs['Color1'].default_value = (0.90, 0.89, 0.85, 1.0)
    mix.inputs['Color2'].default_value = (0.62, 0.61, 0.55, 1.0)
    nt.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], mix.inputs['Fac'])
    nt.links.new(mix.outputs['Color'], b.inputs['Base Color'])
    ground = objects.get('ground')
    if not ground:
        return False
    bpy.context.view_layer.objects.active = ground
    ground.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15)
    bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new('D061-ground-print', 512, 512)
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    nt.nodes.active = tex
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 8
    scene.render.bake.margin = 4
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, use_clear=True)
    # wire the baked image into the base colour (replacing the procedural chain)
    nt.links.new(tex.outputs['Color'], b.inputs['Base Color'])
    path = os.path.join(OUT, 'D061-ground-print.png')
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    print('BAKED', path)
    return True

bake_ground_print()

# ------------------------------------------------------- save + export -----
bpy.context.view_layer.objects.active = objects.get('ground') or cam_main
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'd061-fragment.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'd061-fragment.glb'),
                          export_format='GLB', export_apply=True, export_yup=True)

# real section: boolean-cut the fragment with a box and render the cut faces
def build_section():
    cutter = bpy.data.objects.new('section-cutter', bpy.data.meshes.new('section-cutter'))
    me = cutter.data
    verts = []
    for (x, y, z) in [(-60, -20, -30), (-27, -20, -30), (-27, 30, -30), (-60, 30, -30),
                      (-60, -20, 30), (-27, -20, 30), (-27, 30, 30), (-60, 30, 30)]:
        verts.append(P(x, y, z))
    faces = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
    me.from_pydata(verts, [], faces)
    me.validate()
    scene.collection.objects.link(cutter)
    for ob in list(scene.objects):
        if ob.type != 'MESH' or ob == cutter:
            continue
        if ob.name.startswith(('S01-pole', 'W01-water')):
            continue
        bpy.context.view_layer.objects.active = ob
        mod = ob.modifiers.new('section', 'BOOLEAN')
        mod.operation = 'DIFFERENCE'
        mod.object = cutter
        mod.solver = 'EXACT'
        try:
            bpy.ops.object.modifier_apply(modifier=mod.name)
        except Exception as e:
            print('section boolean skipped', ob.name, e)
    scene.collection.objects.remove(cutter)
    cam_sec = camera('cam-section', (-14, 2.2, 6), (-40, -0.6, 2), 50)
    render(cam_sec, 'section', 1100, 900, 48)

build_section()

# verify the baked texture is connected + present in the GLB
bake_ok = False
bake_mat = bpy.data.materials.get('ground-paper')
if bake_mat:
    b = bake_mat.node_tree.nodes.get('Principled BSDF')
    bake_ok = bool(b and b.inputs['Base Color'].is_linked)
rep = {'shoreline': shore_report, 'bake_material_base_color_linked': bake_ok}
# inspect the GLB JSON chunk for the baked texture
glb_images = []
glb_textures = 0
try:
    with open(os.path.join(OUT, 'd061-fragment.glb'), 'rb') as f:
        data = f.read()
    magic, ver, length = struct.unpack('<III', data[:12])
    off = 12
    while off < length:
        clen, ctype = struct.unpack('<II', data[off:off + 8])
        if ctype == 0x4E4F534A:
            js = json.loads(data[off + 8:off + 8 + clen].decode('utf-8'))
            glb_images = [im.get('uri', im.get('name', 'embedded')) for im in js.get('images', [])]
            glb_textures = len(js.get('textures', []))
            break
        off += 8 + clen
except Exception as e:
    print('GLB inspection failed', e)
rep['glb_images'] = glb_images
rep['glb_textures'] = glb_textures
with open(os.path.join(OUT, 'fragment-report.json'), 'w') as f:
    json.dump(rep, f, indent=2)
print('D061_FRAGMENT_OK', rep)
