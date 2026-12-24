#!/usr/bin/env node
/* Foglio dell'esplosione: assets/sprites/fx_boom.png.
   Uso: node scripts/boom.js <percorso di core/pixel.js della skill codixel> */
const P = require(require('path').resolve(process.argv[2]));
const W = 200, H = 180, cx = 100, cy = 110, R = 74, N = 16;
const rgb = (h) => [1, 3, 5].map((i) => parseInt(h.slice(i, i + 2), 16));
const pal = (a, n) => P.palette(a.map(rgb), n);
const fire = pal(['#3b1a16', '#7a2a18', '#c0451c', '#ee7a1f', '#ffb52e', '#ffe36a', '#fff8d8'], 7);
const smoke = ['#4a3a34', '#66534a', '#836e61', '#a08b7b'].map(rgb);
const rnd = P.rng(7);
const puffs = Array.from({ length: 13 }, (_, i) => ({ a: i / 12 * 6.283 + rnd() * .5, d: i === 12 ? 0 : .45 + rnd() * .3, r: i === 12 ? .55 : .26 + rnd() * .2 }));
const sparks = Array.from({ length: 26 }, () => ({ a: rnd() * 6.283, v: .7 + rnd() * .8, up: rnd() * 30 }));
const frames = [];
function frame(f) {
  const t = f / (N - 1), b = new P.Buf(W, H);
  const grow = 1 - Math.pow(1 - Math.min(1, t / .35), 3);
  // smoke rises and tears apart; fire sits in the puffs and cools
  const heatLeft = Math.max(0, 1 - Math.max(0, t - .12) / .5);
  const tear = Math.max(0, t - .35) / .65;
  if (f === 0) { disc(b, cx, cy, 34, fire[5]); disc(b, cx, cy, 22, fire[6]); return b; }
  if (t > .06 && t < .55) { const rr = R * (.55 + t * 1.3); for (let a = 0; a < 6.283; a += .006) { const x = Math.round(cx + Math.cos(a) * rr), y = Math.round(cy + Math.sin(a) * rr * .62); if (P.noise(Math.cos(a) * 6, Math.sin(a) * 6 + f) > .25 + t) { b.pset(x, y, fire[t < .3 ? 5 : 3]); b.pset(x, y + 1, fire[2]); } } }
  for (let y = 0; y < H; y++) for (let x = 0; x < W; x++) {
    let v = 0, lit = 0;
    for (const p of puffs) {
      const px = cx + Math.cos(p.a) * p.d * R * grow, py = cy + Math.sin(p.a) * p.d * R * .7 * grow - tear * (24 + p.r * 40) - t * 14;
      const r = p.r * R * (.45 + .55 * grow) * (1 - tear * .45);
      const d = 1 - Math.hypot(x - px, y - py) / r;
      if (d > v) { v = d; lit = (px - x + py - y) / r; }
    }
    if (v <= 0) continue;
    const n = P.fbm(x * .085, (y + f * 3.5) * .085) - .5;
    const dens = v + n * (.55 + tear) - tear * .75;
    if (dens < .08) continue;
    const heat = heatLeft * (dens * 1.5 + n * .9 + .12) - (1 - heatLeft) * .35;
    let c;
    if (heat > .16) c = fire[P.band(Math.min(1, heat * .92), 7, x, y, .12)];
    else c = smoke[P.band(Math.max(0, Math.min(1, .35 + lit * .4 + dens * .3)), 4, x, y, .12)];
    if (heat <= .16) c = P.col(c);
    b.pset(x, y, c);
  }
  for (const s of sparks) {
    const k = t * s.v * 1.5; if (t > .75 || t < .05) break;
    const x = cx + Math.cos(s.a) * R * 1.25 * k, y = cy + Math.sin(s.a) * R * .8 * k - s.up * Math.sin(Math.min(1, t * 1.4) * 3.14);
    b.pset(Math.round(x), Math.round(y), fire[t < .4 ? 6 : 4]); b.pset(Math.round(x - Math.cos(s.a) * 1.6), Math.round(y - Math.sin(s.a) * 1.2), fire[t < .4 ? 4 : 2]);
  }
  return b;
}
function disc(b, x, y, r, c) { for (let j = -r; j <= r; j++) for (let i = -r; i <= r; i++) if (i * i + j * j * 1.5 <= r * r) b.pset(x + i, y + j, c); }
for (let f = 0; f < N; f++) frames.push(frame(f));
P.save(P.pack(frames, { cols: 4, pad: 0 }), require('path').join(__dirname, '..', 'assets', 'sprites', 'fx_boom.png'));
