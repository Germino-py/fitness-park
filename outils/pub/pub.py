"""La scène de « Qui te montre les gestes ? » : lui jongle avec un haltère, elle n'est pas impressionnée ; la personne choisie vient au premier plan, pas contente.
Trois clips faits avec Google Flow (02/01/2027) à partir de nos deux mannequins. Leurs images sont attendues dans un dossier : b_00.png à b_39.png
(la boucle, 10 images par seconde), h_00.png et f_00.png à 31 (un choix, 95 ms entre deux images).
    python3 outils/pub/pub.py dossier      -> img/entree/pub-<b|h|f>.webp (animés) et pub-<b|h|f>-mini.webp (fixes)"""
import sys, numpy as np
from PIL import Image
D = sys.argv[1]
def lire(n):
    a = np.array(Image.open(f'{D}/{n}.png').convert('RGB')).astype(float); l = a.max(axis=2, keepdims=True)
    return Image.fromarray((a * np.clip((l - 9) / 9, 0, 1)).astype('uint8'))   # un vrai noir, sans le grain de la vidéo
def garder(nom, images, temps, boucle, fixe):
    images[0].save(f'img/entree/pub-{nom}.webp', save_all=True, append_images=images[1:], duration=temps, loop=boucle, quality=62, method=6, minimize_size=True)
    fixe.save(f'img/entree/pub-{nom}-mini.webp', quality=84, method=6)
b = [lire(f'b_{i:02d}') for i in range(40)]
garder('b', b, 92, 0, b[0])
for m, n in (('h', 29), ('f', 27)):   # elle s'arrête le doigt levé, avant de le pointer
    l = [lire(f'{m}_{i:02d}') for i in range(n)]
    garder(m, l, [66] * (n - 1) + [400], 1, l[-1])
