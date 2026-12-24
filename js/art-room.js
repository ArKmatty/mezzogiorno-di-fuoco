'use strict';
/* NOONFIRE - art-room.js
   stanze: pavimenti, arredi, muri, coperture e sfondo. */
(function () {
  const { W, H, RS, A, TAU, rng, rect, ell, diamond, line, text } = ART;

  // ============================================================
  //  AMBIENTI
  // ============================================================
  function paintPlankFloor(g, x0, y0, w, h, pal, seam, rand, opt) {
    opt = opt || {};
    const rowH = opt.rowH || 14;
    let y = y0, n = 0;
    while (y < y0 + h) {
      const hh = Math.min(rowH, y0 + h - y);
      rect(g, x0, y, w, hh, pal[Math.floor(rand() * pal.length)]);
      rect(g, x0, y, w, 1, seam);
      const grains = Math.floor(w / 40);
      for (let i = 0; i < grains; i++) {
        const gx = x0 + 2 + Math.floor(rand() * (w - 12));
        const gy = y + 2 + Math.floor(rand() * Math.max(1, hh - 3));
        const gl = 3 + Math.floor(rand() * 7);
        rect(g, gx, gy, Math.min(gl, x0 + w - gx), 1, rand() < 0.5 ? 'rgba(0,0,0,0.14)' : 'rgba(255,220,170,0.10)');
      }
      let jx = x0 + Math.floor(rand() * 80);
      while (jx < x0 + w) {
        rect(g, jx, y + 1, 1, hh - 1, seam);
        rect(g, jx - 3, y + 3, 1, 1, seam); rect(g, jx + 2, y + 3, 1, 1, seam);
        if (hh > 9) { rect(g, jx - 3, y + hh - 4, 1, 1, seam); rect(g, jx + 2, y + hh - 4, 1, 1, seam); }
        jx += 58 + Math.floor(rand() * 52);
      }
      y += rowH; n++;
    }
  }

  // pavimenti dai PNG (js/scenery.js); false = non ancora pronti, si disegna a codice
  function floorArt(kind, ...args) {
    return typeof SCENERY !== 'undefined' && SCENERY[kind](...args);
  }

  function paintSaloonBoards(g, rand, spanW, spanH) {
    rect(g, A.x0, A.y0, spanW, spanH, '#3d2416');
    paintPlankFloor(g, A.x0, A.y0, spanW, spanH,
      ['#4a2c1b', '#452919', '#4f3020', '#422718', '#4c2d1c', '#472a1a'], '#23130b', rand, { rowH: 12 });
    // venature del tempo: poche, larghe, appena percettibili
    for (let i = 0; i < 26; i++) {
      const px = A.x0 + 8 + Math.floor(rand() * (spanW - 60)), py = A.y0 + 6 + Math.floor(rand() * (spanH - 12));
      const pw = 18 + Math.floor(rand() * 34);
      rect(g, px, py, pw, 2, 'rgba(18,9,5,0.20)');
      rect(g, px + 2, py + 2, pw - 6, 1, 'rgba(255,200,140,0.06)');
    }
    // poche borchie d'ottone, consumate
    for (let i = 0; i < 12; i++) {
      const px = A.x0 + 12 + Math.floor(rand() * (spanW - 24)), py = A.y0 + 8 + Math.floor(rand() * (spanH - 16));
      rect(g, px, py, 1, 1, 'rgba(201,145,60,0.55)');
      rect(g, px, py + 1, 1, 1, 'rgba(10,6,4,0.4)');
    }
  }

  function paintSaloonFloor(g, rand, rw, rh, noRug) {
    rw = rw || W; rh = rh || H;
    const spanW = A.x1 - A.x0, spanH = A.y1 - A.y0;
    if (!floorArt('ground', g, rand, true, A.x0, A.y0, spanW, spanH) && !floorArt('planks', g, rand, A.x0, A.y0, spanW, spanH)) paintSaloonBoards(g, rand, spanW, spanH);
    // ombreggiatura dei bordi (bande nette)
    rect(g, A.x0, A.y0, spanW, 6, 'rgba(10,5,4,0.40)');
    rect(g, A.x0, A.y1 - 14, spanW, 14, 'rgba(10,5,4,0.34)');
    rect(g, A.x0, A.y0, 8, spanH, 'rgba(10,5,4,0.34)');
    rect(g, A.x1 - 8, A.y0, 8, spanH, 'rgba(10,5,4,0.34)');
    rect(g, A.x0 + 8, A.y0, 1, spanH, 'rgba(255,200,120,0.08)');
    rect(g, A.x1 - 9, A.y0, 1, spanH, 'rgba(255,200,120,0.08)');

    if (noRug) return;
    if (typeof SCENERY !== 'undefined' && SCENERY.has('prop_tappeto')) {
      g.save(); g.globalAlpha = 0.82;
      SCENERY.runner(g, 'prop_tappeto', Math.round(rw / 2), 96, A.y1 - 138, 48);
      g.restore();
      return;
    }
    // tappeto centrale: bordeaux profondo, bordo discreto, pochi medaglioni
    const cx = Math.round(rw / 2);
    const rx = cx - 30, ry = 66, cw = 60, ch = A.y1 - ry - 6;
    rect(g, rx - 2, ry + 1, cw + 4, ch + 2, 'rgba(8,4,4,0.5)');
    rect(g, rx, ry, cw, ch, '#1a0c0b');
    rect(g, rx + 1, ry + 1, cw - 2, ch - 2, '#8a6530');
    rect(g, rx + 2, ry + 2, cw - 4, ch - 4, '#4e1418');
    rect(g, rx + 4, ry + 4, cw - 8, ch - 8, '#5e1b1f');
    rect(g, rx + 4, ry + 4, cw - 8, 2, '#74272a');
    rect(g, rx + 4, ry + 4, 2, ch - 8, '#6c2225');
    rect(g, rx + 4, ry + ch - 6, cw - 8, 2, '#481216');
    // fila di punti oro lungo i lati
    for (let yy = ry + 12; yy < ry + ch - 10; yy += 12) {
      rect(g, rx + 7, yy, 1, 2, 'rgba(190,148,74,0.7)');
      rect(g, rx + cw - 8, yy, 1, 2, 'rgba(190,148,74,0.7)');
    }
    // medaglioni: losanghe sobrie, distanziate
    for (let yy = ry + 44; yy < ry + ch - 26; yy += 56) {
      diamond(g, cx, yy, 11, '#42101a');
      diamond(g, cx, yy, 9, '#7a5630');
      diamond(g, cx, yy, 7, '#54171c');
      diamond(g, cx, yy, 3, '#b08a48');
      rect(g, cx - 1, yy - 1, 2, 2, '#2f5a5c');
    }
    // frangia discreta
    for (let fx = rx + 1; fx < rx + cw - 1; fx += 4) rect(g, fx, ry + ch, 2, 3, '#8a7550');
    // usura
    rect(g, rx + 10, ry + 150, 8, 2, 'rgba(10,5,4,0.25)');
    rect(g, rx + 40, ry + 250, 10, 2, 'rgba(10,5,4,0.22)');
    rect(g, rx + 24, ry + 96, 6, 2, 'rgba(255,210,160,0.07)');
  }

  function paintStreetGround(g, rand, spanW, spanH) {
    rect(g, A.x0, A.y0, spanW, spanH, '#7a5734');
    // fasce orizzontali di terra con dithering (niente macchie morbide)
    const tones = ['#785531', '#7e5a36', '#74512f', '#7c5834', '#765331'];
    const bandH = 26;
    let bi = 0;
    for (let y = A.y0 + 8; y < A.y1 - 6; y += bandH, bi++) {
      const col = tones[bi % tones.length];
      const t = 8 + (bi * 5) % 9;
      for (let x = A.x0 + ((bi % 2) * 4); x < A.x1; x += 8) {
        const wv = Math.round(Math.sin(x * 0.011 + bi * 1.7) * 1);
        rect(g, x, y + wv, 4, t, col);
      }
      for (let x = A.x0 + (((bi + 1) % 2) * 4); x < A.x1; x += 8) {
        const wv = Math.round(Math.sin(x * 0.011 + bi * 1.7) * 1);
        rect(g, x, y + wv + t, 4, 2, col);
      }
    }
    // solchi delle ruote: due coppie di binari, puliti
    for (const f of [0.58, 0.78]) {
      const baseY = A.y0 + spanH * f, ph = (f * 10) % 5;
      for (let dx = 0; dx < 17; dx += 16) {
        for (let x = A.x0 + 2; x < A.x1 - 2; x += 2) {
          const yy = baseY + dx + Math.sin(x * 0.013 + ph + dx * 0.2) * 4;
          rect(g, x, yy, 2, 2, 'rgba(58,38,22,0.55)');
          rect(g, x, yy, 2, 1, 'rgba(40,24,14,0.5)');
          if ((x >> 1) % 5 === 0) rect(g, x, yy + 2, 2, 1, 'rgba(255,214,150,0.16)');
        }
      }
    }
    // righe di terra: poche, sottili
    for (let i = 0; i < 14; i++) {
      const px = A.x0 + 20 + rand() * (spanW - 140), py = A.y0 + 30 + rand() * (spanH - 60);
      rect(g, px, py, 40 + rand() * 60, 1, 'rgba(50,32,18,0.25)');
      rect(g, px + 6, py + 2, 24 + rand() * 30, 1, 'rgba(255,220,160,0.08)');
    }
    // sassolini: pochi, vicino ai bordi
    for (let i = 0; i < 16; i++) {
      const px = A.x0 + 6 + rand() * (spanW - 12);
      const py = rand() < 0.5 ? (rand() < 0.5 ? A.y0 + 8 + rand() * 24 : A.y1 - 10 - rand() * 22) : A.y0 + 20 + rand() * (spanH - 40);
      const r = 1 + rand() * 1.2;
      ell(g, px + 1, py + 1, r + 0.6, r * 0.7, 'rgba(40,24,12,0.45)');
      ell(g, px, py, r + 0.2, r * 0.7, '#8a6540');
      ell(g, px - 0.5, py - 0.5, r * 0.6, r * 0.45, '#d0ac78');
    }
    // crepe: tre, lunghe e leggere
    for (let i = 0; i < 3; i++) {
      let cx = A.x0 + 40 + rand() * (spanW - 120), cy = A.y0 + 50 + rand() * (spanH - 100);
      const steps = 6 + Math.floor(rand() * 5);
      for (let k = 0; k < steps; k++) {
        const nx = cx + 8 + rand() * 10, ny = cy + (rand() - 0.5) * 10;
        line(g, cx, cy, nx, ny, 'rgba(70,44,24,0.5)', 1);
        cx = nx; cy = ny;
      }
    }
  }

  function paintStreetFloor(g, rand, rw, rh) {
    rw = rw || W; rh = rh || H;
    const spanW = A.x1 - A.x0, spanH = A.y1 - A.y0;
    const amb = floorArt('ground', g, rand, false, A.x0, A.y0, spanW, spanH);
    if (!amb && !floorArt('sand', g, rand, A.x0, A.y0, spanW, spanH)) paintStreetGround(g, rand, spanW, spanH);
    // ciuffi d'erba secca: pochi, sui margini
    for (let i = 0; i < (envName && envName !== 'paese' ? 0 : 12); i++) {
      const tx = A.x0 + 14 + rand() * (spanW - 40);
      const ty = rand() < 0.6 ? (rand() < 0.5 ? A.y0 + 14 + rand() * 22 : A.y1 - 14 - rand() * 20) : A.y0 + 30 + rand() * (spanH - 60);
      const n = 3 + Math.floor(rand() * 2);
      for (let k = 0; k < n; k++) {
        const dx = (k - (n - 1) / 2) * 3;
        rect(g, tx + dx * 0.5, ty, 3, 1, 'rgba(26,16,8,0.35)');
        line(g, tx + dx * 0.5, ty, tx + dx * 1.5, ty - 4 - rand() * 3, k % 2 ? '#9a8c40' : '#b8a44a', 1);
      }
    }
    // marciapiede di assi davanti alla facciata
    rect(g, A.x0, 44, spanW, 20, '#6e4a2a');
    paintPlankFloor(g, A.x0, 44, spanW, 20, ['#7c5430', '#744d2a', '#845a34', '#704a28', '#78502c'], '#3a2414', rand, { rowH: 10 });
    for (let x = A.x0 + 12; x < A.x1 - 6; x += 34) { rect(g, x, 49, 1, 1, 'rgba(230,180,110,0.8)'); rect(g, x + 15, 58, 1, 1, 'rgba(230,180,110,0.8)'); }
    rect(g, A.x0, 44, spanW, 1, 'rgba(255,210,150,0.25)');
    rect(g, A.x0, 63, spanW, 1, '#a87c48');
    rect(g, A.x0, 64, spanW, 2, 'rgba(14,8,4,0.6)');
    rect(g, A.x0, 66, spanW, 4, 'rgba(14,8,4,0.28)');
    rect(g, A.x0, 70, spanW, 3, 'rgba(14,8,4,0.14)');
    // ombreggiatura bordi
    rect(g, A.x0, A.y0, spanW, 4, 'rgba(14,8,4,0.30)');
    rect(g, A.x0, A.y1 - 16, spanW, 16, 'rgba(14,8,4,0.32)');
    rect(g, A.x0, A.y0, 8, spanH, 'rgba(14,8,4,0.30)');
    rect(g, A.x1 - 8, A.y0, 8, spanH, 'rgba(14,8,4,0.30)');
  }

  // ---------------- arredi ----------------
  function propCenter(p) {
    if (p.col && p.col.type === 'rect') return { x: p.col.x + p.col.w / 2, y: p.col.y + p.col.h / 2 };
    if (p.col && p.col.type === 'circle') return { x: p.col.x, y: p.col.y };
    return { x: p.x || 0, y: p.y || 0 };
  }

  function drawBottle(g, x, y, col, hi) {
    rect(g, x - 2, y - 4, 5, 9, '#1d110b');
    rect(g, x - 1, y - 2, 3, 6, col);
    rect(g, x, y - 4, 1, 2, col);
    rect(g, x - 1, y - 1, 1, 3, hi);
    rect(g, x - 1, y - 4, 3, 1, '#d9b06a');
  }
  function drawMug(g, x, y) {
    rect(g, x - 2, y - 3, 5, 6, '#1d110b');
    rect(g, x - 1, y - 2, 3, 4, '#d49a2a');
    rect(g, x - 1, y - 3, 3, 2, '#fff0c8');
    rect(g, x + 2, y - 1, 1, 2, '#d49a2a');
  }
  function drawGlass(g, x, y) {
    rect(g, x - 1, y - 2, 3, 5, '#1d110b');
    rect(g, x - 1, y - 1, 1, 3, '#bfe0e8');
    rect(g, x + 1, y - 1, 1, 3, '#7fa8b8');
  }

  const PROP_PAINTERS = {
    counter(g, p, rand) {
      const x = p.x, y = p.y, w = p.w, h = p.h, side = p.side || 'right';
      // sgabelli sul lato cliente
      for (let sy = y + 16; sy < y + h - 8; sy += 28) {
        const cx = side === 'right' ? x + w + 7 : x - 7;
        ell(g, cx + 1, sy + 1.5, 6, 5.5, 'rgba(0,0,0,0.25)');
        ell(g, cx, sy, 6.2, 6.0, '#1d110b');
        ell(g, cx, sy, 5.2, 5.0, '#8a5530');
        ell(g, cx - 0.6, sy - 0.6, 3.6, 3.2, '#b0743c');
        ell(g, cx - 1.2, sy - 1.2, 1.6, 1.3, '#d09a5c');
      }
      // mobile
      rect(g, x - 2, y - 2, w + 4, h + 4, '#1d110b');
      rect(g, x, y, w, h, '#8a5530');
      rect(g, x + 2, y + 2, w - 4, h - 4, '#9c6238');
      rect(g, x + 1, y + 1, w - 2, 2, '#c98f4e');
      rect(g, x + 1, y + 1, 2, h - 2, '#b87a46');
      rect(g, x + 1, y + h - 4, w - 2, 3, '#6b3f22');
      // assi
      for (let yy = y + 16; yy < y + h - 8; yy += 18) {
        rect(g, x + 4, yy, w - 8, 1, '#6f4424');
        rect(g, x + 4, yy + 1, w - 8, 1, 'rgba(255,220,170,0.10)');
        rect(g, x + 4 + Math.floor(rand() * (w - 12)), yy - 6, 1, 6, 'rgba(60,34,16,0.25)');
      }
      // bordo ottone sul lato cliente
      const bx = side === 'right' ? x + w - 4 : x + 1;
      rect(g, bx, y + 6, 3, h - 12, '#1d110b');
      rect(g, bx + 0.5, y + 8, 2, h - 16, '#d49a2a');
      rect(g, bx + 0.5, y + 8, 1, h - 16, '#ffe08a');
      // bottiglie, boccali, bicchieri
      const items = 4 + Math.floor(rand() * 3);
      for (let i = 0; i < items; i++) {
        const ix = x + 9 + rand() * (w - 18), iy = y + 16 + rand() * (h - 34);
        const kind = rand();
        if (kind < 0.42) drawBottle(g, ix, iy, rand() < 0.5 ? '#3f7a4a' : '#9a5a24', rand() < 0.5 ? '#9fdc9a' : '#f0c070');
        else if (kind < 0.75) drawMug(g, ix, iy);
        else drawGlass(g, ix, iy);
      }
    },

    table(g, p, rand) {
      const cx = p.x, cy = p.y, r = p.r;
      ell(g, cx + 2, cy + 2.5, r + 1, r, 'rgba(0,0,0,0.24)');
      ell(g, cx, cy, r + 2, r + 2, '#1d110b');
      ell(g, cx, cy, r, r, '#7a4a28');
      ell(g, cx, cy, r - 1, r - 1, '#9c6238');
      ell(g, cx - 1.5, cy - 1.5, r - 5, r - 5, '#b0743c');
      // assi
      const half = Math.sqrt(Math.max(0, (r - 3) * (r - 3) - 16));
      line(g, cx - half, cy - 4, cx + half, cy - 4, '#84512c');
      line(g, cx - half + 1, cy + 4, cx + half - 1, cy + 4, '#84512c');
      line(g, cx - half, cy - 3, cx + half, cy - 3, 'rgba(255,225,180,0.14)');
      // oggetti sul tavolo
      const kind = rand();
      if (kind < 0.45) {
        drawBottle(g, cx - 4, cy + 1, rand() < 0.5 ? '#9a5a24' : '#3f7a4a', '#f0c070');
        drawMug(g, cx + 5, cy - 3);
        drawGlass(g, cx + 4, cy + 5);
      } else if (kind < 0.8) {
        // carte da gioco
        rect(g, cx - 6, cy - 3, 5, 7, '#1d110b'); rect(g, cx - 5, cy - 2, 3, 5, '#f0e6c8'); rect(g, cx - 4, cy - 1, 1, 1, '#c93b32');
        rect(g, cx + 1, cy - 1, 5, 7, '#1d110b'); rect(g, cx + 2, cy, 3, 5, '#f0e6c8'); rect(g, cx + 3, cy + 1, 1, 1, '#c93b32');
        drawBottle(g, cx + 8, cy - 5, '#9a5a24', '#f0c070');
      } else {
        ell(g, cx, cy + 1, 5.5, 4.5, '#1d110b');
        ell(g, cx, cy, 4.5, 3.6, '#d9c9a2');
        ell(g, cx, cy, 2.8, 2.1, '#a8743c');
        drawGlass(g, cx - 7, cy - 2);
        drawMug(g, cx + 7, cy + 2);
      }
    },

    barrel(g, p) {
      const cx = p.x, cy = p.y, r = p.r || 10;
      ell(g, cx + 1.5, cy + 2, r + 0.5, r * 0.85, 'rgba(0,0,0,0.26)');
      ell(g, cx, cy, r + 1.6, r + 1.6, '#1d110b');
      ell(g, cx, cy, r, r, '#8a5530');
      ell(g, cx, cy, r - 2, r - 2, '#3b414d');
      ell(g, cx, cy, r - 3.4, r - 3.4, '#9c6238');
      ell(g, cx - 1.6, cy - 1.6, r - 5, r - 5, '#b87a46');
      rect(g, cx - 1, cy - r + 4, 2, r * 2 - 8, '#7a4a28');
      rect(g, cx - 1, cy - r + 6, 1, r * 2 - 12, '#c08a52');
      ell(g, cx + 2, cy + 2, 1.5, 1.5, '#4a2a16');
      rect(g, cx - r + 3, cy - r + 3, 1, 1, '#e0b070');
    },

    powder(g, p) {
      // botte di polvere da sparo: rossa, con teschio e simbolo di pericolo
      const cx = p.x, cy = p.y, r = p.r || 10;
      ell(g, cx + 1.5, cy + 2, r + 0.5, r * 0.85, 'rgba(0,0,0,0.28)');
      ell(g, cx, cy, r + 1.6, r + 1.6, '#1d110b');
      ell(g, cx, cy, r, r, '#a82a24');
      ell(g, cx, cy, r - 1.8, r - 1.8, '#c23a30');
      ell(g, cx, cy, r - 3.2, r - 3.2, '#d24a3a');
      ell(g, cx - 1.8, cy - 1.8, r - 5.2, r - 5.2, '#e86a52');
      rect(g, cx - r + 2, cy - 1, r * 2 - 4, 2, '#3a1410');
      rect(g, cx - r + 2, cy - 1, r * 2 - 4, 1, '#6a2a20');
      // teschio stilizzato
      rect(g, cx - 2, cy - 3, 4, 3, '#fff0d0');
      rect(g, cx - 2, cy, 1, 2, '#fff0d0'); rect(g, cx + 1, cy, 1, 2, '#fff0d0');
      rect(g, cx - 1, cy - 2, 1, 1, '#1d110b'); rect(g, cx + 1, cy - 2, 1, 1, '#1d110b');
      // scintilla della miccia
      rect(g, cx - 1, cy - r - 1, 2, 3, '#4a2a16');
      rect(g, cx + (Math.floor(p.seed || 0) % 2 ? 1 : -1), cy - r - 3, 1, 1, '#ffe36a');
    },

    crate(g, p) {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      rect(g, x + 2, y + h - 1, w, 3, 'rgba(0,0,0,0.25)');
      rect(g, x - 2, y - 2, w + 4, h + 4, '#1d110b');
      rect(g, x, y, w, h, '#9c6a3c');
      rect(g, x, y, w, 3, '#c98f4e');
      rect(g, x, y, 3, h, '#b07a46');
      rect(g, x + w - 3, y, 3, h, '#7a4e28');
      rect(g, x, y + h - 3, w, 3, '#6b4222');
      rect(g, x + 4, y + 4, w - 8, h - 8, '#8f5f34');
      line(g, x + 5, y + 5, x + w - 6, y + h - 6, '#6b4222', 2);
      line(g, x + w - 6, y + 5, x + 5, y + h - 6, '#a9743f', 2);
      rect(g, x + 2, y + 2, 2, 2, '#3a2214'); rect(g, x + w - 4, y + 2, 2, 2, '#3a2214');
      rect(g, x + 2, y + h - 4, 2, 2, '#3a2214'); rect(g, x + w - 4, y + h - 4, 2, 2, '#3a2214');
    },

    piano(g, p) {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      rect(g, x - 2, y - 2, w + 4, h + 4, '#1d110b');
      rect(g, x, y, w, h, '#4a2a1c');
      rect(g, x, y, w, 2, '#8a5530');
      rect(g, x + 3, y + 4, w - 6, h - 14, '#5e3624');
      rect(g, x + 5, y + 6, w - 10, 2, '#3a2014');
      // feltro rosso e tastiera
      rect(g, x, y + h - 10, w, 2, '#a52a2c');
      rect(g, x, y + h - 8, w, 8, '#efe6cf');
      for (let k = 0; k < w; k += 4) rect(g, x + k, y + h - 8, 1, 8, '#b8ad94');
      for (let k = 2; k < w - 3; k += 8) { rect(g, x + k, y + h - 8, 2, 5, '#1d110b'); }
      rect(g, x + w - 9, y + 7, 5, 3, '#1d110b');
      rect(g, x + 3, y + 1, 6, 1, '#d49a2a');
    },

    cactus(g, p, rand) {
      const cx = p.x, cy = p.y, r = p.r;
      ell(g, cx + 1.5, cy + 2, r + 1, r * 0.85, 'rgba(0,0,0,0.24)');
      // spine sul bordo
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * TAU + 0.3;
        rect(g, cx + Math.cos(a) * (r + 1.2), cy + Math.sin(a) * (r + 1.2), 1, 1, '#f0e0a0');
      }
      ell(g, cx, cy, r + 1.6, r + 1.6, '#14240f');
      ell(g, cx, cy, r, r, '#3f7a42');
      // coste radiali
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * TAU + 0.2;
        line(g, cx + Math.cos(a) * 2, cy + Math.sin(a) * 2, cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1),
          k % 2 ? '#2e5c34' : '#5ea054', 1);
      }
      ell(g, cx - r * 0.2, cy - r * 0.2, r * 0.36, r * 0.32, '#7cba64');
      ell(g, cx, cy, 1.6, 1.6, '#2e5c34');
      // fiori
      const nf = 1 + Math.floor(rand() * 2);
      for (let i = 0; i < nf; i++) {
        const a = rand() * TAU, rr = r * 0.55;
        const fx = cx + Math.cos(a) * rr, fy = cy + Math.sin(a) * rr;
        ell(g, fx, fy, 1.8, 1.8, '#e0607a');
        rect(g, fx, fy, 1, 1, '#ffe08a');
      }
    },

    rock(g, p, rand) {
      const cx = p.x, cy = p.y, r = p.r;
      const ox = rand() < 0.5 ? 1 : -1;
      ell(g, cx + 2, cy + 2.5, r + 1, r * 0.82, 'rgba(0,0,0,0.25)');
      ell(g, cx, cy, r + 1.4, r * 0.86 + 1.4, '#241d18');
      ell(g, cx, cy, r, r * 0.86, '#6e6255');
      ell(g, cx - 1.2, cy - 1.2, r * 0.86, r * 0.7, '#8d8072');
      ell(g, cx - 2.2 * ox, cy - 2.4, r * 0.52, r * 0.36, '#b3a591');
      ell(g, cx + r * 0.3, cy + r * 0.3, r * 0.3, r * 0.22, '#5c5045');
      // crepe
      line(g, cx - r * 0.3, cy + 1, cx + 1, cy + r * 0.35, '#4e4339', 1);
      line(g, cx + 1, cy + r * 0.35, cx + r * 0.4, cy + r * 0.3, '#4e4339', 1);
      // sassolini attorno
      ell(g, cx + r + 3, cy + 2, 2.2, 1.6, '#241d18');
      ell(g, cx + r + 3, cy + 2, 1.4, 1.0, '#8d8072');
      ell(g, cx - r - 3, cy - 2, 1.8, 1.3, '#241d18');
      ell(g, cx - r - 3, cy - 2, 1.1, 0.8, '#a39684');
    },

    trough(g, p, rand) {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      rect(g, x + 2, y + h, w, 3, 'rgba(0,0,0,0.25)');
      rect(g, x - 2, y - 2, w + 4, h + 4, '#1d110b');
      rect(g, x, y, w, h, '#7a4e2c');
      rect(g, x, y, w, 2, '#c98f4e');
      rect(g, x, y, 2, h, '#9c6a3c');
      rect(g, x, y + h - 2, w, 2, '#57351d');
      rect(g, x + 3, y + 3, w - 6, h - 6, '#244c5e');
      rect(g, x + 4, y + 4, w - 8, h - 9, '#3a7c96');
      rect(g, x + 5, y + 4, w - 10, 2, '#6fb0c4');
      for (let i = 0; i < 4; i++) {
        const wx = x + 8 + rand() * (w - 22), wy = y + 7 + rand() * (h - 13);
        rect(g, wx, wy, 5, 1, '#a8dcea');
      }
      rect(g, x + w - 14, y + 6, 2, 1, '#eaf8fc');
      rect(g, x + 3, y + 2, 2, 2, '#3a2214'); rect(g, x + w - 5, y + 2, 2, 2, '#3a2214');
    },

    hay(g, p, rand) {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      rect(g, x + 2, y + h - 1, w, 3, 'rgba(0,0,0,0.24)');
      rect(g, x - 2, y - 2, w + 4, h + 4, '#1d110b');
      rect(g, x, y, w, h, '#d4a23c');
      rect(g, x, y, w, 2, '#f0c65a');
      rect(g, x, y + h - 3, w, 3, '#a87a24');
      for (let i = 0; i < 6; i++) rect(g, x + 1, y + 3 + i * 2, w - 2, 1, i % 2 ? '#b98a2c' : '#e3b74c');
      rect(g, x + w / 3, y, 2, h, '#7a4e28');
      rect(g, x + w * 2 / 3 - 1, y, 2, h, '#7a4e28');
      for (let i = 0; i < 4; i++) rect(g, x - 2 - rand() * 3, y + 3 + rand() * (h - 6), 3, 1, '#e3b74c');
      for (let i = 0; i < 3; i++) rect(g, x + w + rand() * 2, y + 3 + rand() * (h - 6), 3, 1, '#c99a34');
    },

    chair(g, p) {
      const cx = p.x, cy = p.y, r = p.r || 6;
      ell(g, cx + 1, cy + 1.5, r + 0.6, r * 0.8 + 0.4, 'rgba(0,0,0,0.22)');
      ell(g, cx, cy, r + 1.4, r + 1.4, '#1d110b');
      ell(g, cx, cy, r, r, '#9c6238');
      ell(g, cx - 0.8, cy - 0.8, r - 2.2, r - 2.2, '#c98f4e');
      ell(g, cx + 0.8, cy + 0.8, r - 3.6, r - 3.6, '#84512c');
      rect(g, cx - r - 1, cy - r - 4, r * 2 + 2, 5, '#1d110b');
      rect(g, cx - r, cy - r - 3, r * 2, 3, '#8a5530');
      rect(g, cx - r, cy - r - 3, r * 2, 1, '#c98f4e');
      rect(g, cx - r + 2, cy - r - 1, 2, 3, '#1d110b'); rect(g, cx + r - 4, cy - r - 1, 2, 3, '#1d110b');
    },

    stool(g, p) {
      const cx = p.x, cy = p.y, r = p.r || 5.5;
      ell(g, cx + 1, cy + 1.5, r + 0.5, r * 0.8 + 0.3, 'rgba(0,0,0,0.24)');
      ell(g, cx, cy, r + 1.3, r + 1.3, '#1d110b');
      ell(g, cx, cy, r, r, '#8a5530');
      ell(g, cx - 0.6, cy - 0.6, r - 1.8, r - 1.8, '#b0743c');
      ell(g, cx - 1.2, cy - 1.2, r - 3.4, r - 3.4, '#d09a5c');
      ell(g, cx + 0.6, cy + 0.6, 1.0, 1.0, '#6b3d20');
    },

    fence(g, p) {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      for (const ry of [y - 4, y + h - 6]) { rect(g, x, ry - 1, w, 5, '#120a08'); rect(g, x, ry, w, 3, '#7a4e28'); }
      for (let k = 2; k < w; k += (w - 8) / 2) { rect(g, x + k - 1, y - 9, 6, h + 10, '#120a08'); rect(g, x + k, y - 8, 4, h + 8, '#9c6a3c'); }
    },

    wagon(g, p, rand) {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      ell(g, x + w / 2 + 2, y + h + 1, w / 2 + 1, 6, 'rgba(0,0,0,0.24)');
      for (const wy of [y + 9, y + h - 9]) {
        ell(g, x - 1, wy, 6.5, 6.5, '#1d110b');
        ell(g, x - 1, wy, 5.2, 5.2, '#3a2a1e');
        ell(g, x - 1, wy, 3.6, 3.6, '#7a5a3a');
        ell(g, x - 1, wy, 1.2, 1.2, '#1d110b');
        rect(g, x - 6, wy, 10, 1, '#2a1d14'); rect(g, x - 1, wy - 5, 1, 10, '#2a1d14');
      }
      rect(g, x - 2, y - 2, w + 4, h + 4, '#1d110b');
      rect(g, x, y, w, h, '#9c6a3c');
      for (let i = 0; i < 4; i++) {
        rect(g, x, y + 2 + i * ((h - 5) / 3), w, 1, '#5a3a20');
        rect(g, x, y + 3 + i * ((h - 5) / 3), w, 1, 'rgba(255,220,170,0.13)');
      }
      rect(g, x, y, w, 3, '#c98f4e');
      rect(g, x, y + h - 4, w, 4, '#6b4222');
      rect(g, x, y, 3, h, '#b07a46');
      rect(g, x + w - 3, y, 3, h, '#7a4e28');
      ell(g, x + w * 0.32, y + h * 0.42, 7, 5.5, '#1d110b'); ell(g, x + w * 0.32, y + h * 0.42, 6, 4.5, '#c9b27c'); ell(g, x + w * 0.3, y + h * 0.36, 3, 2, '#e6d5a3');
      ell(g, x + w * 0.58, y + h * 0.62, 6, 5, '#1d110b'); ell(g, x + w * 0.58, y + h * 0.62, 5, 4, '#b39a66'); ell(g, x + w * 0.56, y + h * 0.56, 2.4, 1.6, '#d9c490');
      rect(g, x + w * 0.72, y + h * 0.25, 10, 9, '#1d110b'); rect(g, x + w * 0.72 + 1, y + h * 0.25 + 1, 8, 7, '#8f5f34'); rect(g, x + w * 0.72 + 1, y + h * 0.25 + 1, 8, 1, '#c98f4e');
      rect(g, x + w, y + h / 2 - 1, 12, 3, '#1d110b'); rect(g, x + w, y + h / 2, 11, 1, '#8a5530');
    },

    bottle(g, p) {
      drawBottle(g, p.x, p.y, p.col || '#3f7a4a', p.hi || '#9fdc9a');
    },
  };

  function paintProps(g, props) {
    const sorted = props.slice().sort((a, b) => propCenter(a).y - propCenter(b).y);
    for (const p of sorted) {
      const fn = PROP_PAINTERS[p.kind];
      if (fn) fn(g, p, rng(p.seed || 1));
    }
  }

  // tende e panni stesi: bloccano la vista ma si attraversano
  function drapePost(g, x, y) {
    ell(g, x, y + 1, 5, 2, 'rgba(14,8,5,0.35)');
    rect(g, x - 3, y - 13, 6, 14, '#1d110b');
    rect(g, x - 2, y - 12, 4, 12, '#6b4526');
    rect(g, x - 2, y - 12, 1, 12, '#94663a');
    rect(g, x - 2, y - 12, 4, 2, '#a8774a');
  }
  // stoffa tesa lungo il lato lungo: pieghe morbide e orlo irregolare
  function cloth(g, x, y, len, thick, vert, pal, rand) {
    const put = (u, v, lu, lv, col) => vert ? rect(g, x + v, y + u, lv, lu, col) : rect(g, x + u, y + v, lu, lv, col);
    for (let u = 0; u < len; u++) {
      const wave = Math.sin(u * 0.29) + Math.sin(u * 0.11 + 1.7) * 0.6;
      const drop = thick + Math.round(wave);
      put(u, -1, 1, drop + 2, '#24130d');
      put(u, 0, 1, drop, wave > 0.55 ? pal[2] : wave < -0.55 ? pal[0] : pal[1]);
      put(u, drop - 2, 1, 1, pal[0]);
    }
    put(-1, -1, 1, thick + 2, '#24130d'); put(len, -1, 1, thick + 2, '#24130d');
    for (let i = 0; i < 2; i++) { // rammendi
      const u = 6 + Math.floor(rand() * Math.max(1, len - 16));
      put(u, 2 + Math.floor(rand() * Math.max(1, thick - 7)), 4, 3, pal[0]);
    }
  }
  function paintLaundry(g, x, y, w, h, rand) {
    const rope = (px) => y - 4 + Math.round(Math.sin((px - x) / w * Math.PI) * 3);
    drapePost(g, x - 2, y + h - 2); drapePost(g, x + w + 2, y + h - 2);
    for (const px of [x - 2, x + w + 1]) rect(g, px, y - 6, 2, h - 8, '#4a2f1a');
    for (let px = x; px < x + w; px++) rect(g, px, rope(px), 1, 1, '#2a1a10');
    const pals = [['#a99a7c', '#cfc0a0', '#e4d8bc'], ['#3d5368', '#56738c', '#7b97ab'], ['#6e2a26', '#94403a', '#b4605a'], ['#8a6a30', '#ab8a46', '#c9aa66']];
    let px = x + 4;
    while (px < x + w - 14) {
      const pal = pals[Math.floor(rand() * pals.length)], kind = Math.floor(rand() * 3);
      const cw = kind === 2 ? 18 : 12, top = rope(px + cw / 2) + 1, ch = h + 1;
      if (kind === 0) { // camicia
        rect(g, px - 3, top, cw + 6, 6, '#24130d'); rect(g, px - 2, top + 1, cw + 4, 4, pal[1]);
        rect(g, px, top + 1, cw, ch, '#24130d'); rect(g, px + 1, top + 1, cw - 2, ch - 1, pal[1]);
        rect(g, px + 1, top + 1, 2, ch - 1, pal[2]); rect(g, px + cw / 2, top + 3, 1, ch - 4, pal[0]);
        rect(g, px + cw / 2 - 2, top + 1, 4, 2, '#24130d');
      } else if (kind === 1) { // calzoni
        rect(g, px, top, cw, ch + 2, '#24130d'); rect(g, px + 1, top + 1, cw - 2, ch, pal[0]);
        rect(g, px + 1, top + 1, cw - 2, 3, pal[1]); rect(g, px + cw / 2 - 1, top + 5, 2, ch - 3, '#24130d');
      } else { // lenzuolo
        cloth(g, px, top + 1, cw, ch - 2, false, pal, rand);
      }
      rect(g, px + 1, top - 2, 2, 4, '#c98f4e'); rect(g, px + cw - 3, top - 2, 2, 4, '#c98f4e');
      px += cw + 8;
    }
  }
  // tre fette: i pali restano interi, la stoffa in mezzo si allunga
  function stretch(g, img, x, y, len, thick, cap, vert) {
    const k = thick / (vert ? img.width : img.height), c = cap, src = vert ? img.height : img.width;
    const parts = [[0, c, 0, c * k], [c, src - 2 * c, c * k, len - 2 * c * k], [src - c, c, len - c * k, c * k]];
    for (const [sa, sw, da, dw] of parts) {
      if (vert) g.drawImage(img, 0, sa, img.width, sw, x, y + da, thick, dw + 0.3);
      else g.drawImage(img, sa, 0, sw, img.height, x + da, y, dw + 0.3, thick);
    }
  }
  function paintDrapeSprite(g, d, theme, rand) {
    if (typeof SCENERY === 'undefined') return false;
    const x = Math.round(d.x), y = Math.round(d.y), w = Math.round(d.w), h = Math.round(d.h);
    if (d.kind === 'laundry') {
      const names = ['camicia', 'calzoni', 'mutandoni', 'lenzuolo', 'tovaglia'], post = SCENERY.get('panni_palo');
      const imgs = names.map((n) => SCENERY.get('panni_' + n));
      if (!post || imgs.some((i) => !i)) return false;
      const K = 0.27; // unita' di gioco per pixel del file
      rect(g, x - 4, y - 8, w + 8, 1, '#2a1a10');
      for (const px of [x - 8, x + w + 1]) g.drawImage(post, px, y + h + 6 - 32, 8.4, 32);
      let px = x + 3, i = Math.floor(rand() * imgs.length);
      while (px < x + w - 9) {
        const img = imgs[i++ % imgs.length], cw = img.width * K, ch = img.height * K;
        if (px + cw > x + w) break;
        g.drawImage(img, px, y - 10, cw, ch);
        px += cw + 3;
      }
      return true;
    }
    const vert = h > w, st = theme === 'street';
    const img = SCENERY.get((st ? 'telo' : 'tenda') + (vert ? '_stretta' : ''));
    const narrow = SCENERY.get(st ? 'telo_stretto' : 'tenda_stretta');
    g.save(); g.globalAlpha = 0.25; rect(g, x + 2, y + 4, w, h, '#140b07'); g.restore();
    if (vert) {
      if (!narrow) return false;
      stretch(g, narrow, x + Math.round(w / 2) - 10, y - 16, h + 22, 20, 30, true);
    } else {
      if (!img) return false;
      stretch(g, img, x - 8, y + h + 5 - 36, w + 16, 36, 22, false);
    }
    return true;
  }

  function paintDrapes(g, drapes, theme, rand) {
    if (!drapes || !drapes.length) return;
    const st = theme === 'street';
    for (const d of drapes) {
      // fuori dal paese niente velluto da saloon: tela grezza. Restano tende, perche' coprono la vista ma non i colpi
      if (envName && envName !== 'paese') theme = 'street';
      if (paintDrapeSprite(g, d, theme, rand)) continue;
      const x = Math.round(d.x), y = Math.round(d.y), w = Math.round(d.w), h = Math.round(d.h);
      if (d.kind === 'laundry') { paintLaundry(g, x, y, w, h, rand); continue; }
      const vert = h > w, len = vert ? h : w, thick = vert ? w : h;
      // tela grezza in strada, velluto scuro nel saloon
      const pal = theme === 'street' ? ['#8f7650', '#ab9268', '#c4ac80'] : ['#46121a', '#601b22', '#7a2a2e'];
      g.save(); g.globalAlpha = 0.25; rect(g, x + 3, y + 5, w, h, '#140b07'); g.restore();
      cloth(g, x, y, len, thick, vert, pal, rand);
      if (theme !== 'street') { // filo d'oro lungo l'orlo
        if (vert) rect(g, x + w - 4, y + 2, 1, h - 4, '#a8803a'); else rect(g, x + 2, y + h - 4, w - 4, 1, '#a8803a');
      }
      if (vert) {
        drapePost(g, x + Math.round(w / 2), y + 3); drapePost(g, x + Math.round(w / 2), y + h + 6);
      } else {
        rect(g, x - 4, y - 2, w + 8, 2, '#3a2414'); rect(g, x - 4, y - 2, w + 8, 1, '#8a6238');
        drapePost(g, x - 5, y + h + 3); drapePost(g, x + w + 5, y + h + 3);
        for (let px = x + 4; px < x + w - 2; px += 12) rect(g, px, y - 3, 2, 4, '#c9a05a');
      }
    }
  }

  function paintProp(g, p) {
    const fn = PROP_PAINTERS[p.kind];
    if (fn) fn(g, p, rng((p.seed || 1) + (p.paintSeed || 0)));
  }

  // ---------------- facciata, muri, finestre ----------------
  function drawWindow(g, cx, y, trim, trimHi, trimDk, street) {
    const shCol = street ? '#2e5a58' : '#2f5e52';
    const shHi = street ? '#4e9088' : '#549a86';
    const shDk = street ? '#183634' : '#1a3a32';
    g.save(); g.globalAlpha = 0.14; ell(g, cx, y + 14, 35, 23, '#ffd27a'); g.restore();
    if (facade(g, 'fac_finestra', cx, y + 29)) return;
    for (const sx of [cx - 28, cx + 21]) {
      rect(g, sx, y + 1, 7, 23, '#120a08');
      rect(g, sx + 1, y + 2, 5, 21, shCol);
      rect(g, sx + 1, y + 2, 5, 2, shHi);
      rect(g, sx + 1, y + 21, 5, 2, shDk);
      for (let i = 0; i < 4; i++) rect(g, sx + 1, y + 6 + i * 4, 5, 1, 'rgba(8,4,4,0.45)');
    }
    rect(g, cx - 21, y - 1, 42, 27, '#120a08');
    rect(g, cx - 20, y, 40, 25, trim);
    rect(g, cx - 20, y, 40, 1, trimHi);
    rect(g, cx - 20, y + 23, 40, 2, trimDk);
    rect(g, cx - 16, y + 4, 32, 17, '#5a2c14');
    rect(g, cx - 15, y + 4, 30, 17, '#ffc85c');
    rect(g, cx - 15, y + 4, 30, 5, '#ffe9a0');
    rect(g, cx - 15, y + 15, 30, 6, '#f09a34');
    rect(g, cx - 15, y + 4, 30, 2, '#fff3c8');
    rect(g, cx - 13, y + 6, 4, 11, 'rgba(255,248,214,0.7)');
    rect(g, cx - 1, y + 4, 2, 17, trimDk);
    rect(g, cx - 15, y + 12, 30, 2, trimDk);
    rect(g, cx - 23, y + 24, 46, 4, '#120a08');
    rect(g, cx - 22, y + 25, 44, 2, trimHi);
    rect(g, cx - 22, y + 27, 44, 1, trimDk);
  }

  function facade(g, id, cx, by) {
    if (typeof SCENERY === 'undefined' || !SCENERY.has(id)) return false;
    SCENERY.stand(g, id, cx, by);
    return true;
  }

  function drawPoster(g, x, y, rand) {
    // lo sprite e' piu' largo del disegno: si scosta dalla lanterna
    if (facade(g, 'fac_manifesto', x + 7 + (x < 320 ? -6 : 6), y + 19)) return;
    rect(g, x - 1, y - 1, 16, 19, '#120a08');
    rect(g, x, y, 14, 17, '#f2e2bc');
    rect(g, x, y, 14, 4, '#9a2226');
    rect(g, x + 1, y + 1, 12, 1, '#d0402e');
    rect(g, x + 3, y + 2, 8, 1, '#ffe6b4');
    rect(g, x + 4, y + 5, 5, 5, '#caa46e');
    rect(g, x + 3, y + 4, 7, 1, '#3a2214');
    rect(g, x + 5, y + 7, 1, 1, '#2a1810'); rect(g, x + 7, y + 7, 1, 1, '#2a1810');
    rect(g, x + 5, y + 9, 3, 1, '#7a5a34');
    rect(g, x + 6, y + 11, 2, 2, '#c9913c');
    rect(g, x + 2, y + 13, 4, 1, '#6b4a2a'); rect(g, x + 9, y + 13, 3, 1, '#6b4a2a');
    rect(g, x + 2, y + 15, 10, 1, '#6b4a2a');
    rect(g, x + 2, y + 11, 3, 1, '#6b4a2a');
    // angolo strappato
    rect(g, x + 12, y, 2, 2, '#4a3226');
  }

  function drawLantern(g, x, y) {
    const halo = g.createRadialGradient(x, y + 12, 2, x, y + 12, 24);
    halo.addColorStop(0, 'rgba(255,200,100,0.24)'); halo.addColorStop(1, 'rgba(255,184,74,0)');
    g.fillStyle = halo; g.fillRect(x - 24, y - 12, 48, 48);
    if (facade(g, 'fac_lanterna', x - 2, y + 23)) return;
    rect(g, x - 12, y, 12, 2, '#120a08');
    rect(g, x - 12, y, 11, 1, '#c9913c');
    rect(g, x - 2, y + 2, 2, 4, '#120a08');
    rect(g, x - 2, y + 2, 1, 3, '#c9913c');
    rect(g, x - 7, y + 5, 14, 15, '#120a08');
    rect(g, x - 6, y + 6, 12, 13, '#8a5a2a');
    rect(g, x - 5, y + 7, 10, 11, '#ffdc84');
    rect(g, x - 5, y + 7, 10, 2, '#fff3c0');
    rect(g, x - 3, y + 9, 4, 5, '#fff8dc');
    rect(g, x - 5, y + 16, 10, 2, '#c9913c');
    rect(g, x - 3, y + 19, 6, 1, '#120a08');
    rect(g, x - 1, y + 8, 1, 9, '#8a5a2a');
  }

  function paintFacade(g, theme, rand, rw) {
    rw = rw || W;
    const st = theme === 'street';
    const planks = st ? ['#5c3d28', '#573824', '#61412c', '#523424', '#5a3b26'] : ['#6e2f24', '#672b21', '#753327', '#60281f', '#6b2d23'];
    const seam = st ? '#2a1a10' : '#34120c';
    const beam = st ? '#3e281a' : '#47201a';
    const beamHi = st ? '#a87c44' : '#c06a3c';
    const trim = st ? '#c2924e' : '#d9a04a';
    const trimHi = st ? '#f0cf92' : '#ffe2a0';
    const trimDk = '#24120c';
    // assi verticali
    for (let x = 0; !wallTex(g, theme, 0, 0, rw, 40) && x < rw; x += 16) {
      rect(g, x, 0, 16, 40, planks[Math.floor(rand() * planks.length)]);
      rect(g, x + 15, 0, 1, 40, seam);
      rect(g, x, 0, 1, 40, 'rgba(255,220,170,0.07)');
      for (let i = 0; i < 2; i++) {
        rect(g, x + 3 + Math.floor(rand() * 10), 4 + Math.floor(rand() * 24), 1, 3 + Math.floor(rand() * 6), 'rgba(0,0,0,0.16)');
      }
    }
    // trave orizzontale
    rect(g, 0, 33, rw, 11, beam);
    rect(g, 0, 33, rw, 2, beamHi);
    rect(g, 0, 35, rw, 1, 'rgba(20,10,6,0.45)');
    rect(g, 0, 43, rw, 1, '#0d0706');
    for (let x = 8; x < rw; x += 22) { rect(g, x, 38, 2, 2, '#120a08'); rect(g, x, 38, 1, 1, trimHi); }
    // una porta per ogni casella della mappa
    for (let x = 0; x < Math.round((rw - 32) / 608); x++) { g.save(); g.translate(608 * x, 0); paintFrontDoor(g, st, rand, trim, trimHi, trimDk); g.restore(); }
  }

  // finestre, lanterne, stipiti e insegna di una porta a nord
  function paintFrontDoor(g, st, rand, trim, trimHi, trimDk) {
    const away = envName && envName !== 'paese';
    if (!away) {
      drawWindow(g, 218, 10, trim, trimHi, trimDk, st);
      drawWindow(g, 422, 10, trim, trimHi, trimDk, st);
      drawPoster(g, 252, 15, rand);
      drawPoster(g, 375, 15, rand);
    } else {
      const k = Math.floor(rand() * 4);
      [214, 426].forEach((cx, i) => facade(g, 'amb_' + envName + '_arr' + ((k + i * 2 + 1) % 4), cx, 47));
    }

    // lanterne
    drawLantern(g, 272, 17);
    drawLantern(g, 368, 17);

    // stipiti e architrave della porta
    rect(g, 278, 13, 84, 6, '#120a08');
    rect(g, 279, 14, 82, 4, trim);
    rect(g, 279, 14, 82, 1, trimHi);
    rect(g, 279, 17, 82, 1, trimDk);
    rect(g, 282, 19, 10, 25, '#120a08');
    rect(g, 284, 19, 6, 25, trim);
    rect(g, 284, 19, 1, 25, trimHi);
    rect(g, 288, 19, 2, 25, trimDk);
    rect(g, 348, 19, 10, 25, '#120a08');
    rect(g, 350, 19, 6, 25, trim);
    rect(g, 350, 19, 1, 25, trimHi);
    rect(g, 354, 19, 2, 25, trimDk);
    // vano porta (fondo scuro, le ante sono disegnate a parte)
    rect(g, 292, 19, 56, 25, '#140c08');

    // insegna appesa (finisce sopra l'architrave, a y 13)
    rect(g, 282, 0, 76, 13, '#120a08');
    rect(g, 284, 1, 72, 11, '#2a140e');
    rect(g, 284, 1, 72, 1, '#d9a04a'); rect(g, 284, 11, 72, 1, '#d9a04a');
    rect(g, 286, 5, 2, 2, '#ffe2a0'); rect(g, 352, 5, 2, 2, '#ffe2a0');
    text(g, away ? I18N.tr(envName.toUpperCase()) : st ? 'TIENDA' : 'SALOON', 320, 2, '#ffe08a', { align: 'center', scale: 1, shadow: '#7a3a10' });
  }

  function wallTex(g, theme, x, y, w, h) {
    return typeof SCENERY !== 'undefined' && SCENERY.wall(g, theme, x, y, w, h);
  }

  function paintWalls(g, theme, rand, rw, rh, hints) {
    rw = rw || W; rh = rh || H;
    const st = theme === 'street';
    const y0 = A.y0, y1 = A.y1, spanH = y1 - y0, rx = rw - 16;
    // muri laterali
    const wall = st ? '#3e3526' : '#3a2018';
    const wallSeam = st ? '#282116' : '#24120c';
    const trim = st ? '#94794a' : '#9a6234';
    const trimHi = st ? '#d4b074' : '#e6aa5c';
    rect(g, 0, y0, 16, spanH, wall);
    rect(g, rx, y0, 16, spanH, wall);
    const texL = wallTex(g, theme, 0, y0, 16, spanH), texR = wallTex(g, theme, rx, y0, 16, spanH);
    if (texL && texR) { rect(g, 0, y0, 16, spanH, 'rgba(12,6,4,0.3)'); rect(g, rx, y0, 16, spanH, 'rgba(12,6,4,0.3)'); }
    for (let y = y0; !(texL && texR) && y < y1; y += 9) {
      rect(g, 0, y, 16, 1, wallSeam); rect(g, rx, y, 16, 1, wallSeam);
      rect(g, 1, y + 1, 10, 1, 'rgba(255,220,170,0.08)');
      rect(g, rx + 1, y + 1, 10, 1, 'rgba(255,220,170,0.08)');
      if (st) {
        rect(g, 2 + rand() * 9, y + 3 + rand() * 4, 3, 1, 'rgba(255,220,160,0.16)');
        rect(g, rx + 2 + rand() * 9, y + 3 + rand() * 4, 3, 1, 'rgba(255,220,160,0.16)');
      }
    }
    rect(g, 11, y0, 1, spanH, '#120a08');
    rect(g, 12, y0, 4, spanH, trim);
    rect(g, 13, y0, 1, spanH, trimHi);
    rect(g, 16, y0, 1, spanH, '#120a08');
    rect(g, rx - 1, y0, 1, spanH, '#120a08');
    rect(g, rx, y0, 4, spanH, trim);
    rect(g, rx + 2, y0, 1, spanH, trimHi);
    rect(g, rx + 4, y0, 1, spanH, '#120a08');
    // muro in basso
    const bot = st ? '#1e1712' : '#1b0e0a';
    const by = rh - 22;
    rect(g, 0, by, rw, 22, bot);
    if (wallTex(g, theme, 0, by, rw, 22)) rect(g, 0, by, rw, 22, 'rgba(12,6,4,0.62)');
    rect(g, 0, by, rw, 1, '#8a5e2e');
    rect(g, 0, by + 1, rw, 1, '#5a3a20');
    rect(g, 0, by + 2, rw, 4, 'rgba(0,0,0,0.25)');
    for (let x = 14; x < rw; x += 40) { rect(g, x, by + 3, 2, 2, '#0b0706'); rect(g, x, by + 3, 1, 1, '#b8843e'); }
  }

  // muro chiuso al posto della porta nord, quando la stanza non ha uscite a nord
  // chiude con le assi il vano delle colonne senza porta a nord
  function paintNorthWall(g, theme, rand, north) {
    north.forEach(function (open, i) {
      if (open) return;
      g.save(); g.translate(608 * i, 0);
      boardDoor(g, theme, rand, north.length > 1);
      g.restore();
    });
  }
  function boardDoor(g, theme, rand, narrow) {
    const st = theme === 'street';
    const planks = st ? ['#6e4a32', '#684430', '#76503a', '#62402c'] : ['#8c3c2c', '#843528', '#944230', '#7e3328'];
    rect(g, 282, 19, 76, 25, '#120a08');
    if (!wallTex(g, theme, 282, 19, 76, 25)) {
      for (let i = 0; i < 5; i++) rect(g, 285 + i * 14, 19, 14, 25, planks[Math.floor(rand() * planks.length)]);
      for (let i = 1; i < 5; i++) rect(g, 285 + i * 14, 19, 1, 25, '#2a140e');
    }
    rect(g, 282, 14, 76, 5, '#120a08');
    rect(g, 284, 15, 72, 3, st ? '#c2924e' : '#d9a04a');
    rect(g, 284, 15, 72, 1, st ? '#f0cf92' : '#ffe2a0');
    // nelle stanze larghe la trave si ripara solo davanti al vano, cosi non si vede lo stacco
    const x = narrow ? 278 : 0, w = narrow ? 84 : 640;
    rect(g, x, 33, w, 11, narrow ? (st ? '#3e281a' : '#47201a') : st ? '#4a3020' : '#54231a');
    rect(g, x, 33, w, 2, narrow ? (st ? '#a87c44' : '#c06a3c') : st ? '#b88a4e' : '#d0743f');
    rect(g, x, 43, w, 1, '#0d0706');
  }

  // muri e strutture interne delle forme stanza (pilastri, palco, soppalco, ali)
  function paintSolidBlock(g, s, theme, rand) {
    const x = s.x, y = s.y, w = s.w, h = s.h, st = theme === 'street';
    if (s.kind === 'stage') {
      rect(g, x - 2, y - 2, w + 4, h + 4, '#150b07');
      rect(g, x, y, w, h, '#6e4526');
      for (let yy = y + 2; yy < y + h - 2; yy += 9) {
        rect(g, x + 2, yy, w - 4, 8, yy % 18 === 0 ? '#7f5230' : '#75492a');
        rect(g, x + 2, yy, w - 4, 1, '#4a2c19');
      }
      rect(g, x, y, w, 10, '#8a1f22'); rect(g, x, y, w, 2, '#c94a3c'); rect(g, x, y + 8, w, 2, '#5e1418');
      for (let fx = x + 2; fx < x + w - 2; fx += 6) rect(g, fx, y - 3, 3, 4, '#e6ac3e');
      rect(g, x, y + 10, w, 3, '#d49a2a');
      rect(g, x + 4, y + 15, w - 8, 2, '#4a2c19');
      return;
    }
    if (s.kind === 'porch') {
      if (typeof SCENERY !== 'undefined' && SCENERY.porch(g, s)) return;
      rect(g, x - 2, y - 2, w + 4, h + 4, '#150b07');
      rect(g, x, y, w, h, '#9c6c3a');
      for (let yy = y + 2; yy < y + h - 2; yy += 10) {
        rect(g, x + 2, yy, w - 4, 9, yy % 20 === 0 ? '#a7743f' : '#96683a');
        rect(g, x + 2, yy, w - 4, 1, '#5a3a20');
      }
      rect(g, x, y, w, 8, '#b8342c'); rect(g, x, y, w, 2, '#e06a54'); rect(g, x, y + 6, w, 2, '#7a1c18');
      for (let sx = x + 3; sx < x + w - 4; sx += 14) rect(g, sx, y, 6, 8, '#e6d5a3');
      for (let px = x + 8; px < x + w - 4; px += 40) {
        rect(g, px, y - 8, 6, 9, '#150b07'); rect(g, px + 1, y - 7, 4, 8, '#a7743f'); rect(g, px + 1, y - 7, 1, 8, '#d9a55c');
      }
      return;
    }
    if (s.kind === 'balcony') {
      rect(g, x - 2, y - 2, w + 4, h + 4, '#150b07');
      rect(g, x, y, w, h, '#5e3a22');
      for (let yy = y + 2; yy < y + h - 2; yy += 8) {
        rect(g, x + 2, yy, w - 4, 7, yy % 16 === 0 ? '#7a4e2c' : '#6c4325');
        rect(g, x + 2, yy, w - 4, 1, '#3f2515');
      }
      const fromLeft = x < 300;
      const px0 = fromLeft ? x + w - 8 : x + 2;
      rect(g, px0, y, 6, h, '#1d110b'); rect(g, px0 + 1, y, 4, h, '#8a5530'); rect(g, px0 + 1, y, 1, h, '#d49a2a');
      const ry0 = y + h - 8;
      rect(g, x, ry0, w, 6, '#1d110b'); rect(g, x, ry0 + 1, w, 4, '#8a5530'); rect(g, x, ry0 + 1, w, 1, '#d49a2a');
      for (let kx = x + 6; kx < x + w - 4; kx += 14) {
        rect(g, kx, ry0 - 3, 4, 6, '#150b07'); rect(g, kx + 1, ry0 - 2, 2, 4, '#e6ac3e');
      }
      for (let ky = y + 10; ky < y + h - 10; ky += 14) {
        rect(g, fromLeft ? px0 - 3 : px0 + 4, ky, 4, 4, '#150b07');
      }
      return;
    }
    if (s.kind === 'pillar') {
      rect(g, x + 3, y + h, w, 4, 'rgba(0,0,0,0.22)');
      rect(g, x + 1, y + 1, w, h, '#150b07');
      rect(g, x + 3, y + 3, w - 4, h - 4, st ? '#a37a4c' : '#8a5530');
      rect(g, x + 5, y + 5, w - 8, h - 8, st ? '#b8905e' : '#9c6238');
      rect(g, x + 5, y + 5, 2, h - 8, st ? '#d0a878' : '#c98f4e');
      rect(g, x + 3, y + 3, w - 4, 3, st ? '#d0a878' : '#c98f4e');
      rect(g, x + 3, y + h - 6, w - 4, 3, '#5a3a20');
      rect(g, x + w / 2 - 1, y + h / 2 - 1, 3, 3, '#3a2214');
      return;
    }
    // muro interno (ala, corridoio, angolo cieco)
    rect(g, x + 4, y + h, w, 5, 'rgba(0,0,0,0.22)');
    rect(g, x - 2, y - 2, w + 4, h + 4, '#150b07');
    if (wallTex(g, theme, x, y, w, h)) {
      rect(g, x, y + h - 6, w, 6, 'rgba(12,6,4,0.45)');
      rect(g, x + w - 6, y, 6, h, 'rgba(12,6,4,0.3)');
      rect(g, x, y, w, 3, st ? '#8a6a44' : '#6e4024');
    } else if (st) {
      rect(g, x, y, w, h, '#5c422c');
      rect(g, x, y + h - 6, w, 6, '#3e2c1c');
      rect(g, x + w - 6, y, 6, h, '#4c3622');
      for (let yy = y + 6; yy < y + h - 4; yy += 10) {
        rect(g, x, yy, w, 1, '#463220');
        for (let xx = x + ((yy / 10) % 2 ? 0 : 8); xx < x + w - 2; xx += 16) rect(g, xx, yy, 1, Math.min(9, y + h - 6 - yy), '#463220');
      }
      rect(g, x, y, w, 3, '#8a6a44');
    } else {
      rect(g, x, y, w, h, '#3e2416');
      rect(g, x, y + h - 6, w, 6, '#26140e');
      rect(g, x + w - 6, y, 6, h, '#2e1a10');
      for (let xx = x + 10; xx < x + w - 4; xx += 16) {
        rect(g, xx, y + 2, 1, h - 8, '#22120c');
        rect(g, xx + 1, y + 2, 1, h - 8, 'rgba(255,220,170,0.08)');
      }
      rect(g, x, y, w, 3, '#6e4024');
    }
    rect(g, x + 3, y + 4, 2, 2, '#d49a2a'); rect(g, x + w - 5, y + 4, 2, 2, '#d49a2a');
  }

  // muro interno dagli sprite: la cima si ripete sopra, la facciata sta in basso
  function paintWallSprite(g, s, theme) {
    if (typeof SCENERY === 'undefined') return false;
    const t = theme === 'street' ? 'strada' : 'saloon';
    const top = SCENERY.get('muro_cima_' + t), face = SCENERY.get('muro_fronte_' + t);
    if (!top || !face) return false;
    const x = Math.round(s.x), y = Math.round(s.y), w = Math.round(s.w), h = Math.round(s.h);
    const fh = Math.min(h, 24), tile = (img, dx, dy, dw, dh, th, srcH = img.height) => {
      const tw = img.width * th / srcH;
      g.save(); g.beginPath(); g.rect(dx, dy, dw, dh); g.clip();
      for (let yy = dy; yy < dy + dh; yy += th) for (let xx = dx; xx < dx + dw; xx += tw) g.drawImage(img, 0, 0, img.width, srcH, xx, yy, tw + 0.3, th + 0.3);
      g.restore();
    };
    g.save(); g.globalAlpha = 0.3; rect(g, x + 3, y + 5, w, h, '#140b07'); g.restore();
    rect(g, x - 1, y - 1, w + 2, h + 2, '#1d110b');
    // della cima solo le assi (senza il bordo), altrimenti ripetendola vengono righe
    if (h > fh) { tile(top, x, y, w, h - fh, 14, 42); rect(g, x, y + h - fh - 2, w, 2, 'rgba(255,220,170,0.22)'); }
    tile(face, x, y + h - fh, w, fh, fh);
    rect(g, x, y, 1, h - fh, 'rgba(255,220,170,0.14)');
    return true;
  }

  // blocchi piccoli o bassi: coperture vere invece di un pezzo di muro
  // ombra a terra con la forma dell'oggetto: la sagoma schiacciata alla base, spostata in basso a destra
  const silhouettes = new Map();
  function castShadow(g, img, x, baseY, w, h) {
    let sil = silhouettes.get(img);
    if (!sil) {
      sil = document.createElement('canvas'); sil.width = img.width; sil.height = img.height;
      const c = sil.getContext('2d');
      c.drawImage(img, 0, 0);
      c.globalCompositeOperation = 'source-in';
      c.fillStyle = '#1c0b08';
      c.fillRect(0, 0, sil.width, sil.height);
      silhouettes.set(img, sil);
    }
    g.save(); g.globalAlpha = 0.34;
    g.drawImage(sil, x + 4, baseY + 4 - h * 0.6, w, h * 0.6);
    g.restore();
  }

  // misura di un riparo in una cella larga cell: le proporzioni del disegno non si toccano
  function coverFit(img, cell, oh) {
    const ratio = img.width / img.height;
    let w = cell * 1.06, h = w / ratio;
    if (h > oh * 1.5) { h = oh * 1.5; w = h * ratio; }
    return [w, h];
  }
  function paintCoverSprite(g, s, theme) {
    const small = s.w <= 80 && s.h <= 80, low = s.h <= 40 && s.w > 80;
    if (typeof SCENERY === 'undefined') return false;
    const away = envName && envName !== 'paese';
    const column = away && s.w <= 48 && s.h > s.w * 1.8; // le file verticali (tende nel paese) diventano una pila
    if (!column && ((!small && !low) || s.h > s.w * 1.8)) return false;
    const st = theme === 'street';
    const own = envName && SCENERY.get('amb_' + envName + '_rip' + (Math.abs(Math.round(s.x * 7 + s.y * 3)) % 5));
    if (own) {
      const spots = []; // [x, base, w, h]
      if (column) {
        const [w, h] = coverFit(own, s.w + 8, s.w + 16), n = Math.max(2, Math.ceil(s.h / (h * 0.7)));
        for (let i = 0; i < n; i++) spots.push([s.x + s.w / 2 - w / 2, s.y + h * 0.7 + (s.h - h * 0.7) * i / (n - 1), w, h]);
      } else {
        const oh = s.h + 12, on = Math.max(1, Math.round(s.w / (oh * own.width / own.height))), cell = s.w / on;
        const [w, h] = coverFit(own, cell, oh);
        for (let i = 0; i < on; i++) spots.push([s.x + i * cell + (cell - w) / 2, s.y + s.h, w, h]);
      }
      for (const [x, by, w, h] of spots) { castShadow(g, own, x, by, w, h); g.drawImage(own, x, by - h, w, h); }
      return true;
    }
    // saloon: le file diventano barricate intere, in proporzione (mai tirate)
    // le file lunghe nella meta bassa sono panca e casse, per non ripetere lo stesso bancone
    if (low && !st && s.w > 120 && s.y > (A.y0 + A.y1) / 2) {
      const bench = Math.round(s.w * 2 / 3);
      return paintCoverSprite(g, { x: s.x, y: s.y, w: bench, h: s.h }, theme) && paintCoverSprite(g, { x: s.x + bench, y: s.y, w: s.w - bench, h: s.h }, theme);
    }
    if (low && !st) {
      const bar = SCENERY.get(s.w > 120 ? 'cop_banco_lungo' : ['cop_banco_corto', 'cop_panca', 'cop_catasta'][Math.floor((s.y - A.y0) / 42) % 3]);
      if (bar) {
        const bh = s.w * bar.height / bar.width;
        castShadow(g, bar, s.x, s.y + s.h, s.w, bh);
        g.drawImage(bar, s.x, s.y + s.h - bh, s.w, bh);
        return true;
      }
    }
    const id = small ? (st ? 'cop_pietra' : 'cop_casse') : (st && Math.round(s.x + s.y) % 2 ? 'cop_sacchi' : 'cop_assi');
    const img = SCENERY.get(id);
    if (!img) return false;
    const oh = s.h + 12, n = Math.max(1, Math.round(s.w / (oh * img.width / img.height))), cell = s.w / n;
    const [w, h] = coverFit(img, cell, oh);
    for (let i = 0; i < n; i++) {
      const x = s.x + i * cell + (cell - w) / 2;
      castShadow(g, img, x, s.y + s.h, w, h);
      g.drawImage(img, x, s.y + s.h - h, w, h);
    }
    return true;
  }

  function paintSolids(g, solids, theme, rand) {
    if (!solids || !solids.length) return;
    const sorted = solids.slice().sort(function (a, b) { return a.y - b.y; });
    for (const s of sorted) if (s.kind !== 'void' && s.kind !== 'mass' && !paintCoverSprite(g, s, theme) && !paintWallSprite(g, s, theme)) paintSolidBlock(g, s, theme, rand);
  }

  // angolo mancante delle stanze a L: fuori dalla stanza, stesso buio e stessa cornice dei muri
  function paintVoid(g, solids, theme, rw, rh) {
    const st = theme === 'street';
    const trim = st ? '#94794a' : '#9a6234', trimHi = st ? '#d4b074' : '#e6aa5c';
    for (const s of solids) {
      if (s.kind !== 'void') continue;
      const left = s.x <= A.x0;
      const x = left ? 0 : s.x, w = left ? s.x + s.w : rw - s.x, h = rh - s.y;
      rect(g, x, s.y, w, h, st ? '#1e1712' : '#1b0e0a');
      if (wallTex(g, theme, x, s.y, w, h)) rect(g, x, s.y, w, h, 'rgba(12,6,4,0.8)');
      const side = left ? x + w - 5 : x;
      rect(g, side, s.y, 5, s.h, '#120a08');
      rect(g, side + (left ? 0 : 1), s.y, 4, s.h, trim);
      rect(g, side + 2, s.y, 1, s.h, trimHi);
      rect(g, x, s.y, w, 5, '#120a08');
      rect(g, x, s.y + 1, w, 3, trim);
      rect(g, x, s.y + 2, w, 1, trimHi);
    }
  }

  // muri pieni: cambiano il contorno della stanza, con la parete in vista sul lato sud
  function paintMass(g, solids, theme, rw, rh) {
    const st = theme === 'street';
    const trim = st ? '#94794a' : '#9a6234', trimHi = st ? '#d4b074' : '#e6aa5c';
    const mass = solids.filter(function (s) { return s.kind === 'mass'; });
    if (!mass.length) return;
    // fuori dalla stanza vale come muro: i pezzi che si toccano fanno un blocco solo, senza cornici in mezzo
    const full = function (x, y) {
      return x < A.x0 || x > A.x1 || y < A.y0 || y > A.y1 || mass.some(function (s) { return x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h; });
    };
    const cw = (A.x1 - A.x0) / Math.round((A.x1 - A.x0) / 46.77), ch = 42;
    const each = function (fn) {
      for (let y = A.y0; y < A.y1 - 1; y += ch) for (let c = 0; A.x0 + c * cw < A.x1 - 1; c++) {
        const xa = Math.round(A.x0 + c * cw), xb = Math.round(A.x0 + (c + 1) * cw);
        if (full(xa + 9, y + 9)) fn(xa, xb, y, y + ch);
      }
    };
    for (const s of mass) {
      const L = s.x <= A.x0 + 1, R = s.x + s.w >= A.x1 - 1, T = s.y <= A.y0 + 1, B = s.y + s.h >= A.y1 - 1;
      const x0 = L ? 0 : s.x, y0 = T ? 0 : s.y, w = (R ? rw : s.x + s.w) - x0, h = (B ? rh : s.y + s.h) - y0;
      rect(g, x0, y0, w, h, st ? '#1e1712' : '#1b0e0a');
      // un edificio in mezzo alla stanza ha il tetto piu chiaro: non deve sembrare una buca
      if (wallTex(g, theme, x0, y0, w, h)) rect(g, x0, y0, w, h, L || R || T || B ? 'rgba(12,6,4,0.72)' : 'rgba(20,10,6,0.5)');
    }
    each(function (xa, xb, ya, yb) {
      const L = xa <= A.x0 + 1, R = xb >= A.x1 - 1;
      const x0 = L ? 0 : xa, x1 = R ? rw : xb, w = x1 - x0;
      const south = !full(xa + 9, yb + 9), y0 = ya <= A.y0 ? 0 : ya, y1 = yb >= A.y1 - 1 ? rh : yb;
      if (south) {
        const fy = yb - 20;
        if (!wallTex(g, theme, x0, fy, w, 20)) rect(g, x0, fy, w, 20, st ? '#5c422c' : '#4a2716');
        rect(g, x0, fy, w, 3, 'rgba(12,6,4,0.35)'); rect(g, x0, yb - 6, w, 6, 'rgba(12,6,4,0.3)');
        rect(g, x0, fy - 4, w, 4, '#120a08'); rect(g, x0, fy - 3, w, 3, trim); rect(g, x0, fy - 2, w, 1, trimHi);
        rect(g, x0, yb - 1, w, 1, '#120a08');
        rect(g, x0, yb, w, 6, 'rgba(0,0,0,0.3)');
      }
      const low = south ? y1 - 20 : y1;
      if (!full(xa - 9, ya + 9)) { rect(g, x0, y0, 1, y1 - y0, '#120a08'); rect(g, x0 + 1, y0, 3, low - y0, trim); rect(g, x0 + 2, y0, 1, low - y0, trimHi); }
      if (!full(xb + 9, ya + 9)) { rect(g, x1 - 1, y0, 1, y1 - y0, '#120a08'); rect(g, x1 - 4, y0, 3, low - y0, trim); rect(g, x1 - 3, y0, 1, low - y0, trimHi); }
      if (!full(xa + 9, ya - 9)) { rect(g, x0, y0, w, 1, '#120a08'); rect(g, x0, y0 + 1, w, 3, trim); rect(g, x0, y0 + 2, w, 1, trimHi); }
    });
  }

  // dirupo: parete di roccia in vista sul bordo lontano, poi il buio
  function paintPits(g, room) {
    const st = room.theme === 'street', rw = room.w || W;
    const lip = st ? '#b8905e' : '#a9713f';
    const tex = function (id, x, y, w, h, ox) { return typeof SCENERY !== 'undefined' && SCENERY.strip(g, id, x, y, w, h, ox); };
    for (const p of room.pits || []) {
      const L = p.x <= A.x0 + 1, R = p.x + p.w >= A.x1 - 1;
      const x0 = L ? 0 : p.x, x1 = R ? rw : p.x + p.w, w = x1 - x0;
      rect(g, x0, p.y, w, p.h, '#0d0806');
      if (!tex('muro_dirupo', x0, p.y, w, Math.min(p.h, 34), x0 + p.y)) rect(g, x0, p.y, w, 20, st ? '#5c3f27' : '#472a18');
      rect(g, x0, p.y - 2, w, 2, lip); rect(g, x0, p.y, w, 1, '#1c110a');
      rect(g, x0, p.y + p.h - 2, w, 2, '#1c110a'); rect(g, x0, p.y + p.h, w, 2, lip);
      if (!L) { rect(g, x0, p.y, 2, p.h, '#1c110a'); rect(g, x0 - 2, p.y - 2, 2, p.h + 4, lip); }
      if (!R) { rect(g, x1 - 2, p.y, 2, p.h, '#1c110a'); rect(g, x1, p.y - 2, 2, p.h + 4, lip); }
    }
    for (const b of room.bridges || []) {
      const id = b.w > 100 ? 'muro_ponte' : 'muro_ponte_stretto', img = typeof SCENERY !== 'undefined' && SCENERY.get(id);
      const w = img ? img.width * 2 / 3 : b.w - 8, bh = img ? img.height * 2 / 3 : 50; // texture a 2 pixel di schermo
      const x = b.x + (b.w - w) / 2, y0 = b.y - 6;
      rect(g, b.x, b.y, b.w, b.h, '#0d0806');
      rect(g, x + 3, y0 + 5, w - 6, 50, 'rgba(0,0,0,0.3)');
      if (img) g.drawImage(img, x, y0, w, bh); else rect(g, x, y0, w, bh, '#7a4a2a');
      // pali e corda sui due lati
      for (const rx of [b.x - 1, b.x + b.w - 4]) {
        for (let y = y0 + 1; y < y0 + 50; y++) rect(g, rx + 1 + Math.round(1.5 * Math.sin((y - y0) / 50 * Math.PI)) * (rx < x + 9 ? -1 : 1), y, 2, 1, y % 3 ? '#c9a36a' : '#8a6a44');
        for (const py of [y0 - 7, y0 + 43]) {
          rect(g, rx - 1, py, 7, 13, '#1d110b'); rect(g, rx, py + 1, 5, 11, '#7a4a2a');
          rect(g, rx, py + 1, 2, 11, '#a9713f'); rect(g, rx, py + 1, 5, 2, '#d49a5a');
        }
      }
    }
  }

  // segni a terra: pochi, sparsi, sotto a tutto
  const DECALS = {
    saloon: ['dec_macchia', 'dec_carte', 'dec_assi', 'dec_bossoli', 'dec_segatura', 'dec_orme'],
    street: ['dec_orme', 'dec_solchi', 'dec_crepe', 'dec_sassi', 'dec_ciuffo', 'dec_bossoli'],
  };
  function paintDecals(g, room) {
    if (typeof SCENERY === 'undefined') return;
    const rand = rng(((room.seed ^ 0x2f6b) >>> 0) || 1);
    const ids = envName && SCENERY.has('amb_' + envName + '_seg0') ? [0, 1, 2, 3].map((i) => 'amb_' + envName + '_seg' + i) : DECALS[room.theme] || DECALS.street;
    const want = 3 * (room.sx || 1) * (room.sy || 1) + Math.floor(rand() * 3);
    const placed = [];
    for (let t = 0; t < 90 && placed.length < want; t++) {
      const id = ids[Math.floor(rand() * ids.length)];
      const x = A.x0 + 40 + rand() * (A.x1 - A.x0 - 80), y = A.y0 + 30 + rand() * (A.y1 - A.y0 - 56);
      const mirror = rand() < 0.5;
      if (placed.some(function (p) { return Math.hypot(p.x - x, p.y - y) < 90; })) continue;
      if (room.solids.concat(room.pits || []).some(function (s) { return x > s.x - 26 && x < s.x + s.w + 26 && y > s.y - 16 && y < s.y + s.h + 16; })) continue;
      placed.push({ x: x, y: y });
      const img = SCENERY.get(id);
      if (!img) continue;
      const w = img.width / 3, h = img.height / 3;
      g.save();
      g.globalAlpha = 0.9;
      g.translate(Math.round(x), Math.round(y));
      if (mirror) g.scale(-1, 1);
      g.drawImage(img, -w / 2, -h / 2, w, h);
      if (id === 'dec_orme') g.drawImage(img, -w / 2, -h / 2, w, h); // le orme sono tenui: due passate
      g.restore();
    }
  }

  // tappeto del saloon: passatoia, tondo al centro o niente, cosi le stanze non sembrano tutte uguali
  function rugOf(room) {
    if (room.arena) return 'runner';
    const r = rng(((room.seed ^ 0x77) >>> 0) || 1);
    r();
    const v = r();
    if (v < 0.3 && (room.sx || 1) === 1 && (room.sy || 1) === 1) return 'runner';
    return v < 0.65 ? 'round' : 'none';
  }
  function paintRoundRug(g) {
    const img = typeof SCENERY !== 'undefined' && SCENERY.get('dec_tappeto');
    if (!img) return;
    const w = img.width / 3, h = img.height / 3;
    g.drawImage(img, Math.round((A.x0 + A.x1 - w) / 2), Math.round((A.y0 + A.y1 - h) / 2), w, h);
  }

  function paintArenaMark(g, room, rand) {
    // emblema a terra delle arene dei boss, sotto arredi e muri
    const cx = room.w / 2, cy = 44 + 294 / 2;
    const pal = room.arena === 'gola' ? ['#7a5a32', '#c98f4e'] : room.arena === 'confine' ? ['#3a2a4a', '#8a6a9a'] : room.arena === 'tesoro' ? ['#1e3a44', '#5a9aaa'] : ['#5a3a22', '#c99a4e'];
    g.save();
    g.globalAlpha = 0.55;
    // anello esterno tratteggiato
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * TAU;
      rect(g, Math.round(cx + Math.cos(a) * 120) - 2, Math.round(cy + Math.sin(a) * 86) - 1, 4, 2, pal[1]);
    }
    // anello interno
    g.globalAlpha = 0.38;
    g.strokeStyle = pal[1]; g.lineWidth = 2;
    g.beginPath(); g.ellipse(cx, cy, 92, 64, 0, 0, TAU); g.stroke();
    g.globalAlpha = 0.3;
    g.beginPath(); g.ellipse(cx, cy, 64, 44, 0, 0, TAU); g.stroke();
    // simbolo al centro
    if (room.arena === 'gola') {
      g.strokeStyle = pal[1]; g.lineWidth = 3; g.globalAlpha = 0.4;
      for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(cx, cy, 26 + k * 14, k * 0.9, k * 0.9 + 2.4); g.stroke(); }
    } else if (room.arena === 'confine') {
      g.strokeStyle = pal[1]; g.lineWidth = 2; g.globalAlpha = 0.45;
      g.beginPath(); g.moveTo(cx, cy - 30); g.lineTo(cx + 12, cy + 20); g.lineTo(cx - 12, cy + 20); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(cx - 4, cy - 8); g.lineTo(cx + 4, cy - 8); g.moveTo(cx, cy - 14); g.lineTo(cx, cy + 6); g.stroke();
    } else if (room.arena === 'tesoro') {
      g.fillStyle = pal[1]; g.globalAlpha = 0.4;
      g.beginPath(); g.moveTo(cx, cy - 26); g.lineTo(cx + 22, cy + 16); g.lineTo(cx, cy + 4); g.lineTo(cx - 22, cy + 16); g.closePath(); g.fill();
    } else {
      g.fillStyle = pal[1]; g.globalAlpha = 0.45;
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + Math.PI / 4;
        rect(g, Math.round(cx + Math.cos(a) * 34) - 2, Math.round(cy + Math.sin(a) * 24) - 2, 4, 4, pal[1]);
      }
      rect(g, Math.round(cx) - 2, Math.round(cy) - 2, 4, 4, pal[1]);
    }
    g.restore();
  }

  // ogni zona ha il suo ambiente, nell'ordine di DATA.FLOORS (paese, gola, confine, frontiera);
  // l'ordine delle zone cambia a ogni corsa
  const ENVS = ['paese', 'gola', 'missione', 'forte'];
  let envName = null;
  function buildBackground(room) {
    envName = room.floor && typeof floorAreaIndex === 'function' ? ENVS[floorAreaIndex(room.floor)] || null : null;
    if (typeof SCENERY !== 'undefined') SCENERY.setEnv(envName);
    const rw = room.w || W, rh = room.h || H;
    const c = document.createElement('canvas');
    c.width = rw * RS; c.height = rh * RS;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.scale(RS, RS);
    const rand = rng(room.seed);
    if (room.theme === 'saloon') {
      const rug = envName && envName !== 'paese' ? 'none' : rugOf(room);
      paintSaloonFloor(g, rand, rw, rh, rug !== 'runner' || (envName && envName !== 'paese'));
      if (rug === 'round') paintRoundRug(g);
      paintDecals(g, room);
      paintPits(g, room);
      if (room.arena) paintArenaMark(g, room, rand);
      paintSolids(g, room.solids, 'saloon', rand);
      paintDrapes(g, room.drapes, 'saloon', rand);
      paintProps(g, room.props || []);
      paintFacade(g, 'saloon', rand, rw);
      paintNorthWall(g, 'saloon', rand, room.north);
      paintWalls(g, 'saloon', rand, rw, rh);
    } else {
      paintStreetFloor(g, rand, rw, rh);
      paintDecals(g, room);
      paintPits(g, room);
      if (room.arena) paintArenaMark(g, room, rand);
      paintSolids(g, room.solids, 'street', rand);
      paintDrapes(g, room.drapes, 'street', rand);
      paintProps(g, room.props || []);
      paintFacade(g, 'street', rand, rw);
      paintNorthWall(g, 'street', rand, room.north);
      paintWalls(g, 'street', rand, rw, rh);
    }
    paintVoid(g, room.solids, room.theme, rw, rh);
    paintMass(g, room.solids, room.theme, rw, rh);
    // il menu e il rifugio restano com'erano
    envName = null;
    if (typeof SCENERY !== 'undefined') SCENERY.setEnv(null);
    return c;
  }

  Object.assign(ART, {
    buildBackground,
    propCenter,
    paintProp,
    PROP_PAINTERS,
    paintSaloonFloor,
    paintProps,
    paintFacade,
    paintWalls,
  });
})();
