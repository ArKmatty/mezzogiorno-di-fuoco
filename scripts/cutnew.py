"""Eroe, icone e grafica dei menu dai fogli generati. Uso: python scripts/cutnew.py <cartella immagini>"""
import base64, io, os, re, sys, tempfile
import numpy as np
from PIL import Image
from cutouts import OUT, cut, mask_of, outside, shrink, save

ICONS = ['cuore grilletto ricarica stivali schivata calibro perforante',
         'mira sangue frenesia riflesso fortuna rimbalzo ultimo',
         'tuffo fuoco lazo dinamite carta goccia moneta']
FACES = ['davanti', 'lato', 'dietro']
SPRITES_JS = os.path.join(os.path.dirname(__file__), '..', 'js', 'sprites.js')


def icons(path):
    """Le icone chiare (piuma, fulmine) non vanno bucate: si toglie solo il bianco che arriva dal bordo."""
    im = np.array(Image.open(path).convert('RGB'))
    h = im.shape[0] / 3
    for r, line in enumerate(ICONS):
        row = im[round(r * h):round((r + 1) * h)]
        own = ~outside(row.min(2) >= 236)
        used = np.nonzero(own.sum(0) > 2)[0]
        # sette gruppi di colonne: si taglia nei sei vuoti piu' larghi
        jumps = np.diff(used)
        cuts = np.sort(np.argsort(jumps)[-6:])
        for name, part in zip(line.split(), np.split(used, cuts + 1)):
            x0, x1 = part[0], part[-1] + 1
            ys = np.nonzero(own[:, x0:x1].any(1))[0]
            box = (slice(ys[0], ys[-1] + 1), slice(x0, x1))
            solid = own[box]
            if name in ('lazo', 'mira', 'grilletto'):
                solid = solid & (row[box].min(2) < 244)  # il bianco chiuso dentro l'anello
            fig = Image.fromarray(np.dstack([row[box] * solid[..., None], solid * 255]).astype(np.uint8))
            save([shrink(fig, max(fig.size) / 126)], 'icon_' + name)


def main(folder):
    files = os.listdir(folder)
    find = lambda start: os.path.join(folder, [f for f in files if f.startswith(start)][0])

    def rows(path, n_rows, n):
        im = Image.open(path).convert('RGB')
        h = im.height / n_rows
        out = []
        for r in range(n_rows):
            tmp = os.path.join(tempfile.gettempdir(), 'riga.png')
            im.crop((0, round(r * h), im.width, round((r + 1) * h))).save(tmp)
            out.append(cut(tmp, n))
        return out

    # ---- eroe: camminata in base64 dentro js/sprites.js (funziona anche col doppio clic) ----
    walk = rows(find('Pixel_art_walk_cycle_sprite_003e'), 3, 4)
    k = float(np.median([f.height for f in walk[1]])) / 66
    png = {}
    for face, figs in zip(FACES, walk):
        small = [shrink(f, k) for f in figs]
        # i fotogrammi si allineano sul poncho: sciarpa e gambe cambiano la sagoma
        mid = []
        for f in small:
            a = np.array(f).astype(int)
            blue = (a[..., 3] > 0) & (a[..., 2] > a[..., 0] + 30)
            mid.append(int(round(np.nonzero(blue)[1].mean())))
        half = max(max(m, f.width - m) for m, f in zip(mid, small)) + 1
        h = max(f.height for f in small)
        for i, (m, f) in enumerate(zip(mid, small)):
            c = Image.new('RGBA', (half * 2, h))
            c.paste(f, (half - m, h - f.height))
            buf = io.BytesIO()
            c.save(buf, 'PNG', optimize=True)
            png['eroe_%s%d' % (face, i)] = base64.b64encode(buf.getvalue()).decode()
        png['eroe_' + face] = png['eroe_%s0' % face]
        print('eroe', face, half * 2, h)
    js = open(SPRITES_JS, encoding='utf-8', newline='').read()
    for name, data in png.items():
        js, n = re.subn(r"(\b%s: ')[^']+'" % name, lambda m: m.group(1) + data + "'", js)
        assert n == 1, name
    # la manica rossa del braccio diventa azzurra come il poncho
    old = re.search(r"\bbraccio: '([^']+)'", js).group(1)
    a = np.array(Image.open(io.BytesIO(base64.b64decode(old))).convert('RGBA')).astype(float)
    red = (a[..., 0] > a[..., 1] * 1.6) & (a[..., 0] > a[..., 2] * 1.4)
    v = a[..., 0][red] / 168
    a[red, :3] = np.clip(np.outer(v, [43, 135, 168]), 0, 255)
    buf = io.BytesIO()
    Image.fromarray(a.astype(np.uint8)).save(buf, 'PNG')
    js = js.replace(old, base64.b64encode(buf.getvalue()).decode())
    open(SPRITES_JS, 'w', encoding='utf-8', newline='').write(js)

    # capriola: stessa scala di disegno, ma 3 pixel per unita' invece di 2 per pixel
    for face, figs in zip(FACES, rows(find('Pixel_art_dodge_roll'), 3, 4)):
        save([shrink(f, k / 2) for f in figs], 'eroe_roll_' + face)

    icons(find('Western_roguelite_pixel_art_icons'))

    top, bottom = rows(find('Western_video_game_pixel_UI'), 2, 3)
    save([shrink(top[0], top[0].width / 360)], 'ui_panel')
    save([shrink(top[1], top[1].width / 600)], 'ui_button')
    save([shrink(top[2], top[2].width / 600)], 'ui_button_sel')
    save([shrink(bottom[1], bottom[1].width / 600)], 'ui_ribbon')

    logo = np.array(Image.open(find('Gemini_Generated_Image_9acb')).convert('RGB'))
    own = mask_of(logo)
    ys, xs = np.nonzero(own)
    rgba = Image.fromarray(np.dstack([logo * own[..., None], own * 255]).astype(np.uint8))
    rgba = rgba.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1))
    save([shrink(rgba, rgba.width / 900)], 'ui_logo')

    bg = Image.open(find('Gunslinger_standing_in_frontier')).convert('RGB').resize((1920, 1080), Image.Resampling.LANCZOS)
    bg.quantize(160, dither=Image.Dither.NONE).convert('RGBA').save(os.path.join(OUT, 'ui_bg.png'), optimize=True)


if __name__ == '__main__':
    main(sys.argv[1])
