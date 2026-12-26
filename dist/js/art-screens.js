'use strict';
/* NOONFIRE - art-screens.js
   sfondo del titolo e del rifugio, porte, sagoma del menu. */
(function () {
  const { W, H, RS, A, rng, rect, ell, diamond, line, star, vignette, paintSaloonFloor, paintProps, paintFacade, paintWalls } = ART;

  // ---------------- sfondo del titolo: tramonto nel deserto ----------------
  function buildTitleBackground() {
    const c = document.createElement('canvas');
    c.width = W * RS; c.height = H * RS;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.scale(RS, RS);
    const rand = rng(20261220);
    // cielo a fasce con dithering
    const bands = ['#120e26', '#1b1436', '#2a1844', '#401c4a', '#5e2248', '#822844', '#a8323a', '#cc442e', '#e8662a', '#f68c30', '#ffb040', '#ffd060'];
    const bot = 214, bh = bot / bands.length;
    for (let i = 0; i < bands.length; i++) {
      const y0 = Math.round(i * bh), y1 = Math.round((i + 1) * bh);
      rect(g, 0, y0, W, y1 - y0, bands[i]);
      if (i > 0) {
        const prev = bands[i - 1];
        for (let x = (i % 2) * 2; x < W; x += 4) rect(g, x, y0, 2, 1, prev);
        for (let x = ((i + 1) % 2) * 2; x < W; x += 4) rect(g, x, y0 + 1, 2, 1, prev);
      }
    }
    // stelle in alto
    for (let i = 0; i < 46; i++) {
      const sx = Math.floor(rand() * W), sy = Math.floor(rand() * 70);
      rect(g, sx, sy, 1, 1, rand() < 0.3 ? '#fff3c4' : 'rgba(255,240,200,0.55)');
    }
    // sole basso a sinistra
    const sunX = 132, sunY = 156, sunR = 60;
    g.save(); g.globalAlpha = 0.14; ell(g, sunX, sunY, sunR + 36, sunR + 36, '#ffd76a'); g.restore();
    g.save(); g.globalAlpha = 0.20; ell(g, sunX, sunY, sunR + 18, sunR + 18, '#ffc24a'); g.restore();
    ell(g, sunX, sunY, sunR + 2, sunR + 2, '#ffb63c');
    ell(g, sunX, sunY, sunR, sunR, '#ffd05a');
    ell(g, sunX, sunY, sunR - 8, sunR - 8, '#ffe07a');
    ell(g, sunX, sunY, sunR - 22, sunR - 22, '#fff0a8');
    ell(g, sunX, sunY, sunR - 38, sunR - 38, '#fff8d4');
    // nuvole a strisce che tagliano il sole
    const clouds = [[36, 132, 150, 5, '#7a2844'], [70, 148, 190, 4, '#8e2c42'], [20, 170, 120, 4, '#a8323a'], [150, 186, 170, 3, '#c23a32'], [300, 118, 140, 4, '#5e2248'], [420, 96, 170, 4, '#401c4a'], [470, 140, 130, 3, '#822844'], [360, 160, 110, 3, '#a8323a']];
    for (const cl of clouds) {
      rect(g, cl[0], cl[1], cl[2], cl[3], cl[4]);
      rect(g, cl[0] + 14, cl[1] - 2, cl[2] - 40, 2, cl[4]);
      rect(g, cl[0] + 30, cl[1] + cl[3], cl[2] - 70, 1, cl[4]);
    }
    // avvoltoi lontani
    for (const b of [[250, 74, 5], [286, 62, 4], [520, 70, 4]]) {
      rect(g, b[0] - b[2], b[1] - 1, b[2], 1, '#1a1020'); rect(g, b[0] + 1, b[1] - 1, b[2], 1, '#1a1020');
      rect(g, b[0] - 1, b[1], 3, 1, '#1a1020');
    }
    // mesa lontane
    const far = '#4a1c40', farHi = '#6e2a48';
    for (const m of [[-10, 196, 120, 22], [96, 188, 70, 30], [150, 200, 90, 18], [250, 194, 110, 24], [340, 202, 80, 16], [430, 190, 120, 28], [540, 198, 120, 22]]) {
      rect(g, m[0], m[1], m[2], m[3], far);
      rect(g, m[0] + 6, m[1] - 2, m[2] - 16, 2, far);
      rect(g, m[0] + 2, m[1], m[2] - 6, 2, farHi);
    }
    // mesa vicine
    const near = '#2e1228', nearHi = '#4a1a34';
    for (const m of [[-20, 204, 150, 20], [180, 208, 120, 16], [520, 204, 150, 20]]) {
      rect(g, m[0], m[1], m[2], m[3], near);
      rect(g, m[0] + 8, m[1] - 3, m[2] - 24, 3, near);
      rect(g, m[0] + 4, m[1], m[2] - 10, 2, nearHi);
    }
    // terra
    rect(g, 0, 212, W, H - 212, '#5a2a22');
    for (let i = 0; i < 12; i++) {
      const y = 214 + i * 12;
      rect(g, 0, y, W, 12, i % 2 ? 'rgba(30,12,14,0.10)' : 'rgba(255,150,70,0.05)');
    }
    // sentiero di luce del sole
    for (let i = 0; i < 26; i++) {
      const k = i / 25;
      const half = Math.round(26 + k * 120);
      const cx = Math.round(132 + k * 90);
      g.save(); g.globalAlpha = 0.16 * (1 - k * 0.75);
      rect(g, cx - half, 214 + i * 5, half * 2, 5, '#ffb050');
      g.restore();
    }
    // ciuffi e sassi sul terreno
    for (let i = 0; i < 90; i++) {
      const px = Math.floor(rand() * W), py = 218 + Math.floor(rand() * 138);
      if (rand() < 0.5) rect(g, px, py, 2 + Math.floor(rand() * 4), 1, 'rgba(255,170,90,0.16)');
      else rect(g, px, py, 1 + Math.floor(rand() * 3), 1, 'rgba(24,10,12,0.35)');
    }
    // citta' in silhouette sull'orizzonte (a destra)
    const sil = '#1e0d18', silHi = '#3a1828';
    // saloon
    rect(g, 432, 176, 112, 40, sil);
    rect(g, 426, 170, 124, 8, sil);
    rect(g, 438, 164, 100, 8, sil);
    rect(g, 444, 158, 88, 8, sil);
    rect(g, 426, 170, 124, 2, silHi);
    rect(g, 438, 164, 100, 2, silHi);
    rect(g, 444, 158, 88, 2, silHi);
    // finestre accese
    for (const wx of [450, 514]) {
      rect(g, wx, 182, 14, 14, '#ffb63c'); rect(g, wx + 1, 183, 12, 5, '#ffe07a'); rect(g, wx + 6, 182, 2, 14, sil);
      g.save(); g.globalAlpha = 0.18; ell(g, wx + 7, 189, 16, 14, '#ffc24a'); g.restore();
    }
    // porta con luce
    rect(g, 484, 186, 16, 30, '#12080e'); rect(g, 486, 188, 12, 28, '#ffb63c'); rect(g, 488, 190, 8, 26, '#ffe07a');
    // veranda
    rect(g, 432, 204, 112, 3, sil); rect(g, 440, 204, 3, 14, sil); rect(g, 532, 204, 3, 14, sil);
    // insegna
    rect(g, 464, 168, 48, 9, '#12080e'); rect(g, 466, 170, 44, 5, '#ffd76a');
    // case vicine
    rect(g, 560, 192, 70, 24, sil); rect(g, 564, 186, 62, 6, sil); rect(g, 570, 182, 50, 4, sil);
    rect(g, 576, 198, 10, 10, '#ffb63c'); rect(g, 600, 198, 10, 10, '#ffb63c');
    rect(g, 616, 200, 44, 16, sil); rect(g, 620, 196, 36, 4, sil);
    // torre dell'acqua
    rect(g, 396, 172, 26, 20, sil); rect(g, 392, 168, 34, 5, sil); rect(g, 400, 192, 3, 26, sil); rect(g, 415, 192, 3, 26, sil);
    rect(g, 400, 198, 18, 2, sil); rect(g, 404, 206, 10, 2, sil);
    // pali del telegrafo a sinistra
    for (const px of [236, 292, 348]) {
      rect(g, px, 172, 3, 46, sil);
      rect(g, px - 7, 178, 17, 2, sil); rect(g, px - 5, 183, 13, 2, sil);
    }
    for (let i = 0; i < 2; i++) {
      const y0 = 179 + i * 5;
      for (let x = 239; x < 348; x += 2) {
        const yy = y0 + Math.round(Math.sin((x - 239) / 109 * Math.PI) * 5);
        rect(g, x, yy, 2, 1, 'rgba(20,10,18,0.8)');
      }
    }
    // cactus a sinistra
    const cac = '#1a0c14', cacHi = '#3a1a26';
    rect(g, 60, 216, 10, 54, cac); rect(g, 62, 216, 3, 54, cacHi);
    rect(g, 46, 232, 16, 8, cac); rect(g, 46, 222, 8, 18, cac);
    rect(g, 68, 244, 16, 8, cac); rect(g, 78, 232, 8, 20, cac);
    rect(g, 46, 222, 3, 16, cacHi); rect(g, 78, 232, 3, 18, cacHi);
    // erba e cespugli in primo piano
    for (let i = 0; i < 26; i++) {
      const bx = Math.floor(rand() * W), by = 300 + Math.floor(rand() * 56);
      for (let k = 0; k < 5; k++) {
        const dx = (k - 2) * 3;
        line(g, bx + dx * 0.4, by, bx + dx * 1.6, by - 6 - rand() * 6, '#1a0c14', 1);
      }
    }
    // collina in primo piano
    for (let x = 0; x < W; x++) {
      const h = 18 + Math.round(Math.sin(x * 0.012 + 1.2) * 6 + Math.sin(x * 0.031) * 3);
      rect(g, x, H - h, 1, h, '#1c0c14');
    }
    for (let x = 0; x < W; x += 3) {
      const h = 18 + Math.round(Math.sin(x * 0.012 + 1.2) * 6 + Math.sin(x * 0.031) * 3);
      if ((x / 3) % 4 === 0) rect(g, x, H - h, 2, 2, '#3a1a26');
    }
    vignette(g, '#0a0508', 1.2);
    return c;
  }

  function buildMenuBackground(hints) {
    if (hints !== false) return buildTitleBackground();
    const c = document.createElement('canvas');
    c.width = W * RS; c.height = H * RS;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.scale(RS, RS);
    const rand = rng(20261218);
    const ready = (id) => typeof SCENERY !== 'undefined' && SCENERY.has(id);
    paintSaloonFloor(g, rand, W, H, ready('prop_tappeto'));
    // velo sul pavimento: assi meno contrastate, cosi' staccano personaggi e arredi
    rect(g, A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0, 'rgba(70,40,25,0.34)');
    paintProps(g, [
      { kind: 'piano', x: 41, y: 194, w: 50, h: 28, seed: 11, art: 'prop_pianoforte' },
      { kind: 'counter', x: 28, y: 120, w: 96, h: 30, side: 'right', seed: 22, art: 'prop_bancone' },
      { kind: 'table', x: 74, y: 268, r: 17, seed: 33, art: 'prop_tavolino' },
      { kind: 'table', x: 168, y: 292, r: 17, seed: 44, art: 'prop_tavolino' },
      { kind: 'barrel', x: 588, y: 262, r: 10, seed: 55 },
      { kind: 'barrel', x: 592, y: 292, r: 10, seed: 66 },
      { kind: 'barrel', x: 142, y: 134, r: 10, seed: 88 },
      { kind: 'crate', x: 544, y: 282, w: 24, h: 24, seed: 77 },
    ].filter((p) => !p.art || !ready(p.art)));
    paintFacade(g, 'saloon', rand);
    paintWalls(g, 'saloon', rand, W, H, false);
    return c;
  }

  // ---------------- porta dinamica (ante a saloon) ----------------
  function drawLeaf(g, x, y, w, h, leftSide, o) {
    rect(g, x, y, w, h, '#1d110b');
    if (w <= 4) return;
    const open = o > 0.5;
    if (typeof SCENERY !== 'undefined' && SCENERY.leaf(g, x, y, w, h, !leftSide)) {
      if (open) rect(g, x, y, w, h, 'rgba(40,18,8,0.28)');
      return;
    }
    const base = open ? '#a06e3c' : '#cf9450';
    const hi = open ? '#bd8a54' : '#eab870';
    rect(g, x + 1, y + 1, w - 2, h - 2, base);
    rect(g, x + 1, y + 1, 2, h - 2, hi);
    rect(g, x + 1, y + 1, w - 2, 1, hi);
    for (let yy = y + 4; yy < y + h - 3; yy += 4) {
      rect(g, x + 3, yy, Math.max(1, w - 5), 1, '#8a5a30');
      rect(g, x + 3, yy + 1, Math.max(1, w - 5), 1, 'rgba(255,236,190,0.28)');
    }
    if (o < 0.2) {
      const ex = leftSide ? x + w - 2 : x + 1;
      rect(g, ex, y + 2, 1, h - 4, '#5a3a20');
    }
  }

  /* door: { openT: 0..1 }  theme non necessario per la geometria */
  function drawDoor(g, door, t) {
    const o = door.openT;
    const spr = typeof SCENERY !== 'undefined' && SCENERY.get(o < 0.5 ? 'porta_chiusa' : 'porta_aperta');
    if (spr) {
      g.drawImage(spr, 280, 12, 80, 32);
      // luce che esce dalla porta aperta
      for (let i = 0; i < 24 && o > 0.01; i++) {
        const k = i / 23, half = Math.round(28 + i * 2.1);
        rect(g, 320 - half, 44 + i * 2, half * 2, 2, 'rgba(255,196,96,' + (0.30 * o * (1 - k * 0.92)).toFixed(3) + ')');
      }
      return;
    }
    // stipiti e architrave in legno dorato (vale per porte su ogni lato)
    rect(g, 280, 13, 80, 7, '#120a08');
    rect(g, 282, 14, 76, 4, '#d9a04a');
    rect(g, 282, 14, 76, 1, '#ffe2a0');
    rect(g, 282, 17, 76, 1, '#24120c');
    rect(g, 282, 19, 10, 25, '#120a08');
    rect(g, 284, 19, 6, 25, '#d9a04a');
    rect(g, 284, 19, 1, 25, '#ffe2a0');
    rect(g, 288, 19, 2, 25, '#24120c');
    rect(g, 348, 19, 10, 25, '#120a08');
    rect(g, 350, 19, 6, 25, '#d9a04a');
    rect(g, 350, 19, 1, 25, '#ffe2a0');
    rect(g, 354, 19, 2, 25, '#24120c');
    // vano
    rect(g, 292, 19, 56, 25, '#140c08');
    if (o > 0.01) {
      // interno illuminato
      g.save();
      g.globalAlpha = Math.min(1, o);
      rect(g, 293, 20, 54, 24, '#3a1f10');
      rect(g, 294, 20, 52, 7, '#ffe9a8');
      rect(g, 294, 27, 52, 9, '#f4b452');
      rect(g, 294, 36, 52, 8, '#b8732e');
      rect(g, 294, 20, 4, 24, '#fff4cc');
      rect(g, 342, 20, 4, 24, '#ffe9a8');
      g.restore();
      // luce che si allarga sul pavimento
      for (let i = 0; i < 24; i++) {
        const k = i / 23;
        const half = Math.round(28 + i * 2.1);
        const a = 0.30 * o * (1 - k * 0.92);
        rect(g, 320 - half, 44 + i * 2, half * 2, 2, 'rgba(255,196,96,' + a.toFixed(3) + ')');
      }
      rect(g, 296, 44, 48, 2, 'rgba(255,236,170,' + (0.5 * o).toFixed(3) + ')');
      // scintille che salgono nella luce
      for (let i = 0; i < 6; i++) {
        const sx = 300 + i * 8 + Math.round(Math.sin(t * 1.7 + i * 2.1) * 3);
        const sy = 25 + Math.round((Math.sin(t * 2.3 + i * 1.3) + 1) * 6);
        const a = 0.35 + 0.35 * Math.sin(t * 5 + i * 2);
        g.save(); g.globalAlpha = Math.max(0, a) * o;
        rect(g, sx, sy, 1, 2, '#fff6d0');
        g.restore();
      }
    }
    // ante che si aprono verso l'interno
    const lw = Math.round(28 - o * 22);
    const ly = 20, lh = 24;
    drawLeaf(g, 292, ly, lw, lh, true, o);
    drawLeaf(g, 348 - lw, ly, lw, lh, false, o);
    // asse inchiodata (si stacca quando la stanza è libera)
    if (o < 0.55) {
      g.save();
      g.globalAlpha = Math.max(0, 1 - o / 0.55);
      const ox = Math.round(o * 130), oy = Math.round(o * 95);
      for (let i = 0; i < 5; i++) {
        const px = 283 + i * 15 + ox, py = 25 + i * 2 + oy;
        rect(g, px, py, 16, 7, '#1d110b');
        rect(g, px + 1, py + 1, 14, 5, '#b07c3c');
        rect(g, px + 1, py + 1, 14, 1, '#d9a55c');
        rect(g, px + 2, py + 3, 2, 2, '#3a2214');
        if (i % 2 === 1) rect(g, px + 11, py + 3, 2, 2, '#3a2214');
      }
      g.restore();
    }
  }

  /* porta sui lati: x e' il filo del muro, out = -1 a sinistra, +1 a destra */
  // porta nel muro sottile (in basso e ai lati): nel disegno il "fuori" sta in basso, ang la gira sul suo muro
  function drawThinDoor(g, x, y, ang, openT) {
    const spr = typeof SCENERY !== 'undefined' && SCENERY.get(openT < 0.5 ? 'porta_sottile_chiusa' : 'porta_sottile_aperta');
    if (!spr) return false;
    const h = 80 * spr.height / spr.width;
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    if (openT >= 0.5) {
      rect(g, -27, -2, 54, h, '#3a1f10');
      rect(g, -27, h * 0.3, 54, h * 0.35, '#b8732e');
      rect(g, -27, h * 0.62, 54, h * 0.3, '#f4b452');
    }
    g.drawImage(spr, -40, -3, 80, h);
    // luce che entra nella stanza
    for (let i = 0; i < 12 && openT > 0.01; i++) {
      rect(g, -27 - i, -5 - i * 2, (27 + i) * 2, 2, 'rgba(255,196,96,' + (0.26 * openT * (1 - i / 12)).toFixed(3) + ')');
    }
    g.restore();
    return true;
  }

  function drawSideDoor(g, x, y, out, openT, t) {
    g.save();
    g.translate(x, y); g.rotate(out < 0 ? -Math.PI / 2 : Math.PI / 2); g.scale(1, 0.5); g.translate(-320, -44);
    drawDoor(g, { openT: openT }, t);
    g.restore();
  }

  // ---------------- sagoma dell'eroe per il menu ----------------
  let _heroSil = null;
  function buildHeroSil() {
    const c = document.createElement('canvas'); c.width = 120 * RS; c.height = 128 * RS;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(RS, RS);
    const CX = 56, BY = 118;
    const ink = '#150b12', ink2 = '#23121c', ink3 = '#0d0810', rim = '#d95a2c', rimHi = '#ffb04a';
    const red = '#9c252c', redHi = '#d84634', blue = '#204a66', blueHi = '#3a7a9e';
    const gold = '#d9a02e', goldHi = '#ffd76a', goldDk = '#8a5c1c';
    const P = function (x, y, w, h, col) { rect(g, CX + x, BY + y, w, h, col || ink); };
    // sciarpa cremisi: due code al vento dietro la spalla destra
    for (let side = 0; side < 2; side++) {
      for (let k = 0; k < 10; k++) {
        const t = k / 9;
        const fx = CX + 10 + t * 24, fy = BY - 75 + side * 5 + t * (side ? 4 : -3) + Math.sin(t * 4 + side * 1.6) * 2.5;
        const rr = 3.6 - t * 1.6;
        ell(g, fx, fy, rr + 1.4, rr + 1.4, ink);
        ell(g, fx, fy, rr, rr, t > 0.6 ? redHi : red);
        ell(g, fx - 0.5, fy - 1, rr * 0.55, rr * 0.45, redHi);
      }
    }
    // stivali e speroni
    P(-17, -6, 14, 7); P(4, -6, 14, 7);
    P(-18, -3, 3, 4); P(16, -3, 3, 4);
    P(-21, -4, 3, 2, gold); P(18, -4, 3, 2, gold);
    P(-20, -5, 3, 1, rimHi); P(18, -6, 3, 1, rimHi);
    // gambe
    P(-13, -40, 11, 35); P(2, -40, 11, 35);
    P(-13, -40, 1, 34, ink2); P(2, -40, 1, 34, ink2);
    // poncho: si allarga dalle spalle al fondo
    for (let k = 0; k < 33; k++) {
      const y = -74 + k, t = k / 32;
      const half = Math.round(12 + 13 * Math.sqrt(t));
      P(-half, y, half * 2, 1, ink);
    }
    // spalla blu petrolio e luce di bordo
    for (let k = 2; k < 20; k++) {
      const y = -74 + k, t = k / 32;
      const half = Math.round(12 + 13 * Math.sqrt(t));
      P(-half + 1, y, 2, 1, k < 8 ? blueHi : blue);
      P(half - 3, y, 2, 1, ink2);
    }
    // fascia del serape: oro e cremisi sul bordo del poncho
    for (let k = 21; k < 27; k++) {
      const y = -74 + k, t = k / 32;
      const half = Math.round(12 + 13 * Math.sqrt(t)) - 1;
      const col = k === 21 || k === 25 ? gold : (k === 22 || k === 26 ? goldDk : red);
      P(-half, y, half * 2, 1, col);
      if (k === 21) P(-half, y, 3, 1, goldHi);
    }
    // frangia
    for (let x = -25; x <= 23; x += 4) { P(x, -41, 2, 4, ink); if (x % 8 !== 3) P(x, -40, 1, 2, goldDk); }
    // tracolla con cartucce
    line(g, CX - 11, BY - 70, CX + 13, BY - 50, ink3, 5);
    line(g, CX - 11, BY - 70, CX + 13, BY - 50, '#5a3a22', 3);
    for (let k = 0; k < 3; k++) { const u = 0.28 + k * 0.22; P(Math.round(-11 + 24 * u), Math.round(-70 + 20 * u), 2, 3, goldHi); }
    // stella d'oro sul petto
    star(g, CX - 2, BY - 62, 4, goldHi); P(-4, -63, 2, 2, gold);
    // collo
    P(-4, -86, 8, 12);
    // piuma cremisi: piega continua dalla fascia verso l'alto a sinistra
    for (let k = 0; k < 22; k++) {
      const t = k / 21;
      const fx = CX - 8 - t * 22 - Math.sin(t * 2.4) * 3, fy = BY - 97 - t * 16 - Math.sin(t * 3.1) * 1.5;
      const rr = 3.8 - t * 2.2;
      ell(g, fx, fy, rr + 1.6, rr + 1.6, ink);
    }
    for (let k = 0; k < 22; k++) {
      const t = k / 21;
      const fx = CX - 8 - t * 22 - Math.sin(t * 2.4) * 3, fy = BY - 97 - t * 16 - Math.sin(t * 3.1) * 1.5;
      const rr = 3.8 - t * 2.2;
      ell(g, fx, fy, rr, rr, t > 0.82 ? goldHi : (t > 0.42 ? redHi : red));
      if (t < 0.75) ell(g, fx + 0.8, fy - 1.2, rr * 0.5, rr * 0.4, rimHi);
    }
    // cappello a tesa larga e cupola piatta
    ell(g, CX, BY - 87, 32, 6.5, ink);
    ell(g, CX, BY - 84, 24, 4.5, ink);
    for (let k = 0; k < 20; k++) {
      const y = -112 + k, half = Math.round(10 + k * 0.14);
      P(-half, y, half * 2, 1, ink);
    }
    ell(g, CX, BY - 112, 10, 3, ink);
    // fascia d'oro con stella
    P(-12, -98, 24, 4, goldDk);
    P(-12, -98, 24, 1, gold);
    P(-6, -98, 3, 1, goldHi);
    diamond(g, CX - 2, BY - 95, 3, ink3);
    diamond(g, CX - 2, BY - 95, 2, goldHi);
    // braccio sinistro lungo il fianco
    for (let k = 0; k < 25; k++) P(-25 - Math.round(k * 0.16), -66 + k, 8, 1, ink);
    ell(g, CX - 29, BY - 40, 5, 5, ink);
    // braccio destro piegato con il revolver
    for (let k = 0; k < 15; k++) P(16 + Math.round(k * 0.3), -67 + k, 8, 1, ink);
    P(22, -56, 15, 8, ink);
    ell(g, CX + 38, BY - 49, 5, 4, ink);
    // revolver
    P(37, -52, 6, 10, ink);
    ell(g, CX + 42, BY - 46, 4, 4, ink);
    line(g, CX + 42, BY - 46, CX + 60, BY - 43, ink, 3);
    // luci di bordo (controluce del tramonto, a sinistra)
    P(-14, -108, 1, 10, rim);
    P(-14, -94, 1, 4, rim);
    P(-31, -89, 10, 2, rim);
    P(-29, -88, 7, 1, rimHi);
    P(-12, -98, 4, 1, rimHi);
    for (let k = 0; k < 33; k++) {
      const y = -74 + k, t = k / 32;
      const half = Math.round(12 + 13 * Math.sqrt(t));
      P(-half, y, 1, 1, k < 6 || (k > 11 && k < 20) ? rimHi : rim);
    }
    P(-13, -40, 1, 32, rim);
    P(-17, -6, 1, 6, rimHi);
    P(-19, -5, 3, 1, rimHi);
    line(g, CX + 44, BY - 48, CX + 59, BY - 45, rimHi, 1);
    return c;
  }
  function heroSil(g, cx, by, s) {
    if (!_heroSil) _heroSil = buildHeroSil();
    g.imageSmoothingEnabled = false;
    g.drawImage(_heroSil, 0, 0, 120 * RS, 128 * RS, Math.round(cx - 56 * s), Math.round(by - 118 * s), Math.round(120 * s), Math.round(128 * s));
  }

  Object.assign(ART, {
    heroSil,
    drawSideDoor: drawSideDoor,
    drawDoor,
    drawThinDoor,
    buildMenuBackground,
  });
})();
