#!/usr/bin/env python3
"""Toglie lo sfondo bianco rimasto attaccato ai bordi di un PNG RGBA (serve Pillow).
Uso: python scripts/clean-png.py file.png [...]   Sovrascrive i file: tienine una copia.
Tocca solo i pixel quasi bianchi a contatto con la trasparenza: i buchi interni vanno controllati a occhio."""
import sys
from PIL import Image

for path in sys.argv[1:]:
    im = Image.open(path).convert('RGBA')
    px, (w, h), total = im.load(), im.size, 0
    while True:
        edge = [(x, y) for y in range(h) for x in range(w)
                if px[x, y][3] and min(px[x, y][:3]) >= 235
                and any(0 <= x + i < w and 0 <= y + j < h and not px[x + i, y + j][3]
                        for i, j in ((1, 0), (-1, 0), (0, 1), (0, -1)))]
        if not edge:
            break
        for p in edge:
            px[p] = (0, 0, 0, 0)
        total += len(edge)
    im.save(path)
    print(path, total)
