#!/usr/bin/env python3
"""P04: 8 architecture/perspective pages as material + 8 cuttable objects
(including camera obscura and Claude glass) + 2 subject cutouts."""
import json, os, cv2
import numpy as np
from PIL import Image, ImageDraw
from skimage import measure
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
LIB = os.path.join(ROOT, 'library')
EVID = os.path.join(ROOT, 'handoff', 'dsh', 'evidence', 'P04')
os.makedirs(EVID, exist_ok=True)
P = '/tmp/d085cand/p04/'
META = json.load(open('/tmp/d085cand/p04_meta.json'))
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


def grabcut(im, rect=(.03, .03, .97, .97)):
    small = im.copy(); small.thumbnail((600, 600))
    arr = np.asarray(small); h, w = arr.shape[:2]
    x0, y0, x1, y1 = rect
    r = (int(x0 * w), int(y0 * h), int((x1 - x0) * w), int((y1 - y0) * h))
    mask = np.zeros((h, w), np.uint8); bg = np.zeros((1, 65), np.float64); fg = np.zeros((1, 65), np.float64)
    cv2.grabCut(cv2.cvtColor(arr, cv2.COLOR_RGB2BGR), mask, r, bg, fg, 6, cv2.GC_INIT_WITH_RECT)
    m = (np.isin(mask, [1, 3]).astype(np.uint8) * 255)
    up = Image.fromarray(m).resize(im.size, Image.LANCZOS)
    m = np.asarray(up) > 120
    m = ndimage.binary_fill_holes(m); m = ndimage.binary_closing(m, iterations=2)
    lbl, n = ndimage.label(m)
    if n:
        sizes = ndimage.sum(m, lbl, range(1, n + 1)); m = lbl == int(np.argmax(sizes)) + 1
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.4)


def paper_cut(im, low=.03, high=.20, cut=.07):
    rgb = np.asarray(im, dtype=np.float32) / 255
    gray = rgb @ np.array([.299, .587, .114], dtype=np.float32)
    b = 20
    border = np.concatenate([rgb[:b].reshape(-1, 3), rgb[-b:].reshape(-1, 3), rgb[:, :b].reshape(-1, 3), rgb[:, -b:].reshape(-1, 3)])
    paper = np.median(border, axis=0)
    dist = np.max(np.abs(rgb - paper), axis=2)
    a = np.clip((dist - low) / (high - low), 0, 1) ** .9
    a = np.maximum(a, np.clip((.62 - gray) / .30, 0, 1))
    a[a < cut] = 0; a = np.clip(a / (1 - cut), 0, 1)
    return rgb, cv2.GaussianBlur(a.astype(np.float32), (0, 0), 1.0)


def material(w):
    folder = os.path.join(LIB, w['id']); os.makedirs(folder, exist_ok=True)
    src = Image.open(P + str(w['oid']) + '.jpg').convert('RGB')
    src.save(os.path.join(folder, 'plate.jpg'), quality=92)
    im = src.copy(); im.thumbnail((1600, 1600), Image.LANCZOS)
    rgb = np.asarray(im, dtype=np.float32) / 255
    page = save_rgba(folder, 'page.png', rgb, np.ones(rgb.shape[:2], np.float32), 1600)
    m = META[str(w['oid'])]
    parts = [{'id': w['id'] + '-page', 'kind': 'architecture', 'file': 'page.png', 'color': '#8d877a',
              'anchor': [.5, .5], 'outline': [[0, 0], [1, 0], [1, 1], [0, 1]],
              'motion': w['motion'], 'usage': 'material', 'material': 'full page, no cutout'}]
    if w.get('cutout'):
        c = w['cutout']
        sub = src.crop((int(c['box'][0] * src.width), int(c['box'][1] * src.height), int(c['box'][2] * src.width), int(c['box'][3] * src.height)))
        rgb2, a2 = paper_cut(sub)
        cut = save_rgba(folder, 'cutout.png', rgb2, a2, c.get('target', 1200))
        parts.append({'id': w['id'] + '-cutout', 'kind': 'architecture', 'file': 'cutout.png', 'color': '#8d877a',
                      'anchor': [.5, .95], 'outline': outline(np.asarray(cut.getchannel('A'), dtype=np.float32) / 255),
                      'motion': '沿对象轮廓悬空，可轻微旋转', 'usage': 'cutout'})
    doc = {'workId': w['id'], 'title': m['title'], 'artist': m['artistDisplayName'] or 'Unidentified maker',
           'date': m['objectDate'], 'source': MET + str(w['oid']), 'license': 'CC0',
           'rights': 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
           'credit': f"{m['artistDisplayName'] or 'Unidentified maker'}, {m['title']}, {m['objectDate']}, The Metropolitan Museum of Art; image CC0; full page preserved as a material panel.",
           'image': 'plate.jpg', 'parts': parts}
    json.dump(doc, open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(w['id'], page.size, 'parts', len(parts))


def object_cut(w):
    folder = os.path.join(LIB, w['id']); os.makedirs(folder, exist_ok=True)
    src = Image.open(w.get('path') or (P + str(w['oid']) + '.jpg')).convert('RGB')
    if w.get('crop'):
        c = w['crop']; src = src.crop((int(c[0]*src.width), int(c[1]*src.height), int(c[2]*src.width), int(c[3]*src.height)))
    src.save(os.path.join(folder, 'plate.jpg'), quality=92)
    rgb = np.asarray(src, dtype=np.float32) / 255
    if w.get('alpha') == 'sat':
        hsv = np.asarray(src.convert('HSV'), dtype=np.float32)
        sat, val = hsv[..., 1] / 255, hsv[..., 2] / 255
        m = (sat > .08) & (val > .12)
        m = ndimage.binary_closing(m, iterations=2)
        lbl, n = ndimage.label(m)
        if n:
            sizes = ndimage.sum(m, lbl, range(1, n + 1)); m = lbl == int(np.argmax(sizes)) + 1
        a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.4)
    else:
        a = grabcut(src, w.get('rect', (.03, .03, .97, .97)))
    ys, xs = np.where(a > .02); pad = 10
    x0, x1 = max(0, xs.min() - pad), min(a.shape[1], xs.max() + pad + 1)
    y0, y1 = max(0, ys.min() - pad), min(a.shape[0], ys.max() + pad + 1)
    rgb, a = rgb[y0:y1, x0:x1], a[y0:y1, x0:x1]
    out = save_rgba(folder, 'object.png', rgb, a, w.get('target', 1500))
    if w.get('source_wellcome'):
        title = w['title']; artist = w['artist']; date = w['date']; license_ = 'CC BY'
        rights = 'https://creativecommons.org/licenses/by/4.0/'
        src_url = w['source']; credit = f"{artist}, {title}, {date}; Wellcome Collection, CC BY 4.0; object cut along its silhouette, background removed."
    else:
        m = META[str(w['oid'])]; title = m['title']; artist = m['artistDisplayName'] or 'Unidentified maker'; date = m['objectDate']
        license_ = 'CC0'; rights = 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access'
        src_url = MET + str(w['oid']); credit = f"{artist}, {title}, {date}, The Metropolitan Museum of Art; image CC0; object cut along its silhouette, background removed."
    doc = {'workId': w['id'], 'title': title, 'artist': artist, 'date': date, 'source': src_url,
           'license': license_, 'rights': rights, 'credit': credit, 'image': 'plate.jpg',
           'parts': [{'id': w['id'] + '-object', 'kind': 'architecture', 'file': 'object.png',
                      'color': w['color'], 'anchor': [.5, .97], 'outline': outline(np.asarray(out.getchannel('A'), dtype=np.float32) / 255),
                      'motion': w['motion']}]}
    json.dump(doc, open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(w['id'], out.size)


PAGES = [
 dict(id='serlio-third-book-page', oid=356957, motion='整页作为漂浮书页，保留图框'),
 dict(id='palladio-four-books-page', oid=355053, motion='整页作为漂浮书页，保留图框'),
 dict(id='piranesi-pompeii-plan-page', oid=408020, motion='整页作为漂浮书页，像一张展开的城图'),
 dict(id='piranesi-pompeii-view-page', oid=408024, motion='整页作为漂浮书页，像一扇看向古城的窗'),
 dict(id='fisheye-hall-page', oid=654212, motion='整页作为漂浮书页'),
 dict(id='sacerdotal-atrium-page', oid=335683, motion='整页作为漂浮书页'),
 dict(id='stage-set-page', oid=344012, motion='整页作为漂浮书页'),
 dict(id='arched-vestibule-page', oid=363294, motion='整页作为漂浮书页'),
]
OBJECTS = [
 dict(id='column-capital-2', oid=551890, color='#9a938a', motion='柱头悬空，缓慢旋转'),
 dict(id='polychrome-fragment', oid=48783, color='#8f7a5a', motion='彩釉残件悬空，缓慢旋转'),
 dict(id='arch-model-c', oid=317517, color='#6f6a5a', motion='模型悬空，像一块漂浮的模型'),
 dict(id='arch-model-d', oid=317472, color='#6f6a5a', motion='模型屋悬空，缓慢旋转'),
 dict(id='corbel-c', oid=465968, color='#8f8a80', motion='托座悬空，缓慢旋转'),
 dict(id='corbel-d', oid=471047, crop=(.05,.05,.95,.72), color='#8f8a80', motion='托座悬空，面向观者'),
 dict(id='camera-obscura', oid=631211, alpha='sat', color='#6a4a32', motion='暗箱悬空，像一台观看的机器'),
 dict(id='claude-glass', path='/tmp/d085cand/optcand/claude_glass.jpg', source_wellcome=True,
      title='Claude glass (Claude Lorrain mirror)', artist='Wellcome Collection', date='18th–19th century',
      source='https://commons.wikimedia.org/wiki/File:Claude_Lorrain_mirror_in_shark_skin_case,_believed_at_one_ti_Wellcome_L0057559.jpg',
      color='#4a4038', motion='Claude glass 悬空，镜面朝向观者'),
]

for w in PAGES: material(w)
for w in OBJECTS: object_cut(w)

for name, bg in [('P04-contact-light', (239, 233, 220)), ('P04-contact-dark', (24, 24, 22))]:
    ids = [w['id'] for w in PAGES] + [w['id'] for w in OBJECTS]
    c = Image.new('RGB', (4 * 420, 4 * 400 + 40), bg); d = ImageDraw.Draw(c)
    fg = (30, 28, 24) if name.endswith('light') else (238, 230, 214)
    d.text((16, 16), 'Graybox D085 · P04 · pages + objects', fill=fg)
    for i, wid in enumerate(ids):
        p = json.load(open(os.path.join(LIB, wid, 'work.json')))['parts'][0]
        im = Image.open(os.path.join(LIB, wid, p['file'])).convert('RGBA'); im.thumbnail((390, 340))
        x = (i % 4) * 420 + (420 - im.width) // 2; y = (i // 4) * 400 + 40 + (340 - im.height) // 2
        c.paste(im, (x, y), im); d.text((x, y + im.height + 5), wid, fill=fg)
    c.save(os.path.join(EVID, name + '.png')); print('sheet', name)
