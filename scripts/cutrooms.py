"""Porta laterale, muri, tende e panni dai fogli su magenta.
Uso: python scripts/cutrooms.py <cartella immagini>"""
import os, sys
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(__file__), '..', 'assets', 'sprites')


def load(folder, start):
    name = [f for f in os.listdir(folder) if f.startswith(start)][0]
    a = np.array(Image.open(os.path.join(folder, name)).convert('RGB')).astype(int)
    r, g, b = a[..., 0], a[..., 1], a[..., 2]
    solid = ~((r - g > 90) & (b - g > 90))
    # via anche il primo pixel di contorno: e' mescolato col magenta
    p = np.pad(solid, 2)
    for dy, dx in ((0, 1), (0, -1), (1, 0), (-1, 0), (0, 2), (0, -2), (2, 0), (-2, 0)):
        solid &= p[2 + dy:p.shape[0] - 2 + dy, 2 + dx:p.shape[1] - 2 + dx]
    return np.dstack([a, solid * 255]).astype(np.uint8)


def runs(line, gap):
    used = np.nonzero(line)[0]
    cuts = np.nonzero(np.diff(used) > gap)[0]
    return [(p[0], p[-1] + 1) for p in np.split(used, cuts + 1)]


def pieces(a, gap):
    """Oggetti separati da colonne vuote, ciascuno ritagliato al suo contorno."""
    out = []
    for x0, x1 in runs(a[..., 3].sum(0) > 255 * 3, gap):
        part = a[:, x0:x1]
        ys = np.nonzero((part[..., 3].sum(1)) > 255 * 3)[0]
        out.append(part[ys[0]:ys[-1] + 1])
    return out


def save(name, a, height):
    im = Image.fromarray(a, 'RGBA')
    w = max(1, round(im.width * height / im.height))
    small = np.array(im.convert('RGBa').resize((w, height), Image.BOX).convert('RGBA'))
    small[..., 3] = np.where(small[..., 3] > 127, 255, 0)
    Image.fromarray(small, 'RGBA').save(os.path.join(OUT, name + '.png'))
    print(name, w, height)


def main(folder):
    closed, opened = pieces(load(folder, 'Pixel_art_saloon_door'), 40)
    save('porta_lato_chiusa', closed, 222)
    save('porta_lato_aperta', opened, 222)

    tiles = load(folder, 'Pixel_art_western_tile')
    h = tiles.shape[0]
    for theme, half in (('saloon', tiles[:h // 2]), ('strada', tiles[h // 2:])):
        top, face = pieces(half, 40)[:2]
        save('muro_cima_' + theme, top, 57)
        save('muro_fronte_' + theme, face, 72)

    cur = pieces(load(folder, 'Pixel_art_sprites_of_curtains'), 40)
    for name, part in zip(('tenda', 'tenda_stretta', 'telo', 'telo_stretto'), cur):
        save(name, part, 108)

    wash = pieces(load(folder, 'Western_roguelite_pixel_art_sprite'), 20)
    names = ('camicia', 'calzoni', 'mutandoni', 'lenzuolo', 'tovaglia', 'palo')
    scale = 72 / max(p.shape[0] for p in wash[:5])
    for name, part in zip(names, wash):
        save('panni_' + name, part, 96 if name == 'palo' else round(part.shape[0] * scale))


main(sys.argv[1])
