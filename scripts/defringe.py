"""Toglie l'alone chiaro dal bordo degli sprite ritagliati.

Un pixel di bordo molto piu' chiaro dell'interno vicino prende il colore
dell'interno. Le parti sottili (scintille, fulmini) non hanno interno e restano
come sono. L'alpha non cambia.

Uso: python scripts/defringe.py [--depth=1] file.png [...]   (da rilanciare dopo un nuovo ritaglio)
"""
import sys
import numpy as np
from PIL import Image

DEPTH = 2    # spessore del bordo, in pixel
LIGHTER = 28  # di quanto deve essere piu' chiaro dell'interno


def shrink(m):
    p = np.pad(m, 1)
    return m & p[:-2, 1:-1] & p[2:, 1:-1] & p[1:-1, :-2] & p[1:-1, 2:]


def defringe(path, depth=DEPTH):
    a = np.array(Image.open(path).convert('RGBA'))
    op = a[..., 3] > 40
    inner = op
    for _ in range(depth):
        inner = shrink(inner)
    rgb = a[..., :3].astype(float)
    lum = rgb @ np.array([0.299, 0.587, 0.114])
    out, n = a.copy(), 0
    r = depth + 1
    for y, x in zip(*np.nonzero((a[..., 3] > 0) & ~inner)):
        y0, x0 = max(0, y - r), max(0, x - r)
        near = inner[y0:y + r + 1, x0:x + r + 1]
        if not near.any():
            continue
        col = np.median(rgb[y0:y + r + 1, x0:x + r + 1][near], axis=0)
        if lum[y, x] > col @ np.array([0.299, 0.587, 0.114]) + LIGHTER:
            out[y, x, :3] = col.astype(np.uint8)
            n += 1
    if n:
        Image.fromarray(out, 'RGBA').save(path)
    return n


args = sys.argv[1:]
depth = DEPTH
if args and args[0].startswith("--depth="):
    depth = int(args.pop(0).split("=")[1])
for f in args:
    print(f, defringe(f, depth))
