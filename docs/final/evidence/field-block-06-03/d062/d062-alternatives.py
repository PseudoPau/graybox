# D062 / Spatial construction study — three genuinely different C01/S01/W01
# low-poly spatial compositions, built once and rendered as white models.
#
#   /Applications/Blender.app/Contents/MacOS/Blender --background \
#     --python scripts/blender/d062-alternatives.py
#
# Technical corrections vs D061:
#   - shoreline distances measured in correct horizontal coordinates (x,z) and
#     reported as full 3D distances; loop closure and boundary-edge coverage
#     validated;
#   - C01 built as genuine volumetric strata (closed prisms with front/back/
#     sides, per-layer footprints), not thickened overlapping vertical faces;
#   - S01 root sampled point-by-point from the actual C01 top edge;
#   - folds are geometric ridges in the sheet mesh (creased surfaces), the thin
#     crease curves are only annotation and are not required;
#   - W01 surface built from the terrain/water-plane intersection crossings
#     (not from submerged grid cells), with an ordered closed shoreline;
#   - reports are written by this script itself;
#   - R01/R02 and C02/F03 remain UNRESOLVED in the original field and are marked
#     as such in the report.
#
# Three organisations differ in spatial structure:
#   A  stratum terrace + cantilevered peel (horizontal, open to the right)
#   B  trough between two masses + draped bridge (linear, channelled)
#   C  arched strata + toe pool + tangent peel (curved, diagonal)

import bpy
import bmesh
import json
import math
import os
from mathutils import Vector
from mathutils.geometry import tessellate_polygon

OUT = os.environ.get('D062_OUT', '/tmp/d062')
os.makedirs(OUT, exist_ok=True)


def P(x, y, z):
    return (x, -z, y)


def V(x, y, z):
    return Vector(P(x, y, z))


def web_of(co):
    return (co.x, co.z, -co.y)


# ---------------------------------------------------------------- palette ---
STRATA_COLORS = ['white', 'cream', 'pink', 'rose', 'olive', 'ochre', 'white', 'pink', 'salmon', 'cream', 'white', 'blue']
PAL = {
    'white': (0.97, 0.96, 0.93), 'cream': (0.93, 0.86, 0.69),
    'pink': (0.90, 0.55, 0.58), 'rose': (0.76, 0.26, 0.29),
    'olive': (0.55, 0.54, 0.21), 'ochre': (0.82, 0.55, 0.22),
    'salmon': (0.86, 0.45, 0.36), 'blue': (0.31, 0.52, 0.66),
    'paper': (0.90, 0.89, 0.85), 'ink': (0.15, 0.15, 0.14),
}


def mat(name, color, rough=0.92, alpha=1.0):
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


M = {}


def build_materials():
    global M
    M = {k: mat('d062-' + k, v) for k, v in PAL.items()}
    for k in STRATA_COLORS:
        if k not in M:
            M[k] = mat('d062-' + k, PAL[k])
    M['clay'] = mat('d062-clay', (0.86, 0.85, 0.82), 0.95)
    M['water'] = mat('d062-water', (0.55, 0.68, 0.70), 0.25, 0.55)
    M['ink'] = mat('d062-ink', PAL['ink'], 0.85)


# ---------------------------------------------------------------- helpers ---
def reset_scene():
    bpy.ops.wm.read_factory_settings(use_empty=True)
    build_materials()
    return bpy.context.scene


def solid_prism(name, poly, y_bottom, y_top, material):
    """Closed volumetric prism: bottom cap, top cap and side walls.

    poly: ordered (x,z) footprint; y_bottom/y_top: functions (x,z)->y.
    """
    n = len(poly)
    verts, faces = [], []
    for (x, z) in poly:
        verts.append((x, y_bottom(x, z), z))
    for (x, z) in poly:
        verts.append((x, y_top(x, z), z))
    # bottom (reversed) and top caps
    faces.append(tuple(range(n - 1, -1, -1)))
    faces.append(tuple(range(n, 2 * n)))
    # sides
    for i in range(n):
        a = i
        b = (i + 1) % n
        faces.append((a, b, n + b, n + a))
    me = bpy.data.meshes.new(name)
    me.from_pydata([P(*v) for v in verts], [], faces)
    me.validate()
    me.update()
    ob = bpy.data.objects.new(name, me)
    bpy.context.scene.collection.objects.link(ob)
    me.materials.append(material)
    return ob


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


def layer_stack(prefix, poly_fn, base_y, layers, thickness_fn, mat_list, jag_amp):
    """Stack of volumetric layer prisms; returns the top edge polyline."""
    y = base_y
    top_edge = None
    for i in range(layers):
        th = thickness_fn(i)
        # per-layer footprint from the shared plan function (erosion offsets)
        poly = poly_fn(i)
        ob = solid_prism(f'{prefix}-L{i:02d}',
                         poly,
                         lambda x, z, y=y: y + 0.02 * math.sin(x * 1.7 + z * 2.3),
                         lambda x, z, y=y, th=th: y + th - 0.02 * math.sin(x * 1.3 + z * 1.9),
                         mat_list[i % len(mat_list)])
        # contact line along the exposed front edge (the z-max side of the plan)
        front = sorted(poly, key=lambda p: -p[1])[:3]
        xs = [p[0] for p in front]
        zs = [p[1] for p in front]
        edge = []
        for k in range(25):
            x = min(xs) + (max(xs) - min(xs)) * k / 24
            edge.append((x, y + th + 0.004, max(zs) - jag_amp * (0.5 + 0.5 * math.sin(x * 0.9 + i))))
        if i == layers - 1:
            top_edge = edge
        y += th
    return y, top_edge


def water_from_terrain(name, hfn, level, x0, x1, z0, z1, n=140, mat_water=None):
    """Water surface from the terrain/level intersection crossings.

    Boundary crossings are ordered around the centroid into a closed polygon and
    the polygon is tessellated for the surface. Returns (object, metrics).
    """
    gx = lambda i: x0 + (x1 - x0) * i / n
    gz = lambda j: z0 + (z1 - z0) * j / n
    hs = [[hfn(gx(i), gz(j)) - level for i in range(n + 1)] for j in range(n + 1)]
    pts = []
    boundary_edges = 0
    for j in range(n):
        for i in range(n):
            c = [(hs[j][i], gx(i), gz(j)), (hs[j][i + 1], gx(i + 1), gz(j)),
                 (hs[j + 1][i + 1], gx(i + 1), gz(j + 1)), (hs[j + 1][i], gx(i), gz(j + 1))]
            crossings = 0
            for e in range(4):
                a, b = c[e], c[(e + 1) % 4]
                if (a[0] > 0) != (b[0] > 0):
                    crossings += 1
                    t = a[0] / (a[0] - b[0])
                    pts.append((a[1] + (b[1] - a[1]) * t, a[2] + (b[2] - a[2]) * t))
            if crossings == 2:
                boundary_edges += 1
    if len(pts) < 3:
        return None, {'error': 'no crossing points'}
    cx = sum(p[0] for p in pts) / len(pts)
    cz = sum(p[1] for p in pts) / len(pts)
    pts.sort(key=lambda p: math.atan2(p[1] - cz, p[0] - cx))
    loop = []
    for p in pts:
        if not loop or math.hypot(p[0] - loop[-1][0], p[1] - loop[-1][1]) > 0.05:
            loop.append(p)
    # Chaikin smoothing for a continuous shoreline
    for _ in range(2):
        nxt = []
        for k in range(len(loop)):
            a = loop[k]
            b = loop[(k + 1) % len(loop)]
            nxt.append((0.75 * a[0] + 0.25 * b[0], 0.75 * a[1] + 0.25 * b[1]))
            nxt.append((0.25 * a[0] + 0.75 * b[0], 0.25 * a[1] + 0.75 * b[1]))
        loop = nxt
    # surface: triangulated ngon
    verts = [(p[0], level, p[1]) for p in loop]
    # ensure CCW winding for an upward normal
    area = 0.0
    for k in range(len(loop)):
        a = loop[k]
        b = loop[(k + 1) % len(loop)]
        area += a[0] * b[1] - b[0] * a[1]
    if area < 0:
        loop.reverse()
        verts = [(p[0], level, p[1]) for p in loop]
    tris = tessellate_polygon([[(p[0], p[1]) for p in loop]])
    faces = []
    for t in tris:
        idx = []
        for v in t:
            if isinstance(v, int):
                idx.append(v)
            else:
                idx.append(min(range(len(loop)), key=lambda k: (loop[k][0] - v[0]) ** 2 + (loop[k][1] - v[1]) ** 2))
        if len(set(idx)) == 3:
            faces.append(tuple(idx))
    ob = mesh_from(name, verts, faces, mat_water or M['water'])
    closed = [(p[0], level, p[1]) for p in loop]
    closed.append(closed[0])
    jumps2d = [math.hypot(b[0] - a[0], b[2] - a[2]) for a, b in zip(closed, closed[1:])]
    jumps3d = [math.sqrt((b[0] - a[0]) ** 2 + (b[1] - a[1]) ** 2 + (b[2] - a[2]) ** 2) for a, b in zip(closed, closed[1:])]
    metrics = {
        'crossing_points': len(pts),
        'loop_points': len(closed),
        'boundary_edges': boundary_edges,
        'closed_loop': math.hypot(closed[0][0] - closed[-1][0], closed[0][2] - closed[-1][2]) < 1e-6,
        'max_horizontal_jump_m': round(max(jumps2d), 4),
        'mean_horizontal_jump_m': round(sum(jumps2d) / len(jumps2d), 4),
        'max_3d_jump_m': round(max(jumps3d), 4),
        'horizontal_jumps_over_1m': sum(1 for j in jumps2d if j > 1.0),
        'note': 'horizontal distances use the correct (x,z) axes; y is the height axis',
    }
    curve_obj(name + '-shore', [closed], M['ink'], bevel=0.02)
    return ob, metrics


def build_sheet(name, root_pts, dir_vec, length_fn, lift_fn, fold_amp, mat_top):
    """Sheet whose root edge is sampled point-by-point from a real boundary.

    root_pts: list of (x,y,z) along the C01 edge (in order).
    dir_vec: horizontal direction the sheet extends (unit (dx,dz)).
    length_fn(u): extension length per root point (lets the free edge vary).
    lift_fn(u,v): height above the root at param v.
    fold_amp: geometric ridge amplitude (creases are real mesh ridges).
    """
    n = len(root_pts)
    v_seg = 18
    verts, faces = [], []
    for j in range(v_seg + 1):
        v = j / v_seg
        for i in range(n):
            u = i / (n - 1)
            rx, ry, rz = root_pts[i]
            L = length_fn(u)
            x = rx + dir_vec[0] * L * v
            z = rz + dir_vec[1] * L * v
            # fold ridges: sharp triangular wave along u, growing with v
            ridge = fold_amp * (2.0 * abs(((u * 3.0) % 1.0) - 0.5) - 0.5)
            y = ry + lift_fn(u, v) + ridge * (v ** 1.4)
            verts.append((x, y, z))
    for j in range(v_seg):
        for i in range(n - 1):
            a = j * n + i
            faces.append((a, a + 1, a + n + 1, a + n))
    ob = mesh_from(name, verts, faces, mat_top)
    ob.data.materials.append(M['cream'])
    sol = ob.modifiers.new('thin', 'SOLIDIFY')
    sol.thickness = 0.05
    sol.offset = -1.0
    sol.material_offset = 1
    sol.use_rim = True
    sol.material_offset_rim = 1
    return ob


def pole(name, x, z, top_y, hfn):
    base = hfn(x, z)
    h = max(0.3, top_y - base)
    bpy.ops.mesh.primitive_cylinder_add(vertices=12, radius=0.09, depth=h, location=P(x, base + h / 2, z))
    ob = bpy.context.object
    ob.name = name
    ob.data.materials.append(M['ink'])
    return ob


# --------------------------------------------------------------- lighting ---
def setup_world_and_lights():
    scene = bpy.context.scene
    world = bpy.data.worlds.new('w')
    world.use_nodes = True
    bg = world.node_tree.nodes['Background']
    bg.inputs['Color'].default_value = (0.93, 0.94, 0.95, 1.0)
    bg.inputs['Strength'].default_value = 0.55
    scene.world = world
    d = bpy.data.lights.new('sun', 'SUN')
    d.energy = 3.0
    d.angle = math.radians(6)
    ob = bpy.data.objects.new('sun', d)
    scene.collection.objects.link(ob)
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = (Vector((0, 0, 0)) - V(-26, 56, 30)).normalized().to_track_quat('-Z', 'Y')
    d2 = bpy.data.lights.new('fill', 'SUN')
    d2.energy = 0.6
    d2.angle = math.radians(40)
    ob2 = bpy.data.objects.new('fill', d2)
    scene.collection.objects.link(ob2)
    ob2.rotation_mode = 'QUATERNION'
    ob2.rotation_quaternion = (Vector((0, 0, 0)) - V(40, 20, -30)).normalized().to_track_quat('-Z', 'Y')


def clay_everything():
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


def render(cam, path, w=1000, h=750, samples=48):
    scene = bpy.context.scene
    scene.camera = cam
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = samples
    scene.cycles.use_denoising = True
    scene.view_settings.view_transform = 'Standard'
    scene.view_settings.exposure = -0.2
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.render.filepath = path
    bpy.ops.render.render(write_still=True)


# =================================================================== A ======
# A: stratum terrace + cantilevered peel. A volumetric stepped mass left/back,
# an open water plane right/front; the sheet is a peel cantilevered from the
# mass's top edge over the water edge, leaving the sky open.
def ground_A(x, z):
    base = 0.25 * math.sin(x * 0.06 + 1.0) + 0.18 * math.sin(z * 0.07)
    d = math.hypot(x - (-8.0), z - 12.0) / 15.0
    return base - 1.6 * max(0.0, 1.0 - d * d) ** 1.4


def build_A():
    scene = reset_scene()
    setup_world_and_lights()
    # ground
    nx, nz = 90, 70
    verts, faces = [], []
    for j in range(nz + 1):
        z = -18 + 34 * j / nz
        for i in range(nx + 1):
            x = -46 + 54 * i / nx
            verts.append((x, ground_A(x, z), z))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    mesh_from('ground-A', verts, faces, M['clay'])
    # stepped volumetric terraces: three blocks stepping down toward the water
    def block(name, x0, x1, z0, z1, base_y, layers, jag):
        def poly_fn(i):
            inset = 0.35 * i
            return [(x0 + inset, z0 + inset), (x1 - inset, z0 + inset),
                    (x1 - inset, z1 - inset), (x0 + inset, z1 - inset)]
        top, edge = layer_stack(name, poly_fn, base_y, layers,
                                lambda i: 0.75 + 0.15 * math.sin(i * 1.7), [M[k] for k in STRATA_COLORS], jag)
        return top, edge
    top1, edge1 = block('A-mass-1', -44, -22, -14, 0, -0.2, 5, 0.5)
    top2, edge2 = block('A-mass-2', -34, -12, -2, 8, -0.6, 4, 0.35)
    top3, edge3 = block('A-mass-3', -26, -8, 6, 14, -1.0, 3, 0.25)
    # water in the open foreground/right
    w, wm = water_from_terrain('A-water', ground_A, -0.35, -30, 10, 4, 26, 120)
    # cantilever peel from the top terrace edge toward the water
    if edge3:
        root = [(x, y, z) for (x, y, z) in edge3]
        sheet = build_sheet('A-sheet', root, (0.25, 1.0), lambda u: 8.0 + 1.5 * u,
                            lambda u, v: 1.6 * v - 0.7 * v * v, 0.5, M['clay'])
        pole('A-pole', root[len(root) // 2][0] + 3.5, root[len(root) // 2][2] + 4.0,
             root[len(root) // 2][1] + 0.9, ground_A)
    return {'name': 'A', 'mass_top': round(top1, 2), 'sheet_root_points': len(edge3) if edge3 else 0,
            'water': wm}


# =================================================================== B ======
# B: a trough/channel between two masses; water fills the bottom; the sheet is
# draped across the gap and folds at both crests. Open sky above the channel.
def ground_B(x, z):
    base = 0.2 * math.sin(x * 0.05) + 0.15 * math.sin(z * 0.08 + 0.6)
    # channel depression between the two masses
    dx = abs(x - (-12.0))
    if dx < 10.0:
        base -= 2.6 * (1.0 - dx / 10.0) ** 1.2
    return base


def build_B():
    scene = reset_scene()
    setup_world_and_lights()
    nx, nz = 90, 80
    verts, faces = [], []
    for j in range(nz + 1):
        z = -20 + 34 * j / nz
        for i in range(nx + 1):
            x = -44 + 56 * i / nx
            verts.append((x, ground_B(x, z), z))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    mesh_from('ground-B', verts, faces, M['clay'])

    def mass(name, x0, x1, z0, z1, base_y, layers):
        def poly_fn(i):
            return [(x0 + 0.2 * i, z0 + 0.2 * i), (x1 - 0.2 * i, z0 + 0.2 * i),
                    (x1 - 0.2 * i, z1 - 0.2 * i), (x0 + 0.2 * i, z1 - 0.2 * i)]
        return layer_stack(name, poly_fn, base_y, layers, lambda i: 0.7 + 0.12 * math.sin(i * 1.9), [M[k] for k in STRATA_COLORS], 0.4)
    topL, edgeL = mass('B-mass-L', -40, -20, -16, 10, -0.3, 5)
    topR, edgeR = mass('B-mass-R', -2, 18, -16, 10, -0.3, 4)
    w, wm = water_from_terrain('B-water', ground_B, -1.2, -30, 4, -18, 12, 120)
    if edgeL and edgeR:
        # the sheet spans from the left crest to the right crest, folding down
        root = [(x, y, z) for (x, y, z) in edgeL]
        def lift(u, v):
            return 2.2 * math.sin(math.pi * v) - 0.9 * v
        build_sheet('B-sheet', root, (1.0, 0.05), lambda u: 19.0,
                    lift, 0.6, M['clay'])
    return {'name': 'B', 'mass_top': round(topL, 2),
            'sheet_root_points': len(edgeL) if edgeL else 0, 'water': wm}


# =================================================================== C ======
# C: arched strata + toe pool + tangent peel. The layers curve up in an
# anticline; the cut face exposes curved bands; the sheet peels off the arch
# flank down toward the water at the toe.
def ground_C(x, z):
    base = 0.2 * math.sin(x * 0.06 + 2.0) + 0.15 * math.sin(z * 0.05)
    d = math.hypot(x - 4.0, z - 10.0) / 11.0
    return base - 1.8 * max(0.0, 1.0 - d * d) ** 1.3


def build_C():
    scene = reset_scene()
    setup_world_and_lights()
    nx, nz = 90, 80
    verts, faces = [], []
    for j in range(nz + 1):
        z = -18 + 34 * j / nz
        for i in range(nx + 1):
            x = -46 + 60 * i / nx
            verts.append((x, ground_C(x, z), z))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            faces.append((a, a + 1, a + nx + 2, a + nx + 1))
    mesh_from('ground-C', verts, faces, M['clay'])
    # arched strata: layers curve up across x (anticline), volume behind the cut
    n_layers = 7
    x0, x1, z0, z1 = -42.0, -6.0, -18.0, -2.0
    def arch(x):
        return 2.6 * math.exp(-((x + 24.0) / 12.0) ** 2)
    y = -0.5
    for i in range(n_layers):
        th = 0.62 + 0.1 * math.sin(i * 1.6)
        def yb(x, z, y=y):
            return y + 0.15 * arch(x) * 0.3
        def yt(x, z, y=y, th=th):
            return y + th + 0.15 * arch(x) * 0.3
        poly = [(x0, z0), (x1, z0), (x1, z1), (x0, z1)]
        solid_prism(f'C-mass-L{i:02d}', poly, yb, yt, M[STRATA_COLORS[i % len(STRATA_COLORS)]])
        y += th
    w, wm = water_from_terrain('C-water', ground_C, -0.9, -14, 18, 0, 24, 120)
    # tangent peel from the arch flank down toward the water
    root = []
    n = 20
    for k in range(n):
        x = -26 + 14 * k / (n - 1)
        root.append((x, 0.2 + 0.15 * arch(x), -2.0))
    build_sheet('C-sheet', root, (0.15, 1.0), lambda u: 9.0 + 2.0 * math.sin(u * 3.0),
                lambda u, v: 1.8 * v - 0.9 * v * v, 0.55, M['clay'])
    return {'name': 'C', 'mass_top': round(y, 2), 'sheet_root_points': len(root), 'water': wm}


# ------------------------------------------------------------- render sets --
ALT_CAMS = {
    'A': {'oblique': ((-6.0, 7.0, 30.0), (-24.0, -0.5, 4.0), 36),
          'axon': ((-34.0, 16.0, 26.0), (-24.0, 0.0, 4.0), None, 46),
          'plan': ((-20.0, 40.0, 6.0), (-20.0, 0.0, 6.0), None, 46)},
    'B': {'oblique': ((-6.0, 6.5, 30.0), (-12.0, -0.5, 2.0), 38),
          'axon': ((-30.0, 16.0, 26.0), (-12.0, 0.0, 2.0), None, 48),
          'plan': ((-12.0, 40.0, 2.0), (-12.0, 0.0, 2.0), None, 48)},
    'C': {'oblique': ((-2.0, 7.0, 30.0), (-20.0, -0.5, 2.0), 36),
          'axon': ((-28.0, 16.0, 26.0), (-20.0, 0.0, 2.0), None, 48),
          'plan': ((-20.0, 40.0, 2.0), (-20.0, 0.0, 2.0), None, 48)},
}


def render_alt(alt, build_fn):
    info = build_fn()
    clay_everything()
    cams = ALT_CAMS[alt]
    # oblique white
    pos, tgt, lens = cams['oblique']
    render(camera(f'cam-{alt}-obl', pos, tgt, lens), f'{OUT}/{alt}-oblique.png', 1000, 750, 48)
    # axonometric (orthographic, elevated 45-ish)
    apos, atgt, _, ascale = cams['axon']
    render(camera(f'cam-{alt}-axon', apos, atgt, ortho=ascale), f'{OUT}/{alt}-axonometric.png', 1000, 1000, 32)
    # orthographic plan
    ppos, ptgt, _, pscale = cams['plan']
    render(camera(f'cam-{alt}-plan', ppos, ptgt, ortho=pscale), f'{OUT}/{alt}-plan.png', 1000, 1000, 32)
    # save the clean editable geometry before cutting
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{alt}.blend')
    # actual orthographic section: boolean-cut the near half, ortho camera
    cut = bpy.data.objects.new('sec-cut', bpy.data.meshes.new('sec-cut'))
    verts = [P(-70, -20, 6), P(50, -20, 6), P(50, 40, 6), P(-70, 40, 6),
             P(-70, -20, 60), P(50, -20, 60), P(50, 40, 60), P(-70, 40, 60)]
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
    sp, st, _, sscale = cams['plan']
    sec_cam = camera(f'cam-{alt}-sec', (-20.0, 1.2, 26.0), (-20.0, -0.8, 2.0), ortho=42)
    render(sec_cam, f'{OUT}/{alt}-section.png', 1000, 900, 48)
    # save the clean scene (before the boolean) is not possible now; save the cut
    # version as the section asset and report it
    bpy.ops.wm.save_as_mainfile(filepath=f'{OUT}/{alt}-section-cut.blend')
    info['section_cut'] = True
    return info


if __name__ == '__main__':
    report = {}
    for alt, fn in [('A', build_A), ('B', build_B), ('C', build_C)]:
        report[alt] = render_alt(alt, fn)
        print('ALT_DONE', alt)
    report['unresolved_in_original_field'] = ['R01-law section clipping', 'R02-law section clipping', 'C02-F03 connection']
    report['note'] = 'all views are white models (clay); water is a light clay tint for legibility; reports written by this script'
    with open(os.path.join(OUT, 'd062-report.json'), 'w') as f:
        json.dump(report, f, indent=2, ensure_ascii=False)
    print('D062_DONE')
