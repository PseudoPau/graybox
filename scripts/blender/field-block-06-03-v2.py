# D058 / Field Block v2 — Blender-authored model from the actual reference pack.
#
#   /Applications/Blender.app/Contents/MacOS/Blender --background \
#     --python scripts/blender/field-block-06-03-v2.py
#
# References (local only): docs/final/field-block-06-03/references/
#   field-target.png (1448x1086 primary), finnegan-01..05.webp (study only).
#
# Language taken from the references: pale high-key plaster field; eroded masses
# with sharp wavy strata bands; thin wavy sheets peeling off with poles that meet
# the underside; green X-braced lattice tower; translucent plates with real
# bisected section profiles; sinuous level blue pool; black sample block; fine
# contour lines and small rocks.

import bpy
import bmesh
import math
import os
import random
from mathutils import Vector

OUT = os.environ.get('FIELD_OUT', '/tmp/field-v2c')
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.read_factory_settings(use_empty=True)
scene = bpy.context.scene
random.seed(57)


def P(x, y, z):
    return (x, -z, y)


def V(x, y, z):
    return Vector(P(x, y, z))

# ---------------------------------------------------------------- palette ---
PAL = {
    'paper':   (0.86, 0.85, 0.81),
    'paper2':  (0.81, 0.81, 0.78),
    'white':   (0.98, 0.97, 0.94),
    'cream':   (0.96, 0.88, 0.70),
    'pink':    (0.88, 0.48, 0.52),
    'rose':    (0.74, 0.22, 0.25),
    'red':     (0.66, 0.14, 0.17),
    'olive':   (0.55, 0.55, 0.20),
    'ochre':   (0.80, 0.52, 0.20),
    'blue':    (0.30, 0.50, 0.64),
    'slate':   (0.55, 0.60, 0.62),
    'salmon':  (0.85, 0.42, 0.34),
    'green':   (0.24, 0.46, 0.33),
    'ink':     (0.16, 0.16, 0.15),
    'dark':    (0.07, 0.07, 0.08),
    'sky':     (0.80, 0.85, 0.90),
}
STRATA = ['white', 'cream', 'pink', 'rose', 'olive', 'ochre', 'white', 'pink', 'salmon', 'cream', 'white', 'blue', 'slate', 'white', 'ochre']
STRATA_CUT = ['white', 'pink', 'cream', 'blue', 'slate', 'white', 'rose', 'salmon', 'cream']

# ---------------------------------------------------------------- materials -
def make_mat(name, color, rough=0.9, alpha=1.0, attr=False, metal=0.0):
    m = bpy.data.materials.new(name)
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    b.inputs['Roughness'].default_value = rough
    b.inputs['Metallic'].default_value = metal
    if attr:
        a = nt.nodes.new('ShaderNodeAttribute')
        a.attribute_name = 'Col'
        nt.links.new(a.outputs['Color'], b.inputs['Base Color'])
        # fine plaster/paper grain
        noise = nt.nodes.new('ShaderNodeTexNoise')
        noise.inputs['Scale'].default_value = 22.0
        noise.inputs['Detail'].default_value = 6.0
        bump = nt.nodes.new('ShaderNodeBump')
        bump.inputs['Strength'].default_value = 0.16
        nt.links.new(noise.outputs['Fac'], bump.inputs['Height'])
        nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])
    else:
        b.inputs['Base Color'].default_value = (*color, 1.0)
    if alpha < 1.0:
        b.inputs['Alpha'].default_value = alpha
        m.blend_method = 'BLEND'
        m.use_backface_culling = False
    return m

M = {
    'strata': make_mat('field-strata', PAL['white'], 0.94, attr=True),
    'ground': make_mat('ground-paper', PAL['paper'], 0.96, attr=True),
    'skinTop': make_mat('skin-pale', PAL['white'], 0.9),
    'skinUnder': make_mat('skin-warm-under', (0.55, 0.42, 0.26), 0.95),
    'pinkTop': make_mat('skin-pink', PAL['pink'], 0.9),
    'pinkUnder': make_mat('skin-pink-under', (0.40, 0.22, 0.25), 0.95),
    'water': make_mat('water', (0.18, 0.42, 0.52), 0.03, 0.95),
    'green': make_mat('lattice-green', (0.20, 0.42, 0.30), 0.4, metal=0.45),
    'plate': make_mat('plate-glass', (0.88, 0.92, 0.96), 0.05, 0.16),
    'plateEdge': make_mat('plate-edge', (0.35, 0.40, 0.42), 0.4),
    'ink': make_mat('ink', PAL['ink'], 0.8),
    'contour': make_mat('contour', (0.55, 0.55, 0.50), 0.9),
    'block': make_mat('sample-black', PAL['dark'], 0.5),
    'base': make_mat('sample-base', PAL['paper'], 0.95),
    'metal': make_mat('pole-pale', (0.55, 0.53, 0.47), 0.45, metal=0.3),
    'rock': make_mat('rock-pale', (0.86, 0.85, 0.80), 0.95),
    'plant': make_mat('plant-olive', (0.48, 0.52, 0.30), 0.9),
    'sky': make_mat('sky-gradient', PAL['sky'], 0.95, attr=True),
}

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
    return ob


def color_faces(me, cf):
    ca = me.color_attributes.get('Col') or me.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='CORNER')
    for poly in me.polygons:
        for li in poly.loop_indices:
            vi = me.loops[li].vertex_index
            co = me.vertices[vi].co
            wx, wy, wz = co.x, -co.z, co.y  # back to web coords
            col = cf(wx, wy, wz)
            ca.data[li].color = (col[0], col[1], col[2], 1.0)

# ---------------------------------------------------------------- terrain ---
PIT = {'x0': -40.0, 'x1': -16.0, 'z0': 8.0, 'z1': 30.0, 'depth': 9.0}
BASIN = [(-9 + 9.5 * math.sin(t * math.pi * 1.15 + 0.3), 16 - 62 * t) for t in [i / 40 for i in range(41)]]

def basin_dist(x, z):
    return min(math.hypot(x - bx, z - bz) for bx, bz in BASIN)

def ridge(x, z, cx, cz, rx, rz, amp, sharp):
    d = math.hypot((x - cx) / rx, (z - cz) / rz)
    f = max(0.0, 1.0 - d)
    return amp * (f ** sharp)

def m_f02(x, z):
    h = ridge(x, z, -46, -54, 34, 26, 24.0, 2.0)
    h += ridge(x, z, -24, -46, 15, 11, 12.0, 2.8)
    h += ridge(x, z, -64, -48, 14, 11, 10.0, 2.6)
    h += ridge(x, z, -38, -62, 10, 8, 6.5, 3.2)
    fall = max(0.0, 1.0 - math.hypot((x + 46) / 44, (z + 54) / 34))
    h += (1.6 * math.sin(x * 0.55) * math.sin(z * 0.48) + 0.9 * math.sin(x * 1.1 + z * 0.8)) * fall
    return max(0.0, h)

def m_f03(x, z):
    h = ridge(x, z, 32, -44, 28, 22, 15.0, 1.9)
    h += ridge(x, z, 50, -36, 13, 11, 7.5, 2.4)
    fall = max(0.0, 1.0 - math.hypot((x - 32) / 34, (z + 44) / 26))
    h += (1.3 * math.sin(x * 0.5 + 1.0) * math.sin(z * 0.45)) * fall
    return max(0.0, h)

def ground_h(x, z):
    h = 0.45 * math.sin(x * 0.03 + 0.4) + 0.3 * math.sin(z * 0.035 - 0.2)
    b = max(0.0, 1.0 - basin_dist(x, z) / 13.0)
    h -= 3.4 * (b ** 1.3)
    return h

def field_h(x, z):
    return ground_h(x, z) + m_f02(x, z) + m_f03(x, z)

def strata_cf(palette, thick, origin=0.0, waves=1.0):
    def cf(x, y, z):
        off = waves * (0.9 * math.sin(x * 0.11 + z * 0.07) + 0.45 * math.sin(z * 0.19 + x * 0.05))
        band = int(math.floor((y - origin + off) / thick))
        # white cap above a threshold height
        if y > 19.0:
            return PAL['white']
        return PAL[palette[band % len(palette)]]
    return cf

def grid_surface(name, x0, x1, z0, z1, nx, nz, hfn, cf, material, skip=None):
    verts, faces = [], []
    for j in range(nz + 1):
        z = z0 + (z1 - z0) * j / nz
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx
            verts.append((x, hfn(x, z), z))
    for j in range(nz):
        for i in range(nx):
            a = j * (nx + 1) + i
            b = a + 1
            c = a + nx + 1
            d = c + 1
            if skip and skip((verts[a][0] + verts[d][0]) / 2, (verts[a][2] + verts[d][2]) / 2):
                continue
            faces.append((a, b, d, c))
    ob = mesh_obj(name, verts, faces, material)
    color_faces(ob.data, cf)
    return ob

# ground plain, with a rectangular opening for the sunken cut pit
def in_pit(x, z):
    return PIT['x0'] - 0.5 < x < PIT['x1'] + 0.5 and PIT['z0'] - 0.5 < z < PIT['z1'] + 0.5
grid_surface('F01-ground', -95, 95, -95, 65, 140, 140, ground_h,
             lambda x, y, z: PAL['paper'] if math.sin(x * 0.25 + z * 0.2) > 0.3 else PAL['paper2'],
             M['ground'], skip=in_pit)
# F02 eroded massif with sharp strata
grid_surface('F02-crest', -82, -12, -84, -20, 110, 90, m_f02, strata_cf(STRATA, 1.25, waves=1.0), M['strata'])
# F03 eroded stepped mass with strata
grid_surface('F03-stepped', 8, 62, -64, -16, 96, 72, m_f03, strata_cf(STRATA, 1.15, waves=0.9), M['strata'])

# ---------------------------------------------------------------- cuts ------
def cut_wall(name, path, depth, palette, face_out):
    verts, faces = [], []
    n = 4
    nx, nz = face_out
    for (cx, cz) in path:
        g = ground_h(cx, cz)
        for k in range(n + 1):
            f = k / n
            h = g - 1.4 + f * (depth + 1.4)
            wob = 0.7 * math.sin(h * 0.9 + cx * 0.2)
            verts.append((cx + nx * wob, h, cz + nz * wob))
    for j in range(len(path) - 1):
        for k in range(n):
            a = j * (n + 1) + k
            b = a + n + 1
            faces.append((a, b, b + 1, a + 1))
    ob = mesh_obj(name, verts, faces, M['strata'])
    color_faces(ob.data, strata_cf(palette, 1.05, waves=0.7))
    return ob

# C01 as a sunken excavation: layered walls + floor, seen obliquely from above
def build_pit():
    x0, x1, z0, z1, depth = PIT['x0'], PIT['x1'], PIT['z0'], PIT['z1'], PIT['depth']
    floor_y = ground_h((x0 + x1) / 2, (z0 + z1) / 2) - depth
    # floor
    mesh_obj('C01-floor', [(x0, floor_y, z0), (x1, floor_y, z0), (x1, floor_y, z1), (x0, floor_y, z1)],
             [(0, 2, 1), (0, 3, 2)], M['base'])
    # four walls, each a lofted vertical strip with 12 strata rows
    def wall(name, pa, pb):
        rows = 12
        verts, faces = [], []
        for k in range(rows + 1):
            f = k / rows
            for (x, z) in [pa, pb]:
                y = floor_y + f * (ground_h(x, z) - floor_y)
                verts.append((x, y, z))
        for k in range(rows):
            a = k * 2
            faces.append((a, a + 1, a + 3, a + 2))
        ob = mesh_obj(name, verts, faces, M['strata'])
        color_faces(ob.data, strata_cf(STRATA_CUT, 0.95, waves=0.5))
    wall('C01-wall-n', (x0, z0), (x1, z0))
    wall('C01-wall-s', (x0, z1), (x1, z1))
    wall('C01-wall-w', (x0, z0), (x0, z1))
    wall('C01-wall-e', (x1, z0), (x1, z1))
build_pit()
# C02 right cut face for the +4 -> +3 rail
cut_wall('C02-cut', [(12.5 + 1.1 * math.sin(i * 0.42), 4 - i * 1.15) for i in range(0, 19)],
         8.0, STRATA_CUT, (-0.80, 0.60))

# ---------------------------------------------------------------- sheets ----
def sheet_pos(cx, cz, w, d, root, lift, curl, tilt, drape=0.0):
    def pos(u, v):
        x = cx + (u - 0.5) * w
        z = cz - v * d
        y = root + lift * (v ** 1.5) + curl * math.sin(2.4 * math.pi * u + 0.4) * (v ** 1.1) + tilt * (u - 0.5) * v
        y += 2.4 * (v ** 3.4) * (0.5 + 0.5 * math.sin(u * 6.0 + 0.7))
        y -= drape * (v ** 2.6) * (0.6 + 0.4 * math.sin(u * 3.0))
        y += 0.4 * math.sin(u * 11.0 + v * 8.0) * (v ** 2)
        return (x, y, z)
    return pos

def build_sheet(name, pos, top_m, under_m, poles, thick=0.06):
    u_seg, v_seg = 34, 22
    verts, faces = [], []
    for j in range(v_seg + 1):
        for i in range(u_seg + 1):
            verts.append(pos(i / u_seg, j / v_seg))
    for j in range(v_seg):
        for i in range(u_seg):
            a = j * (u_seg + 1) + i
            b = a + 1
            c = a + u_seg + 1
            d = c + 1
            faces.append((a, b, d, c))
    ob = mesh_obj(name + '-top', verts, faces, top_m)
    sol = ob.modifiers.new('thin', 'SOLIDIFY')
    sol.thickness = thick
    sol.offset = -1.0
    ob.data.materials.append(under_m)
    for (u, v, rad) in poles:
        x, y, z = pos(u, v)
        base = ground_h(x, z)
        h = max(0.35, y - base - 0.05)
        bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=rad, depth=h, location=P(x, base + h / 2, z))
        col = bpy.context.object
        col.name = f'{name}-pole'
        col.data.materials.append(M['metal'])
    return ob

p01 = sheet_pos(-24, 4, 27, 18, 3.2, 4.2, 3.0, 0.5, drape=1.2)
build_sheet('S01-canopy', p01, M['skinTop'], M['skinUnder'],
            poles=[(0.16, 0.6, 0.11), (0.74, 0.52, 0.11), (0.42, 0.3, 0.09), (0.88, 0.78, 0.1)])
p02 = sheet_pos(15, -2, 24, 17, 2.4, 4.0, 2.6, -0.5, drape=3.4)
build_sheet('S02-skin', p02, M['pinkTop'], M['pinkUnder'],
            poles=[(0.14, 0.5, 0.1), (0.55, 0.44, 0.1), (0.86, 0.62, 0.1)])

# ---------------------------------------------------------------- water -----
verts, faces = [], []
for i, (sx, sz) in enumerate(BASIN):
    if i + 1 < len(BASIN):
        dx = BASIN[i + 1][0] - sx
        dz = BASIN[i + 1][1] - sz
    else:
        dx, dz = 1.0, 0.0
    ln = math.hypot(dx, dz) or 1.0
    px, pz = -dz / ln, dx / ln
    half = 6.6 + 1.6 * math.sin(i * 0.6)
    verts.append((sx - px * half, 0.03, sz - pz * half))
    verts.append((sx + px * half, 0.03, sz + pz * half))
for i in range(len(BASIN) - 1):
    a = 2 * i
    faces.append((a, a + 2, a + 1, a + 1, a + 2, a + 3))
mesh_obj('W01-water', verts, faces, M['water'])

# ---------------------------------------------------------------- tower -----
def lattice_tower(name, cx, cz, height, width):
    base = ground_h(cx, cz)
    for corner in [(-1, -1), (1, -1), (1, 1), (-1, 1)]:
        x = cx + corner[0] * width / 2
        z = cz + corner[1] * width / 2
        bpy.ops.mesh.primitive_cylinder_add(vertices=8, radius=0.075, depth=height, location=P(x, base + height / 2, z))
        ob = bpy.context.object
        ob.name = f'{name}-leg'
        ob.data.materials.append(M['green'])
    levels = 7
    corners = [(-1, -1), (1, -1), (1, 1), (-1, 1)]
    for lv in range(1, levels + 1):
        f = lv / levels
        y = base + height * f
        shrink = width * (1 - 0.3 * f)
        for k in range(4):
            a0, a1 = corners[k], corners[(k + 1) % 4]
            p0 = V(cx + a0[0] * shrink / 2, y, cz + a0[1] * shrink / 2)
            p1 = V(cx + a1[0] * shrink / 2, y, cz + a1[1] * shrink / 2)
            mid, d = (p0 + p1) / 2, p1 - p0
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.045, depth=d.length, location=mid)
            ob = bpy.context.object
            ob.name = f'{name}-ring'
            ob.rotation_mode = 'QUATERNION'
            ob.rotation_quaternion = d.to_track_quat('Z', 'Y')
            ob.data.materials.append(M['green'])
        for k in [0, 2]:
            a0, a1 = corners[k], corners[(k + 1) % 4]
            p0 = V(cx + a0[0] * shrink / 2, y, cz + a0[1] * shrink / 2)
            p1 = V(cx + a1[0] * shrink / 2, y + height / levels, cz + a1[1] * shrink / 2)
            mid, d = (p0 + p1) / 2, p1 - p0
            bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.04, depth=d.length, location=mid)
            ob = bpy.context.object
            ob.name = f'{name}-brace'
            ob.rotation_mode = 'QUATERNION'
            ob.rotation_quaternion = d.to_track_quat('Z', 'Y')
            ob.data.materials.append(M['green'])
    bpy.ops.mesh.primitive_cube_add(size=1, location=P(cx, base + height + 0.3, cz))
    top = bpy.context.object
    top.name = f'{name}-instrument'
    top.scale = (0.9, 0.4, 0.6)
    top.data.materials.append(M['metal'])

lattice_tower('A01-tower', 2.0, -14, 12.0, 2.6)

# ---------------------------------------------------------------- plates ----
def bisect_section(src_obj, plane_co, plane_no, name):
    dup = src_obj.copy()
    dup.data = src_obj.data.copy()
    scene.collection.objects.link(dup)
    bm = bmesh.new()
    bm.from_mesh(dup.data)
    geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
    res = bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=plane_co,
                                 plane_no=plane_no, clear_outer=False, clear_inner=False)
    edges = [e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge) and e.is_valid]
    pts = []
    for e in edges:
        pts.extend([e.verts[0].co.copy(), e.verts[1].co.copy()])
    bm.free()
    bpy.data.objects.remove(dup, do_unlink=True)
    if not pts:
        return None
    cu = bpy.data.curves.new(name, 'CURVE')
    cu.dimensions = '3D'
    sp = cu.splines.new('POLY')
    sp.points.add(len(pts) - 1)
    for i, p in enumerate(pts):
        sp.points[i].co = (p.x, p.y, p.z, 1.0)
    cu.bevel_depth = 0.035
    ob = bpy.data.objects.new(name, cu)
    scene.collection.objects.link(ob)
    ob.data.materials.append(M['ink'])
    return ob


def plate(name, cx, cy, cz, w, h, rot_deg, src_obj):
    rot = math.radians(rot_deg)
    wx, wz = math.cos(rot), -math.sin(rot)
    nx, nz = math.sin(rot), math.cos(rot)
    hw, hh = w / 2, h / 2
    verts = [(cx - wx * hw, cy - hh, cz - wz * hw), (cx + wx * hw, cy - hh, cz + wz * hw),
             (cx + wx * hw, cy + hh, cz + wz * hw), (cx - wx * hw, cy + hh, cz - wz * hw)]
    plate_ob = mesh_obj(name, verts, [(0, 1, 2, 3)], M['plate'])
    # frame edge
    for i in range(4):
        a = verts[i]
        b = verts[(i + 1) % 4]
        p0, p1 = V(*a), V(*b)
        mid, d = (p0 + p1) / 2, p1 - p0
        bpy.ops.mesh.primitive_cylinder_add(vertices=6, radius=0.035, depth=d.length, location=mid)
        ob = bpy.context.object
        ob.rotation_mode = 'QUATERNION'
        ob.rotation_quaternion = d.to_track_quat('Z', 'Y')
        ob.data.materials.append(M['plateEdge'])
    co = Vector(P(cx + nx * 0.06, cy, cz + nz * 0.06))
    no_b = Vector((nx, -nz, 0.0))
    bisect_section(src_obj, co, no_b.normalized(), name + '-section')
    for i in range(6):
        ty = cy - hh + (i + 0.5) * h / 6
        p0 = V(cx - wx * hw, ty, cz - wz * hw)
        p1 = V(cx - wx * hw + wx * 0.5, ty, cz - wz * hw + wz * 0.5)
        mid, d = (p0 + p1) / 2, p1 - p0
        bpy.ops.mesh.primitive_cylinder_add(vertices=4, radius=0.012, depth=d.length, location=mid)
        ob = bpy.context.object
        ob.rotation_mode = 'QUATERNION'
        ob.rotation_quaternion = d.to_track_quat('Z', 'Y')
        ob.data.materials.append(M['ink'])

plate('R01-law', -44, 5.4, 26, 10.0, 6.6, 20, bpy.data.objects['C01-wall-n'])
plate('R02-law', 27, 7.0, -34, 8.6, 5.8, -24, bpy.data.objects['F02-crest'])

# ---------------------------------------------------------------- block -----
bpy.ops.mesh.primitive_cube_add(size=1, location=P(0.0, 0.2, 13.0))
base = bpy.context.object
base.name = 'B01-base'
base.scale = (3.8, 0.4, 3.0)
base.data.materials.append(M['base'])
bpy.ops.mesh.primitive_cube_add(size=1, location=P(0.0, 1.0, 13.0))
blk = bpy.context.object
blk.name = 'B01-block'
blk.scale = (2.0, 1.2, 1.6)
blk.data.materials.append(M['block'])
bpy.ops.mesh.primitive_cube_add(size=1, location=P(1.9, 0.42, 13.0))
gp = bpy.context.object
gp.name = 'B01-green-patch'
gp.scale = (0.9, 0.05, 0.7)
gp.data.materials.append(M['plant'])

# ------------------------------------------------------------- rocks/plants -
for i in range(26):
    x = random.uniform(-40, 30)
    z = random.uniform(-30, 20)
    y = ground_h(x, z)
    r = random.uniform(0.12, 0.5)
    bpy.ops.mesh.primitive_ico_sphere_add(subdivisions=1, radius=r, location=P(x, y + r * 0.5, z))
    ob = bpy.context.object
    ob.name = f'rock-{i}'
    ob.scale = (1.0, random.uniform(0.5, 0.8), random.uniform(0.7, 1.1))
    ob.data.materials.append(M['rock'])
for i in range(10):
    x = random.uniform(-34, 24)
    z = random.uniform(-24, 16)
    y = ground_h(x, z)
    bpy.ops.mesh.primitive_cone_add(vertices=6, radius1=0.25, radius2=0.02, depth=random.uniform(0.3, 0.7),
                                    location=P(x, y + 0.2, z))
    ob = bpy.context.object
    ob.name = f'plant-{i}'
    ob.data.materials.append(M['plant'])

# ---------------------------------------------------------------- sky -------
# sky dome: emission gradient (reliable in Cycles, unlike the world Generated coords)
bpy.ops.mesh.primitive_uv_sphere_add(radius=320, location=(0, 0, 0))
dome = bpy.context.object
dome.name = 'SKY-dome'
dome.scale = (1, 1, 0.55)
sky_mat = bpy.data.materials.new('sky-emission')
sky_mat.use_nodes = True
snt = sky_mat.node_tree
for n in list(snt.nodes):
    snt.nodes.remove(n)
out = snt.nodes.new('ShaderNodeOutputMaterial')
emit = snt.nodes.new('ShaderNodeEmission')
emit.inputs['Strength'].default_value = 0.85
tc2 = snt.nodes.new('ShaderNodeTexCoord')
sep2 = snt.nodes.new('ShaderNodeSeparateXYZ')
ramp2 = snt.nodes.new('ShaderNodeValToRGB')
snt.links.new(tc2.outputs['Generated'], sep2.inputs['Vector'])
snt.links.new(sep2.outputs['Z'], ramp2.inputs['Fac'])
ramp2.color_ramp.elements[0].position = 0.40
ramp2.color_ramp.elements[0].color = (1.0, 0.98, 0.94, 1.0)
ramp2.color_ramp.elements[1].position = 0.60
ramp2.color_ramp.elements[1].color = (0.52, 0.70, 0.88, 1.0)
snt.links.new(ramp2.outputs['Color'], emit.inputs['Color'])
snt.links.new(emit.outputs['Emission'], out.inputs['Surface'])
dome.data.materials.append(sky_mat)

# ---------------------------------------------------------------- lights ----
world = bpy.data.worlds.new('world')
world.use_nodes = True
nt = world.node_tree
bg = nt.nodes['Background']
tc = nt.nodes.new('ShaderNodeTexCoord')
sep = nt.nodes.new('ShaderNodeSeparateXYZ')
ramp = nt.nodes.new('ShaderNodeValToRGB')
nt.links.new(tc.outputs['Generated'], sep.inputs['Vector'])
nt.links.new(sep.outputs['Z'], ramp.inputs['Fac'])
cr = ramp.color_ramp
cr.elements[0].position = 0.0
cr.elements[0].color = (0.96, 0.95, 0.91, 1.0)
cr.elements[1].position = 0.42
cr.elements[1].color = (0.66, 0.78, 0.90, 1.0)
nt.links.new(ramp.outputs['Color'], bg.inputs['Color'])
bg.inputs['Strength'].default_value = 0.04
scene.world = world

def sun(name, energy, angle_deg, from_web):
    d = bpy.data.lights.new(name, 'SUN')
    d.energy = energy
    d.angle = math.radians(angle_deg)
    ob = bpy.data.objects.new(name, d)
    scene.collection.objects.link(ob)
    direction = (Vector((0, 0, 0)) - V(*from_web)).normalized()
    ob.rotation_mode = 'QUATERNION'
    ob.rotation_quaternion = direction.to_track_quat('-Z', 'Y')

sun('key', 2.6, 2.5, (-30, 58, 26))
sun('fill', 0.35, 45, (48, 28, -38))

# ---------------------------------------------------------------- cameras ---
def camera(name, web_pos, web_target, lens=35.0):
    cd = bpy.data.cameras.new(name)
    cd.lens = lens
    cam = bpy.data.objects.new(name, cd)
    cam.location = V(*web_pos)
    d = V(*web_target) - cam.location
    cam.rotation_mode = 'QUATERNION'
    cam.rotation_quaternion = d.to_track_quat('-Z', 'Y')
    scene.collection.objects.link(cam)
    return cam

hero = camera('cam-hero', (0.5, 5.4, 46), (-3.5, 2.2, -58), 38)
detail_cut = camera('cam-detail-01', (-14.0, 9.0, 30), (-30.0, -3.0, 16), 44)
detail_skin = camera('cam-detail-02', (-6.0, 8.0, 8), (-22.0, 8.0, -10), 42)

scene.camera = hero
scene.render.engine = 'CYCLES'
scene.cycles.samples = 128
scene.cycles.use_denoising = True
scene.render.resolution_x = 1440
scene.render.resolution_y = 1080
scene.view_settings.view_transform = 'Standard'
scene.view_settings.exposure = -0.35

for label, cam, w, h in [('hero', hero, 1440, 1080),
                         ('detail-01', detail_cut, 1280, 960),
                         ('detail-02', detail_skin, 1280, 960)]:
    scene.camera = cam
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.render.filepath = os.path.join(OUT, f'blender-{label}.png')
    bpy.ops.render.render(write_still=True)

scene.camera = hero
scene.render.resolution_x, scene.render.resolution_y = 1440, 1080
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'field-block-06-03-v2.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'field-block-06-03-v2.glb'),
                          export_format='GLB', export_apply=True, export_yup=True)
print('FIELD_V2C_OK')
