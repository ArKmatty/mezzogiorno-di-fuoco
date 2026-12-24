#!/usr/bin/env python3
"""Ambienti per piano (serve Pillow e numpy).
Uso: python scripts/environments.py CARTELLA     (poi node scripts/sprites.js e node scripts/build.js)
Pavimenti 512x512 e pareti 320x320 a file intero; ripari, arredi e segni ritagliati dai fogli."""
import os
import sys
import numpy as np
from PIL import Image, ImageStat
from cutouts import cut, shrink, mask_of, OUT

# inizio del nome del file scaricato
TILES = {
    'amb_paese_pav_int': 'Saloon_wooden_floor', 'amb_paese_pav_est': 'Ochre_sand_road',
    'amb_gola_pav_int': 'Ochre_mine_dirt', 'amb_gola_pav_est': 'Red_sandstone', 'amb_gola_parete': 'Rock_wall_with_wood',
    'amb_missione_pav_int': 'Pixel_art_terracotta', 'amb_missione_pav_est': 'Cemetery_ground', 'amb_missione_parete': 'White_adobe',
    'amb_forte_pav_int': 'Gray-brown_stone', 'amb_forte_pav_est': 'Terra_compatta', 'amb_forte_parete': 'Stone_wall_with_iron',
}
# (inizio del nome, prefisso, figure, larghezza e altezza massime in pixel del canvas: 3 per unita')
SHEETS = [
    ('Western_video_game_pixel_art_ad5c', 'amb_gola_rip', 5, (132, 108)),
    ('Western_pixel_art_objects_display_e8b5', 'amb_gola_arr', 4, (110, 112)),
    ('Pixel_art_western_video_game_ea94', 'amb_gola_seg', 4, (96, 66)),
    ('Pixel_art_western_objects_lineup', 'amb_missione_rip', 5, (132, 108)),
    ('Pixel_art_western_objects_displayed', 'amb_missione_arr', 4, (110, 112)),
    ('Pixel_art_western_game_items', 'amb_missione_seg', 4, (96, 66)),
    ('Pixel_art_western_cover', 'amb_forte_rip', 5, (132, 108)),
    ('Pixel_art_western_items_da35', 'amb_forte_seg', 4, (96, 66)),
    ('Western_video_game_pixel_objects_7366', 'amb_forte_arr', 4, (110, 112)),
]


def marks(path, n):
    """Segni a terra: fatti di pezzetti sparsi, si dividono ai n-1 vuoti di colonna piu' larghi."""
    rgb = np.array(Image.open(path).convert('RGB'))
    mask = mask_of(rgb)
    xs = np.nonzero(mask.sum(0) > 1)[0]
    cuts = np.sort(np.argsort(np.diff(xs))[-(n - 1):]) + 1
    for run in np.split(xs, cuts):
        own = mask[:, run[0]:run[-1] + 1]
        ys = np.nonzero(own.sum(1) > 1)[0]
        own = own[ys[0]:ys[-1] + 1]
        part = rgb[ys[0]:ys[-1] + 1, run[0]:run[-1] + 1]
        yield Image.fromarray(np.dstack([part * own[..., None], own * 255]).astype(np.uint8))


def main(folder):
    files = sorted(os.listdir(folder))

    def find(start):
        hit = [f for f in files if f.startswith(start)]
        assert hit, 'manca il file che inizia con ' + start
        return os.path.join(folder, hit[0])

    for name, start in TILES.items():
        side = 320 if name.endswith('parete') else 512
        im = Image.open(find(start)).convert('RGB').resize((side, side), Image.Resampling.BOX)
        if name == 'amb_forte_pav_est':  # le tracce dei carri, troppo marcate, a meta' contrasto
            im = Image.blend(Image.new('RGB', im.size, tuple(int(v) for v in ImageStat.Stat(im).mean)), im, 0.5)
        im.quantize(64, dither=Image.Dither.NONE).convert('RGBA').save(os.path.join(OUT, name + '.png'), optimize=True)
    for start, prefix, n, (mw, mh) in SHEETS:
        for i, fig in enumerate((marks if '_seg' in prefix else cut)(find(start), n)):
            shrink(fig, max(fig.width / mw, fig.height / mh)).save(os.path.join(OUT, prefix + str(i) + '.png'), optimize=True)
        print(prefix, n)


if __name__ == "__main__":
    main(sys.argv[1])
