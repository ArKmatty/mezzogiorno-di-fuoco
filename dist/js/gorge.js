'use strict';
/* NOONFIRE - gorge.js
   la Gola: pareti di roccia, massi, porte e binario.
   Si lavora in pixel del file: 1 = 2 pixel del canvas = 2/3 di unita' di gioco. */
(function () {
  const U = 2 / 3, K = '#1a0c09', T = 24; // T: spessore dei muri ai lati
  const piece = function (n) { return typeof SCENERY !== 'undefined' ? SCENERY.get('arr_gola_' + n) : null; };
  const ready = function () { return !!(piece('masso') && piece('roccia')); };
  const canvas = function (w, h) {
    const c = document.createElement('canvas'); c.width = w; c.height = h;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false;
    return [c, g];
  };
  const box = function (g, x, y, w, h, col) { g.fillStyle = col; g.fillRect(Math.round(x), Math.round(y), Math.round(w), Math.round(h)); };
  const disc = function (g, cx, cy, rx, ry, col) {
    for (let j = -ry; j <= ry; j++) { const w = Math.round(rx * Math.sqrt(1 - (j * j) / ((ry + 0.4) * (ry + 0.4)))); box(g, cx - w, cy + j, w * 2, 1, col); }
  };
  const pebble = function (g, x, y, r) {
    disc(g, x + 2, y + 2, r, Math.max(1, r - 1), 'rgba(20,8,6,0.45)');
    disc(g, x, y, r, Math.max(1, r - 1), '#7a4632');
    disc(g, x - 1, y - 1, Math.max(1, r - 2), Math.max(1, r - 2), '#b47650');
  };
  const rock = function (g, x, y, w, h) {
    const im = piece('roccia');
    g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
    for (let j = 0; j < y + h; j += im.height) for (let i = 0; i < x + w; i += im.width) g.drawImage(im, i, j);
    g.restore();
  };

  // ---------------- massi ----------------
  // tratti [da, a, quanti] che portano un lato lungo L alla misura voluta: toglie o ripete fette, mai scala
  function runs(L, want, cuts, loop, j) {
    const out = [];
    let at = 0, d = L - want, to = 0;
    const add = function (src, n) { if (n > 0) { out.push([src, to, n]); to += n; } };
    if (d >= 0) {
      cuts.forEach(function (c) { const n = Math.min(d, c[1]); if (n) { add(at, c[0] + j - at); at = c[0] + j + n; d -= n; } });
    } else {
      const a = loop[0] + j, b = loop[1] + j;
      add(0, b); d = -d;
      while (d >= b - a) { add(a, b - a); d -= b - a; }
      add(b - d, d); at = b;
    }
    add(at, L - at);
    return out;
  }
  const CUT_H = [[20, 40], [84, 26]], LOOP_H = [8, 60], LOOP_W = [32, 114];
  const mesas = {};
  function mesa(w, h) {
    const key = w + 'x' + h;
    if (mesas[key]) return mesas[key];
    const im = piece('masso'), rand = ART.rng(w * 31 + h);
    const [tall, a] = canvas(im.width, h), [out, b] = canvas(w, h);
    // il taglio va a zig zag, cosi' non si vede una riga dritta
    let j = 0;
    const wander = function () { if (rand() < 0.5) j = Math.max(-4, Math.min(4, j + (rand() < 0.5 ? -1 : 1))); return j; };
    for (let x = 0; x < im.width; x++) runs(im.height, h, CUT_H, LOOP_H, wander()).forEach(function (r) { a.drawImage(im, x, r[0], 1, r[2], x, r[1], 1, r[2]); });
    j = 0;
    for (let y = 0; y < h; y++) runs(im.width, w, [[Math.round(w / 2), im.width]], LOOP_W, wander()).forEach(function (r) { b.drawImage(tall, r[0], y, r[2], 1, r[1], y, r[2], 1); });
    return (mesas[key] = out);
  }
  function paintMasses(g, room, b, rand) {
    room.solids.filter(function (s) { return s.kind === 'mass'; }).sort(function (p, q) { return p.y - q.y; }).forEach(function (s) {
      let x = Math.round(s.x / U) - 3, y = Math.round(s.y / U) - 5, r = Math.round((s.x + s.w) / U) + 3, d = Math.round((s.y + s.h) / U) + 4;
      const foot = d;
      // quelli contro un muro ci entrano dentro
      if (x < b.x0 + 4) x -= 34;
      if (r > b.x1 - 4) r += 34;
      if (y < b.y0) y -= 16;
      if (d > b.y1) d += 76;
      box(g, r - 3, y + 34, 10, foot - y - 36, 'rgba(16,4,4,0.38)');
      disc(g, (x + r) / 2 + 8, foot - 3, (r - x) / 2 + 3, 12, 'rgba(16,4,4,0.45)');
      g.drawImage(mesa(r - x, d - y), x, y);
      for (let i = 0; i < (r - x) / 24; i++) pebble(g, x + rand() * (r - x), foot + 2 + rand() * 6, 2 + Math.floor(rand() * 3));
    });
  }

  // ---------------- pareti ----------------
  // contorno interno della roccia ai lati e in basso, una linea sola: niente giunte negli angoli
  function rim(room, b, w, h, rand) {
    const top = -10, left = b.x0 + 1, right = b.x1 - 1, low = b.y1 - 2;
    const v = room.solids.find(function (s) { return s.kind === 'void'; });
    let line = [[left, top], [left, low], [right, low], [right, top]];
    if (v) {
      const vy = Math.round(v.y / U) - 2, a = Math.round(v.x / U), z = Math.round((v.x + v.w) / U);
      line = v.x <= A().x0 ? [[left, top], [left, vy], [z, vy], [z, low], [right, low], [right, top]] : [[left, top], [left, low], [a, low], [a, vy], [right, vy], [right, top]];
    }
    const pts = [];
    for (let i = 0; i + 1 < line.length; i++) {
      const p = line[i], q = line[i + 1], len = Math.hypot(q[0] - p[0], q[1] - p[1]), n = Math.max(1, Math.round(len / 13));
      for (let k = 0; k < n; k++) {
        const e = Math.round(rand() * 8) - 3, across = p[1] === q[1];
        const x = p[0] + (q[0] - p[0]) * k / n, y = p[1] + (q[1] - p[1]) * k / n;
        pts.push(across ? [x, y - e] : [x + (q[1] > p[1] ? e : -e), y]);
      }
    }
    pts.push([right, top], [w + 10, top], [w + 10, h + 10], [-10, h + 10], [-10, top]);
    return pts.map(function (p) { return [Math.round(p[0]), Math.round(p[1])]; });
  }
  const A = function () { return ART.A; };
  function paintRim(g, room, b, w, h, rand) {
    const pts = rim(room, b, w, h, rand);
    const trace = function () { g.beginPath(); pts.forEach(function (p, i) { if (i) g.lineTo(p[0], p[1]); else g.moveTo(p[0], p[1]); }); g.closePath(); };
    g.save(); g.translate(7, 8); trace(); g.fillStyle = 'rgba(16,4,4,0.4)'; g.fill(); g.restore();
    g.save(); trace(); g.clip(); rock(g, 0, 0, w, h); box(g, 0, 0, w, h, 'rgba(42,12,10,0.5)'); g.restore();
    trace(); g.lineWidth = 4; g.strokeStyle = K; g.stroke();
    // sassi caduti lungo il bordo: niente filo continuo, che sembrava una recinzione
    pts.slice(0, -5).forEach(function (p) { if (p[1] > b.y0 + 12 && rand() < 0.55) pebble(g, p[0] + rand() * 10 - 5, p[1] + rand() * 10 - 6, 2 + Math.floor(rand() * rand() * 7)); });
  }
  // parete a nord: scende fino a terra, col piede coperto di sassi
  function paintNorth(g, w, b, rand) {
    const H = b.y0 + 8;
    for (let k = 0; k < 5; k++) box(g, T, H, w - T * 2, 22 - k * 4, 'rgba(20,6,6,0.13)');
    rock(g, 0, 0, w, H);
    box(g, 0, 0, w, H, 'rgba(40,12,8,0.30)');
    for (let k = 0; k < 4; k++) box(g, 0, H - 26 + k * 6, w, 26 - k * 6, 'rgba(24,6,6,0.14)');
    box(g, 0, H, w, 4, 'rgba(20,6,6,0.55)');
    for (let x = 4; x < w; x += 10 + rand() * 26) pebble(g, x, H + 1 + rand() * 3, 3 + Math.floor(rand() * rand() * 8));
    for (let i = 0; i < w / 19; i++) pebble(g, rand() * w, H + 6 + rand() * 10, 1 + Math.floor(rand() * 3));
  }

  // tutto quello che sta attorno al pavimento
  function paint(g0, room, rw, rh, rand) {
    const w = Math.round(rw / U), h = Math.round(rh / U), a = A();
    const b = { x0: a.x0 / U, x1: a.x1 / U, y0: a.y0 / U, y1: a.y1 / U };
    const [c, g] = canvas(w, h);
    paintNorth(g, w, b, rand);
    for (let i = 0; i < room.north.length; i++) {
      const k = Math.floor(rand() * 4), other = 1 + Math.floor(rand() * 3);
      [212, 428].forEach(function (cx, n) {
        const im = SCENERY.get('amb_gola_arr' + (k + n * other) % 4), mx = cx + 608 * i;
        if (!im || room.solids.some(function (s) { return s.kind === 'mass' && s.y < a.y0 + 9 && mx > s.x - 24 && mx < s.x + s.w + 24; })) return;
        // questi disegni sono piu' fini: 3 pixel per unita'
        const x = Math.round(mx / U), dw = im.width / 2, dh = im.height / 2;
        disc(g, x + 5, b.y0 + 17, Math.round(dw / 2), 4, 'rgba(14,4,4,0.5)');
        g.drawImage(im, Math.round(x - dw / 2), b.y0 + 19 - dh, dw, dh);
      });
    }
    paintMasses(g, room, b, rand);
    paintRim(g, room, b, w, h, rand);
    // dove passano i carrelli la roccia e' tagliata
    if (room.track) {
      const y = Math.round(room.track.y / U);
      [[0, 1], [w - T - 14, -1]].forEach(function (q) {
        box(g, q[0], y - 46, T + 14, 90, K); box(g, q[0], y - 42, T + 14, 82, '#2a120d');
        for (const e of [-46, 38]) { box(g, q[0], y + e, T + 14, 10, K); box(g, q[0], y + e + 2, T + 14, 5, '#7a4a28'); box(g, q[0], y + e + 2, T + 14, 2, '#b47a46'); }
        const px = q[1] > 0 ? T + 6 : w - T - 16;
        for (const e of [-54, 32]) { box(g, px, y + e, 10, 24, K); box(g, px + 2, y + e + 2, 6, 20, '#7a4a28'); box(g, px + 2, y + e + 2, 2, 20, '#b47a46'); }
      });
    }
    g0.save(); g0.imageSmoothingEnabled = false; g0.drawImage(c, 0, 0, rw, rh); g0.restore();
  }

  // pista battuta da una porta all'altra, sotto tutto il resto
  function paintTrail(g0, room, rw, rh, rand) {
    const [c, g] = canvas(Math.round(rw / U), Math.round(rh / U));
    const step = function (x0, y0, x1, y1) {
      const n = Math.ceil(Math.hypot(x1 - x0, y1 - y0) / 6), up = x0 === x1, ph = rand() * 6;
      for (let i = 0; i <= n; i++) {
        const off = Math.sin(i * 0.17 + ph) * 7 + Math.sin(i * 0.41) * 3 + rand() * 6 - 3, e = 12 + rand() * 13;
        disc(g, x0 + (x1 - x0) * i / n + (up ? off : 0), y0 + (y1 - y0) * i / n + (up ? 0 : off), Math.round(up ? e : 11), Math.round(up ? 11 : e), '#3e1c12');
      }
    };
    (room.trail || []).forEach(function (key) {
      const d = doorSpot(key), col = (key[0] === 'N' || key[0] === 'S') && key[1] ? 1 : key[0] === 'E' ? room.sx - 1 : 0;
      const row = (key[0] === 'E' || key[0] === 'W') && key[1] ? 1 : key[0] === 'S' ? room.sy - 1 : 0;
      const cx = 320 + 608 * col, cy = 191 + 294 * row;
      step(d.x / U, d.y / U, cx / U, cy / U);
      // nelle stanze grandi le caselle si collegano fra loro
      if (row > 0) step(cx / U, cy / U, cx / U, 191 / U);
      if (col > 0) step(cx / U, 191 / U, 320 / U, 191 / U);
    });
    g0.save(); g0.imageSmoothingEnabled = false; g0.globalAlpha = 0.17; g0.drawImage(c, 0, 0, rw, rh); g0.restore();
  }

  // ---------------- porte ----------------
  // d: porta della stanza, open 0..1; false = si disegna la porta di sempre
  function door(g, d, open, shake) {
    const side = d.dir === 'N' ? 'n' : d.dir === 'S' ? 's' : 'o', im = piece('porta_' + side + (open < 0.5 ? '_chiusa' : '_aperta'));
    if (!im) return false;
    const w = im.width * U, h = im.height * U, snap = function (v) { return Math.round(v / U) * U; };
    g.save(); g.imageSmoothingEnabled = false;
    if (side === 'n') {
      g.drawImage(im, snap(d.x - w / 2 + shake), snap(62) - h, w, h);
      for (let i = 0; i < 18 && open > 0.01; i++) box(g, d.x - 20 - i * 2, 58 + i * 2, 40 + i * 4, 2, 'rgba(255,196,96,' + (0.26 * open * (1 - i / 18)).toFixed(3) + ')');
    } else if (side === 's') {
      for (let i = 0; i < 12 && open > 0.01; i++) box(g, d.x - 25 - i, d.y - 5 - i * 2, 50 + i * 2, 2, 'rgba(255,196,96,' + (0.22 * open * (1 - i / 12)).toFixed(3) + ')');
      g.drawImage(im, snap(d.x - w / 2 + shake), snap(d.y) - 12, w, h);
    } else {
      const m = d.dir === 'W' ? 1 : -1;
      g.translate(snap(d.x), snap(d.y + shake)); g.scale(m, 1);
      for (let i = 0; i < 12 && open > 0.01; i++) box(g, 8 + i * 2, -25 - i, 2, 50 + i * 2, 'rgba(255,196,96,' + (0.22 * open * (1 - i / 12)).toFixed(3) + ')');
      g.drawImage(im, -16, -h / 2, w, h);
    }
    g.restore();
    return true;
  }

  ART.gorge = { ready: ready, paint: paint, trail: paintTrail, door: door, runs: runs, sizes: { CUT_H: CUT_H, LOOP_H: LOOP_H, LOOP_W: LOOP_W } };
})();
