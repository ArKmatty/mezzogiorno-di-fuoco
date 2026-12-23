#!/usr/bin/env python3
"""Prepara i pavimenti dalle texture 1024x1024 (serve Pillow e numpy).
Uso: python scripts/floors.py legno.png sabbia.png     (poi node scripts/sprites.js e node scripts/build.js)
Le texture hanno pixel larghi 4 e ai bordi non combaciano. Qui si riportano alla grandezza vera e si dividono in pezzi
che il gioco ricompone (js/scenery.js):
  floor_saloon.png  12 assi intere, una sotto l'altra, con la fuga in basso e il giunto a sinistra
  floor_strada.png  sabbia senza sassi, che si ripete senza giunture
  floor_sassi.png   i sassi, su sfondo trasparente"""
import os
import sys
import numpy as np
from PIL import Image

OUT = os.path.join(os.path.dirname(os.path.abspath(__file__)), '..', 'assets', 'sprites')
PLANK_W, PLANK_H, ROWS = 128, 21, 12
TILE_W, TILE_H, PATCH, LAP = 1024, 512, 80, 16


def load(path):
    return np.asarray(Image.open(path).convert('RGB')).astype(np.float32)


def save(rgb, name, alpha=None, colors=96):
    im = Image.fromarray(np.clip(rgb, 0, 255).astype(np.uint8)).quantize(colors, dither=Image.Dither.NONE).convert('RGBA')
    if alpha is not None:
        im.putalpha(Image.fromarray(alpha))
        px = np.array(im)
        px[alpha == 0] = 0
        im = Image.fromarray(px)
    im.save(os.path.join(OUT, name + '.png'), optimize=True)
    print(name, im.size)


def planks(src):
    """Una riga su due e' sfalsata: in ognuna c'e' una sola asse che non tocca i bordi."""
    out = []
    pitch = 1024 / ROWS
    for r in range(ROWS):
        guess = round(pitch * r)
        lum = src[:, 200:320].mean((1, 2))
        # fuga = riga piu' scura vicino al passo previsto; l'asse comincia dove torna chiaro
        lo = max(0, guess - 4)
        y = lo + int(np.argmin(lum[lo:guess + 5]))
        while lum[y + 1] - lum[y] < 6:
            y += 1
        y += 1
        col = src[y + 8:y + 70].mean((0, 2))
        x0 = 150 if r % 2 == 0 else 325
        x = x0 + int(np.argmin(col[x0:x0 + 36]))
        while x > 0 and col[x - 1] < col[x] + 5 and col[x - 1] < 30:
            x -= 1
        ys = [min(1022, y + 1 + 4 * k) for k in range(PLANK_H)]
        xs = [x + 1 + 4 * k for k in range(PLANK_W)]
        out.append((src[np.ix_(ys, xs)] + src[np.ix_([v + 1 for v in ys], [v + 1 for v in xs])]) / 2)
        out[-1][-1] = (34, 20, 14)  # la fuga
    return np.concatenate(out)


def blobs(mask):
    seen, found = np.zeros_like(mask), []
    for y, x in zip(*np.nonzero(mask)):
        if seen[y, x]:
            continue
        seen[y, x], todo, pts = True, [(y, x)], []
        while todo:
            a, b = todo.pop()
            pts.append((a, b))
            for i in range(max(0, a - 1), min(mask.shape[0], a + 2)):
                for j in range(max(0, b - 1), min(mask.shape[1], b + 2)):
                    if mask[i, j] and not seen[i, j]:
                        seen[i, j] = True
                        todo.append((i, j))
        found.append(np.array(pts))
    return found


def split_sand(src):
    """Separa i sassi dalla sabbia e chiude i buchi con sabbia vicina."""
    a = (src[1::4, 1::4] + src[2::4, 2::4]) / 2
    pad = np.pad(a.mean(2), 5, mode='edge')
    base = np.median(np.lib.stride_tricks.sliding_window_view(pad, (11, 11)), axis=(2, 3))
    diff = a.mean(2) - base
    stones, hole = [], np.zeros(diff.shape, bool)
    for b in blobs(np.abs(diff) > 9):
        d = diff[b[:, 0], b[:, 1]]
        if len(b) < 2 and np.abs(d).max() < 18:
            continue
        (y0, x0), (y1, x1) = b.min(0), b.max(0)
        hole[max(0, y0 - 1):y1 + 2, max(0, x0 - 1):x1 + 2] = True
        if len(b) >= 10 and x1 - x0 >= 3 and d.max() > 12 and d.min() < -12 and min(y0, x0) > 0 and max(y1, x1) < 255:
            m = np.zeros((y1 - y0 + 1, x1 - x0 + 1), np.uint8)
            m[b[:, 0] - y0, b[:, 1] - x0] = 255
            stones.append((a[y0:y1 + 1, x0:x1 + 1], m))
    sand = a.copy()
    for b in blobs(hole):
        (y0, x0), (y1, x1) = b.min(0), b.max(0)
        h, w = y1 - y0 + 1, x1 - x0 + 1
        best = None
        for dy in range(-12, 13, 2):
            for dx in range(-40, 41):
                v, u = y0 + dy, x0 + dx
                if v < 0 or u < 0 or v + h > 256 or u + w > 256 or hole[v:v + h, u:u + w].any():
                    continue
                e = abs(a[v:v + h, u:u + w].mean() - base[y0:y1 + 1, x0:x1 + 1].mean()) + abs(dy) * 0.1
                if best is None or e < best[0]:
                    best = (e, v, u)
        if best:
            sand[y0:y1 + 1, x0:x1 + 1] = a[best[1]:best[1] + h, best[2]:best[2] + w]
        else:
            sand[y0:y1 + 1, x0:x1 + 1] = base[y0:y1 + 1, x0:x1 + 1, None] + (a.mean((0, 1)) - a.mean())
    return sand, stones


def cut(err):
    """Taglio verticale di costo minimo: True a destra del taglio."""
    cost = err.copy()
    for y in range(1, len(cost)):
        p = np.pad(cost[y - 1], 1, constant_values=1e9)
        cost[y] += np.minimum(np.minimum(p[:-2], p[1:-1]), p[2:])
    x = int(np.argmin(cost[-1]))
    keep = np.zeros(err.shape, bool)
    for y in range(len(cost) - 1, -1, -1):
        keep[y, x:] = True
        if y:
            lo = max(0, x - 1)
            x = lo + int(np.argmin(cost[y - 1, lo:x + 2]))
    return keep


def quilt(sand):
    """Ricompone la sabbia da ritagli casuali cuciti lungo il taglio meno visibile, anche tra i bordi opposti."""
    rnd = np.random.default_rng(1881)
    out, done = np.zeros((TILE_H, TILE_W, 3), np.float32), np.zeros((TILE_H, TILE_W), bool)
    step = PATCH - LAP
    for ty in range(0, TILE_H, step):
        for tx in range(0, TILE_W, step):
            iy, ix = np.arange(ty, ty + PATCH) % TILE_H, np.arange(tx, tx + PATCH) % TILE_W
            old, has = out[np.ix_(iy, ix)], done[np.ix_(iy, ix)]
            cand = []
            for _ in range(400):
                v, u = rnd.integers(0, 256 - PATCH + 1, 2)
                p = sand[v:v + PATCH, u:u + PATCH]
                cand.append((((p - old) ** 2).sum(2)[has].mean() if has.any() else 0, v, u))
            cand.sort()
            _, v, u = cand[int(rnd.integers(0, 6))]
            new = sand[v:v + PATCH, u:u + PATCH]
            err = ((new - old) ** 2).sum(2)
            use = np.ones((PATCH, PATCH), bool)
            if has[PATCH // 2, 0]:
                use[:, :LAP] &= cut(err[:, :LAP])
            if has[0, PATCH // 2]:
                use[:LAP] &= cut(err[:LAP].T).T
            if has[PATCH // 2, -1]:
                use[:, -LAP:] &= cut(err[:, :-LAP - 1:-1])[:, ::-1]
            if has[-1, PATCH // 2]:
                use[-LAP:] &= cut(err[:-LAP - 1:-1].T).T[::-1]
            use |= ~has
            old[use] = new[use]
            out[np.ix_(iy, ix)] = old
            done[np.ix_(iy, ix)] = True
    return out


def main():
    wood, sand = load(sys.argv[1]), load(sys.argv[2])
    save(planks(wood), 'floor_saloon')
    clean, stones = split_sand(sand)
    save(quilt(clean), 'floor_strada')
    stones = sorted(stones, key=lambda s: -s[1].astype(bool).sum())[:12]
    w, h = sum(s[1].shape[1] + 4 for s in stones), max(s[1].shape[0] for s in stones)
    strip, alpha, x = np.zeros((h, w, 3), np.float32), np.zeros((h, w), np.uint8), 2
    for rgb, m in stones:
        sh, sw = m.shape
        strip[h - sh:, x:x + sw], alpha[h - sh:, x:x + sw] = rgb, m
        x += sw + 4
    save(strip, 'floor_sassi', alpha)


main()
