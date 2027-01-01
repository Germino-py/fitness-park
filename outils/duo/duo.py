"""Le duo de la page d'entrée : notre développé couché animé, et une femme qui l'assure derrière lui.
La femme vient d'une image fixe créée avec ChatGPT à partir de nos deux mannequins (01/01/2027), sur fond noir, cadrée comme le banc.
    python3 outils/duo/duo.py femme.png      -> img/entree/duo.webp (animé) et img/entree/duo-mini.webp (fixe)"""
import sys, numpy as np
from PIL import Image, ImageFilter, ImageSequence
CADRE, ECH, DX, DY = (456, 54, 1032, 656), 1.0915, 457.8, 86.5   # la place du banc dans l'image de la femme
MAINS = (686, 236, 812, 284)   # ses mains passent devant le montant du banc, mais derrière la barre
f = np.array(Image.open(sys.argv[1]).convert('RGB')).astype(float)
f[:, :682] = 0; f[:, 890:] = 0; f[290:, :748] = 0; f[545:] = 0   # le tour de la page et le curseur
f = np.clip((f - 6) * 255 / 249, 0, 255)[CADRE[1]:CADRE[3], CADRE[0]:CADRE[2]]
w, h = CADRE[2] - CADRE[0], CADRE[3] - CADRE[1]
src = Image.open('img/gestes/couche-h.webp'); homme = []; temps = []
for s in ImageSequence.Iterator(src):
    temps.append(s.info.get('duration', 62)); r = s.convert('RGB'); r = r.resize((round(r.width * ECH), round(r.height * ECH)), Image.LANCZOS)
    p = Image.new('RGB', (w, h)); p.paste(r, (round(DX - CADRE[0]), round(DY - CADRE[1]))); homme.append(np.array(p).astype(float))
fixe = np.median(np.stack(homme[::3]), axis=0); im = []
x0, y0, x1, y1 = MAINS[0] - CADRE[0], MAINS[1] - CADRE[1], MAINS[2] - CADRE[0], MAINS[3] - CADRE[1]
flou = lambda m, r: np.array(m.filter(ImageFilter.GaussianBlur(r))).astype(float)[..., None] / 255
for p in homme:
    lum = p.max(axis=2); m = Image.fromarray(((lum > 15) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(5)).filter(ImageFilter.MinFilter(7)); a = flou(m, .8)
    bouge = Image.fromarray(((np.abs(p - fixe).max(axis=2) > 16) * 255).astype('uint8')).filter(ImageFilter.MaxFilter(7)).filter(ImageFilter.MinFilter(5)); b = flou(bouge, .8)
    main = (f.max(axis=2, keepdims=True) > 60).astype(float); zone = np.zeros_like(a); zone[y0:y1, x0:x1] = 1
    a = np.where(zone * main > 0, np.minimum(a, b), a)
    im.append(Image.fromarray(np.clip(np.maximum(p * a + f * (1 - a), p * (1 - zone * main)), 0, 255).astype('uint8')))
im[0].save('img/entree/duo.webp', save_all=True, append_images=im[1:], duration=temps, loop=0, quality=72, method=6, minimize_size=True)
im[0].save('img/entree/duo-mini.webp', quality=86, method=6)
