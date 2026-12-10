# D061 / Task A — geometry defect evidence on the bf98b2e baseline.
#
#   /Applications/Blender.app/Contents/MacOS/Blender --background \
#     --python scripts/blender/d061-defect-evidence.py
#
# Measures each defect quantitatively and renders plan-view evidence with the
# shoreline rim, contours and underwater graphics toggled separately, so the
# source of the wrong connections can be located.

import bpy
import bmesh
import json
import math
import os
from mathutils import Vector

BASE = '/Users/zhwei/Documents/dev/graybox/docs/final/evidence/field-block-06-03/v3-assets/field-block-06-03-v3.blend'
OUT = '/tmp/d061-defects'
os.makedirs(OUT, exist_ok=True)
bpy.ops.wm.open_mainfile(filepath=BASE)
scene = bpy.context.scene

report = {}

# ---------------------------------------------------------------- helpers ---
def web_of(co):
    return (co.x, co.z, -co.y)

def obj(name):
    return bpy.data.objects.get(name)

def curve_points(ob):
    pts = []
    for sp in ob.data.splines:
        for p in sp.points:
            pts.append(Vector((p.co.x, p.co.y, p.co.z)))
    return pts

# ------------------------------------------- 1. shoreline rim topology -----
rim = obj('M03-shore-rim')
if rim and rim.type == 'CURVE':
    pts = curve_points(rim)
    jumps = []
    for a, b in zip(pts, pts[1:]):
        jumps.append((b - a).length)
    report['shoreline_rim'] = {
        'splines': len(rim.data.splines),
        'points': len(pts),
        'max_consecutive_jump': round(max(jumps), 3) if jumps else 0,
        'mean_consecutive_jump': round(sum(jumps) / len(jumps), 3) if jumps else 0,
        'jumps_over_1m': sum(1 for j in jumps if j > 1.0),
        'note': 'one spline assembled from unordered boundary edges; consecutive points are not edge-ordered',
    }

# ---------------------------------------------- 2. M01 join consistency -----
m01b = obj('M01-block')
if m01b and m01b.type == 'MESH':
    me = m01b.data
    # signed volume of the joined mesh (should be > 0 with real thickness)
    bm = bmesh.new()
    bm.from_mesh(me)
    vol = bm.calc_volume(signed=True)
    bm.free()
    zs = [v.co.z for v in me.vertices]
    report['m01_join'] = {
        'verts': len(me.vertices),
        'modifiers': [m.type for m in m01b.modifiers],
        'signed_volume': round(vol, 3),
        'z_extent_blender': round(max(zs) - min(zs), 3),
        'note': 'Join merges base meshes and keeps only the active object modifiers, so layers lose Solidify/Bevel after the join',
    }

# -------------------------------------- 3. plate section clipping check -----
for plate_name in ['R01-law', 'R02-law']:
    pl = obj(plate_name)
    sec = obj(plate_name + '-section')
    if not pl or not sec or sec.type != 'CURVE':
        continue
    mw_inv = pl.matrix_world.inverted()
    hw = pl.dimensions.x / 2
    hh = pl.dimensions.y / 2
    pts = curve_points(sec)
    outside = 0
    for p in pts:
        lp = mw_inv @ p
        if abs(lp.x) > hw or abs(lp.y) > hh:
            outside += 1
    report.setdefault('plate_sections', {})[plate_name] = {
        'points': len(pts), 'outside_rect': outside,
        'hw': round(hw, 3), 'hh': round(hh, 3),
        'note': 'unclipped fallback used when no point stayed inside the plate rectangle',
    }

# --------------------------------------- 4. C02 to F03 boundary distance ----
c02 = obj('C02-cut')
f03 = obj('F03-stepped')
if c02 and f03 and c02.type == 'MESH' and f03.type == 'MESH':
    # top row of C02 (first 19 vertices) vs the nearest F03 surface point
    top = [c02.matrix_world @ v.co for v in c02.data.vertices[:19]]
    mw = f03.matrix_world
    fverts = [mw @ v.co for v in f03.data.vertices]
    worst = 0.0
    for p in top:
        best = min((p - q).length for q in fverts)
        worst = max(worst, best)
    report['c02_f03'] = {
        'top_edge_max_distance_to_f03_surface': round(worst, 3),
        'note': 'C02 sampled F03 with a 0.6 tolerance and applied a lateral offset, so the edge is not exactly shared',
    }

# ------------------------------------- 5. baked texture material wiring -----
bake_mat_names = [m.name for m in bpy.data.materials if 'bake' in m.name.lower()]
bake_info = {}
for name in bake_mat_names:
    m = bpy.data.materials[name]
    b = m.node_tree.nodes.get('Principled BSDF')
    linked = b.inputs['Base Color'].is_linked if b else False
    images = [n.image.name for n in m.node_tree.nodes if n.type == 'TEX_IMAGE' and n.image]
    bake_info[name] = {'base_color_linked': linked, 'images': images}
report['baked_texture'] = bake_info

# ------------------------------------------------------ plan-view renders ---
def camera_ortho(name, center_web, size):
    cd = bpy.data.cameras.new(name)
    cd.type = 'ORTHO'
    cd.ortho_scale = size
    cam = bpy.data.objects.new(name, cd)
    scene.collection.objects.link(cam)
    cam.location = (center_web[0], -center_web[2], 80)
    cam.rotation_euler = (0, 0, 0)  # looking -Z (down)
    return cam

plan = camera_ortho('plan', (-12, 0, -10), 90)
scene.camera = plan
scene.render.engine = 'CYCLES'
scene.cycles.samples = 16
scene.cycles.use_denoising = True
scene.view_settings.view_transform = 'Standard'
scene.render.resolution_x = 900
scene.render.resolution_y = 700

def hide_all(keep):
    for ob in scene.objects:
        if ob.type in ('MESH', 'CURVE'):
            ob.hide_render = ob.name not in keep

def render_plan(name, keep):
    hide_all(keep)
    scene.render.filepath = os.path.join(OUT, name + '.png')
    bpy.ops.render.render(write_still=True)
    for ob in scene.objects:
        ob.hide_render = False

render_plan('plan-rim-only', {'M03-shore-rim'})
render_plan('plan-contours-only', {ob.name for ob in scene.objects if ob.name.startswith('M04-contour')})
render_plan('plan-underwater', {'M03-water', 'M03-shore-rim'} | {ob.name for ob in scene.objects if ob.name.startswith('M04-contour')})

with open(os.path.join(OUT, 'defect-report.json'), 'w') as f:
    json.dump(report, f, indent=2, ensure_ascii=False)
print('DEFECT_REPORT', json.dumps(report, ensure_ascii=False)[:800])
print('D061_DEFECTS_OK')
