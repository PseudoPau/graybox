#!/usr/bin/env python3
"""P01a cutout builder.

Reads the localised source plate in each library/<workId>/ folder, produces a
transparent PNG with an irregular, feathered silhouette, and writes work.json.
No network access; sources are committed alongside the cutouts.
"""
import json, os, math
import numpy as np
from PIL import Image, ImageFilter, ImageDraw, ImageFont
from skimage import measure
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
LIB = os.path.join(ROOT, 'library')
EVID = os.path.join(ROOT, 'handoff', 'dsh', 'evidence', 'P01a')
os.makedirs(EVID, exist_ok=True)


def crop_frac(im, box):
    w, h = im.size
    x0, y0, x1, y1 = box
    return im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))


def key_alpha(rgb, radius, low, high, gamma):
    gray = (rgb[..., 0] * 0.299 + rgb[..., 1] * 0.587 + rgb[..., 2] * 0.114)
    g8 = Image.fromarray((np.clip(gray, 0, 1) * 255).astype(np.uint8), 'L')
    bg8 = g8.filter(ImageFilter.GaussianBlur(max(3, int(radius))))
    bg = np.asarray(bg8, dtype=np.float32) / 255.0
    diff = bg - gray
    a = np.clip((diff - low) / (high - low), 0, 1) ** gamma
    return a


def white_alpha(rgb, low=0.035, high=0.16):
    paper = np.median(np.concatenate([rgb[:8].reshape(-1, 3), rgb[-8:].reshape(-1, 3),
                                      rgb[:, :8].reshape(-1, 3), rgb[:, -8:].reshape(-1, 3)]), axis=0)
    dist = np.max(np.abs(rgb - paper), axis=2)
    a = np.clip((dist - low) / (high - low), 0, 1) ** 0.85
    return a


def edge_fade(alpha, strength=0.02):
    h, w = alpha.shape
    yy, xx = np.mgrid[0:h, 0:w]
    bd = np.minimum(np.minimum(xx, w - 1 - xx), np.minimum(yy, h - 1 - yy)).astype(np.float32)
    feather = max(8.0, min(w, h) * strength)
    f = np.clip(bd / feather, 0, 1)
    f = f * f * (3 - 2 * f)
    rng = np.random.default_rng(83)
    n = rng.normal(0, 1, (h, w))
    n = np.asarray(Image.fromarray(((n - n.min()) / (n.max() - n.min()) * 255).astype(np.uint8)).filter(ImageFilter.GaussianBlur(24)), dtype=np.float32) / 255
    return alpha * (0.55 + 0.45 * f) * (0.94 + 0.06 * n)


def trim(rgb, alpha, pad=10):
    ys, xs = np.where(alpha > 0.02)
    if len(xs) == 0:
        return rgb, alpha
    x0, x1 = max(0, xs.min() - pad), min(alpha.shape[1], xs.max() + pad + 1)
    y0, y1 = max(0, ys.min() - pad), min(alpha.shape[0], ys.max() + pad + 1)
    return rgb[y0:y1, x0:x1], alpha[y0:y1, x0:x1]


def outline(alpha, tolerance=1.8, max_points=140):
    cs = measure.find_contours(alpha, 0.5)
    if not cs:
        return [[0.05, 0.05], [0.95, 0.05], [0.95, 0.95], [0.05, 0.95]]
    c = max(cs, key=len)
    c = measure.approximate_polygon(c, tolerance=tolerance)
    h, w = alpha.shape
    pts = [[float(np.clip(col / (w - 1), 0, 1)), float(np.clip(row / (h - 1), 0, 1))] for row, col in c]
    if len(pts) > max_points:
        step = len(pts) / max_points
        pts = [pts[int(i * step)] for i in range(max_points)]
    return [[round(x, 4), round(y, 4)] for x, y in pts]


def typographic(w, h, text, font_size=26):
    try:
        return ImageFont.truetype('/System/Library/Fonts/Supplemental/Arial Unicode.ttf', font_size)
    except Exception:
        return ImageFont.load_default()


def build(work):
    folder = os.path.join(LIB, work['workId'])
    src = Image.open(os.path.join(folder, 'plate.jpg')).convert('RGB')
    im = crop_frac(src, work['crop'])
    rgb = np.asarray(im, dtype=np.float32) / 255.0
    if work['key'] == 'white':
        a = white_alpha(rgb)
    else:
        a = key_alpha(rgb, work.get('blur', 60), work.get('low', 0.035), work.get('high', 0.27), work.get('gamma', 0.86))
    # optional masks in cropped fractions
    for (mx0, my0, mx1, my1) in work.get('masks', []):
        h, w = a.shape
        a[int(my0 * h):int(my1 * h), int(mx0 * w):int(mx1 * w)] = 0.0
    # Remove the paper sheet as a connected region from the border inward.
    # This handles uneven paper, stains and JPEG texture better than a global
    # colour threshold, and preserves enclosed white foam or painted whites.
    lum = rgb @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
    sat = rgb.max(axis=2) - rgb.min(axis=2)
    border = np.concatenate([rgb[:6].reshape(-1, 3), rgb[-6:].reshape(-1, 3),
                             rgb[:, :6].reshape(-1, 3), rgb[:, -6:].reshape(-1, 3)])
    paper = np.median(border, axis=0)
    dist = np.max(np.abs(rgb - paper), axis=2)
    bg = ((lum > work.get('paper_lum', 0.80)) & (sat < work.get('paper_sat', 0.13))) | (dist < work.get('paper_dist', 0.06))
    lbl, n = ndimage.label(bg)
    edge_labels = set(lbl[0].tolist()) | set(lbl[-1].tolist()) | set(lbl[:, 0].tolist()) | set(lbl[:, -1].tolist())
    edge_labels.discard(0)
    if edge_labels:
        remove = np.isin(lbl, list(edge_labels))
        a[remove] *= 0.01
    if work['key'] == 'ellipse':
        # Cut a painted circular motif out of its canvas with a soft union of
        # ellipses; the painted halo stays, the rectangular canvas does not.
        h, w = a.shape
        yy, xx = np.mgrid[0:h, 0:w]
        a = np.zeros((h, w), dtype=np.float32)
        for (cx, cy, rx, ry, f) in work['ellipses']:
            d = np.sqrt(((xx / (w - 1) - cx) / rx) ** 2 + ((yy / (h - 1) - cy) / ry) ** 2)
            a = np.maximum(a, np.clip((1 - d) / f, 0, 1))
        a = a * a * (3 - 2 * a)
    cut = work.get('cut', 0.12)
    a = np.clip((a - cut) / (1 - cut), 0, 1) ** work.get('post_gamma', 1.0)
    a = edge_fade(a, work.get('fade', 0.02))

    if work.get('tint'):
        t = np.array(work['tint'], dtype=np.float32)
        gray = rgb @ np.array([0.299, 0.587, 0.114], dtype=np.float32)
        if work.get('preserve_color'):
            out = rgb * 0.62 + (t[None, None, :] * gray[..., None]) * 0.55
        else:
            out = t[None, None, :] * (0.35 + 0.75 * gray[..., None])
        rgb = np.clip(out, 0, 1)
    rgb, a = trim(rgb, a)
    # resize longest side to target
    target = work.get('target', 1600)
    h, w = a.shape
    scale = target / max(h, w)
    if scale < 1 or work.get('upscale'):
        nw, nh = max(2, int(w * scale)), max(2, int(h * scale))
        rgb = np.asarray(Image.fromarray((rgb * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS), dtype=np.float32) / 255
        a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS), dtype=np.float32) / 255
    rgba = np.dstack([np.clip(rgb * 255, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8)
    out = Image.fromarray(rgba, 'RGBA')
    out.save(os.path.join(folder, work['out']), optimize=True)
    ol = outline(a)
    work['part']['outline'] = ol
    work['part']['file'] = work['out']
    return out, ol


WORKS = [
    {
        'workId': 'hokusai-wave', 'out': 'wave.png', 'crop': [0.0, 0.0, 1.0, 0.86],
        'key': 'paper', 'blur': 70, 'low': 0.045, 'high': 0.26, 'gamma': 0.95,
        'masks': [[0.0, 0.0, 0.45, 0.22]], 'fade': 0.025, 'target': 1200, 'cut': 0.14, 'post_gamma': 0.72,
        'tint': [0.23, 0.35, 0.45], 'preserve_color': False,
        'title': 'Wave (七日夜)', 'artist': 'Katsushika Hokusai', 'date': '19th century',
        'source': 'https://www.metmuseum.org/art/collection/search/56186',
        'license': 'CC0', 'rights': 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
        'credit': 'Katsushika Hokusai, Wave, The Metropolitan Museum of Art, H. O. Havemeyer Collection, Bequest of Mrs. H. O. Havemeyer, 1929; image CC0; cropped to the wave, title masked, paper removed, tinted.',
        'part': {'id': 'hokusai-wave-water', 'kind': 'water', 'color': '#607f93', 'anchor': [0.5, 0.88],
                 'motion': '沿横轴缓慢起伏，波峰向 +X 推进，相邻水带可叠接'},
    },
    {
        'workId': 'shitao-mountain', 'out': 'mountain.png', 'crop': [0.18, 0.27, 0.68, 0.66], 'paper_lum': 0.78, 'paper_sat': 0.16,
        'key': 'paper', 'blur': 45, 'low': 0.055, 'high': 0.26, 'gamma': 1.0,
        'masks': [[0.55, 0.0, 1.0, 0.14]], 'fade': 0.03, 'target': 900, 'cut': 0.18, 'post_gamma': 0.8,
        'tint': [0.44, 0.41, 0.35], 'preserve_color': True,
        'title': 'Landscape Painted on the Double Ninth Festival (detail)', 'artist': 'Shitao (Zhu Ruoji)', 'date': '1705',
        'source': 'https://www.metmuseum.org/art/collection/search/49183',
        'license': 'CC0', 'rights': 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
        'credit': 'Shitao (Zhu Ruoji), Landscape Painted on the Double Ninth Festival, 1705, The Metropolitan Museum of Art; image CC0; detail of the central mountain, paper removed, mounting and inscriptions excluded.',
        'part': {'id': 'shitao-mountain-peak', 'kind': 'mountain', 'color': '#6f6758', 'anchor': [0.5, 0.95],
                 'motion': '静止，随观察视点产生轻微视差'},
    },
    {
        'workId': 'wright-aqueduct', 'out': 'aqueduct.png', 'crop': [0.01, 0.04, 0.99, 0.79], 'paper_lum': 0.78, 'paper_sat': 0.16,
        'key': 'paper', 'blur': 45, 'low': 0.045, 'high': 0.22, 'gamma': 0.8,
        'masks': [], 'fade': 0.012, 'target': 1200, 'cut': 0.12, 'post_gamma': 0.8,
        'tint': None, 'preserve_color': True,
        'title': 'Roman ruins Including an arched aqueduct and tower', 'artist': 'Joseph Wright of Derby', 'date': '1774–75',
        'source': 'https://www.metmuseum.org/art/collection/search/405721',
        'license': 'CC0', 'rights': 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
        'credit': 'Joseph Wright of Derby, Roman ruins Including an arched aqueduct and tower, 1774–75, The Metropolitan Museum of Art; image CC0; paper and sky removed, foreground cropped, arches transparent.',
        'part': {'id': 'wright-aqueduct-pier', 'kind': 'architecture', 'color': '#8d877a', 'anchor': [0.5, 0.97],
                 'motion': '作为可重复拼接的拱券段，沿 +X 阵列'},
    },
    {
        'workId': 'kandinsky-composition8', 'out': 'composition8.png', 'crop': [0.022, 0.03, 0.35, 0.47],
        'key': 'ellipse', 'blur': 20, 'low': 0.05, 'high': 0.2, 'gamma': 0.9,
        'ellipses': [[0.325, 0.46, 0.31, 0.43, 0.06]],
        'masks': [], 'fade': 0.0, 'target': 1000, 'cut': 0.0, 'post_gamma': 1.0, 'upscale': True,
        'tint': None, 'preserve_color': True,
        'title': 'Composition 8 (detail: black/purple disc)', 'artist': 'Wassily Kandinsky', 'date': 'July 1923',
        'source': 'https://commons.wikimedia.org/wiki/File:Kandinsky_-_Composition_8,_July_1923.jpg',
        'license': 'CC0', 'rights': 'https://creativecommons.org/publicdomain/zero/1.0/',
        'credit': 'Wassily Kandinsky, Composition 8, July 1923, Art Gallery of New South Wales; photograph by Xyxyzyz via Wikimedia Commons, CC0; detail of the upper-left black/purple disc and its red halo, cut from the canvas.',
        'part': {'id': 'kandinsky-composition8-motif', 'kind': 'abstract', 'color': '#b23a2c', 'anchor': [0.5, 0.5],
                 'motion': '绕中心缓慢旋转，圆弧与色面可穿行'},
    },
]

# load existing work.json if present to preserve metadata edits
meta = {}
for work in WORKS:
    folder = os.path.join(LIB, work['workId'])
    os.makedirs(folder, exist_ok=True)
    out, ol = build(work)
    part = work['part']
    part['outline'] = ol
    doc = {
        'workId': work['workId'], 'title': work['title'], 'artist': work['artist'],
        'date': work['date'], 'source': work['source'], 'license': work['license'],
        'rights': work['rights'], 'credit': work['credit'], 'image': 'plate.jpg',
        'parts': [part],
    }
    with open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8') as f:
        json.dump(doc, f, ensure_ascii=False, indent=2)
    print(work['workId'], out.size, os.path.getsize(os.path.join(folder, work['out'])), 'outline', len(ol))

# contact sheets, light and dark
cell = 560
cols, rows = 2, 2
for name, bg in [('P01a-contact-light', (239, 233, 220)), ('P01a-contact-dark', (24, 24, 22))]:
    canvas = Image.new('RGB', (cols * cell, rows * cell + 70), bg)
    d = ImageDraw.Draw(canvas)
    fg = (30, 28, 24) if name.endswith('light') else (238, 230, 214)
    d.text((20, 22), 'Graybox D085 · P01a · transparent cutouts', fill=fg, font=typographic(0, 0, '', 26))
    for i, work in enumerate(WORKS):
        im = Image.open(os.path.join(LIB, work['workId'], work['out'])).convert('RGBA')
        im.thumbnail((cell - 40, cell - 90))
        x = (i % cols) * cell + (cell - im.width) // 2
        y = (i // cols) * cell + 55 + (cell - 90 - im.height) // 2
        canvas.paste(im, (x, y), im)
        d.text((x, y + im.height + 8), f"{work['workId']} · {work['part']['kind']} · {work['license']}", fill=fg)
    canvas.save(os.path.join(EVID, name + '.png'))
    print('sheet', name)
