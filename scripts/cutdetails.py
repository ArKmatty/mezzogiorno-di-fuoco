"""Barricate del saloon, porte nel muro sottile e dettagli del pavimento.
Uso: python scripts/cutdetails.py <cartella immagini>"""
import os, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from cutrooms import OUT, load, pieces, runs


def rows(a, gap):
    """Fasce orizzontali separate da righe vuote."""
    return [a[y0:y1] for y0, y1 in runs(a[..., 3].sum(1) > 255 * 3, gap)]


def shrink(a, width, hard=True):
    im = Image.fromarray(a, 'RGBA')
    height = max(1, round(im.height * width / im.width))
    small = np.array(im.convert('RGBa').resize((width, height), Image.BOX).convert('RGBA'))
    if hard:
        small[..., 3] = np.where(small[..., 3] > 127, 255, 0)
    return Image.fromarray(small, 'RGBA')


def save(name, img):
    img.save(os.path.join(OUT, name + '.png'))
    print(name, img.size)


def despill(a, k=1.0):
    """Toglie il rosa rimasto ai bordi: legno, terra e paglia non hanno mai piu blu che verde."""
    a = a.copy()
    a[..., 2] = np.minimum(a[..., 2], (a[..., 1].astype(float) * k).astype(np.uint8))
    return a


def erode(a, n):
    solid = a[..., 3] > 127
    for _ in range(n):
        p = np.pad(solid, 1)
        solid = p[1:-1, 1:-1] & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]
    out = a.copy()
    out[..., 3] = np.where(solid, 255, 0)
    return out


def unmix(folder, start):
    """Per i segni sfumati (orme, solchi, segatura): trasparenza ricavata da quanto magenta si vede."""
    name = [f for f in os.listdir(folder) if f.startswith(start)][0]
    c = np.array(Image.open(os.path.join(folder, name)).convert('RGB')).astype(float)
    # nei marroni il blu sta circa 30 sotto il verde: il resto e' magenta che traspare
    mag = np.minimum(c[..., 0] - c[..., 1], c[..., 2] - c[..., 1])
    alpha = np.clip((255 - mag) / 285, 0, 1)
    alpha[alpha < 0.12] = 0
    safe = np.maximum(alpha, 0.12)[..., None]
    colour = np.clip((c - (1 - safe) * np.array([255.0, 0.0, 255.0])) / safe, 0, 255)
    return np.dstack([colour, alpha * 255]).astype(np.uint8)


def main(folder):
    bars = load(folder, 'Pixel_art_western_sprites')
    top, bottom = rows(bars, 40)[:2]
    for (name, width), part in zip((('cop_banco_lungo', 420), ('cop_banco_corto', 282)), pieces(top, 40)):
        save(name, shrink(part, width))
    for (name, width), part in zip((('cop_panca', 282), ('cop_catasta', 282)), pieces(bottom, 40)):
        save(name, shrink(part, width))

    doors = load(folder, 'Pixel_art_western_doorway')
    closed_band, open_band = rows(doors, 60)[:2]
    closed = despill(pieces(closed_band, 400)[0])
    # sotto la soglia della porta aperta c'e' un alone sfumato sul magenta: si taglia all'altezza della chiusa
    opened = despill(open_band[:closed.shape[0]])
    # le ultime righe della porta aperta sono gia' alone: via da entrambe
    closed, opened = closed[:-7], opened[:-7]
    xs = np.nonzero(opened[..., 3].sum(0) > 255 * 3)[0]
    save('porta_sottile_chiusa', shrink(closed, 240))
    save('porta_sottile_aperta', shrink(opened[:, xs[0]:xs[-1] + 1], 240))

    hard = load(folder, 'Pixel_art_western_floor')
    soft = unmix(folder, 'Pixel_art_western_floor')
    h, w = hard.shape[:2]
    # griglia 4 x 3 del foglio; il tappeto occupa le ultime due celle
    cells = (
        ('dec_orme', 0, 0, 1, 162, True), ('dec_solchi', 1, 0, 1, 210, True), ('dec_crepe', 2, 0, 1, 168, False), ('dec_sassi', 3, 0, 1, 108, True),
        ('dec_ciuffo', 0, 1, 1, 84, True), ('dec_macchia', 1, 1, 1, 108, False), ('dec_carte', 2, 1, 1, 132, False), ('dec_assi', 3, 1, 1, 126, False),
        ('dec_bossoli', 0, 2, 1, 60, False), ('dec_segatura', 1, 2, 1, 150, True), ('dec_tappeto', 2, 2, 2, 288, False),
    )
    for name, col, row, span, width, blur in cells:
        box = (slice(row * h // 3, (row + 1) * h // 3), slice(col * w // 4, (col + span) * w // 4))
        part = (soft if blur else hard)[box]
        if name != 'dec_carte':
            part = despill(part, 1.0 if name == 'dec_sassi' else 0.85 if blur else 0.95)
        if name in ('dec_crepe', 'dec_macchia', 'dec_assi', 'dec_tappeto'):
            part = erode(part, 4)
        if name == 'dec_macchia':
            # marrone da whisky: piu' rossa sembrerebbe sangue
            part[..., 0] = np.minimum(part[..., 0], (part[..., 1].astype(float) * 1.6).clip(0, 255).astype(np.uint8))
        mask = part[..., 3] > 40
        ys, xs = np.nonzero(mask.sum(1) > 2)[0], np.nonzero(mask.sum(0) > 2)[0]
        save(name, shrink(part[ys[0]:ys[-1] + 1, xs[0]:xs[-1] + 1], width, hard=not blur))


if __name__ == '__main__':
    main(sys.argv[1])
