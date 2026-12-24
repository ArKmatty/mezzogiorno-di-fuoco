"""El Toro dal foglio su magenta: viste, camminata e carica.
Uso: python scripts/cuttoro.py <cartella immagini>"""
import os, sys
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from cutrooms import OUT, load, pieces, runs
from cutprops import shrink


def strip(name, imgs):
    """Figure affiancate, piedi sulla stessa riga."""
    h = max(132, max(i.height for i in imgs) + 4)
    sheet = Image.new('RGBA', (sum(i.width for i in imgs) + 12 * (len(imgs) + 1), h))
    x = 12
    for i in imgs:
        sheet.paste(i, (x, h - 2 - i.height))
        x += i.width + 12
    sheet.save(os.path.join(OUT, name + '.png'))
    print(name, sheet.size)


def main(folder):
    a = load(folder, 'Pixel_art_bull_sprite_sheet')
    rows = [pieces(a[y0:y1], 20) for y0, y1 in runs(a[..., 3].sum(1) > 255 * 3, 8)]
    assert [len(r) for r in rows] == [3, 4, 3], [len(r) for r in rows]
    k = 128 / rows[0][0].shape[0]
    small = [[shrink(p, height=round(p.shape[0] * k)) for p in r] for r in rows]
    strip('toro', small[0])
    strip('toro_walk', small[1])
    for name, img in zip(('windup', 'lunge', 'skid'), small[2]):
        img.save(os.path.join(OUT, 'toro_charge_' + name + '.png'))
        print(name, img.size)


main(sys.argv[1])
