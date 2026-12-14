#!/usr/bin/env python3
"""P01-r2: closed wave crest, Red Fuji, Wright arched alcoves, Shitao ink line
art. Object-fitted masks only; no centre ellipses."""
import json, os, cv2
import numpy as np
from PIL import Image, ImageFilter, ImageDraw
from skimage import measure
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
LIB = os.path.join(ROOT, 'library')
EVID = os.path.join(ROOT, 'handoff', 'dsh', 'evidence', 'P01-r2')
os.makedirs(EVID, exist_ok=True)


def crop_frac(im, box):
    w, h = im.size
    x0, y0, x1, y1 = box
    return im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))


def largest(mask):
    mask = ndimage.binary_closing(mask, iterations=2)
    lbl, n = ndimage.label(mask)
    if n == 0:
        return mask
    sizes = ndimage.sum(mask, lbl, range(1, n + 1))
    return lbl == int(np.argmax(sizes)) + 1


def outline(a, tol=1.4):
    cs = measure.find_contours(a, .5)
    if not cs:
        return [[.05, .05], [.95, .05], [.95, .95], [.05, .95]]
    c = measure.approximate_polygon(max(cs, key=len), tolerance=tol)
    h, w = a.shape
    return [[round(float(np.clip(col / (w - 1), 0, 1)), 4), round(float(np.clip(row / (h - 1), 0, 1)), 4)] for row, col in c]


def save(folder, out, rgb, a, target):
    ys, xs = np.where(a > .02)
    pad = 8
    x0, x1 = max(0, xs.min() - pad), min(a.shape[1], xs.max() + pad + 1)
    y0, y1 = max(0, ys.min() - pad), min(a.shape[0], ys.max() + pad + 1)
    rgb, a = rgb[y0:y1, x0:x1], a[y0:y1, x0:x1]
    scale = target / max(a.shape)
    if abs(scale - 1) > .01:
        nw, nh = max(2, int(a.shape[1] * scale)), max(2, int(a.shape[0] * scale))
        rgb = np.asarray(Image.fromarray((np.clip(rgb, 0, 1) * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS), dtype=np.float32) / 255
        a = np.asarray(Image.fromarray((np.clip(a, 0, 1) * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS), dtype=np.float32) / 255
    rgba = np.dstack([np.clip(rgb * 255, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(os.path.join(folder, out), optimize=True)
    print(folder.split('/')[-1], (rgba.shape[1], rgba.shape[0]), os.path.getsize(os.path.join(folder, out)), 'alpha', round(float((a > .05).mean()), 3))
    return Image.fromarray(rgba, 'RGBA')


# 1) Great Wave crest: ink/blue mask, foam and paper excluded.
folder = os.path.join(LIB, 'hokusai-wave-crest')
im = crop_frac(Image.open(os.path.join(folder, 'plate.jpg')).convert('RGB'), [0.0, .06, .56, .80])
rgb = np.asarray(im, dtype=np.float32) / 255
hsv = np.asarray(im.convert('HSV'), dtype=np.float32)
hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
m = (((hue > 170) & (hue < 280) & (sat > .14)) | (val < .45))
m = largest(m)
a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.2)
crest = save(folder, 'crest.png', rgb, a, 1400)
doc = {
 'workId': 'hokusai-wave-crest',
 'title': 'Under the Wave off Kanagawa (The Great Wave), crest detail',
 'artist': 'Katsushika Hokusai', 'date': 'ca. 1830–32',
 'source': 'https://www.metmuseum.org/art/collection/search/39799',
 'license': 'CC0', 'rights': 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
 'credit': 'Katsushika Hokusai, Under the Wave off Kanagawa (The Great Wave), ca. 1830–32, The Metropolitan Museum of Art; image CC0; left crest isolated by its blue/ink edge, paper and sky removed.',
 'image': 'plate.jpg',
 'parts': [{'id': 'hokusai-wave-crest-detail', 'kind': 'water', 'file': 'crest.png', 'color': '#2f5f86',
            'anchor': [.5, .85], 'outline': outline(np.asarray(crest.getchannel('A'), dtype=np.float32) / 255),
            'motion': '浪峰沿 -X 方向倾倒，泡沫边缘可叠接'}]
}
json.dump(doc, open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

# 2) Red Fuji: red/dark silhouette; sky and clouds excluded.
folder = os.path.join(LIB, 'hokusai-red-fuji')
im = crop_frac(Image.open(os.path.join(folder, 'plate.jpg')).convert('RGB'), [.03, .02, .98, .96])
rgb = np.asarray(im, dtype=np.float32) / 255
hsv = np.asarray(im.convert('HSV'), dtype=np.float32)
hue, sat, val = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255, hsv[..., 2] / 255
m = (((hue < 40) | (hue > 340)) & (sat > .28) & (val > .16)) | (val < .34)
m = largest(m)
a = cv2.GaussianBlur(m.astype(np.float32), (0, 0), 1.5)
fuji = save(folder, 'fuji.png', rgb, a, 1400)
doc = {
 'workId': 'hokusai-red-fuji',
 'title': 'Fine Wind, Clear Weather (Red Fuji)', 'artist': 'Katsushika Hokusai', 'date': 'ca. 1830–32',
 'source': 'https://commons.wikimedia.org/wiki/File:Red_Fuji_southern_wind_clear_morning.jpg',
 'license': 'PD', 'rights': 'https://creativecommons.org/publicdomain/mark/1.0/',
 'credit': 'Katsushika Hokusai, Fine Wind, Clear Weather (Red Fuji), ca. 1830–32; Wikimedia Commons, public domain; red mountain isolated, blue sky and clouds removed.',
 'image': 'plate.jpg',
 'parts': [{'id': 'hokusai-red-fuji-peak', 'kind': 'mountain', 'file': 'fuji.png', 'color': '#b23a2c',
            'anchor': [.5, .95], 'outline': outline(np.asarray(fuji.getchannel('A'), dtype=np.float32) / 255),
            'motion': '远峰静止，随视点轻微视差'}]
}
json.dump(doc, open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

# 3) Wright arched alcoves: wash/ink key; paper and arch openings transparent.
folder = os.path.join(LIB, 'wright-alcoves')
im = crop_frac(Image.open(os.path.join(folder, 'plate.jpg')).convert('RGB'), [.03, .04, .97, .90])
rgb = np.asarray(im, dtype=np.float32) / 255
gray = rgb @ np.array([.299, .587, .114], dtype=np.float32)
g8 = Image.fromarray((np.clip(gray, 0, 1) * 255).astype(np.uint8), 'L')
bg = np.asarray(g8.filter(ImageFilter.GaussianBlur(40)), dtype=np.float32) / 255
a = np.clip((bg - gray - .03) / .20, 0, 1) ** .9
a[a < .16] = 0; a = (a > .16).astype(np.float32)
# remove border/paper
a[:int(.02 * a.shape[0]), :] = 0
a[:, :int(.02 * a.shape[1])] = 0
a = cv2.GaussianBlur(a, (0, 0), 1.0)
alc = save(folder, 'alcoves.png', rgb, a, 1500)
doc = {
 'workId': 'wright-alcoves',
 'title': 'Roman ruins with arched alcoves (Smaller Italian sketchbook, leaf 3 recto)',
 'artist': 'Joseph Wright of Derby', 'date': '1774–75',
 'source': 'https://www.metmuseum.org/art/collection/search/405722',
 'license': 'CC0', 'rights': 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
 'credit': 'Joseph Wright of Derby, Roman ruins with arched alcoves, 1774–75, The Metropolitan Museum of Art; image CC0; paper removed, arched openings left transparent.',
 'image': 'plate.jpg',
 'parts': [{'id': 'wright-alcoves-arches', 'kind': 'architecture', 'file': 'alcoves.png', 'color': '#8d877a',
            'anchor': [.5, .97], 'outline': outline(np.asarray(alc.getchannel('A'), dtype=np.float32) / 255),
            'motion': '拱洞可重复拼接，沿 +X 阵列'}]
}
json.dump(doc, open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

# 4) Shitao: Canny ink lines only, no paper wash.
folder = os.path.join(LIB, 'shitao-cliff')
im = crop_frac(Image.open(os.path.join(folder, 'plate.jpg')).convert('RGB'), [.06, .18, .48, .82])
rgb = np.asarray(im, dtype=np.float32) / 255
g = np.asarray(im.convert('L'), dtype=np.uint8)
edges = cv2.Canny(g, 40, 100) > 0
edges = ndimage.binary_dilation(edges, iterations=1)
lbl, n = ndimage.label(edges)
if n:
    sizes = ndimage.sum(edges, lbl, range(1, n + 1))
    edges = np.isin(lbl, [i + 1 for i, s in enumerate(sizes) if s > edges.size * .0003])
h, w = edges.shape
edges[:int(.22 * h), :int(.24 * w)] = 0
edges[int(.78 * h):, :int(.32 * w)] = 0
edges[int(.25 * h):int(.55 * h), :int(.16 * w)] = 0
hsv = np.asarray(im.convert('HSV'), dtype=np.float32)
hue, sat = hsv[..., 0] * 360 / 255, hsv[..., 1] / 255
red = ((hue < 25) | (hue > 335)) & (sat > .30)
edges[red] = False
a = cv2.GaussianBlur(edges.astype(np.float32), (0, 0), .7)
cliff = save(folder, 'cliff.png', rgb, a, 1000)
d = json.load(open(os.path.join(folder, 'work.json'), encoding='utf-8'))
d['parts'][0]['outline'] = outline(np.asarray(cliff.getchannel('A'), dtype=np.float32) / 255)
json.dump(d, open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)

# contact sheet
for name, bgc in [('P01-r2-contact-light', (239, 233, 220)), ('P01-r2-contact-dark', (24, 24, 22))]:
    c = Image.new('RGB', (4 * 420, 460), bgc); d = ImageDraw.Draw(c)
    fg = (30, 28, 24) if name.endswith('light') else (238, 230, 214)
    d.text((16, 16), 'Graybox D085 · P01-r2 · cleaned edges', fill=fg)
    for i, wid in enumerate(['hokusai-wave-crest', 'hokusai-red-fuji', 'wright-alcoves', 'shitao-cliff']):
        p = json.load(open(os.path.join(LIB, wid, 'work.json')))['parts'][0]
        im = Image.open(os.path.join(LIB, wid, p['file'])).convert('RGBA'); im.thumbnail((390, 350))
        x = i * 420 + (420 - im.width) // 2; y = 45 + (350 - im.height) // 2
        c.paste(im, (x, y), im); d.text((x, y + im.height + 5), wid, fill=fg)
    c.save(os.path.join(EVID, name + '.png')); print('sheet', name)
