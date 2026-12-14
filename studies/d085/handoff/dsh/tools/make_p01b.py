#!/usr/bin/env python3
"""P01b cutout builder (8 works, total 12). Local plates only."""
import json, os
import numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageFont
from skimage import measure
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
LIB = os.path.join(ROOT, 'library')
EVID = os.path.join(ROOT, 'handoff', 'dsh', 'evidence', 'P01b')
os.makedirs(EVID, exist_ok=True)


def crop_frac(im, box):
    w, h = im.size
    x0, y0, x1, y1 = box
    return im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))


def key_alpha(rgb, radius, low, high, gamma):
    gray = rgb[..., 0] * .299 + rgb[..., 1] * .587 + rgb[..., 2] * .114
    g8 = Image.fromarray((np.clip(gray, 0, 1) * 255).astype(np.uint8), 'L')
    bg = np.asarray(g8.filter(ImageFilter.GaussianBlur(max(3, int(radius)))), dtype=np.float32) / 255
    return np.clip((bg - gray - low) / (high - low), 0, 1) ** gamma


def paper_clean(a, rgb, work):
    lum = rgb @ np.array([.299, .587, .114], dtype=np.float32)
    sat = rgb.max(2) - rgb.min(2)
    border = np.concatenate([rgb[:6].reshape(-1, 3), rgb[-6:].reshape(-1, 3), rgb[:, :6].reshape(-1, 3), rgb[:, -6:].reshape(-1, 3)])
    paper = np.median(border, axis=0)
    dist = np.max(np.abs(rgb - paper), axis=2)
    bg = ((lum > work.get('paper_lum', .8)) & (sat < work.get('paper_sat', .13))) | (dist < work.get('paper_dist', .06))
    lbl, n = ndimage.label(bg)
    edge = set(lbl[0]) | set(lbl[-1]) | set(lbl[:, 0]) | set(lbl[:, -1]); edge.discard(0)
    if edge:
        a[np.isin(lbl, list(edge))] = 0
    return a


def ellipse(shape, cx, cy, rx, ry, feather):
    h, w = shape
    yy, xx = np.mgrid[0:h, 0:w]
    d = np.sqrt(((xx / (w - 1) - cx) / rx) ** 2 + ((yy / (h - 1) - cy) / ry) ** 2)
    a = np.clip((1 - d) / feather, 0, 1)
    return a * a * (3 - 2 * a)


def poly(shape, pts, feather):
    h, w = shape
    im = Image.new('L', (w, h), 0)
    ImageDraw.Draw(im).polygon([(x * w, y * h) for x, y in pts], fill=255)
    im = im.filter(ImageFilter.GaussianBlur(feather * min(w, h)))
    return np.asarray(im, dtype=np.float32) / 255


def edge_fade(a, f=0.02):
    h, w = a.shape
    yy, xx = np.mgrid[0:h, 0:w]
    bd = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)).astype(np.float32)
    fe = max(6, min(w, h) * f)
    e = np.clip(bd / fe, 0, 1); e = e * e * (3 - 2 * e)
    return a * (0.65 + 0.35 * e)


def trim(rgb, a, pad=10):
    ys, xs = np.where(a > .02)
    x0, x1 = max(0, xs.min() - pad), min(a.shape[1], xs.max() + pad + 1)
    y0, y1 = max(0, ys.min() - pad), min(a.shape[0], ys.max() + pad + 1)
    return rgb[y0:y1, x0:x1], a[y0:y1, x0:x1]


def outline(a, tol=1.8, maxp=140):
    cs = measure.find_contours(a, .5)
    if not cs:
        return [[.05, .05], [.95, .05], [.95, .95], [.05, .95]]
    c = measure.approximate_polygon(max(cs, key=len), tolerance=tol)
    h, w = a.shape
    pts = [[round(float(np.clip(col / (w - 1), 0, 1)), 4), round(float(np.clip(row / (h - 1), 0, 1)), 4)] for row, col in c]
    if len(pts) > maxp:
        st = len(pts) / maxp; pts = [pts[int(i * st)] for i in range(maxp)]
    return pts


def build(work):
    folder = os.path.join(LIB, work['workId'])
    src = Image.open(os.path.join(folder, 'plate.jpg')).convert('RGB')
    im = crop_frac(src, work['crop'])
    rgb = np.asarray(im, dtype=np.float32) / 255
    h, w = rgb.shape[:2]
    kind = work['alpha']
    if kind == 'paper':
        a = key_alpha(rgb, work.get('blur', 55), work.get('low', .04), work.get('high', .26), work.get('gamma', .9))
        a = paper_clean(a, rgb, work)
    elif kind == 'ellipse':
        a = ellipse((h, w), *work['ellipse'])
    elif kind == 'poly':
        a = poly((h, w), work['points'], work.get('feather', .012))
    elif kind == 'cloud':
        lum = rgb @ np.array([.299, .587, .114], dtype=np.float32)
        sat = rgb.max(2) - rgb.min(2)
        a = np.clip((0.16 - sat) / 0.10, 0, 1) * np.clip((lum - .25) / .2, 0, 1)
        a = ndimage.binary_dilation(a > .35, iterations=max(4, int(max(h, w) * .01))).astype(np.float32)
        a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(4)), dtype=np.float32) / 255
    elif kind == 'masonry':
        hsv = np.asarray(im.convert('HSV'), dtype=np.float32)
        hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
        brown = ((hue < 42) | (hue > 330)) & (sat > .18) & (val > .12)
        green = (hue > 55) & (hue < 170) & (sat > .12)
        dark = (val < .28) & ~green
        a = (brown | dark).astype(np.float32)
        a = ndimage.binary_closing(a > .5, iterations=3)
        a = ndimage.binary_dilation(a, iterations=2).astype(np.float32)
        lbl, n = ndimage.label(a > .5)
        if n:
            sizes = ndimage.sum(a, lbl, range(1, n + 1)); keep = [i + 1 for i, s in enumerate(sizes) if s > w * h * 0.00025]
            a = np.isin(lbl, keep).astype(np.float32)
        a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), dtype=np.float32) / 255
    elif kind == 'luminance':
        gray = rgb @ np.array([.299, .587, .114], dtype=np.float32)
        a = np.clip((.58 - gray) / .25, 0, 1) ** 1.0
        a = np.clip((a - .10) / .90, 0, 1)
    elif kind == 'ornament':
        hsv = np.asarray(im.convert('HSV'), dtype=np.float32)
        hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
        orange = ((hue < 70) | (hue > 330)) & (sat > .28) & (val > .25)
        paper = (sat < .12) & (val > .62)
        a = (~(orange | paper)).astype(np.float32)
        a = ndimage.binary_closing(a > .5, iterations=2)
        a = ndimage.binary_dilation(a, iterations=1).astype(np.float32)
        a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(1.2)), dtype=np.float32) / 255
    elif kind == 'strong':
        lum = rgb @ np.array([.299, .587, .114], dtype=np.float32)
        sat = rgb.max(2) - rgb.min(2)
        strong = (sat > .16) | (lum < .48)
        near = ndimage.binary_dilation(strong, iterations=max(4, int(max(h, w) * .012)))
        a = near.astype(np.float32)
        a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(2)), dtype=np.float32) / 255
    else:
        raise ValueError(kind)
    for (mx0, my0, mx1, my1) in work.get('masks', []):
        a[int(my0 * h):int(my1 * h), int(mx0 * w):int(mx1 * w)] = 0
    a = edge_fade(a, work.get('fade', .015))
    if work.get('tint'):
        t = np.array(work['tint'], dtype=np.float32)
        gray = rgb @ np.array([.299, .587, .114], dtype=np.float32)
        if work.get('preserve_color', True):
            rgb = np.clip(rgb * .6 + (t[None, None, :] * gray[..., None]) * .6, 0, 1)
        else:
            rgb = np.clip(t[None, None, :] * (.35 + .75 * gray[..., None]), 0, 1)
    rgb, a = trim(rgb, a)
    target = work.get('target', 1200)
    scale = target / max(a.shape)
    if abs(scale - 1) > .01:
        nw, nh = max(2, int(a.shape[1] * scale)), max(2, int(a.shape[0] * scale))
        rgb = np.asarray(Image.fromarray((rgb * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS), dtype=np.float32) / 255
        a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS), dtype=np.float32) / 255
    Image.fromarray(np.dstack([np.clip(rgb * 255, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8), 'RGBA').save(os.path.join(folder, work['out']), optimize=True)
    return Image.open(os.path.join(folder, work['out'])), outline(a)


WORKS = [
 dict(workId='helena-water', out='water.png', crop=[.02,.12,.98,.92], alpha='ellipse', ellipse=[.5,.55,.62,.48,.16], fade=.0, target=1400,
      title='Water Lilies', artist='Helena de Kay', date='ca. 1870–77', source='https://www.metmuseum.org/art/collection/search/899646', license='CC0', rights='https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
      credit='Helena de Kay, Water Lilies, ca. 1870–77, The Metropolitan Museum of Art; image CC0; water/lily detail cropped with an organic transparent edge.',
      part=dict(id='helena-water-surface', kind='water', color='#4f6d5e', anchor=[.5,.9], motion='水面缓慢漂移，睡莲随波轻摆')),
 dict(workId='hiroshige-sea', out='sea.png', crop=[.16,.58,.64,.95], alpha='ellipse', ellipse=[.5,.55,.62,.46,.18], fade=.0, target=1400,
      title='The Sea at Miura in Sagami Province', artist='Utagawa Hiroshige', date='1858', source='https://www.metmuseum.org/art/collection/search/55096', license='CC0', rights='https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
      credit='Utagawa Hiroshige, The Sea at Miura in Sagami Province, 1858, The Metropolitan Museum of Art; image CC0; lower-left sea and boat detail cropped with a transparent edge.',
      part=dict(id='hiroshige-sea-band', kind='water', color='#6f9aa0', anchor=[.5,.9], motion='水面横向流动，船只随波起伏')),
 dict(workId='constable-cloud', out='cloud.png', crop=[.08,.10,.92,.90], alpha='ellipse', ellipse=[.5,.52,.60,.50,.16], fade=.0, target=1300,
      title='Cloud study', artist='John Constable', date='1830–35', source='https://www.metmuseum.org/art/collection/search/727706', license='CC0', rights='https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
      credit='John Constable, Cloud study, 1830–35, The Metropolitan Museum of Art; image CC0; paper border and open sky removed, cloud mass retained.',
      part=dict(id='constable-cloud-mass', kind='cloud', color='#c6c0b4', anchor=[.5,.55], motion='云团沿风向缓慢舒展')),
 dict(workId='hiroshige-fuji', out='fuji.png', crop=[.32,.12,.78,.55], alpha='poly', points=[[.44,.03],[.55,.14],[.70,.32],[.97,.56],[.70,.58],[.50,.53],[.25,.58],[.02,.56],[.12,.34],[.30,.14]], feather=.008, fade=.0, target=1200,
      title='Hara: Mount Fuji in the Morning', artist='Utagawa Hiroshige', date='ca. 1833–34', source='https://www.metmuseum.org/art/collection/search/36935', license='CC0', rights='https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
      credit='Utagawa Hiroshige, Hara: Mount Fuji in the Morning, ca. 1833–34, The Metropolitan Museum of Art; image CC0; Fuji cone cut from the print, sky and foreground removed.',
      part=dict(id='hiroshige-fuji-peak', kind='mountain', color='#8e8a82', anchor=[.5,.95], motion='远峰静止，随视点轻微视差')),
 dict(workId='shitao-cliff', out='cliff.png', crop=[.06,.18,.48,.82], alpha='paper', blur=40, low=.075, high=.22, gamma=.8, paper_lum=.80, paper_sat=.13, masks=[[0,0,.2,.18],[0,.78,.5,1]], fade=.025, target=1100, cut=.15, post_gamma=.8,
      title='Landscape with solitary figure (detail)', artist='Shitao (Zhu Ruoji)', date='1660s', source='https://www.metmuseum.org/art/collection/search/49171', license='CC0', rights='https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
      credit='Shitao (Zhu Ruoji), Landscape with solitary figure, 1660s, The Metropolitan Museum of Art; image CC0; rock and tree detail cropped, paper and inscriptions removed.',
      part=dict(id='shitao-cliff-wall', kind='mountain', color='#6c6355', anchor=[.5,.95], motion='近景岩壁静止，强笔触随光变化')),
 dict(workId='piranesi-aqua-claudia', out='arcade.png', crop=[.60,.16,.78,.58], alpha='luminance', fade=.01, target=900,
      title='Aqueduct of Aqua Claudia near S. Stefano Rotondo', artist='Giovanni Battista Piranesi', date='18th century', source='https://commons.wikimedia.org/wiki/File:Aquaduct_Aqua_Claudia_te_Rome_Aquedotti_dell%27Acqua_Claudia_di_contro_S._Stefano_Rotondo_(titel_op_object)_Verscheidene_gezichten_op_het_oude_en_moderne_Rome_(serietitel)_Varie_Vedute_di_Roma_Antica_e_Moderna_(serietit,_RP-P-1959-267.jpg', license='CC0', rights='https://creativecommons.org/publicdomain/zero/1.0/',
      credit='Giovanni Battista Piranesi, Aqueduct of Aqua Claudia near S. Stefano Rotondo, from Varie Vedute di Roma Antica e Moderna; Rijksmuseum RP-P-1959-267, CC0; right-hand arcade cropped, paper removed, arch openings transparent.',
      part=dict(id='piranesi-aqua-claudia-arcade', kind='architecture', color='#8d8578', anchor=[.5,.95], motion='拱廊沿 +X 重复拼接，保持连续拱洞')),
 dict(workId='lissitzky-proun93', out='proun93.png', crop=[.03,.03,.97,.97], alpha='paper', blur=50, low=.045, high=.22, gamma=.85, paper_lum=.78, paper_sat=.16, fade=.02, target=900,
      title='Proun 93', artist='El Lissitzky', date='c. 1923', source='https://commons.wikimedia.org/wiki/File:Lissitzky_Proun_93.jpg', license='PD', rights='https://creativecommons.org/publicdomain/mark/1.0/',
      credit='El Lissitzky, Proun 93, c. 1923; Wikimedia Commons, public domain; paper removed, concentric arcs and diagonal beams retained.',
      part=dict(id='lissitzky-proun93-arcs', kind='abstract', color='#3a3a3a', anchor=[.5,.5], motion='圆弧与斜线绕中心缓慢旋转')),
 dict(workId='owen-jones-ornament', out='ornament.png', crop=[.06,.585,.27,.69], alpha='ornament', fade=.01, target=900,
      title='Nineveh and Persia No. 1, plate XII (panel 10)', artist='Owen Jones', date='1868', source='https://www.metmuseum.org/art/collection/search/891631', license='CC0', rights='https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
      credit='Owen Jones, The Grammar of Ornament, 3rd edn., plate XII, panel 10, 1868, The Metropolitan Museum of Art; image CC0; single panel cut from the plate, paper and orange ground removed.',
      part=dict(id='owen-jones-ornament-panel10', kind='abstract', color='#2e6f8f', anchor=[.5,.5], motion='色面与曲弧悬空，沿中心缓慢扭转')),
]

for work in WORKS:
    folder = os.path.join(LIB, work['workId']); os.makedirs(folder, exist_ok=True)
    im, ol = build(work)
    p = work['part']; p['outline'] = ol; p['file'] = work['out']
    doc = {'workId': work['workId'], 'title': work['title'], 'artist': work['artist'], 'date': work['date'], 'source': work['source'], 'license': work['license'], 'rights': work['rights'], 'credit': work['credit'], 'image': 'plate.jpg', 'parts': [p]}
    json.dump(doc, open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(work['workId'], im.size, os.path.getsize(os.path.join(folder, work['out'])), 'outline', len(ol))

# contact sheets 4x2
cellw, cellh = 420, 380
for name, bg in [('P01b-contact-light', (239, 233, 220)), ('P01b-contact-dark', (24, 24, 22))]:
    canvas = Image.new('RGB', (4 * cellw, 2 * cellh + 60), bg); d = ImageDraw.Draw(canvas)
    fg = (30, 28, 24) if name.endswith('light') else (238, 230, 214)
    d.text((18, 18), 'Graybox D085 · P01b · eight more cutouts', fill=fg)
    for i, work in enumerate(WORKS):
        im = Image.open(os.path.join(LIB, work['workId'], work['out'])).convert('RGBA')
        im.thumbnail((cellw - 30, cellh - 55))
        x = (i % 4) * cellw + (cellw - im.width) // 2; y = (i // 4) * cellh + 48 + (cellh - 55 - im.height) // 2
        canvas.paste(im, (x, y), im); d.text((x, y + im.height + 6), f"{work['workId']} · {work['part']['kind']} · {work['license']}", fill=fg)
    canvas.save(os.path.join(EVID, name + '.png')); print('sheet', name)
