#!/usr/bin/env python3
"""P02a: six waterfall objects (two colour GrabCut, four ink line) + six
badge/stencil/plan objects. No full-bleed landscape prints."""
import json, os, cv2
import numpy as np
from PIL import Image, ImageDraw
from skimage import measure
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
LIB = os.path.join(ROOT, 'library')
EVID = os.path.join(ROOT, 'handoff', 'dsh', 'evidence', 'P02a')
os.makedirs(EVID, exist_ok=True)
META = json.load(open('/tmp/d085cand/p02a_meta.json'))
META.update(json.load(open('/tmp/d085cand/p02b_meta.json')))
META['45735'] = {'objectURL': 'https://www.metmuseum.org/art/collection/search/45735'}
META['68892'] = {'objectURL': 'https://www.metmuseum.org/art/collection/search/68892'}
META['69078'] = {'objectURL': 'https://www.metmuseum.org/art/collection/search/69078'}
META['68894'] = {'objectURL': 'https://www.metmuseum.org/art/collection/search/68894'}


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


def grabcut(im, rect_frac):
    small = im.copy(); small.thumbnail((600, 600))
    a = np.asarray(small); h, w = a.shape[:2]
    x0, y0, x1, y1 = rect_frac
    rect = (int(x0 * w), int(y0 * h), int((x1 - x0) * w), int((y1 - y0) * h))
    mask = np.zeros((h, w), np.uint8); bg = np.zeros((1, 65), np.float64); fg = np.zeros((1, 65), np.float64)
    cv2.grabCut(cv2.cvtColor(a, cv2.COLOR_RGB2BGR), mask, rect, bg, fg, 6, cv2.GC_INIT_WITH_RECT)
    m = (np.isin(mask, [1, 3]).astype(np.uint8) * 255)
    up = Image.fromarray(m).resize(im.size, Image.LANCZOS)
    m = np.asarray(up) > 120
    m = ndimage.binary_fill_holes(m); m = ndimage.binary_closing(m, iterations=2)
    lbl, n = ndimage.label(m)
    if n:
        sizes = ndimage.sum(m, lbl, range(1, n + 1)); m = lbl == int(np.argmax(sizes)) + 1
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.5)


def canny(im, lo=35, hi=95, dil=1, min_frac=.0002):
    g = np.asarray(im.convert('L'), dtype=np.uint8)
    m = cv2.Canny(g, lo, hi) > 0
    m = ndimage.binary_dilation(m, iterations=dil)
    lbl, n = ndimage.label(m)
    if n:
        sizes = ndimage.sum(m, lbl, range(1, n + 1))
        m = np.isin(lbl, [i + 1 for i, s in enumerate(sizes) if s > m.size * min_frac])
    return cv2.GaussianBlur(m.astype(np.float32), (0, 0), .7)


def build(w):
    folder = os.path.join(LIB, w['id']); os.makedirs(folder, exist_ok=True)
    src = Image.open(w['path']).convert('RGB')
    im = crop_frac(src, w['crop'])
    rgb = np.asarray(im, dtype=np.float32) / 255
    if w['alpha'] == 'grab':
        a = grabcut(im, w['rect'])
    elif w['alpha'] == 'line':
        a = canny(im, w.get('lo', 35), w.get('hi', 95), w.get('dil', 2), w.get('min_frac', .0002))
        hh, ww = a.shape
        b = max(2, int(min(hh, ww) * .03))
        a[:b, :] = 0; a[-b:, :] = 0; a[:, :b] = 0; a[:, -b:] = 0
    elif w['alpha'] == 'square':
        a = np.ones(rgb.shape[:2], dtype=np.float32)
        a = cv2.GaussianBlur(a, (0, 0), 1.0)
    elif w['alpha'] == 'stencil':
        gray = rgb @ np.array([.299, .587, .114], dtype=np.float32)
        a = np.clip((gray - .55) / .30, 0, 1)
        a[a < .15] = 0; a = np.clip(a / .85, 0, 1)
        a = cv2.GaussianBlur(a.astype(np.float32), (0, 0), 1.0)
        rgb = np.ones_like(rgb) * np.array([.82, .80, .74], dtype=np.float32)
    out = save(folder, w['file'], rgb, a, w['target'])
    doc = {
        'workId': w['id'], 'title': w['title'], 'artist': w['artist'], 'date': w['date'],
        'source': META[str(w['oid'])]['objectURL'], 'license': 'CC0',
        'rights': 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
        'credit': f"{w['artist']}, {w['title']}, {w['date']}, The Metropolitan Museum of Art; image CC0; {w['mod']}.",
        'image': 'plate.jpg',
        'parts': [{'id': w['part'], 'kind': w['kind'], 'file': w['file'], 'color': w['color'],
                   'anchor': w['anchor'], 'outline': outline(np.asarray(out.getchannel('A'), dtype=np.float32) / 255),
                   'motion': w['motion']}],
    }
    json.dump(doc, open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    src.save(os.path.join(folder, 'plate.jpg'), quality=92)
    return out


B = '/tmp/d085cand/'
WORKS = [
 dict(id='yanagawa-waterfall', oid=56838, path=B+'p02a/56838.jpg', crop=[.05,.03,.95,.97], rect=[.18,.04,.72,.96], file='waterfall.png', target=1400, alpha='grab', kind='water', part='yanagawa-waterfall-fall', title='Celebrated Waterfall', artist='Yanagawa Shigenobu', date='1820–1830', color='#3f6f8f', anchor=[.5,.9], motion='瀑布垂落，水雾轻摆', mod='blue waterfall cut by its water silhouette, rock/paper removed'),
 dict(id='eisen-kegon', oid=55150, path=B+'p02a/55150.jpg', crop=[.10,.03,.82,.97], rect=[.18,.04,.65,.96], file='waterfall.png', target=1400, alpha='grab', kind='water', part='eisen-kegon-fall', title='Kegon Waterfall', artist='Keisai Eisen', date='19th century', color='#4f7f86', anchor=[.5,.9], motion='瀑布垂落，池水向 +X 扩散', mod='waterfall cut by its water silhouette, rock/paper removed'),
 dict(id='kameda-waterfall', oid=53465, path=B+'p02a2/53465.jpg', crop=[.30,.08,.70,.92], file='waterfall.png', target=1100, alpha='line', kind='water', part='kameda-waterfall-lines', title='Landscape with Waterfall', artist='Kameda Bōsai', date='ca. 1817', color='#6f6a5e', anchor=[.5,.9], motion='墨线瀑布垂落，山石静止', mod='ink waterfall and rocks cut as line art, mounting/paper removed', lo=40, hi=110),
 dict(id='tani-waterfall', oid=53466, path=B+'p02a2/53466.jpg', crop=[.30,.08,.70,.92], file='waterfall.png', target=1100, alpha='line', kind='water', part='tani-waterfall-lines', title='Landscape with Waterfall', artist='Tani Bunchō', date='1828', color='#6f6a5e', anchor=[.5,.9], motion='瀑布与山石墨线静止', mod='ink waterfall and rocks cut as line art, mounting/paper removed', lo=40, hi=110),
 dict(id='kano-waterfall-maple', oid=45735, path=B+'p02a2/45735.jpg', crop=[.22,.06,.78,.94], file='waterfall.png', target=1200, alpha='line', kind='water', part='kano-waterfall-maple-lines', title='Waterfall and Maple Tree', artist="Kano Seisen'in", date='18th–19th century', color='#9a8c78', anchor=[.5,.9], motion='瀑布垂落，枫枝轻摆', mod='waterfall and maple cut as ink line art, paper removed', lo=30, hi=90),
 dict(id='diaper-badge', oid=68934, path=B+'p02a/68934.jpg', crop=[.06,.06,.94,.94], file='badge.png', target=800, alpha='square', kind='abstract', part='diaper-badge-pattern', title='Rank Badge with Diaper Pattern and Wave Design', artist='Unidentified Chinese maker', date='late 18th–early 19th century', color='#2b2b2b', anchor=[.5,.5], motion='几何纹样悬空，沿中心缓慢旋转', mod='badge cropped to its woven border; surrounding paper removed'),
 dict(id='stencil-pines', oid=70008, path=B+'p02a/70008.jpg', crop=[.03,.03,.97,.97], file='stencil.png', target=900, alpha='stencil', kind='abstract', part='stencil-pines-pattern', title='Stencil with Pattern of Pines with Streams or Mist', artist='Unidentified Japanese maker', date='19th century', color='#d8d2c4', anchor=[.5,.5], motion='白色纹样悬空，沿中心穿行', mod='white stencil pattern isolated from its black ground, color lightened'),
 dict(id='leopard-badge', oid=68969, path=B+'p02a2/68969.jpg', crop=[.06,.06,.94,.94], file='badge.png', target=1000, alpha='square', kind='abstract', part='leopard-badge-pattern', title='Rank Badge with Leopard, Wave and Sun Motifs', artist='Unidentified Chinese maker', date='late 18th century', color='#8a6a3f', anchor=[.5,.5], motion='织绣纹样悬空，沿中心缓慢旋转', mod='badge cropped to its woven border; surrounding mount removed'),
 dict(id='crane-badge', oid=68861, path=B+'p02a2/68861.jpg', crop=[.10,.10,.90,.90], file='badge.png', target=800, alpha='square', kind='abstract', part='crane-badge-pattern', title='Rank Badge with Manchurian Crane, Wave and Cloud Motifs', artist='Unidentified Chinese maker', date='early 18th century', color='#3b3b3b', anchor=[.5,.5], motion='黑白织绣纹样悬空，沿中心旋转', mod='badge cropped to its woven border; surrounding paper removed'),
 dict(id='egret-badge', oid=68892, path=B+'p02a2/68892.jpg', crop=[.10,.10,.90,.90], file='badge.png', target=900, alpha='square', kind='abstract', part='egret-badge-pattern', title='Rank Badge with Egret', artist='Unidentified Chinese maker', date='late 18th century', color='#7a6a4a', anchor=[.5,.5], motion='织绣纹样悬空，沿中心缓慢旋转', mod='badge cropped to its woven border; surrounding mat removed'),
 dict(id='peacock-badge', oid=69078, path=B+'p02a2/69078.jpg', crop=[.08,.08,.92,.92], file='badge.png', target=700, alpha='square', kind='abstract', part='peacock-badge-pattern', title='Rank Badge with Peacock', artist='Unidentified Chinese maker', date='18th century', color='#5a5a52', anchor=[.5,.5], motion='织绣纹样悬空，沿中心缓慢旋转', mod='badge cropped to its woven border; surrounding mount removed'),
 dict(id='egret2-badge', oid=68894, path=B+'p02a2/68894.jpg', crop=[.10,.10,.90,.90], file='badge.png', target=900, alpha='square', kind='abstract', part='egret2-badge-pattern', title='Rank Badge with Egret', artist='Unidentified Chinese maker', date='early 18th century', color='#6a6a5a', anchor=[.5,.5], motion='织绣纹样悬空，沿中心缓慢旋转', mod='badge cropped to its woven border; surrounding mat removed'),
]

outs = [(w, build(w)) for w in WORKS]
for name, bg in [('P02a-contact-light', (239, 233, 220)), ('P02a-contact-dark', (24, 24, 22))]:
    c = Image.new('RGB', (4 * 420, 3 * 400 + 40), bg); d = ImageDraw.Draw(c)
    fg = (30, 28, 24) if name.endswith('light') else (238, 230, 214)
    d.text((16, 16), 'Graybox D085 · P02a · waterfalls + patterns', fill=fg)
    for i, (w, im) in enumerate(outs):
        im = im.copy(); im.thumbnail((390, 340))
        x = (i % 4) * 420 + (420 - im.width) // 2; y = (i // 4) * 400 + 40 + (340 - im.height) // 2
        c.paste(im, (x, y), im); d.text((x, y + im.height + 5), w['id'], fill=fg)
    c.save(os.path.join(EVID, name + '.png')); print('sheet', name)
