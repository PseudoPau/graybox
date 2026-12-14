#!/usr/bin/env python3
"""P02b: four Hokusai Fuji, four cloud studies, four Wright architectural
sketches. Colour/line/paper masks; no full-bleed scene panels."""
import json, os, cv2
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from skimage import measure
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
LIB = os.path.join(ROOT, 'library')
EVID = os.path.join(ROOT, 'handoff', 'dsh', 'evidence', 'P02b')
os.makedirs(EVID, exist_ok=True)


def crop_frac(im, box):
    w, h = im.size
    x0, y0, x1, y1 = box
    return im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))


def trim(rgb, a, pad=8):
    ys, xs = np.where(a > .02)
    x0, x1 = max(0, xs.min() - pad), min(a.shape[1], xs.max() + pad + 1)
    y0, y1 = max(0, ys.min() - pad), min(a.shape[0], ys.max() + pad + 1)
    return rgb[y0:y1, x0:x1], a[y0:y1, x0:x1]


def outline(a, tol=1.3):
    cs = measure.find_contours(a, .5)
    if not cs:
        return [[.05, .05], [.95, .05], [.95, .95], [.05, .95]]
    c = measure.approximate_polygon(max(cs, key=len), tolerance=tol)
    h, w = a.shape
    return [[round(float(np.clip(col / (w - 1), 0, 1)), 4), round(float(np.clip(row / (h - 1), 0, 1)), 4)] for row, col in c]


def save(folder, out, rgb, a, target):
    rgb, a = trim(rgb, a)
    scale = target / max(a.shape)
    if abs(scale - 1) > .01:
        nw, nh = max(2, int(a.shape[1] * scale)), max(2, int(a.shape[0] * scale))
        rgb = np.asarray(Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS), dtype=np.float32) / 255
        a = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS), dtype=np.float32) / 255
    rgba = np.dstack([np.clip(rgb * 255, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(os.path.join(folder, out), optimize=True)
    print(folder.split('/')[-1], (rgba.shape[1], rgba.shape[0]), os.path.getsize(os.path.join(folder, out)), 'alpha', round(float((a > .05).mean()), 3))
    return Image.fromarray(rgba, 'RGBA')


def canny(im, lo=35, hi=95, dil=1):
    g = np.asarray(im.convert('L'), dtype=np.uint8)
    m = cv2.Canny(g, lo, hi) > 0
    m = ndimage.binary_dilation(m, iterations=dil)
    lbl, n = ndimage.label(m)
    if n:
        sizes = ndimage.sum(m, lbl, range(1, n + 1))
        m = np.isin(lbl, [i + 1 for i, s in enumerate(sizes) if s > m.size * .0002])
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), .7)


def fuji_mask(im):
    rgb = np.asarray(im, dtype=np.float32) / 255
    hsv = np.asarray(im.convert('HSV'), dtype=np.float32)
    hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
    m = ((hue < 40) | (hue > 335)) & (sat > .28) & (val > .15)
    m = m | (val < .42)
    m = ndimage.binary_fill_holes(m); m = ndimage.binary_closing(m, iterations=2)
    lbl, n = ndimage.label(m)
    if n:
        sizes = ndimage.sum(m, lbl, range(1, n + 1)); m = lbl == int(np.argmax(sizes)) + 1
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.5)


def paper_wash(im, low=.03, high=.22, cut=.08):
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


def build(w):
    folder = os.path.join(LIB, w['id']); os.makedirs(folder, exist_ok=True)
    src = Image.open(w['path']).convert('RGB')
    im = crop_frac(src, w['crop'])
    rgb = np.asarray(im, dtype=np.float32) / 255
    if w['alpha'] == 'fuji':
        a = fuji_mask(im)
    elif w['alpha'] == 'line':
        a = canny(im, w.get('lo', 35), w.get('hi', 95), w.get('dil', 1))
        hh, ww = a.shape; b = max(2, int(min(hh, ww) * .02))
        a[:b, :] = 0; a[-b:, :] = 0; a[:, :b] = 0; a[:, -b:] = 0
    elif w['alpha'] == 'paper':
        rgb, a = paper_wash(im, w.get('low', .03), w.get('high', .22), w.get('cut', .08))
    out = save(folder, w['file'], rgb, a, w['target'])
    doc = {
        'workId': w['id'], 'title': w['title'], 'artist': w['artist'], 'date': w['date'],
        'source': w['source'], 'license': w['license'],
        'rights': 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access' if w['license'] == 'CC0' else 'https://creativecommons.org/publicdomain/mark/1.0/',
        'credit': f"{w['artist']}, {w['title']}, {w['date']}, {w['collection']}; {w['rights_note']}; {w['mod']}.",
        'image': 'plate.jpg',
        'parts': [{'id': w['part'], 'kind': w['kind'], 'file': w['file'], 'color': w['color'],
                   'anchor': w['anchor'], 'outline': outline(np.asarray(out.getchannel('A'), dtype=np.float32) / 255),
                   'motion': w['motion']}],
    }
    json.dump(doc, open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    src.save(os.path.join(folder, 'plate.jpg'), quality=92)
    return out


B = '/tmp/d085cand/p02b/'
M = 'https://www.metmuseum.org/art/collection/search/'
WORKS = [
 dict(id='hokusai-storm-fuji', path=B+'36492.jpg', crop=[.03,.03,.97,.97], file='fuji.png', target=1400, alpha='fuji', kind='mountain', part='hokusai-storm-fuji-mass', title='Storm below Mount Fuji', artist='Katsushika Hokusai', date='ca. 1830–32', source=M+'36492', license='CC0', collection='The Metropolitan Museum of Art', rights_note='image CC0', color='#5a3f3f', anchor=[.5,.95], motion='山体静止，闪电纹理随光变化', mod='dark Fuji silhouette cut from the print, sky removed'),
 dict(id='hokusai-red-fuji-met', path=B+'55736.jpg', crop=[.03,.03,.97,.97], file='fuji.png', target=1400, alpha='fuji', kind='mountain', part='hokusai-red-fuji-met-mass', title='South Wind, Clear Sky (Red Fuji)', artist='Katsushika Hokusai', date='ca. 1830–32', source=M+'55736', license='CC0', collection='The Metropolitan Museum of Art', rights_note='image CC0', color='#b23a2c', anchor=[.5,.95], motion='山体静止，红/蓝云带缓慢移动', mod='red Fuji silhouette cut from the print, blue sky/clouds removed'),
 dict(id='denis-cloud', path=B+'438642.jpg', crop=[.04,.04,.96,.96], file='cloud.png', target=1400, alpha='line', kind='cloud', part='denis-cloud-mass', title='Cloud Study (Early Evening)', artist='Simon Denis', date='ca. 1786–1806', source=M+'438642', license='CC0', collection='The Metropolitan Museum of Art', rights_note='image CC0', color='#9a9488', anchor=[.5,.55], motion='云层沿风向缓慢舒展', mod='cloud mass cut as edge line art, sky/paper removed', lo=25, hi=80),
 dict(id='lionel-cloud', path=B+'341074.jpg', crop=[.05,.05,.95,.95], file='cloud.png', target=1200, alpha='line', kind='cloud', part='lionel-cloud-mass', title='Cloud Study at Hampstead Heath', artist='Lionel Bicknell Constable', date='1850–87', source=M+'341074', license='CC0', collection='The Metropolitan Museum of Art', rights_note='image CC0', color='#8f8a80', anchor=[.5,.55], motion='云层沿风向缓慢舒展', mod='chalk cloud study cut as line art, paper removed', lo=30, hi=90),
]

outs = [(w, build(w)) for w in WORKS]
for name, bg in [('P02b-contact-light', (239, 233, 220)), ('P02b-contact-dark', (24, 24, 22))]:
    c = Image.new('RGB', (4 * 420, 3 * 400 + 40), bg); d = ImageDraw.Draw(c)
    fg = (30, 28, 24) if name.endswith('light') else (238, 230, 214)
    d.text((16, 16), 'Graybox D085 · P02b · mountains / clouds / buildings', fill=fg)
    for i, (w, im) in enumerate(outs):
        im = im.copy(); im.thumbnail((390, 340))
        x = (i % 4) * 420 + (420 - im.width) // 2; y = (i // 4) * 400 + 40 + (340 - im.height) // 2
        c.paste(im, (x, y), im); d.text((x, y + im.height + 5), w['id'], fill=fg)
    c.save(os.path.join(EVID, name + '.png')); print('sheet', name)
