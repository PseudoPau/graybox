#!/usr/bin/env python3
"""P02b material panels: full-frame plates, no cutout.

These are intentionally opaque rectangular materials (a floating board / drying
sheet in the scene), not transparent object assets. Every plate keeps its whole
picture, paper, mount and all.
"""
import json, os
import numpy as np
from PIL import Image, ImageDraw

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..', '..', '..'))
LIB = os.path.join(ROOT, 'library')
EVID = os.path.join(ROOT, 'handoff', 'dsh', 'evidence', 'P02b')
os.makedirs(EVID, exist_ok=True)
B = '/tmp/d085cand/p02b/'
M = 'https://www.metmuseum.org/art/collection/search/'

WORKS = [
 dict(id='hokusai-kanaya-fuji', src=B+'56365.jpg', title='Fuji Seen from Kanaya on the Tōkaidō', artist='Katsushika Hokusai', date='ca. 1830–32', oid=56365, kind='mountain', color='#8f9a8f', motion='整幅画面作为漂浮材质板，沿 Y 轴轻微晃动'),
 dict(id='hokusai-nakahara-fuji', src=B+'56384.jpg', title='Nakahara in Sagami Province', artist='Katsushika Hokusai', date='ca. 1830–32', oid=56384, kind='mountain', color='#8f9a7f', motion='整幅画面作为漂浮材质板，沿 X 轴缓慢平移'),
 dict(id='kano-mist', src=B+'45070.jpg', title='Landscape', artist='Kano Motonobu', date='16th century', oid=45070, kind='cloud', color='#8f8a7e', motion='整幅挂轴作为竖长材质板，像晾晒的布慢摆'),
 dict(id='hiroshige-mist', src=B+'36520.jpg', title='Morning Mist at Mishima', artist='Utagawa Hiroshige', date='ca. 1833', oid=36520, kind='cloud', color='#8f9a9a', motion='整幅画面作为横长材质板，雾带纹理缓慢流动'),
 dict(id='wright-ruins', src=B+'405720.jpg', title='Roman ruins (Smaller Italian sketchbook, leaf 1)', artist='Joseph Wright of Derby', date='1774–75', oid=405720, kind='architecture', color='#8d877a', motion='整幅素描作为材质板，像漂浮的旧纸'),
 dict(id='wright-buildings', src=B+'405728.jpg', title='Institutional buildings, a garden, and a church at Rome', artist='Joseph Wright of Derby', date='1774–75', oid=405728, kind='architecture', color='#8d877a', motion='整幅素描作为材质板，缓慢旋转'),
 dict(id='wright-street', src=B+'405729.jpg', title='Walled street and distant villa at Rome', artist='Joseph Wright of Derby', date='1774–75', oid=405729, kind='architecture', color='#8d877a', motion='整幅素描作为材质板，沿 Z 轴轻微摆动'),
 dict(id='wright-tower', src=B+'405730.jpg', title="Curved wall, round tower and distant villa, near St. Peter's at Rome", artist='Joseph Wright of Derby', date='1774–75', oid=405730, kind='architecture', color='#8d877a', motion='整幅素描作为材质板，缓慢旋转'),
]

out_imgs = []
for w in WORKS:
    folder = os.path.join(LIB, w['id']); os.makedirs(folder, exist_ok=True)
    src = Image.open(w['src']).convert('RGB')
    src.save(os.path.join(folder, 'plate.jpg'), quality=92)
    im = src.copy()
    im.thumbnail((1600, 1600), Image.LANCZOS)
    arr = np.asarray(im, dtype=np.uint8)
    rgba = np.dstack([arr, np.full(arr.shape[:2], 255, np.uint8)])
    Image.fromarray(rgba, 'RGBA').save(os.path.join(folder, 'material.png'), optimize=True)
    part = {
        'id': w['id'] + '-material', 'kind': w['kind'], 'file': 'material.png',
        'color': w['color'], 'anchor': [.5, .5],
        'outline': [[0, 0], [1, 0], [1, 1], [0, 1]],
        'motion': w['motion'],
        'usage': 'material',
        'material': 'full-frame plate, no cutout',
    }
    doc = {
        'workId': w['id'], 'title': w['title'], 'artist': w['artist'], 'date': w['date'],
        'source': M + str(w['oid']), 'license': 'CC0',
        'rights': 'https://www.metmuseum.org/about-the-met/policies-and-documents/open-access',
        'credit': f"{w['artist']}, {w['title']}, {w['date']}, The Metropolitan Museum of Art; image CC0; full plate preserved as an opaque material panel, not cut out.",
        'image': 'plate.jpg', 'parts': [part],
    }
    json.dump(doc, open(os.path.join(folder, 'work.json'), 'w', encoding='utf-8'), ensure_ascii=False, indent=2)
    print(w['id'], im.size, os.path.getsize(os.path.join(folder, 'material.png')))
    out_imgs.append((w, Image.fromarray(rgba, 'RGBA')))

for name, bg in [('P02b-materials-light', (239, 233, 220)), ('P02b-materials-dark', (24, 24, 22))]:
    c = Image.new('RGB', (4 * 420, 2 * 430 + 40), bg); d = ImageDraw.Draw(c)
    fg = (30, 28, 24) if name.endswith('light') else (238, 230, 214)
    d.text((16, 16), 'Graybox D085 · P02b · 8 material panels', fill=fg)
    for i, (w, im) in enumerate(out_imgs):
        im = im.copy(); im.thumbnail((390, 360))
        x = (i % 4) * 420 + (420 - im.width) // 2; y = (i // 4) * 430 + 40 + (360 - im.height) // 2
        c.paste(im, (x, y), im); d.text((x, y + im.height + 5), w['id'], fill=fg)
    c.save(os.path.join(EVID, name + '.png')); print('sheet', name)
