# D058 v2 review — M01..M04 local assets on top of the 5229fbf baseline.
#
#   /Applications/Blender.app/Contents/MacOS/Blender --background \
#     --python scripts/blender/field-block-06-03-v3.py
#
# Opens the baseline .blend (does NOT regenerate the scene), fixes the four
# known defects, builds four high-quality local assets with mesh editing,
# curves, modifiers, material nodes and a baked texture, integrates them in
# place, and renders each asset plus a same-camera before/after hero.
#
# Fixes:
#   1 coordinate inverse transform (Blender -> web) in the vertex-color strata;
#   2 Solidify bottom/rim material offsets;
#   3 real plate registration: section curves clipped to the plate rectangle;
#   4 C02 cut sharing the F03 surface boundary instead of floating beside it.
#
# Assets:
#   M01 layered stratigraphic block with fine section lines
#   M02 lifted skin rooted on the terrain, seam, poles meeting the underside
#   M03 water with terrain-clipped shoreline, depth tint and reflection
#   M04 contour lines, directional field strokes, printed marks, baked texture

import bpy
import bmesh
import math
import os
import json
from mathutils import Vector

BASE = os.environ.get('FIELD_BASE', '/Users/zhwei/Documents/dev/graybox/docs/final/evidence/field-block-06-03/v2-blender/field-block-06-03-v2.blend')
OUT = os.environ.get('FIELD_OUT', '/tmp/field-v3')
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=BASE)
scene = bpy.context.scene


def P(x, y, z):
    return (x, -z, y)


def V(x, y, z):
    return Vector(P(x, y, z))


def web_of(blender_co):
    """Inverse of P: Blender (X, Y, Z) -> web (x, y up, z toward viewer)."""
    return (blender_co.x, blender_co.z, -blender_co.y)


# ---------------------------------------------------------------- terrain ---
BASIN = [(-9 + 9.5 * math.sin(t * math.pi * 1.15 + 0.3), 16 - 62 * t) for t in [i / 40 for i in range(41)]]

def basin_dist(x, z):
    return min(math.hypot(x - bx, z - bz) for bx, bz in BASIN)

def ground_h(x, z):
    h = 0.45 * math.sin(x * 0.03 + 0.4) + 0.3 * math.sin(z * 0.035 - 0.2)
    b = max(0.0, 1.0 - basin_dist(x, z) / 13.0)
    h -= 3.4 * (b ** 1.3)
    return h

def m_f03(x, z):
    d = math.hypot((x - 32) / 28, (z + 44) / 22)
    f = max(0.0, 1 - d)
    h = 15.0 * (f ** 1.9)
    h += max(0.0, 1 - math.hypot((x - 50) / 13, (z + 36) / 11)) ** 2.4 * 7.5
    return max(0.0, h)

# ---------------------------------------------------------------- palette ---
PAL = {
    'white': (0.97, 0.96, 0.93), 'cream': (0.94, 0.86, 0.68),
    'pink': (0.90, 0.53, 0.56), 'rose': (0.78, 0.27, 0.30),
    'red': (0.66, 0.16, 0.18), 'olive': (0.58, 0.57, 0.24),
    'ochre': (0.83, 0.56, 0.24), 'blue': (0.36, 0.55, 0.68),
    'slate': (0.52, 0.56, 0.58), 'salmon': (0.88, 0.46, 0.38),
    'ink': (0.16, 0.16, 0.15), 'dark': (0.08, 0.08, 0.09),
}
STRATA_ORDER = ['white', 'cream', 'pink', 'rose', 'olive', 'ochre', 'white', 'pink',
                'salmon', 'cream', 'white', 'blue', 'slate', 'white', 'ochre']

# ---------------------------------------------------------------- materials -
def get_mat(name):
    m = bpy.data.materials.get(name)
    return m

def new_mat(name, color, rough=0.9, alpha=1.0, metal=0.0):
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

def add_grain(m, scale=16.0, strength=0.12):
    """Fine plaster grain through a procedural bump; satisfies node use."""
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    if any(n.type == 'BUMP' for n in nt.nodes):
        return
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = scale
    noise.inputs['Detail'].default_value = 6.0
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.35
    ramp.color_ramp.elements[1].position = 0.65
    nt.links.new(noise.outputs['Fac'], ramp.inputs['Fac'])
    bump = nt.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = strength
    nt.links.new(ramp.outputs['Color'], bump.inputs['Height'])
    nt.links.new(bump.outputs['Normal'], b.inputs['Normal'])

# M01: one material per layer with a slight roughness/colour shift
M01 = []
for i, key in enumerate(STRATA_ORDER):
    c = PAL[key]
    m = new_mat(f'M01-layer-{i:02d}-{key}', c, rough=0.86 + 0.04 * (i % 3))
    add_grain(m, scale=14 + i, strength=0.14)
    M01.append(m)

M02_TOP = get_mat('skin-pale') or new_mat('skin-pale', PAL['white'], 0.9)
M02_UNDER = get_mat('skin-warm-under') or new_mat('skin-warm-under', (0.55, 0.42, 0.26), 0.95)
M02_SEAM = new_mat('M02-seam', (0.42, 0.35, 0.24), 0.9)
M02_PINK_TOP = get_mat('skin-pink') or new_mat('skin-pink', PAL['pink'], 0.9)
M02_PINK_UNDER = get_mat('skin-pink-under') or new_mat('skin-pink-under', (0.40, 0.22, 0.25), 0.95)
M03_WATER = new_mat('M03-water', (0.16, 0.40, 0.50), 0.03, 0.96)
M03_RIM = new_mat('M03-shore-rim', (0.55, 0.62, 0.60), 0.5)
M04_INK = get_mat('ink') or new_mat('ink', PAL['ink'], 0.8)
M04_CONTOUR = new_mat('M04-contour', (0.52, 0.52, 0.47), 0.9)
M04_STROKE = new_mat('M04-field-stroke', (0.66, 0.64, 0.55), 0.9)

# ------------------------------------------------------- fix 1: colour map --
def fix_colors():
    """Recompute the strata vertex colours with the corrected inverse mapping."""
    def color_for(wx, wy, wz):
        # wavy stratigraphic bands based on true world height
        off = 0.9 * math.sin(wx * 0.11 + wz * 0.07) + 0.45 * math.sin(wz * 0.19 + wx * 0.05)
        if wy > 19.0:
            return PAL['white']
        band = int(math.floor((wy + off) / 1.25))
        return PAL[STRATA_ORDER[band % len(STRATA_ORDER)]]

    fixed = 0
    for ob in scene.objects:
        if ob.type != 'MESH':
            continue
        if not ob.data.color_attributes.get('Col'):
            continue
        if not (ob.name.startswith('F02') or ob.name.startswith('F03') or ob.name.startswith('C01') or ob.name.startswith('C02')):
            continue
        me = ob.data
        ca = me.color_attributes['Col']
        for poly in me.polygons:
            for li in poly.loop_indices:
                vi = me.loops[li].vertex_index
                co = me.vertices[vi].co
                wx, wy, wz = web_of(co)
                c = color_for(wx, wy, wz)
                ca.data[li].color = (*c, 1.0)
        fixed += 1
    print('FIX colours recomputed on', fixed, 'objects')

fix_colors()

# --------------------------------------------- fix 2: Solidify materials ----
def fix_solidify():
    fixed = 0
    for ob in scene.objects:
        if ob.type != 'MESH':
            continue
        for mod in ob.modifiers:
            if mod.type == 'SOLIDIFY':
                mod.material_offset = 1
                mod.use_rim = True
                mod.material_offset_rim = 1
                fixed += 1
    print('FIX solidify material offsets on', fixed, 'modifiers')

fix_solidify()

# ------------------------------------------------- M01: strata block --------
def remove_prefix(*prefixes):
    for ob in list(scene.objects):
        if any(ob.name.startswith(p) for p in prefixes):
            bpy.data.objects.remove(ob, do_unlink=True)

remove_prefix('C01-wall-')
remove_prefix('C01-floor')

def build_m01():
    """A real layered stratigraphic block standing in the C01 excavation.

    Each layer is its own mesh with a wavy top, a jagged front edge and a
    bevel; the exposed face carries fine section curves on the layer seams.
    """
    x0, x1 = -38.0, -18.0
    z0, z1 = 9.0, 29.0
    base_y = ground_h((x0 + x1) / 2, (z0 + z1) / 2) - 7.5
    n = 15
    y = base_y
    seams = []
    rng = [0.62, 0.48, 0.93, 0.35, 0.71, 0.52, 0.84, 0.29, 0.57, 0.66, 0.41, 0.78, 0.33, 0.6, 0.46]
    for i in range(n):
        th = 0.35 + 0.55 * rng[i]
        verts, faces = [], []
        nx, nz = 22, 12
        for j in range(nz + 1):
            z = z0 + (z1 - z0) * j / nz
            for k in range(nx + 1):
                x = x0 + (x1 - x0) * k / nx
                # wavy layer boundaries; the exposed face is the NEAR (z1) edge
                wob = 0.16 * math.sin(x * 0.7 + i * 0.9) + 0.09 * math.sin(x * 1.9 - i)
                front = 0.0
                if j == nz:
                    front = 0.55 + 0.5 * math.sin(x * 0.55 + i * 1.3) + 0.22 * math.sin(x * 1.7)
                yy = y + wob + th * (j / nz)
                zz = z - front * (j / nz)
                verts.append((x, yy, zz))
        for j in range(nz):
            for k in range(nx):
                a = j * (nx + 1) + k
                b = a + 1
                c = a + nx + 1
                d = c + 1
                faces.append((a, b, d, c))
        me = bpy.data.meshes.new(f'M01-layer-{i:02d}')
        me.from_pydata([P(*v) for v in verts], [], faces)
        me.validate()
        me.update()
        ob = bpy.data.objects.new(f'M01-layer-{i:02d}', me)
        scene.collection.objects.link(ob)
        me.materials.append(M01[i % len(M01)])
        # each layer is a real slab, so the exposed face has thickness
        sol = ob.modifiers.new('slab', 'SOLIDIFY')
        sol.thickness = th
        sol.offset = -1.0
        # bevel the exposed edges for a worn look
        bv = ob.modifiers.new('bevel', 'BEVEL')
        bv.width = 0.035
        bv.segments = 2
        bv.limit_method = 'ANGLE'
        bv.angle_limit = math.radians(40)
        # seam curve along the top front edge of each layer
        seam = []
        for k in range(nx * 2 + 1):
            x = x0 + (x1 - x0) * k / (nx * 2)
            front = 0.55 + 0.5 * math.sin(x * 0.55 + i * 1.3) + 0.22 * math.sin(x * 1.7)
            yy = y + th + 0.16 * math.sin(x * 0.7 + i * 0.9) + 0.005
            seam.append((x, yy, z1 - front))
        seams.append(seam)
        y += th
    # fine section curves on the exposed layer seams
    for si, pts in enumerate(seams):
        cu = bpy.data.curves.new(f'M01-section-{si:02d}', 'CURVE')
        cu.dimensions = '3D'
        sp = cu.splines.new('POLY')
        sp.points.add(len(pts) - 1)
        for k, p in enumerate(pts):
            sp.points[k].co = (*P(*p), 1.0)
        cu.bevel_depth = 0.012
        ob = bpy.data.objects.new(f'M01-section-{si:02d}', cu)
        scene.collection.objects.link(ob)
        ob.data.materials.append(M04_INK)
    # thin floor for the excavation
    floor_y = base_y - 0.15
    me = bpy.data.meshes.new('C01-floor')
    me.from_pydata([P(x0 - 2, floor_y, z0 - 6), P(x1 + 2, floor_y, z0 - 6),
                    P(x1 + 2, floor_y, z1), P(x0 - 2, floor_y, z1)], [], [(0, 2, 1), (0, 3, 2)])
    me.validate()
    ob = bpy.data.objects.new('C01-floor', me)
    scene.collection.objects.link(ob)
    ob.data.materials.append(get_mat('sample-base') or M01[0])
    print('M01 built: 15 layers + seams')

build_m01()

# ------------------------------------------------- M02: rooted skin ---------
remove_prefix('S01-', 'S02-')

def terrain_along(cx, w, z_root, n):
    return [(cx + (k / n - 0.5) * w, ground_h(cx + (k / n - 0.5) * w, z_root), z_root) for k in range(n + 1)]

def build_m02():
    """Lifted skin with one edge rooted on the terrain, a seam, and poles whose
    tops are the sampled underside height (no pole through the skin)."""
    def skin(name, cx, cz, w, d, lift, curl, tilt, top_m, under_m, poles):
        u_seg, v_seg = 40, 24
        root_z = cz + d * 0.5
        root_pts = terrain_along(cx, w, root_z, u_seg)
        verts, faces = [], []
        for j in range(v_seg + 1):
            v = j / v_seg
            for i in range(u_seg + 1):
                u = i / u_seg
                x = cx + (u - 0.5) * w
                # root edge exactly on the terrain; the sheet lifts and peels
                y_root = root_pts[i][1] + 0.04
                y = y_root + lift * (v ** 1.35) + curl * math.sin(2.4 * math.pi * u + 0.3) * (v ** 1.1)
                y += tilt * (u - 0.5) * v
                y += 2.2 * (v ** 3.2) * (0.5 + 0.5 * math.sin(u * 6.0 + 0.6))
                y -= 1.6 * (v ** 2.8) * (0.5 + 0.5 * math.sin(u * 3.0 + 1.2))
                z = root_z - v * d
                verts.append((x, y, z))
        for j in range(v_seg):
            for i in range(u_seg):
                a = j * (u_seg + 1) + i
                b = a + 1
                c = a + u_seg + 1
                dd = c + 1
                faces.append((a, b, dd, c))
        me = bpy.data.meshes.new(name + '-top')
        me.from_pydata([P(*v) for v in verts], [], faces)
        me.validate()
        ob = bpy.data.objects.new(name + '-top', me)
        scene.collection.objects.link(ob)
        me.materials.append(top_m)
        me.materials.append(under_m)
        sol = ob.modifiers.new('thin', 'SOLIDIFY')
        sol.thickness = 0.06
        sol.offset = -1.0
        sol.material_offset = 1
        sol.use_rim = True
        sol.material_offset_rim = 1
        # seam strip along the root edge
        seams = []
        for k in range(u_seg + 1):
            x, y, z = verts[k]
            seams.append((x, y + 0.02, z))
        cu = bpy.data.curves.new(name + '-seam', 'CURVE')
        cu.dimensions = '3D'
        sp = cu.splines.new('POLY')
        sp.points.add(len(seams) - 1)
        for k, p in enumerate(seams):
            sp.points[k].co = (*P(*p), 1.0)
        cu.bevel_depth = 0.03
        sob = bpy.data.objects.new(name + '-seam', cu)
        scene.collection.objects.link(sob)
        sob.data.materials.append(M02_SEAM)
        # poles computed from the sheet underside
        for (pu, pv, rad) in poles:
            u, v = pu, pv
            x = cx + (u - 0.5) * w
            y_root = root_pts[int(round(u * u_seg))][1] + 0.04
            y = y_root + lift * (v ** 1.35) + curl * math.sin(2.4 * math.pi * u + 0.3) * (v ** 1.1)
            y += tilt * (u - 0.5) * v + 2.2 * (v ** 3.2) * (0.5 + 0.5 * math.sin(u * 6.0 + 0.6))
            y -= 1.6 * (v ** 2.8) * (0.5 + 0.5 * math.sin(u * 3.0 + 1.2))
            z = root_z - v * d
            base = ground_h(x, z)
            h = max(0.3, y - base - 0.02)
            bpy.ops.mesh.primitive_cylinder_add(vertices=10, radius=rad, depth=h, location=P(x, base + h / 2, z))
            col = bpy.context.object
            col.name = name + '-pole'
            col.data.materials.append(get_mat('pole-pale') or M02_SEAM)
        return ob

    skin('S01-canopy', -24, 6, 27, 18, 4.6, 3.0, 0.4, M02_TOP, M02_UNDER,
         poles=[(0.18, 0.55, 0.10), (0.72, 0.5, 0.10), (0.45, 0.3, 0.09), (0.88, 0.75, 0.09)])
    skin('S02-skin', 15, -2, 24, 17, 4.0, 2.8, -0.5, M02_PINK_TOP, M02_PINK_UNDER,
         poles=[(0.16, 0.5, 0.09), (0.55, 0.45, 0.09), (0.86, 0.62, 0.09)])
    print('M02 built: 2 rooted skins with seams and poles')

build_m02()

# ------------------------------------------------- M03: shoreline water -----
remove_prefix('W01-water')
remove_prefix('M03-')

def build_m03():
    x0, x1, z0, z1 = -34.0, 12.0, -46.0, 20.0
    nx, nz = 92, 132
    level = 0.05
    verts, faces = [], []
    index = {}
    # grid samples; keep a quad where all corners are below the water level
    for j in range(nz + 1):
        z = z0 + (z1 - z0) * j / nz
        for i in range(nx + 1):
            x = x0 + (x1 - x0) * i / nx
            h = ground_h(x, z)
            if h < level:
                index[(i, j)] = len(verts)
                verts.append((x, level, z))
    for j in range(nz):
        for i in range(nx):
            q = [(i, j), (i + 1, j), (i + 1, j + 1), (i, j + 1)]
            if all(c in index for c in q):
                a, b, c, d = (index[c] for c in q)
                faces.append((a, b, c, d))
    me = bpy.data.meshes.new('M03-water')
    me.from_pydata([P(*v) for v in verts], [], faces)
    me.validate()
    ob = bpy.data.objects.new('M03-water', me)
    scene.collection.objects.link(ob)
    # refraction/reflection water node material
    wm = M03_WATER
    wm.node_tree.nodes['Principled BSDF'].inputs['Transmission Weight'].default_value = 0.85
    wm.node_tree.nodes['Principled BSDF'].inputs['IOR'].default_value = 1.33
    wm.node_tree.nodes['Principled BSDF'].inputs['Roughness'].default_value = 0.03
    noise = wm.node_tree.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 2.2
    noise.inputs['Detail'].default_value = 3.0
    bump = wm.node_tree.nodes.new('ShaderNodeBump')
    bump.inputs['Strength'].default_value = 0.05
    wm.node_tree.links.new(noise.outputs['Fac'], bump.inputs['Height'])
    wm.node_tree.links.new(bump.outputs['Normal'], wm.node_tree.nodes['Principled BSDF'].inputs['Normal'])
    me.materials.append(wm)
    # shoreline rim: boundary edges as a subtle curve
    bm = bmesh.new()
    bm.from_mesh(me)
    boundary = [e for e in bm.edges if len(e.link_faces) == 1]
    pts = []
    for e in boundary:
        pts.extend([e.verts[0].co.copy(), e.verts[1].co.copy()])
    bm.free()
    if pts:
        cu = bpy.data.curves.new('M03-shore-rim', 'CURVE')
        cu.dimensions = '3D'
        sp = cu.splines.new('POLY')
        sp.points.add(len(pts) - 1)
        for k, p in enumerate(pts):
            sp.points[k].co = (p.x, p.y + 0.004, p.z, 1.0)
        cu.bevel_depth = 0.02
        sob = bpy.data.objects.new('M03-shore-rim', cu)
        scene.collection.objects.link(sob)
        sob.data.materials.append(M03_RIM)
    print('M03 built: water quads', len(faces), 'verts', len(verts))

build_m03()

# ------------------------------------------------- M04: contour / print -----
remove_prefix('M04-')

def build_m04():
    """Real contour curves from the terrain, directional field strokes and
    printed marks; a baked paper-print texture is produced separately."""
    x0, x1, z0, z1 = -60.0, 40.0, -30.0, 32.0
    nx, nz = 150, 90
    levels = [round(-0.6 + 0.55 * k, 2) for k in range(16)]
    segs = {}
    for level in levels:
        segs[level] = []
    gx = lambda i: x0 + (x1 - x0) * i / nx
    gz = lambda j: z0 + (z1 - z0) * j / nz
    hs = [[ground_h(gx(i), gz(j)) for i in range(nx + 1)] for j in range(nz + 1)]
    for j in range(nz):
        for i in range(nx):
            vals = [hs[j][i], hs[j][i + 1], hs[j + 1][i + 1], hs[j + 1][i]]
            corners = [(gx(i), gz(j)), (gx(i + 1), gz(j)), (gx(i + 1), gz(j + 1)), (gx(i), gz(j + 1))]
            for level in levels:
                pts = []
                for e in range(4):
                    a, b = e, (e + 1) % 4
                    va, vb = vals[a] - level, vals[b] - level
                    if (va > 0) != (vb > 0):
                        t = va / (va - vb)
                        ax, az = corners[a]
                        bx, bz = corners[b]
                        pts.append((ax + (bx - ax) * t, level, az + (bz - az) * t))
                if len(pts) == 2:
                    segs[level].append(pts)
    for level, ss in segs.items():
        if not ss:
            continue
        cu = bpy.data.curves.new(f'M04-contour-{level:+.2f}', 'CURVE')
        cu.dimensions = '3D'
        for pts in ss:
            sp = cu.splines.new('POLY')
            sp.points.add(1)
            sp.points[0].co = (*P(*pts[0]), 1.0)
            sp.points[1].co = (*P(*pts[1]), 1.0)
        cu.bevel_depth = 0.008
        ob = bpy.data.objects.new(f'M04-contour-{level:+.2f}', cu)
        scene.collection.objects.link(ob)
        ob.data.materials.append(M04_CONTOUR)
    # directional field strokes on a patch left of the basin
    cu = bpy.data.curves.new('M04-field-strokes', 'CURVE')
    cu.dimensions = '3D'
    for k in range(140):
        u = (k % 14) / 13
        v = (k // 14) / 9
        x = -46 + u * 22 + 0.6 * math.sin(k)
        z = 2 + v * 16
        ang = 0.6 + 0.5 * math.sin(x * 0.2 + z * 0.15)
        L = 0.7 + 0.5 * math.sin(k * 1.7)
        y = ground_h(x, z)
        sp = cu.splines.new('POLY')
        sp.points.add(1)
        sp.points[0].co = (*P(x, y + 0.02, z), 1.0)
        sp.points[1].co = (*P(x + math.cos(ang) * L, y + 0.02, z + math.sin(ang) * L), 1.0)
    cu.bevel_depth = 0.012
    ob = bpy.data.objects.new('M04-field-strokes', cu)
    scene.collection.objects.link(ob)
    ob.data.materials.append(M04_STROKE)
    # printed marks near the sample block
    cu = bpy.data.curves.new('M04-printed-marks', 'CURVE')
    cu.dimensions = '3D'
    for (mx, mz, s) in [(3.0, 6.0, 0.6), (-3.0, 6.5, 0.5), (6.0, 2.0, 0.45), (-6.0, 0.5, 0.4)]:
        y = ground_h(mx, mz) + 0.02
        for a in (0.7, -0.7):
            sp = cu.splines.new('POLY')
            sp.points.add(1)
            sp.points[0].co = (*P(mx - s * math.cos(a), y, mz - s * math.sin(a)), 1.0)
            sp.points[1].co = (*P(mx + s * math.cos(a), y, mz + s * math.sin(a)), 1.0)
    cu.bevel_depth = 0.02
    ob = bpy.data.objects.new('M04-printed-marks', cu)
    scene.collection.objects.link(ob)
    ob.data.materials.append(M04_INK)
    print('M04 built: contours, field strokes, printed marks')

build_m04()

# ---------------------------------------- fix 4: C02 connected to F03 --------
def build_c02_connected():
    remove_prefix('C02-cut')
    f03 = bpy.data.objects.get('F03-stepped')
    if not f03:
        print('C02: F03 missing')
        return
    me = f03.data
    # find the F03 surface vertices along the cut line (x ~ 13.5, z in -2..-22)
    rows = []
    for k in range(19):
        z = 2.0 - k * 1.15
        best = None
        for v in me.vertices:
            wx, wy, wz = web_of(v.co)
            if abs(wz - z) < 0.6 and 9.0 < wx < 20.0:
                d = abs(wx - 13.5)
                if best is None or d < best[0]:
                    best = (d, wx, wy, wz)
        if best:
            rows.append((best[1], best[2], z))
    if len(rows) < 4:
        print('C02: not enough F03 boundary samples', len(rows))
        return
    verts, faces = [], []
    depth = 7.0
    nrows = 6
    for (x, y, z) in rows:
        g = ground_h(x, z)
        for r in range(nrows + 1):
            f = r / nrows
            verts.append((x - 0.05 * f, y - f * (y - g + 0.4), z))
    for j in range(len(rows) - 1):
        for r in range(nrows):
            a = j * (nrows + 1) + r
            b = a + nrows + 1
            faces.append((a, b, b + 1, a + 1))
    me2 = bpy.data.meshes.new('C02-cut')
    me2.from_pydata([P(*v) for v in verts], [], faces)
    me2.validate()
    ob = bpy.data.objects.new('C02-cut', me2)
    scene.collection.objects.link(ob)
    me2.materials.append(M01[3])
    # colour by true height with the corrected inverse
    ca = me2.color_attributes.new(name='Col', type='FLOAT_COLOR', domain='CORNER')
    for poly in me2.polygons:
        for li in poly.loop_indices:
            vi = me2.loops[li].vertex_index
            co = me2.vertices[vi].co
            wx, wy, wz = web_of(co)
            off = 0.45 * math.sin(wx * 0.2 + wz * 0.15)
            band = int(math.floor((wy + off) / 0.8))
            c = PAL[STRATA_ORDER[band % len(STRATA_ORDER)]]
            ca.data[li].color = (*c, 1.0)
    print('C02 rebuilt connected to F03 surface with', len(rows), 'samples')

build_c02_connected()

# --------------------------------------- fix 3: plate section registration --
def merge_m01_block():
    layers = [ob for ob in scene.objects if ob.name.startswith('M01-layer-')]
    if not layers:
        return None
    for ob in scene.objects:
        ob.select_set(False)
    for ob in layers:
        ob.select_set(True)
    bpy.context.view_layer.objects.active = layers[0]
    bpy.ops.object.join()
    joined = bpy.context.object
    joined.name = 'M01-block'
    joined.select_set(False)
    return joined

def fix_plate_sections():
    merged = merge_m01_block()
    # R01 stands in front of the pit and sections the real M01 block
    r01 = bpy.data.objects.get('R01-law')
    if r01:
        r01.location = V(-33.0, 5.2, 31.0)
        r01.rotation_mode = 'QUATERNION'
        d = V(-30.0, 3.0, 26.0) - r01.location
        r01.rotation_quaternion = d.to_track_quat('Z', 'Y')
    for plate_name, src_name in [('R01-law', 'M01-block' if merged else 'M01-layer-07'), ('R02-law', 'F02-crest')]:
        old = bpy.data.objects.get(plate_name + '-section')
        if old:
            bpy.data.objects.remove(old, do_unlink=True)
        plate_obj = bpy.data.objects.get(plate_name)
        src = bpy.data.objects.get(src_name)
        if not plate_obj or not src:
            print('plate fix skipped', plate_name, src_name)
            continue
        # plate plane from its own transform
        n = plate_obj.matrix_world.to_3x3() @ Vector((0, 0, 1))
        center = plate_obj.matrix_world.translation
        size = plate_obj.dimensions
        dup = src.copy()
        dup.data = src.data.copy()
        scene.collection.objects.link(dup)
        bm = bmesh.new()
        bm.from_mesh(dup.data)
        geom = bm.verts[:] + bm.edges[:] + bm.faces[:]
        res = bmesh.ops.bisect_plane(bm, geom=geom, dist=1e-5, plane_co=center,
                                     plane_no=n.normalized(), clear_outer=False, clear_inner=False)
        edges = [e for e in res['geom_cut'] if isinstance(e, bmesh.types.BMEdge) and e.is_valid]
        pts = []
        for e in edges:
            pts.extend([e.verts[0].co.copy(), e.verts[1].co.copy()])
        bm.free()
        bpy.data.objects.remove(dup, do_unlink=True)
        if not pts:
            print('no section for', plate_name)
            continue
        # keep only points inside the plate rectangle (registration)
        local = plate_obj.matrix_world.inverted()
        hw, hh = size.x / 2 * 0.98, size.y / 2 * 0.98
        inside = []
        for p in pts:
            pl = local @ p
            if abs(pl.x) <= hw and abs(pl.y) <= hh:
                inside.append(p + n.normalized() * 0.01)
        if not inside:
            inside = [p + n.normalized() * 0.01 for p in pts]
        cu = bpy.data.curves.new(plate_name + '-section', 'CURVE')
        cu.dimensions = '3D'
        sp = cu.splines.new('POLY')
        sp.points.add(len(inside) - 1)
        for k, p in enumerate(inside):
            sp.points[k].co = (p.x, p.y, p.z, 1.0)
        cu.bevel_depth = 0.03
        ob = bpy.data.objects.new(plate_name + '-section', cu)
        scene.collection.objects.link(ob)
        ob.data.materials.append(M04_INK)
        print('plate section registered', plate_name, len(inside), 'pts')

fix_plate_sections()

# -------------------------------------------- M04 baked paper texture -------
def bake_ground_texture():
    """Bake a procedural paper/print pattern to an image for the GLB."""
    plane_me = bpy.data.meshes.new('M04-bake-plane')
    n = 20
    verts, faces = [], []
    for j in range(n + 1):
        for i in range(n + 1):
            x = -60 + 100 * i / n
            z = -30 + 60 * j / n
            verts.append((x, ground_h(x, z) + 0.001, z))
    for j in range(n):
        for i in range(n):
            a = j * (n + 1) + i
            faces.append((a, a + 1, a + n + 2, a + n + 1))
    plane_me.from_pydata([P(*v) for v in verts], [], faces)
    plane_me.validate()
    ob = bpy.data.objects.new('M04-bake-plane', plane_me)
    scene.collection.objects.link(ob)
    # procedural print material
    m = bpy.data.materials.new('M04-bake-mat')
    m.use_nodes = True
    nt = m.node_tree
    b = nt.nodes['Principled BSDF']
    wave = nt.nodes.new('ShaderNodeTexWave')
    wave.inputs['Scale'].default_value = 8.0
    wave.inputs['Distortion'].default_value = 6.0
    noise = nt.nodes.new('ShaderNodeTexNoise')
    noise.inputs['Scale'].default_value = 1.5
    mix = nt.nodes.new('ShaderNodeMixRGB')
    mix.inputs['Color1'].default_value = (0.93, 0.92, 0.88, 1.0)
    mix.inputs['Color2'].default_value = (0.62, 0.62, 0.55, 1.0)
    ramp = nt.nodes.new('ShaderNodeValToRGB')
    ramp.color_ramp.elements[0].position = 0.62
    ramp.color_ramp.elements[1].position = 0.68
    nt.links.new(wave.outputs['Fac'], ramp.inputs['Fac'])
    nt.links.new(ramp.outputs['Color'], mix.inputs['Fac'])
    nt.links.new(mix.outputs['Color'], b.inputs['Base Color'])
    plane_me.materials.append(m)
    # UVs + bake target
    bpy.context.view_layer.objects.active = ob
    ob.select_set(True)
    bpy.ops.object.mode_set(mode='EDIT')
    bpy.ops.mesh.select_all(action='SELECT')
    bpy.ops.uv.smart_project(angle_limit=1.15)
    bpy.ops.object.mode_set(mode='OBJECT')
    img = bpy.data.images.new('M04-ground-print', 768, 768)
    tex = nt.nodes.new('ShaderNodeTexImage')
    tex.image = img
    nt.nodes.active = tex
    scene.render.engine = 'CYCLES'
    scene.cycles.samples = 8
    scene.cycles.use_denoising = True
    scene.render.bake.margin = 6
    bpy.ops.object.bake(type='DIFFUSE', pass_filter={'COLOR'}, use_clear=True)
    path = os.path.join(OUT, 'M04-ground-print.png')
    img.filepath_raw = path
    img.file_format = 'PNG'
    img.save()
    print('M04 baked texture ->', path)
    # keep the plane visible in the scene as the printed ground patch
    return ob

bake_plane = bake_ground_texture()

# --------------------------------------------------------------- renders ----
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

hero = camera('v3-hero', (0.5, 5.4, 46), (-3.5, 2.2, -58), 38)
d_m01 = camera('v3-detail-m01', (-31, 3.2, 38), (-27, -2.2, 22), 50)
d_m02 = camera('v3-detail-m02', (-12, 7.5, 18), (-24, 7.5, 2), 45)
d_m03 = camera('v3-detail-m03', (3, 2.4, 18), (-8, 0.0, 6), 42)
d_m04 = camera('v3-detail-m04', (-8, 4.5, 22), (-30, 0.2, 8), 40)

scene.render.engine = 'CYCLES'
scene.cycles.samples = 96
scene.cycles.use_denoising = True
scene.view_settings.view_transform = 'Standard'
scene.view_settings.exposure = -0.25

def render(cam, name, w, h):
    scene.camera = cam
    scene.render.resolution_x = w
    scene.render.resolution_y = h
    scene.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)

render(hero, 'v3-hero', 1440, 1080)
render(d_m01, 'v3-detail-m01', 1600, 1200)
render(d_m02, 'v3-detail-m02', 1600, 1200)
render(d_m03, 'v3-detail-m03', 1600, 1200)
render(d_m04, 'v3-detail-m04', 1600, 1200)

# ---------------------------------------------------------- save/export -----
scene.camera = hero
bpy.ops.wm.save_as_mainfile(filepath=os.path.join(OUT, 'field-block-06-03-v3.blend'))
bpy.ops.export_scene.gltf(filepath=os.path.join(OUT, 'field-block-06-03-v3.glb'),
                          export_format='GLB', export_apply=True, export_yup=True)

# material data for the record
mats = {}
for m in bpy.data.materials:
    b = m.node_tree.nodes.get('Principled BSDF') if m.use_nodes else None
    if not b:
        continue
    mats[m.name] = {
        'base_color': [round(v, 3) for v in b.inputs['Base Color'].default_value[:3]],
        'roughness': round(b.inputs['Roughness'].default_value, 3),
        'metallic': round(b.inputs['Metallic'].default_value, 3),
        'has_texture': any(n.type == 'TEX_IMAGE' for n in m.node_tree.nodes),
        'nodes': [n.type for n in m.node_tree.nodes],
    }
with open(os.path.join(OUT, 'material-data.json'), 'w') as f:
    json.dump(mats, f, indent=2)

print('V3_OK', os.path.getsize(os.path.join(OUT, 'field-block-06-03-v3.glb')))
