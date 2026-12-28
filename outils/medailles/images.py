"""Prépare les images de l'appli à partir des rendus de medaille.py.
   python3 outils/medailles/images.py <dossier des rendus>
   <nom>.png devient img/badges/<nom>.webp, et <nom>-00.png à <nom>-24.png deviennent <nom>-vif.webp, côte à côte."""
import os, sys
import numpy as np
from PIL import Image, ImageFilter
ici = os.path.join(os.path.dirname(os.path.abspath(__file__)), '../../img/badges'); dossier = sys.argv[1]; os.makedirs(ici, exist_ok=True)

def lueur(im, n):   # l'éclair chargé éclaire un peu la médaille autour de lui
    c = im.width; a = np.asarray(im).astype(int); y, x = np.mgrid[:c, :c]
    m = (a[..., 0] > 225) & (a[..., 2] < 110) & (a[..., 0] - a[..., 2] > 130) & (a[..., 3] > 200) & (np.hypot(x - c / 2, y - c / 2) < c * .29)
    l = Image.fromarray((m * 255).astype('uint8')).resize((c // 4, c // 4), Image.BILINEAR).filter(ImageFilter.GaussianBlur(c / 80)).resize((c, c), Image.BICUBIC)
    r = np.asarray(im).astype(float); g = np.asarray(l).astype(float)[..., None] / 255 * (.5 if n == 'eclair100' else .55) * (r[..., 3:] / 255)
    r[..., :3] = 255 - (255 - r[..., :3]) * (1 - g * np.array([255, 112, 20.]) / 255); return Image.fromarray(r.clip(0, 255).astype('uint8'))
def lire(f, n, c):
    im = Image.open(os.path.join(dossier, f)).convert('RGBA').resize((c, c), Image.LANCZOS); return lueur(im, n) if n.startswith('eclair') else im

for n in ['eclair1', 'eclair10', 'eclair50', 'eclair100', 'merci'] + [f'fondateur{k}' for k in range(1, 21)]:
    if os.path.exists(os.path.join(dossier, n + '.png')): lire(n + '.png', n, 480).save(os.path.join(ici, n + '.webp'), quality=86, method=6); print(n)
    if os.path.exists(os.path.join(dossier, n + '-24.png')):
        b = Image.new('RGBA', (340 * 25, 340))
        for i in range(25): b.paste(lire(f'{n}-{i:02d}.png', n, 340), (340 * i, 0))
        b.save(os.path.join(ici, n + '-vif.webp'), quality=68, method=6); print(n, 'en mouvement')
