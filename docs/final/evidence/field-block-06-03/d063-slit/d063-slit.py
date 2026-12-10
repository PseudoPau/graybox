# D062-B / Selected alternative refined: a narrow-slit spatial fragment.
#
#   /Applications/Blender.app/Contents/MacOS/Blender --background \
#     --python scripts/blender/d063-slit.py
#
# Keeps alternative B's organisation (two layered masses, a void between them,
# water at the bottom, a sheet crossing the void) and pushes it into a true slit:
#   - two tall volumetric layered walls 3.5 m apart, 34 m long, open to the sky;
#   - the slit floor carries a narrow water line with a correctly ordered
#     shoreline (edge-chain traversal, concave-safe, no angular sorting);
#   - two membranes at different heights cross the slit (one meets the opposite
#     wall, one hangs), with geometric fold ridges;
#   - the oblique view is taken from inside the slit mouth looking down its axis.
#
# Views: oblique (from the slit), axonometric, plan, real orthographic section
# (cut across the slit), plus the editable .blend. Report written by this script.

import bpy
import json
import math
import os
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

OUT = os.environ.get('D063_OUT', '/tmp/d063')
os.makedirs(OUT, exist_ok=True)


def P(x, y, z):
    return (x, -z, y)


def V(x, y, z):
    return Vector(P(x, y, z))


# ---------------------------------------------------------------- palette ---
PAL = {
    'white': (0.97, 0.96, 0.93), 'cream': (0.93, 0.86, 0.69),
    'pink': (0.90, 0.55, 0.58), 'rose': (0.76, 0.26, 0.29),
    'olive': (0.55, 0.54, 0.21), 'ochre': (0.82, 0.55, 0.22),
    'salmon': (0.86, 0.45, 0.36), 'blue': (0.31, 0.52, 0.66),
    'paper': (0.90, 0.89, 0.85), 'ink': (0.15, 0.15, 0.14),
}
STRATA = ['white', 'cream', 'pink', 'rose', 'olive', 'ochre', 'white', 'pink', 'salmon', 'cream', 'white', 'blue']
M = {}


def make_mat(name, color, rough=0.92, alpha=1.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    b = m.node_tree.nodes['Principled BSDF']
    b.inputs['Base Color'].default_value = (*color, 1.0)
    b.inputs['Roughness'].default_value = rough
    if alpha < 1.0:
        b.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
        m.use_backface_culling = False
    return m


def build_materials():
    global M
    M = {k: make_mat('d063-' + k, v) for k, v in PAL.items()}
    M['clay'] = make_mat('d063-clay', (0.86, 0.85, 0.82), 0.95)
    M['water'] = make_mat('d063-water', (0.50, 0.62, 0.64), 0.22, 0.6)
    M['ink'] = make_mat('d063-ink', PAL['ink'], 0.85)


# ---------------------------------------------------------------- helpers ---
def reset():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_materials()
    return bpy.context.scene


def mesh_from(name, verts, faces, material):
    me = bpy.data.meshes.new(name)
    me.from_pydata([P(*v) for v in verts], [], faces)
    me.validate()
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    if material:
        me.materials.append(material)
    return ob


def solid_prism(name, poly, y_bottom, y_top, material):
    n = len(poly)
    verts, faces = [], []
    for (x, z) in poly:
        verts.append((x, y_bottom(x, z), z))
    for (x, z) in poly:
        verts.append((x, y_top(x, z), z))
    faces.append(tuple(range(n - 1, -1, -1)))
    faces.append(tuple(range(n, 2 * n)))
    for i in range(n):
        a, b = i, (i + 1) % n
        faces.append((a, b, n + b, n + a))
    return mesh_from(name, verts, faces, material)


def curve_obj(name, polylines, material, bevel=0.012):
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
    bpy.context.scene.collection.objects.link(ob)
    ob.data.materials.append(material)
    return ob


def setup_light():
    scene = bpy.context.scene
    world = bpy.data.worlds.new('w')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.93, 0.94, 0.95, 1.0)
    bg.inputs['Strength'].default_value = 0.5
    scene.world = world
    for name, energy, ang, frm in [('sun', 3.4, 5, (-10, 58, 20)), ('fill', 0.5, 45, (40, 18, -30))]:
        d = bpy.data.lights.new(name, 'SUN')
        d.energy = energy
        d.angle = math.radians(ang)
        ob = bpy.data.objects.new(name, d)
        scene.collection.objects.link(ob)
        ob.rotation_mode = 'QUATERNION'
        ob.rotation_quaternion = (Vector((0, 0, 0)) - V(*frm)).normalized().to_track_quat('-Z', 'Y')


def clay_all():
    for ob in bpy.context.scene.objects:
        if ob.type != 'MESH':
            continue
        if 'water' in ob.name:
            ob.data.materials.clear()
            ob.data.materials.append(M['water'])
            continue
        ob.data.materials.clear()
        ob.data.materials.append(M['clay'])


def camera(name, pos, tgt, lens=40, ortho=None):
    cd = bpy.data.cameras.new(name)
    if ortho:
        cd.type = 'ORTHO'
        cd.ortho_scale = ortho
    else:
        cd.lens = lens
    cam = bpy.data.objects.new(name, cd)
    bpy.context.scene.collection.objects.link(cam)
    cam.location = V(*pos)
    d = V(*tgt) - cam.location
    cam.rotation_mode = 'QUATERNION'
    cam.rotation_quaternion = d.to_track_quat('-Z', 'Y')
    return cam


def render(cam, name, w=1200, h=900, samples=64):
    scene = bpy.context.scene
    scene.camera = cam
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.exposure = -0.2
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)


# --------------------------------------------------------------- geometry ---
# The slit: x in [-13, -9.5] (3.5 m), z in [-20, 14] (34 m), open to the sky.
SLIT_X0, SLIT_X1 = -13.0, -9.5
SLIT_Z0, SLIT_Z1 = -20.0, 14.0
MASS_TOP_L = 10.5
MASS_TOP_R = 9.2


def split_ground(x, z):
    """Ground of the slit floor: a narrow channel dipping in the middle."""
    base = 0.2 * math.sin(x * 0.08 + 0.6) + 0.15 * math.sin(z * 0.06)
    if SLIT_X0 - 0.4 <= x <= SLIT_X1 + 0.4:
        c = (SLIT_X0 + SLIT_X1) / 2
        d = abs(x - c) / ((SLIT_X1 - SLIT_X0) / 2)
        base -= 1.9 * max(0.0, 1.0 - d * d) ** 1.2
    return base


WATER_LEVEL = -0.85


def wall_layers(name, x0, x1, base_y, top_y, n_layers, inner_side):
    """Layered volumetric wall; the inner face is the slit face."""
    total = top_y - base_y
    ths = [0.85 + 0.35 * (0.5 + 0.5 * math.sin(i * 1.9 + 0.4)) for i in range(n_layers)]
    k = total / sum(ths)
    y = base_y
    edge = []
    for i in range(n_layers):
        th = ths[i] * k
        z0j = SLIT_Z0 + 0.15 * math.sin(i * 1.3)
        z1j = SLIT_Z1 - 0.15 * math.sin(i * 1.7 + 1.0)
        # slight per-layer lateral variation of the slit face (erosion)
        off = 0.10 * math.sin(i * 2.3 + 0.5)
        if inner_side == 'right':
            poly = [(x0, z0j), (x1 + off, z0j), (x1 + off, z1j), (x0, z1j)]
        else:
            poly = [(x0 + off, z0j), (x1, z0j), (x1, z1j), (x0 + off, z1j)]
        def yb(x, z, y=y):
            return y + 0.05 * math.sin(z * 0.9 + i * 1.2)
        def yt(x, z, y=y, th=th):
            return y + th + 0.05 * math.cos(z * 0.8 + i)
        solid_prism(f'{name}-L{i:02d}', poly, yb, yt,
                    M[STRATA[i % len(STRATA)]])
        # the inner edge line of this layer (root candidates for the membranes)
        if i in (3, 5):
            pts = []
            n = 30
            for q in range(n):
                z = z0j + (z1j - z0j) * q / (n - 1)
                x = (x1 + off) if inner_side == 'right' else (x0 + off)
                yy = y + th * 0.72 + 0.05 * math.cos(z * 0.8 + i)
                pts.append((x, yy, z))
            edge.append({'layer': i, 'points': pts})
        y += th
    return y, edge


def water_chained(name, hfn, level, x0, x1, z0, z1, n=200):
    """Water surface from terrain/level crossings, edges chained into loops."""
    gx = lambda i: x0 + (x1 - x0) * i / n
    gz = lambda j: z0 + (z1 - z0) * j / n
    hs = [[hfn(gx(i), gz(j)) - level for i in range(n + 1)] for j in range(n + 1)]
    segs = []
    for j in range(n):
        for i in range(n):
            c = [(hs[j][i], gx(i), gz(j)), (hs[j][i + 1], gx(i + 1), gz(j)),
                 (hs[j + 1][i + 1], gx(i + 1), gz(j + 1)), (hs[j + 1][i], gx(i), gz(j + 1))]
            cross = []
            for e in range(4):
                a, b = c[e], c[(e + 1) % 4]
                if (a[0] > 0) != (b[0] > 0):
                    t = a[0] / (a[0] - b[0])
                    cross.append((a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t))
            if len(cross) == 2:
                segs.append((cross[0], cross[1]))
    if not segs:
        return None, {'error': 'no crossings'}
    key = lambda p: (round(p[0], 3), round(p[1], 3))
    adj = {}
    for a, b in segs:
        ka, kb = key(a), key(b)
        adj.setdefault(ka, []).append(kb)
        adj.setdefault(kb, []).append(ka)
    loops = []
    used_pts = set()
    used_segs = set()
    for a, b in segs:
        ka, kb = key(a), key(b)
        if (min(ka, kb), max(ka, kb)) in used_segs:
            continue
        loop = [ka]
        used_segs.add((min(ka, kb), max(ka, kb)))
        prev, cur = None, ka
        while True:
            nxts = [q for q in adj.get(cur, []) if q != prev]
            if not nxts:
                break
            nxt = nxts[0]
            if (min(cur, nxt), max(cur, nxt)) in used_segs:
                nxts = [q for q in nxts if (min(cur, q), max(cur, q)) not in used_segs]
                if not nxts:
                    break
                nxt = nxts[0]
            used_segs.add((min(cur, nxt), max(cur, nxt)))
            if nxt == loop[0]:
                loop.append(nxt)
                break
            loop.append(nxt)
            prev, cur = cur, nxt
        if len(loop) > 8:
            loops.append(loop)
    if not loops:
        return None, {'error': 'no loops'}
    loops.sort(key=len, reverse=True)
    loop = loops[0]
    if loop[0] == loop[-1]:
        loop = loop[:-1]
    # Chaikin smoothing on the closed loop
    for _ in range(2):
        nxt = []
        for k in range(len(loop)):
            a = loop[k]
            b = loop[(k + 1) % len(loop)]
            nxt.append((0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]))
            nxt.append((0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]))
        loop = nxt
    area = sum(loop[k][0] * loop[(k + 1) % len(loop)][1] - loop[(k + 1) % len(loop)][0] * loop[k][1]
               for k in range(len(loop)))
    if area < 0:
        loop.reverse()
    tris = tessellate_polygon([[(p[0], p[1]) for p in loop]])
    verts = [(p[0], level, p[1]) for p in loop]
    faces = []
    for t in tris:
        idx = []
        for v in t:
            if isinstance(v, int):
                idx.append(v)
            else:
                idx.append(min(range(len(loop)), key=lambda q: (loop[q][0] - v[0]) ** 2 + (loop[q][1] - v[1]) ** 2))
        if len(set(idx)) == 3:
            faces.append(tuple(idx))
    ob = mesh_from(name, verts, faces, M['water'])
    closed = [(p[0], level + 0.003, p[1]) for p in loop]
    closed.append(closed[0])
    curve_obj(name + '-shore', [closed], M['ink'], bevel=0.015)
    j2 = [math.hypot(b[0] - a[0], b[2] - a[2]) for a, b in zip(closed, closed[1:])]
    j3 = [math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2) for a, b in zip(closed, closed[1:])]
    metrics = {
        'loops': len(loops), 'loop_points': len(loop), 'segments': len(segs),
        'closed': math.hypot(closed[0][0] - closed[-1][0], closed[0][2] - closed[-1][2]) < 1e-6,
        'max_horizontal_jump_m': round(max(j2), 4), 'max_3d_jump_m': round(max(j3), 4),
        'horizontal_jumps_over_1m': sum(1 for j in j2 if j > 1.0),
        'note': 'edge-chain traversal (concave-safe); horizontal jumps use x,z',
    }
    return ob, metrics


def membrane(name, root_pts, x_end_fn, lift, fold_amp, mat):
    """Sheet rooted on one wall, crossing the slit; geometric fold ridges."""
    n = len(root_pts)
    v_seg = 16
    verts, faces = [], []
    for j in range(v_seg + 1):
        v = j / v_seg
        for i in range(n):
            u = i / (n - 1)
            rx, ry, rz = root_pts[i]
            x = rx + (x_end_fn(u) - rx) * v
            ridge = fold_amp * (2.0 * abs(((u * 2.6) % 1.0) - 0.5) - 0.5)
            y = ry + lift(u) * (v ** 1.2) + ridge * (v ** 1.3)
            verts.append((x, y, rz))
    for j in range(v_seg):
        for i in range(n - 1):
            a = j * n + i
            faces.append((a, a + 1, a + n + 1, a + n))
    ob = mesh_from(name, verts, faces, mat)
    sol = ob.modifiers.new('thin', 'SOLIDIFY')
    sol.thickness = 0.045
    sol.offset = -1.0
    sol.material_offset = 1
    sol.use_rim = True
    sol.material_offset_rim = 1
    ob.data.materials.append(M['cream'])
    return ob


# ------------------------------------------------------------------ build ---
def build():
    reset()
    setup_light()
    # ground (slit floor), narrow
    nx, nz = 30, 120
    verts, faces = [], []
    for j in range(nz + 1):
        z = SLIT_Z0 - 2 + (SLIT_Z1 - SLIT_Z0 + 4) * j / nz
        for i in range(nx + 1):
            x = SLIT_X0 - 2 + (SLIT_X1 - SLIT_X0 + 4) * i / nx
            verts.append((x, split_ground(x, z), z))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    mesh_from('slit-ground', verts, faces, M['clay'])
    # two layered walls
    topL, edgesL = wall_layers('wall-L', SLIT_X0 - 15.0, SLIT_X0, -0.9, MASS_TOP_L, 9, 'right')
    topR, edgesR = wall_layers('wall-R', SLIT_X1, SLIT_X1 + 15.0, -0.9, MASS_TOP_R, 9, 'left')
    # water line at the slit bottom
    w, wm = water_chained('slit-water', split_ground, WATER_LEVEL, SLIT_X0 - 0.6, SLIT_X1 + 0.6, SLIT_Z0, SLIT_Z1, 180)
    # two membranes at different heights crossing the slit
    if edgesL:
        e = [e for e in edgesL if e['layer'] == 3]
        if e:
            pts = e[0]['points']
            membrane('membrane-low', pts, lambda u: SLIT_X1, lambda u: 0.45 - 1.1 * 0, 0.28, M['clay'])
    if edgesR:
        e = [e for e in edgesR if e['layer'] == 5]
        if e:
            pts = e[0]['points']
            membrane('membrane-high', pts, lambda u: SLIT_X0 + 1.0, lambda u: 0.35, 0.24, M['clay'])
    clay_all()
    info = {
        'slit_width_m': round(SLIT_X1 - SLIT_X0, 2),
        'slit_length_m': round(SLIT_Z1 - SLIT_Z0, 2),
        'wall_heights_m': [round(MASS_TOP_L, 2), round(MASS_TOP_R, 2)],
        'layers_per_wall': 9,
        'water': wm,
    }
    return info


info = build()

# ---------------------------------------------------------------- renders --
obl = camera('cam-oblique', (-11.2, 3.4, 19.0), (-11.2, 2.8, -12.0), 40)
render(obl, 'B-slitted-oblique', 1200, 900, 64)
axon = camera('cam-axon', (-34.0, 26.0, 26.0), (-11.2, 4.0, -4.0), ortho=62)
render(axon, 'B-slitted-axonometric', 1100, 1100, 40)
plan = camera('cam-plan', (-11.2, 46.0, -3.0), (-11.2, 0.0, -3.0), ortho=48)
render(plan, 'B-slitted-plan', 1100, 1100, 40)

# save the clean editable scene
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'B-slitted.blend'))

# real orthographic section across the slit (cut away the near half z > 0)
cut = bpy.data.objects.new('sec-cut', bpy.data.meshes.new('sec-cut'))
verts = [P(-60, -20, 0), P(40, -20, 0), P(40, 40, 0), P(-60, 40, 0),
         P(-60, -20, 60), P(40, -20, 60), P(40, 40, 60), P(-60, 40, 60)]
faces = [(0, 1, 2, 3), (4, 7, 6, 5), (0, 4, 5, 1), (1, 5, 6, 2), (2, 6, 7, 3), (3, 7, 4, 0)]
cut.data.from_pydata(verts, [], faces)
cut.data.validate()
bpy.context.scene.collection.objects.link(cut)
for ob in list(bpy.context.scene.objects):
    if ob.type != 'MESH' or ob == cut:
        continue
    bpy.context.view_layer.objects.active = ob
    mod = ob.modifiers.new('s', 'BOOLEAN')
    mod.operation = 'DIFFERENCE'
    mod.object = cut
    mod.solver = 'EXACT'
    try:
        bpy.ops.object.modifier_apply(modifier=mod.name)
    except Exception as e:
        print('section skip', ob.name, e)
bpy.data.objects.remove(cut, do_unlink=True)
sec = camera('cam-section', (-11.2, 3.2, 28.0), (-11.2, 1.0, -2.0), ortho=34)
render(sec, 'B-slitted-section', 1200, 900, 56)
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'B-slitted-section-cut.blend'))

with open(os.path.join(OUT, 'd063-report.json'), 'w') as f:
    json.dump(info, f, indent=2)
print('D063_DONE', json.dumps(info))
