#!/usr/bin/env python3
"""P03: 8 full-page material panels + 8 cuttable architectural objects,
plus three subject cutouts taken from pages with a clear arch/loggia."""
import json, os, cv2
import numpy as np
from PIL import Image, ImageDraw
from skimage import measure
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
LIB = os.path.join(ROOT, 'library')
EVID = os.path.join(ROOT, 'handoff', 'dsh', 'evidence', 'P03')
os.makedirs(EVID, exist_ok=True)
P = '/tmp/d085cand/p03/'
META = json.load(open('/tmp/d085cand/p03_meta.json'))
MET = 'https://www.metmuseum.org/art/collection/search/'


def outline(a, tol=1.3):
    cs = measure.find_contours(a, .5)
    if not cs:
        return [[0, 0], [1, 0], [1, 1], [0, 1]]
    c = measure.approximate_polygon(max(cs, key=len), tolerance=tol)
    h, w = a.shape
    return [[round(float(np.clip(col / (w - 1), 0, 1)), 4), round(float(np.clip(row / (h - 1), 0, 1)), 4)] for row, col in c]


def save_rgba(folder, name, rgb, a, target=1600):
    h, w = a.shape
    scale = target / max(h, w)
    if abs(scale - 1) > .01:
        nw, nh = max(2, int(w * scale)), max(2, int(h * scale))
        rgb = np.asarray(Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS), dtype=np.float32) / 255
        a = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS), dtype=np.float32) / 255
    rgba = np.dstack([np.clip(rgb * 255, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(os.path.join(folder, name), optimize=True)
    return Image.fromarray(rgba, 'RGBA')


def grabcut(im, rect_frac=(.03, .03, .97, .97)):
    small = im.copy(); small.thumbnail((600, 600))
    arr = np.asarray(small); h, w = arr.shape[:2]
    x0, y0, x1, y1 = rect_frac
    rect = (int(x0 * w), int(y0 * h), int((x1 - x0) * w), int((y1 - y0) * h))
    mask = np.zeros((h, w), np.uint8); bg = np.zeros((1, 65), np.float64); fg = np.zeros((1, 65), np.float64)
    cv2.grabCut(cv2.cvtColor(arr, cv2.COLOR_RGB2BGR), mask, rect, bg, fg, 6, cv2.GC_INIT_WITH_RECT)
    m = (np.isin(mask, [1, 3]).astype(np.uint8) * 255)
    up = Image.fromarray(m).resize(im.size, Image.LANCZOS)
    m = np.asarray(up) > 120
    m = ndimage.binary_fill_holes(m); m = ndimage.binary_closing(m, iterations=2)
    lbl, n = ndimage.label(m)
    if n:
        sizes = ndimage.sum(m, lbl, range(1, n + 1)); m = lbl == int(np.argmax(sizes)) + 1
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.4)


def canny(im, lo=30, hi=90, dil=1):
    g = np.asarray(im.convert('L'), dtype=np.uint8)
    m = cv2.Canny(g, lo, hi) > 0
    m = ndimage.binary_dilation(m, iterations=dil)
    lbl, n = ndimage.label(m)
    if n:
        sizes = ndimage.sum(m, lbl, range(1, n + 1))
        m = np.isin(lbl, [i + 1 for i, s in enumerate(sizes) if s > m.size * .0003])
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), .7)


def trim_box(im, box):
    w, h = im.size; x0, y0, x1, y1 = box
    return im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))


def material(work):
    folder = os.path.join(LIB, work['id']); os.makedirs(folder, exist_ok=True)
    src_path = work.get('path') or (P + str(work['oid']) + '.jpg')
    src = Image.open(src_path).convert('RGB')
    src.save(os.path.join(folder, 'plate.jpg'), quality=92)
    im = src.copy(); im.thumbnail((1600, 1600), Image.LANCZOS)
    arr = np.asarray(im, dtype=np.float32) / 255
    a = np.ones(arr.shape[:2], dtype=np.float32)
    page = save_rgba(folder, 'page.png', arr, a, 1600)
    m = META.get(str(work['oid']))
    if work['id'] == 'descartes-eye-page':
        src_url = 'https://commons.wikimedia.org/wiki/File:Dioptrique_figure_11.jpg'
        license_ = 'PD'; rights = 'https://creativecommons.org/publicdomain/mark/1.0/'
        credit = 'René Descartes, La Dioptrique, figure 11, 1637; Wikimedia Commons, public domain; full diagram preserved as a material page.'
        title = 'La Dioptrique, figure 11'; artist = 'René Descartes'; date = '1637'
    else:
        src_url = MET + str(work['oid']); license_ = 'CC0'
        rights = 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access'
        credit = f"{m['artistDisplayName']}, {m['title']}, {m['objectDate']}, The Metropolitan Museum of Art; image CC0; full page preserved as a material panel."
        title = work['title']; artist = work['artist']; date = work['date']
    parts = [{
        'id': work['id'] + '-page', 'kind': work['kind'], 'file': 'page.png',
        'color': work['color'], 'anchor': [.5, .5],
        'outline': [[0, 0], [1, 0], [1, 1], [0, 1]],
        'motion': work['motion'], 'usage': 'material', 'material': 'full page, no cutout',
    }]
    # optional subject cutout from a page
    if work.get('cutout'):
        c = work['cutout']
        sub = trim_box(src, c['box'])
        rgb = np.asarray(sub, dtype=np.float32) / 255
        a = canny(sub, c.get('lo', 30), c.get('hi', 90), c.get('dil', 1))
        hh, ww = a.shape; b = max(2, int(min(hh, ww) * .02))
        a[:b, :] = 0; a[-b:, :] = 0; a[:, :b] = 0; a[:, -b:] = 0
        cut = save_rgba(folder, 'cutout.png', rgb, a, c.get('target', 1200))
        parts.append({
            'id': work['id'] + '-cutout', 'kind': 'architecture', 'file': 'cutout.png',
            'color': work['color'], 'anchor': [.5, .95],
            'outline': outline(np.asarray(cut.getchannel('A'), dtype=np.float32) / 255),
            'motion': '沿对象轮廓悬空，可轻微旋转', 'usage': 'cutout',
        })
    doc = {'workId': work['id'], 'title': title, 'artist': artist, 'date': date,
           'source': src_url, 'license': license_, 'rights': rights,
           'credit': credit, 'image': 'plate.jpg', 'parts': parts}
    json.dump(doc, open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(work['id'], page.size, 'parts', len(parts))


def object_cut(work):
    folder = os.path.join(LIB, work['id']); os.makedirs(folder, exist_ok=True)
    src_path = work.get('path') or (P + str(work['oid']) + '.jpg')
    src = Image.open(src_path).convert('RGB')
    src.save(os.path.join(folder, 'plate.jpg'), quality=92)
    rgb = np.asarray(src, dtype=np.float32) / 255
    if work.get('alpha') == 'sat':
        hsv = np.asarray(src.convert('HSV'), dtype=np.float32)
        sat, val = hsv[..., 1] / 255, hsv[..., 2] / 255
        m = (sat > .12) & (val > .18)
        m = ndimage.binary_closing(m, iterations=2)
        m = ndimage.binary_opening(m, iterations=1)
        m = ndimage.binary_closing(m, iterations=2)
        lbl, n = ndimage.label(m)
        if n:
            sizes = ndimage.sum(m, lbl, range(1, n + 1)); m = lbl == int(np.argmax(sizes)) + 1
        # fill only tiny pinholes, keep the five large column gaps
        filled = ndimage.binary_fill_holes(m)
        holes = filled & ~m
        hl, hn = ndimage.label(holes)
        for hi in range(1, hn + 1):
            h = hl == hi
            if h.sum() < m.size * .0003:
                m |= h
        a = m.astype(np.float32)
        hh, ww = a.shape
        a = cv2.GaussianBlur(a, (0, 0), 1.4)
    else:
        a = grabcut(src, work.get('rect', (.03, .03, .97, .97)))
    # trim
    ys, xs = np.where(a > .02); pad = 10
    x0, x1 = max(0, xs.min() - pad), min(a.shape[1], xs.max() + pad + 1)
    y0, y1 = max(0, ys.min() - pad), min(a.shape[0], ys.max() + pad + 1)
    rgb, a = rgb[y0:y1, x0:x1], a[y0:y1, x0:x1]
    out = save_rgba(folder, 'object.png', rgb, a, work.get('target', 1400))
    m = META[str(work['oid'])]
    doc = {'workId': work['id'], 'title': m['title'], 'artist': m['artistDisplayName'] or 'Unidentified maker', 'date': m['objectDate'],
           'source': MET + str(work['oid']), 'license': 'CC0',
           'rights': 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
           'credit': f"{m['artistDisplayName'] or 'Unidentified maker'}, {m['title']}, {m['objectDate']}, The Metropolitan Museum of Art; image CC0; object cut along its silhouette, background removed.",
           'image': 'plate.jpg',
           'parts': [{'id': work['id'] + '-object', 'kind': 'architecture', 'file': 'object.png',
                      'color': work['color'], 'anchor': [.5, .97],
                      'outline': outline(np.asarray(out.getchannel('A'), dtype=np.float32) / 255),
                      'motion': work['motion']}]}
    json.dump(doc, open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(work['id'], out.size)


PAGES = [
 dict(id='durer-perspective-page', oid=366555, title='Draughtsman Making a Perspective Drawing of a Reclining Woman', artist='Albrecht Dürer', date='ca. 1600', kind='architecture', color='#8d877a', motion='整页作为漂浮书页，轻微摆动'),
 dict(id='pozzo-perspective-page', oid=376192, title='Perspectiva pictorum et architectorum', artist='Andrea Pozzo', date='1693', kind='architecture', color='#8d877a', motion='整页作为漂浮书页，缓慢旋转'),
 dict(id='serlio-portal-page', oid=356974, title="Tutte l'opere d'architettura", artist='Sebastiano Serlio', date='1584', kind='architecture', color='#8d877a', motion='整页作为漂浮书页；另附门洞裁片',
      cutout=dict(box=(.05,.10,.72,.95), target=1200)),
 dict(id='palladio-villa-page', oid=698058, title='Villa Rotunda', artist='Andrea Palladio', date='1715', kind='architecture', color='#8d877a', motion='整页作为漂浮书页'),
 dict(id='piranesi-sections-page', oid=408021, title='Cross-sections of Pompeii', artist='Francesco Piranesi', date='1804', kind='architecture', color='#8d877a', motion='整页作为漂浮书页，像剖面被展开'),
 dict(id='ruskin-loggia-page', oid=342383, title='Loggia of the Ducal Palace, Venice', artist='John Ruskin', date='1849–50', kind='architecture', color='#8d877a', motion='整页作为漂浮书页；另附柱廊裁片',
      cutout=dict(box=(.03,.03,.97,.97), target=1200)),
 dict(id='vitruvius-arch-page', oid=366277, title='M. Vitruvius per Iocundum', artist='Marcus Pollio Vitruvius', date='1511', kind='architecture', color='#8d877a', motion='整页作为漂浮书页；另附拱结构裁片',
      cutout=dict(box=(.12,.10,.88,.82), target=1100)),
 dict(id='descartes-eye-page', oid='descartes', path='/tmp/d085cand/optcand/descartes11.jpg', title='La Dioptrique, figure 11', artist='René Descartes', date='1637', kind='abstract', color='#6f6a5e', motion='整幅图作为漂浮书页，像一张观看的说明'),
]
OBJECTS = [
 dict(id='column-capital', oid=551889, color='#9a938a', motion='柱头悬空，缓慢旋转'),
 dict(id='bull-capital', oid=324025, color='#8f8a80', motion='兽首柱头悬空，缓慢旋转'),
 dict(id='ionic-capital', oid=252838, color='#a39a8c', motion='Ionic 柱头残件悬空，轻微摆动', target=900),
 dict(id='arch-fragment', oid=463777, color='#9a8f7a', motion='石雕残件悬空，缓慢旋转'),
 dict(id='arch-model-a', oid=317485, color='#7f7a6a', motion='建筑模型悬空，像一块漂浮的模型', alpha='sat'),
 dict(id='arch-model-b', oid=317516, color='#6f6a5a', motion='模型屋悬空，缓慢旋转'),
 dict(id='corbel-face', oid=463615, color='#8f8a80', motion='怪兽托座悬空，面向观者'),
 dict(id='corbel-figure', oid=467409, color='#8f8a80', motion='人物托座悬空，缓慢旋转'),
]

for w in PAGES:
    material(w)
for w in OBJECTS:
    object_cut(w)

for name, bg in [('P03-contact-light', (239, 233, 220)), ('P03-contact-dark', (24, 24, 22))]:
    ids = [w['id'] for w in PAGES] + [w['id'] for w in OBJECTS]
    c = Image.new('RGB', (4 * 420, 4 * 400 + 40), bg); d = ImageDraw.Draw(c)
    fg = (30, 28, 24) if name.endswith('light') else (238, 230, 214)
    d.text((16, 16), 'Graybox D085 · P03 · pages + objects', fill=fg)
    for i, wid in enumerate(ids):
        p = json.load(open(os.path.join(LIB, wid, 'work.json')))['parts'][0]
        im = Image.open(os.path.join(LIB, wid, p['file'])).convert('RGBA'); im.thumbnail((390, 340))
        x = (i % 4) * 420 + (420 - im.width) // 2; y = (i // 4) * 400 + 40 + (340 - im.height) // 2
        c.paste(im, (x, y), im); d.text((x, y + im.height + 5), wid, fill=fg)
    c.save(os.path.join(EVID, name + '.png')); print('sheet', name)
