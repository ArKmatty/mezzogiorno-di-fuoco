#!/usr/bin/env python3
"""Prepara muri e porta dalle immagini generate (serve Pillow e numpy).
Uso: python scripts/walls.py parete_saloon.jpeg muro_strada.jpeg porta.jpeg
     (poi node scripts/sprites.js e node scripts/build.js)
  wall_saloon.png, wall_strada.png  tessere 320x320 di assi verticali
  door_leaf.png                     anta sinistra 42x36, sfondo trasparente (la destra si specchia)"""
import os
import sys
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sprites')


def save(rgba, name):
    rgb = Image.fromarray(rgba[..., :3]).quantize(64, dither=Image.Dither.NONE).convert('RGBA')
    px = np.array(rgb)
    px[..., 3] = rgba[..., 3]
    px[rgba[..., 3] == 0] = 0
    Image.fromarray(px).save(os.path.join(OUT, name + '.png'), optimize=True)
    print(name, rgb.size)


def wall(path, name):
    im = Image.open(path).convert('RGB').resize((320, 320), Image.Resampling.BOX)
    save(np.array(im.convert('RGBA')), name)


def leaf(path):
    """Lo sfondo e' bianco (il JPEG lo sporca appena): tutto il resto e' anta."""
    src = np.array(Image.open(path).convert('RGB'))
    solid = src.min(2) < 225
    ys, xs = np.nonzero(solid)
    box = (xs.min(), ys.min(), xs.max() + 1, ys.max() + 1)
    rgba = np.dstack([src * solid[..., None], solid * 255]).astype(np.uint8)
    # RGBa: colore premoltiplicato, il bianco dello sfondo non sporca il bordo
    small = np.array(Image.fromarray(rgba).crop(box).convert('RGBa').resize((42, 36), Image.Resampling.BOX).convert('RGBA'))
    small[..., 3] = np.where(small[..., 3] >= 128, 255, 0)
    save(small, 'door_leaf')


wall(sys.argv[1], 'wall_saloon')
wall(sys.argv[2], 'wall_strada')
leaf(sys.argv[3])
