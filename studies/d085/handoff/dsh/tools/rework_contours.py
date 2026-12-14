#!/usr/bin/env python3
"""Re-cut the mask-based assets along their actual object silhouettes.

For each work: tight box -> GrabCut at 600 px -> upscale mask -> feathered
alpha + contour at delivery resolution. No fixed ellipse / polygon masks.
"""
import json, os, cv2
import numpy as np
from PIL import Image, ImageDraw
from scipy import ndimage

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
LIB = os.path.join(ROOT, 'library')
EVID = os.path.join(ROOT, 'handoff', 'dsh', 'evidence', 'P01-r1')
os.makedirs(EVID, exist_ok=True)


def crop_frac(im, box):
    w, h = im.size
    x0, y0, x1, y1 = box
    return im.crop((int(x0 * w), int(y0 * h), int(x1 * w), int(y1 * h)))


def grabcut(im, rect_frac):
    small = im.copy(); small.thumbnail((600, 600))
    arr = np.asarray(small)
    h, w = arr.shape[:2]
    x0, y0, x1, y1 = rect_frac
    rect = (max(1, int(x0 * w)), max(1, int(y0 * h)), max(2, int((x1 - x0) * w)), max(2, int((y1 - y0) * h)))
    mask = np.zeros((h, w), np.uint8)
    bg, fg = np.zeros((1, 65), np.float64), np.zeros((1, 65), np.float64)
    cv2.grabCut(cv2.cvtColor(arr, cv2.COLOR_RGB2BGR), mask, rect, bg, fg, 6, cv2.GC_INIT_WITH_RECT)
    m = np.isin(mask, [cv2.GC_FGD, cv2.GC_PR_FGD]).astype(np.uint8) * 255
    up = Image.fromarray(m).resize(im.size, Image.LANCZOS)
    return np.asarray(up) > 120


def cleanup(mask):
    mask = ndimage.binary_fill_holes(mask)
    mask = ndimage.binary_closing(mask, iterations=2)
    mask = ndimage.binary_opening(mask, iterations=1)
    lbl, n = ndimage.label(mask)
    if n == 0:
        return mask
    sizes = ndimage.sum(mask, lbl, range(1, n + 1))
    return lbl == int(np.argmax(sizes)) + 1


def outline(mask):
    cs, _ = cv2.findContours(mask.astype(np.uint8), cv2.RETR_EXTERNAL, cv2.CHAIN_APPROX_SIMPLE)
    if not cs:
        return [[.05, .05], [.95, .05], [.95, .95], [.05, .95]]
    c = max(cs, key=cv2.contourArea)
    c = cv2.approxPolyDP(c, .0015 * cv2.arcLength(c, True), True)
    h, w = mask.shape
    return [[round(float(np.clip(p[0][0] / (w - 1), 0, 1)), 4), round(float(np.clip(p[0][1] / (h - 1), 0, 1)), 4)] for p in c]


def save(workId, out, crop, rect, target=1200, tint=None, preserve=True, masks=()):
    folder = os.path.join(LIB, workId)
    doc = json.load(open(os.path.join(folder, 'work.json'), encoding='utf-8'))
    src = Image.open(os.path.join(folder, 'plate.jpg')).convert('RGB')
    im = crop_frac(src, crop)
    mask = cleanup(grabcut(im, rect))
    for (mx0, my0, mx1, my1) in masks:
        h, w = mask.shape
        mask[int(my0 * h):int(my1 * h), int(mx0 * w):int(mx1 * w)] = False
    a = cv2.GaussianBlur(mask.astype(np.float32), (0, 0), 2.0)
    rgb = np.asarray(im, dtype=np.float32) / 255
    if tint:
        t = np.array(tint, dtype=np.float32)
        gray = rgb @ np.array([.299, .587, .114], dtype=np.float32)
        if preserve:
            rgb = np.clip(rgb * .55 + (t[None, None, :] * gray[..., None]) * .65, 0, 1)
        else:
            rgb = np.clip(t[None, None, :] * (.35 + .75 * gray[..., None]), 0, 1)
    ys, xs = np.where(a > .02)
    if len(xs):
        pad = 10
        x0, x1 = max(0, xs.min() - pad), min(a.shape[1], xs.max() + pad + 1)
        y0, y1 = max(0, ys.min() - pad), min(a.shape[0], ys.max() + pad + 1)
        rgb, a, mask = rgb[y0:y1, x0:x1], a[y0:y1, x0:x1], mask[y0:y1, x0:x1]
    scale = target / max(a.shape)
    if abs(scale - 1) > .01:
        nw, nh = max(2, int(a.shape[1] * scale)), max(2, int(a.shape[0] * scale))
        rgb = np.asarray(Image.fromarray((rgb * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS), dtype=np.float32) / 255
        a = np.asarray(Image.fromarray((a * 255).astype(np.uint8)).resize((nw, nh), Image.LANCZOS), dtype=np.float32) / 255
        mask = np.asarray(Image.fromarray((mask * 255).astype(np.uint8)).resize((nw, nh), Image.NEAREST)) > 127
    rgba = np.dstack([np.clip(rgb * 255, 0, 255), np.clip(a * 255, 0, 255)]).astype(np.uint8)
    Image.fromarray(rgba, 'RGBA').save(os.path.join(folder, out), optimize=True)
    doc['parts'][0]['file'] = out
    doc['parts'][0]['outline'] = outline(mask)
    json.dump(doc, open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(workId, (rgba.shape[1], rgba.shape[0]), os.path.getsize(os.path.join(folder, out)), 'alpha', round(float((a > .05).mean()), 3), 'outline', len(doc['parts'][0]['outline']))
    return Image.fromarray(rgba, 'RGBA')


jobs = [
    # workId, out, crop, grabcut box (fractions of crop), target, tint
    ('kandinsky-composition8', 'composition8.png', [.022, .03, .35, .47], [.02, .06, .78, .84], 1100, None),
    ('helena-water', 'water.png', [.01, .10, .99, .94], [.10, .14, .90, .80], 1400, None),
    ('constable-cloud', 'cloud.png', [.06, .07, .94, .93], [.04, .08, .96, .82], 1300, None),
    ('hiroshige-sea', 'sea.png', [.14, .60, .52, .86], [.02, .06, .98, .96], 1300, None),
    ('hiroshige-fuji', 'fuji.png', [.32, .08, .78, .50], [.08, .08, .96, .92], 1200, None),
]
for args in jobs:
    save(*args)

for name, bg in [('P01-r1-contact-light', (239, 233, 220)), ('P01-r1-contact-dark', (24, 24, 22))]:
    c = Image.new('RGB', (3 * 430, 2 * 400 + 50), bg); d = ImageDraw.Draw(c)
    fg = (30, 28, 24) if name.endswith('light') else (238, 230, 214)
    d.text((16, 16), 'Graybox D085 · P01-r1 · contour re-cuts', fill=fg)
    for i, (wid, out, *_ ) in enumerate(jobs):
        im = Image.open(os.path.join(LIB, wid, out)).convert('RGBA'); im.thumbnail((400, 330))
        x = (i % 3) * 430 + (430 - im.width) // 2; y = (i // 3) * 400 + 45 + (330 - im.height) // 2
        c.paste(im, (x, y), im); d.text((x, y + im.height + 6), wid, fill=fg)
    c.save(os.path.join(EVID, name + '.png')); print('sheet', name)
