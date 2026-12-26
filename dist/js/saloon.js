'use strict';
/* NOONFIRE - saloon.js
   gli interni del Paese visti dall'alto: muri attorno alla stanza e blocchi, un disegno solo.
   Si lavora in pixel del file: 1 = 2 pixel del canvas = 2/3 di unita' di gioco. */
(function () {
  const U = 2 / 3, K = '#1a0c09';
  // fette di arr_saloon_blocco: assi della cima e facciata
  const FACE = 139, PLANK = { x: 7, y: 9, w: 226, h: 75 };
  const art = function () { return typeof SCENERY !== 'undefined' ? SCENERY.get('arr_saloon_blocco') : null; };

  // caselle piene (blocchi, angolo mancante e tutto cio' che sta fuori) con i lati in vista
  function plan(room, a) {
    const cols = Math.round((a.x1 - a.x0) / 46.77), rows = Math.round((a.y1 - a.y0) / 42), cw = (a.x1 - a.x0) / cols;
    const solid = room.solids.filter(function (s) { return s.kind === 'mass' || s.kind === 'void'; });
    const full = function (c, r) {
      if (c < 0 || r < 0 || c >= cols || r >= rows) return true;
      const x = a.x0 + (c + 0.5) * cw, y = a.y0 + (r + 0.5) * 42;
      return solid.some(function (s) { return x >= s.x && x < s.x + s.w && y >= s.y && y < s.y + s.h; });
    };
    const X = function (c) { return c < 0 ? 0 : c > cols ? Math.round(room.w / U) : Math.round((a.x0 + c * cw) / U); };
    const Y = function (r) { return r < 0 ? 0 : r > rows ? Math.round(room.h / U) : Math.round((a.y0 + r * 42) / U); };
    const out = [];
    for (let r = 0; r <= rows; r++) for (let c = -1; c <= cols; c++) {
      if (!full(c, r)) continue;
      const inside = c >= 0 && c < cols;
      // i blocchi contro la parete nord la coprono fino in cima
      const y = r === 0 && inside ? 0 : Y(r);
      out.push({ x: X(c), y: y, w: X(c + 1) - X(c), h: Y(r + 1) - y,
        n: r > 0 && !full(c, r - 1), s: r < rows && !full(c, r + 1), o: !full(c - 1, r), e: !full(c + 1, r) });
    }
    return out;
  }

  // false = manca il disegno, si usano i muri di sempre
  function paint(g0, room) {
    const im = art();
    if (!im) return false;
    const c = document.createElement('canvas'); c.width = Math.round(room.w / U); c.height = Math.round(room.h / U);
    const g = c.getContext('2d'), cells = plan(room, ART.A), face = im.height - FACE;
    // ripete una fetta del disegno su un'area, allineata alla stanza: le caselle vicine combaciano
    const tile = function (sx, sy, sw, sh, x, y, w, h, oy) {
      g.save(); g.beginPath(); g.rect(x, y, w, h); g.clip();
      for (let j = oy === undefined ? Math.floor(y / sh) * sh : oy; j < y + h; j += sh) for (let i = Math.floor(x / sw) * sw; i < x + w; i += sw) g.drawImage(im, sx, sy, sw, sh, i, j, sw, sh);
      g.restore();
    };
    g.fillStyle = ART.SHADOW;
    // una sagoma sola, cosi' le ombre vicine non si sommano
    g.beginPath(); cells.forEach(function (q) { g.rect(q.x, q.y + 5, q.w + 5, q.h); }); g.fill('nonzero');
    cells.forEach(function (q) {
      const top = q.h - (q.s ? face : 0);
      tile(PLANK.x, PLANK.y, PLANK.w, PLANK.h, q.x, q.y, q.w, q.h);
      g.fillStyle = 'rgba(20,8,6,0.34)'; g.fillRect(q.x, q.y, q.w, q.h);
      if (q.s) tile(12, FACE, 216, face, q.x, q.y + top, q.w, face, q.y + top);
      // un solo filo scuro sul pavimento: niente cornici
      g.fillStyle = K;
      if (q.n) g.fillRect(q.x, q.y, q.w, 2);
      if (q.o) g.fillRect(q.x, q.y, 2, q.h);
      if (q.e) g.fillRect(q.x + q.w - 2, q.y, 2, q.h);
    });
    g0.save(); g0.imageSmoothingEnabled = false; g0.drawImage(c, 0, 0, room.w, room.h); g0.restore();
    return true;
  }

  ART.saloon = { paint: paint, plan: plan };
})();
