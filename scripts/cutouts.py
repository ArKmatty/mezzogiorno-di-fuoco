#!/usr/bin/env python3
"""Ritaglia le immagini generate su sfondo bianco e le salva in assets/sprites (serve Pillow e numpy).
Uso: python scripts/cutouts.py CARTELLA     (poi node scripts/sprites.js e node scripts/build.js)
In SHEETS: inizio del nome del file scaricato, nomi delle figure da sinistra a destra, misura finale."""
import os
import sys
import numpy as np
from PIL import Image, ImageFilter

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sprites')


def outside(free):
    """Le celle libere collegate al bordo, riempite a tratti interi: una riga e una colonna alla volta."""
    reach = np.zeros(free.shape, bool)
    reach[[0, -1]] = reach[:, [0, -1]] = True
    reach &= free

    def runs(free, reach):
        # ogni tratto continuo di celle libere ha un numero; se una e' raggiunta, lo sono tutte
        start = free & ~np.pad(free, ((0, 0), (1, 0)))[:, :-1]
        label = np.cumsum(start).reshape(free.shape) * free
        hit = np.zeros(label.max() + 1, bool)
        hit[label[reach]] = True
        hit[0] = False
        return hit[label]

    while True:
        new = runs(free, reach)
        new = runs(free.T, new.T).T
        if np.array_equal(new, reach):
            return reach
        reach = new


def mask_of(rgb):
    """Sfondo: il quasi bianco raggiungibile dal bordo, piu' il bianco pieno rimasto nei buchi."""
    # anche l'alone grigio chiaro che certi generatori lasciano dietro le figure
    lo, hi = rgb.min(2).astype(int), rgb.max(2).astype(int)
    near = (lo > 228) | ((lo > 185) & (hi - lo < 16))
    return ~(outside(near) | (rgb.min(2) >= 240))


def blobs(mask):
    """Macchie collegate (su una griglia 4x4, basta e avanza): elenco di insiemi di celle."""
    small = mask[: mask.shape[0] // 4 * 4, : mask.shape[1] // 4 * 4]
    small = small.reshape(small.shape[0] // 4, 4, small.shape[1] // 4, 4).sum((1, 3)) > 3
    seen, found = ~small, []
    for y, x in zip(*np.nonzero(small)):
        if seen[y, x]:
            continue
        seen[y, x], todo, pts = True, [(y, x)], []
        while todo:
            a, b = todo.pop()
            pts.append((a, b))
            for i in range(max(0, a - 1), min(small.shape[0], a + 2)):
                for j in range(max(0, b - 1), min(small.shape[1], b + 2)):
                    if not seen[i, j]:
                        seen[i, j] = True
                        todo.append((i, j))
        found.append(np.array(pts))
    return small.shape, found


def cut(path, n):
    """Le n figure da sinistra a destra: le n macchie piu' grandi, piu' i pezzi staccati li' vicino."""
    rgb = np.array(Image.open(path).convert('RGB'))
    mask = mask_of(rgb)
    shape, found = blobs(mask)
    found.sort(key=len, reverse=True)
    main = found[:n]
    assert len(main) == n and len(main[-1]) > len(main[0]) // 12, 'figure attaccate o mancanti: ' + path
    groups = [[m] for m in main]

    def gap(a, b):
        d = np.maximum(0, np.maximum(a.min(0) - b.max(0), b.min(0) - a.max(0)))
        return float(np.hypot(*d))

    for piece in found[n:]:
        i = min(range(n), key=lambda k: gap(piece, main[k]))
        # lontano da tutto = sporco (es. il marchio del generatore in un angolo)
        if gap(piece, main[i]) < 25:
            groups[i].append(piece)
    out = []
    for g in sorted(groups, key=lambda g: g[0][:, 1].mean()):
        cells = np.zeros(shape, bool)
        pts = np.concatenate(g)
        cells[pts[:, 0], pts[:, 1]] = True
        big = np.zeros(mask.shape, bool)
        big[: shape[0] * 4, : shape[1] * 4] = cells.repeat(4, 0).repeat(4, 1)
        # 3 pixel di bordo in meno: via la sfumatura verso il bianco, i contorni veri sono molto piu' larghi
        own = np.array(Image.fromarray((mask & big).astype(np.uint8) * 255).filter(ImageFilter.MinFilter(7))) > 0
        # sbuccia il chiaro che tocca il trasparente (ombre bianche dietro le figure)
        pale = ~own | (rgb.min(2) > 218)
        own &= ~outside(pale)
        ys, xs = np.nonzero(own)
        rgba = Image.fromarray(np.dstack([rgb * own[..., None], own * 255]).astype(np.uint8))
        out.append(rgba.crop((int(xs.min()), int(ys.min()), int(xs.max()) + 1, int(ys.max()) + 1)))
    return out


def shrink(im, k):
    # RGBa: colore premoltiplicato, il bianco non sporca il bordo
    size = (max(1, round(im.width / k)), max(1, round(im.height / k)))
    a = np.array(im.convert('RGBa').resize(size, Image.Resampling.BOX).convert('RGBA'))
    a[..., 3] = np.where(a[..., 3] >= 128, 255, 0)
    out = np.array(Image.fromarray(a[..., :3]).quantize(64, dither=Image.Dither.NONE).convert('RGBA'))
    out[..., 3] = a[..., 3]
    out[a[..., 3] == 0] = 0
    return Image.fromarray(out)


def save(figures, name):
    """Una o piu' figure in fila, con i piedi sulla stessa linea."""
    gap = 12
    h = max(f.height for f in figures)
    sheet = Image.new('RGBA', (sum(f.width for f in figures) + gap * (len(figures) - 1) + 4, h + 4))
    x = 2
    for f in figures:
        sheet.paste(f, (x, 2 + h - f.height))
        x += f.width + gap
    sheet.save(os.path.join(OUT, name + '.png'), optimize=True)
    print(name, sheet.size)


# misura: ('h', n) = altezza della figura piu' alta, ('w', n) = larghezza della piu' larga
STRIPS = {  # piu' figure nello stesso file: camminate e viste
    'bandito_walk': ('bandito_walk', 4, ('h', 63)),
    'cecchino_walk': ('cecchino_walk', 4, ('h', 64)),
    'scudiero_walk': ('scudiero_walk', 4, ('h', 63)),
    'piromane_walk': ('piromane_walk', 4, ('h', 61)),
    'dinamitardo_walk': ('dinamitardo_walk', 4, ('h', 64)),
    'bandolero_walk': ('bandolero_walk', 4, ('h', 64)),
    'tiratore_walk': ('tiratore_walk', 4, ('h', 64)),
    'cane_walk': ('Gemini_Generated_Image_9770', 4, ('w', 80)),
    'lupo_walk': ('Pixel_art_animal_running', 4, ('w', 80)),
    'cavaliere_walk': ('Gemini_Generated_Image_0399', 4, ('w', 130)),
    'jefe_walk': ('Character_pixel_art_walking_cycle_a833', 4, ('h', 64)),
    'toro_walk': ('Gemini_Generated_Image_4939', 4, ('h', 128)),
    'reverendo_walk': ('Pixel_art_western_character_walking_b0e2', 4, ('h', 64)),
    'verdugo_walk': ('Gemini_Generated_Image_d57d', 4, ('h', 63)),
    'cuervo_walk': ('Character_walking_pixel_art_sprite_52ac', 4, ('h', 64)),
    'caricatore': ('Gemini_Generated_Image_e19f', 3, ('h', 76)),
    'arma_doppietta': ('Double-barreled', 1, ('w', 69)),
    'arma_winchester': ('Gemini_Generated_Image_edb8', 1, ('w', 69)),
    'arma_longcolt': ('Western_pixel_art_revolver', 1, ('w', 50)),
    'arma_gemelli': ('Gemini_Generated_Image_6dcd', 1, ('w', 42)),
    'arma_cannotto': ('Pixel_art_western_gun', 1, ('w', 50)),
}
# un file per figura; le misure sono in pixel del canvas (3 per unita' di gioco)
SHEETS = [
    ('Western_pixel_art_objects', [('item_dinamite', 'h', 45), ('item_molotov', 'h', 48), ('item_rotolante', 'h', 57)]),
    ('Gemini_Generated_Image_925b', [('item_cuore', 'w', 36), ('item_munizioni', 'w', 39)]),
    ('Pixel_art_wooden_chest', [('forziere_legno', 'w', 90), ('forziere_legno_aperto', 'w', 93)]),
    ('Gemini_Generated_Image_b7f9', [('forziere_oro', 'w', 90), ('forziere_oro_aperto', 'w', 93)]),
    ('Pixel_art_chest_closing', [('forziere_boss', 'w', 90), ('forziere_boss_aperto', 'w', 93)]),
    ('Gemini_Generated_Image_4fc5', [('prop_sedia', 'h', 66), ('prop_sgabello', 'h', 48), ('prop_bottiglia', 'h', 36)]),
    ('Wooden_trough', [('prop_abbeveratoio', 'w', 132), ('prop_fieno', 'w', 108)]),
    ('Gemini_Generated_Image_f6c7', [('prop_bancone_v', 'h', 390)]),
    ('Pixel_art_western_objects', [('prop_tavolo_giu', 'w', 102), ('prop_tavolo_taglio', 'h', 138), ('prop_carro_giu', 'w', 162)]),
    ('Gemini_Generated_Image_61a8', [('fac_finestra', 'h', 90), ('fac_lanterna', 'h', 69), ('fac_manifesto', 'h', 57)]),
    ('Empty_wooden_wall_rack', [('hub_rastrelliera', 'w', 198)]),
    ('Five_western', [('trofeo_sombrero', 'w', 39), ('trofeo_corna', 'w', 39), ('trofeo_libro', 'w', 33), ('trofeo_ascia', 'w', 36), ('trofeo_piuma', 'h', 42)]),
]


def main(folder):
    files = sorted(os.listdir(folder))

    def find(start):
        hit = [f for f in files if f.startswith(start)]
        assert hit, 'manca il file che inizia con ' + start
        return os.path.join(folder, hit[0])

    for name, (start, n, (axis, size)) in STRIPS.items():
        figs = cut(find(start), n)
        k = max(f.height if axis == 'h' else f.width for f in figs) / size
        save([shrink(f, k) for f in figs], name)
    for start, items in SHEETS:
        for fig, (name, axis, size) in zip(cut(find(start), len(items)), items):
            save([shrink(fig, (fig.height if axis == 'h' else fig.width) / size)], name)


if __name__ == "__main__":
    main(sys.argv[1])
