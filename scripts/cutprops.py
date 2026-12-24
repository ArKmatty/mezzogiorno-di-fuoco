"""Porte, coperture, armi e personaggi del rifugio dai fogli su magenta.
Uso: python scripts/cutprops.py <cartella immagini>"""
import base64, io, os, re, sys
import numpy as np
from PIL import Image
sys.path.insert(0, os.path.dirname(__file__))
from cutrooms import OUT, load, pieces

ROOT = os.path.join(os.path.dirname(__file__), '..')


def shrink(a, width=None, height=None):
    im = Image.fromarray(a, 'RGBA')
    if width is None:
        width = max(1, round(im.width * height / im.height))
    if height is None:
        height = max(1, round(im.height * width / im.width))
    small = np.array(im.convert('RGBa').resize((width, height), Image.BOX).convert('RGBA'))
    small[..., 3] = np.where(small[..., 3] > 127, 255, 0)
    return Image.fromarray(small, 'RGBA')


def save(name, img):
    img.save(os.path.join(OUT, name + '.png'))
    print(name, img.size)


def main(folder):
    closed, opened = pieces(load(folder, 'Pixel_art_western_saloon_doorway'), 40)
    save('porta_chiusa', shrink(closed, 180, 93))
    save('porta_aperta', shrink(opened, 180, 93))

    for name, part in zip(('cop_casse', 'cop_pietra', 'cop_sacchi', 'cop_assi'),
                          pieces(load(folder, 'Pixel_art_western_obstacles'), 40)):
        save(name, shrink(part, width=max(96, round(part.shape[1] * 0.34))))

    for name, part in zip(('npc_viejo', 'npc_arsenale', 'npc_pianista', 'npc_sarto'),
                          pieces(load(folder, 'Pixel_art_characters'), 25)):
        save(name, shrink(part, height=132))

    guns = pieces(load(folder, 'Pixel_art_western_weapons'), 40)
    path = os.path.join(ROOT, 'js', 'sprites.js')
    code = open(path, encoding='utf8', newline='').read()
    # stesse larghezze di prima: l'impugnatura resta sulla mano
    for name, part in zip(('revolver', 'arma_doppietta', 'carabina'), guns):
        m = re.search(r"(\b%s: ')([A-Za-z0-9+/=]+)(')" % name, code)
        if m:
            old = Image.open(io.BytesIO(base64.b64decode(m.group(2))))
            buf = io.BytesIO()
            shrink(part, width=old.width).save(buf, 'PNG')
            code = code[:m.start(2)] + base64.b64encode(buf.getvalue()).decode() + code[m.end(2):]
            print('in sprites.js:', name, old.width)
        else:
            old = Image.open(os.path.join(OUT, name + '.png'))
            save(name, shrink(part, width=old.width))
    rifle = os.path.join(OUT, 'arma_winchester.png')
    save('arma_winchester', shrink(guns[2], width=Image.open(rifle).width))
    open(path, 'w', encoding='utf8', newline='').write(code)
    old = Image.open(os.path.join(OUT, 'item_dinamite.png'))
    save('item_dinamite', shrink(guns[3], width=old.width))


if __name__ == '__main__':
    main(sys.argv[1])
