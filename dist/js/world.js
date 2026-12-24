'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - world.js
   Stanze: geometria, arredi, griglia di camminamento, ingresso stanza.
   ============================================================ */
// ============================================================
//  GENERAZIONE STANZE
// ============================================================
function pointRectDist(px, py, x, y, w, h) {
  const dx = Math.max(x - px, 0, px - (x + w));
  const dy = Math.max(y - py, 0, py - (y + h));
  return Math.hypot(dx, dy);
}
function colliderDistPoint(col, px, py) {
  if (col.type === 'rect') return pointRectDist(px, py, col.x, col.y, col.w, col.h);
  return Math.max(0, Math.hypot(px - col.x, py - col.y) - col.r);
}
function circleRectDepth(cx, cy, r, rx, ry, rw, rh) {
  const nx = clamp(cx, rx, rx + rw), ny = clamp(cy, ry, ry + rh);
  const dx = cx - nx, dy = cy - ny, d2 = dx * dx + dy * dy;
  if (d2 >= r * r) return 0;
  return r - Math.sqrt(d2);
}
function dynCenter(p) { return p.rectMode ? { x: p.x + p.w / 2, y: p.y + p.h / 2 } : { x: p.x, y: p.y }; }
function dynApproxR(p) { return p.rectMode ? Math.hypot(p.w, p.h) / 2 : p.r; }
function dynGap(p, x, y) {
  if (p.rectMode) return pointRectDist(x, y, p.x, p.y, p.w, p.h);
  return Math.max(0, Math.hypot(x - p.x, y - p.y) - p.r);
}
function staticGap(s, x, y) {
  if (s.w) return pointRectDist(x, y, s.x, s.y, s.w, s.h);
  return Math.max(0, Math.hypot(x - s.x, y - s.y) - s.r);
}

// posto libero per gli oggetti messi a caso (arene dei boss, barili di polvere)
function dynPlaceOk(room, x, y, rad, small) {
  // il margine copre il disegno (sprite piu' alti del loro ingombro)
  const near = (room.drapes || []).some(function (d) { return x + rad + 10 > d.x && x - rad - 10 < d.x + d.w && y + rad + 18 > d.y - 14 && y - rad - 18 < d.y + d.h; });
  if (near) return false;
  const cx = CFG.door.centerX;
  if (x - rad < A.x0 + 14 || x + rad > A.x1 - 14 || y - rad < A.y0 + (small ? 10 : 26) || y + rad > A.y1 - 14) return false;
  if (Math.hypot(x - CFG.spawn.x, y - CFG.spawn.y) < 54 + rad) return false;
  if (Math.hypot(x - cx, y - (A.y0 + 84)) < rad + 34) return false;
  // niente arredi davanti alle porte
  if (FloorGen.slotsOf({ w: room.sx, h: room.sy }).some(function (k) {
    const d = doorSpot(k), dir = FloorGen.doorDir(k);
    if (dir === 'N') return pointRectDist(x, y, d.x - 36, 44, 72, small ? 40 : 72) < rad + (small ? 8 : 18);
    if (dir === 'S') return Math.abs(x - d.x) < 34 + rad && Math.abs(y - d.y) < 34 + rad;
    return Math.abs(y - d.y) < 30 + rad && Math.abs(x - d.x) < 34 + rad;
  })) return false;
  if (room.crack && Math.hypot(x - room.crack.px, y - room.crack.py) < rad + 32) return false;
  for (let i = 0; i < room.colliders.length; i++) if (colliderDistPoint(room.colliders[i], x, y) < rad + 13) return false;
  for (let i = 0; i < room.staticProps.length; i++) if (staticGap(room.staticProps[i], x, y) < rad + 20) return false;
  for (let i = 0; i < room.dyn.length; i++) {
    const o = room.dyn[i];
    const oc = dynCenter(o);
    if (Math.hypot(x - oc.x, y - oc.y) < rad + dynApproxR(o) + 20) return false;
  }
  return true;
}

function placeStatic(room, kind, spec, rnd) {
  for (let t = 0; t < 120; t++) {
    if (spec.circle) {
      const r = Math.round(spec.rMin + rnd() * (spec.rMax - spec.rMin));
      const x = Math.round(A.x0 + 20 + r + rnd() * (A.x1 - A.x0 - 40 - 2 * r));
      const y = Math.round(A.y0 + 30 + r + rnd() * (A.y1 - A.y0 - 46 - 2 * r));
      if (!dynPlaceOk(room, x, y, r)) continue;
      const s = { kind: kind, x: x, y: y, r: r, seed: (rnd() * 1e9) | 0 };
      room.staticProps.push(s);
      room.colliders.push({ type: 'circle', x: x, y: y, r: r });
      return s;
    }
    const w = spec.w, h = spec.h;
    const x = Math.round(A.x0 + 20 + rnd() * (A.x1 - A.x0 - 40 - w));
    const y = Math.round(A.y0 + 30 + rnd() * (A.y1 - A.y0 - 46 - h));
    if (!dynPlaceOk(room, x + w / 2, y + h / 2, Math.max(w, h) / 2)) continue;
    const s = { kind: kind, x: x, y: y, w: w, h: h, seed: (rnd() * 1e9) | 0, tall: kind === 'piano' };
    room.staticProps.push(s);
    room.colliders.push({ type: 'rect', x: x, y: y, w: w, h: h });
    return s;
  }
  return null;
}

function addDynCircle(room, kind, r, rnd, extra, small) {
  for (let t = 0; t < (small ? 60 : 150); t++) {
    const x = Math.round(A.x0 + 18 + r + rnd() * (A.x1 - A.x0 - 36 - 2 * r));
    const y = small
      ? Math.round(A.y0 + 20 + r + rnd() * (A.y1 - A.y0 - 38 - 2 * r))
      : Math.round(A.y0 + 30 + r + rnd() * (A.y1 - A.y0 - 46 - 2 * r));
    if (!dynPlaceOk(room, x, y, r, !!small)) continue;
    return putCircle(room, kind, x, y, r, rnd, extra, small);
  }
  return null;
}
function putCircle(room, kind, x, y, r, rnd, extra, small) {
  const p = Object.assign({
    kind: kind, orig: kind, x: x, y: y, r: r, seed: (rnd() * 1e9) | 0, rectMode: false,
    big: !small, blocks: !small, flippable: false, pushable: false, kickable: false,
    state: 'idle', hp: 3, maxHp: 3, vx: 0, vy: 0, t: rnd() * 6, wob: 1, col: null, hi: null,
  }, extra || {});
  p.hp = p.hp || 3; p.maxHp = p.hp;
  room.dyn.push(p);
  return p;
}
function addDynRect(room, kind, w, h, rnd, extra) {
  const rad = Math.max(w, h) / 2;
  for (let t = 0; t < 150; t++) {
    const x = Math.round(A.x0 + 18 + rnd() * (A.x1 - A.x0 - 36 - w));
    const y = Math.round(A.y0 + 30 + rnd() * (A.y1 - A.y0 - 46 - h));
    if (!dynPlaceOk(room, x + w / 2, y + h / 2, rad)) continue;
    return putRect(room, kind, x, y, w, h, rnd, extra);
  }
  return null;
}
function putRect(room, kind, x, y, w, h, rnd, extra) {
  const p = Object.assign({
    kind: kind, orig: kind, x: x, y: y, w: w, h: h, seed: (rnd() * 1e9) | 0, rectMode: true,
    big: true, blocks: true, tall: kind === 'counter' || kind === 'wagon', flippable: false, pushable: false, kickable: false,
    state: 'idle', hp: 4, maxHp: 4, vx: 0, vy: 0, t: rnd() * 6, wob: 1,
  }, extra || {});
  p.hp = p.hp || 4; p.maxHp = p.hp;
  room.dyn.push(p);
  return p;
}
function addSmallAt(room, kind, r, tx, ty, rnd, extra) {
  for (let t = 0; t < 20; t++) {
    const a = rnd() * TAU, dd = t < 10 ? rnd() * 3 : rnd() * 6;
    const px = Math.round(tx + Math.cos(a) * dd), py = Math.round(ty + Math.sin(a) * dd);
    if (px - r < A.x0 + 10 || px + r > A.x1 - 10 || py - r < A.y0 + 12 || py + r > A.y1 - 10) continue;
    if (Math.hypot(px - CFG.spawn.x, py - CFG.spawn.y) < 34) continue;
    let ok = true;
    for (let i = 0; i < room.colliders.length && ok; i++) if (colliderDistPoint(room.colliders[i], px, py) < r + 3) ok = false;
    for (let i = 0; i < room.dyn.length && ok; i++) {
      const o = room.dyn[i];
      if (!o.big) { if (Math.hypot(px - o.x, py - o.y) < r + o.r + 1) ok = false; }
      else if (o.blocks && dynGap(o, px, py) < r + 2) ok = false;
    }
    if (!ok) continue;
    const p = Object.assign({
      kind: kind, orig: kind, x: px, y: py, r: r, seed: (rnd() * 1e9) | 0, rectMode: false,
      big: false, blocks: false, flippable: false, pushable: false, kickable: true,
      state: 'idle', hp: 1, maxHp: 1, vx: 0, vy: 0, t: rnd() * 6, wob: 1, col: null, hi: null,
    }, extra || {});
    room.dyn.push(p);
    return p;
  }
  return null;
}

const CELL_W = 608 / 13, CELL_H = 42;

// espande la griglia di una forma: sceglie i '?' e la specchia a caso nei due versi
function buildCells(def, rnd, cut) {
  const out = def.grid.map(function (row) {
    return row.split('').map(function (ch) {
      if (ch !== '?') return ch;
      const v = rnd();
      return v < 0.35 ? 'b' : v < 0.6 ? 'c' : '.';
    });
  });
  // una stanza a L si specchia solo se la mappa vuole l'angolo a destra
  const flip = cut ? cut === 'SE' : rnd() < 0.5;
  if (flip) out.forEach(function (line) { line.reverse(); });
  // tende, banconi (scendono di due celle) e angoli mancanti hanno un sopra e un sotto
  if (!def.drapes && !/[K~]/.test(def.grid.join('')) && rnd() < 0.5) out.reverse();
  return { cells: out, flip: flip };
}

// muri della stanza: coperture grandi e piccole, piu l'angolo mancante delle stanze a L
function cellSolids(cells) {
  const out = [];
  let cut = null;
  for (let r = 0; r < cells.length; r++) {
    for (let c = 0; c < cells[r].length; c++) {
      const t = cells[r][c];
      const x0 = Math.round(A.x0 + c * CELL_W), x1 = Math.round(A.x0 + (c + 1) * CELL_W), y0 = A.y0 + r * CELL_H;
      if (t === '#') {
        // una fila senza nulla sopra o sotto e' una copertura sola (una barricata)
        const stacked = function (cc) { return (r > 0 && cells[r - 1][cc] === '#') || (r + 1 < cells.length && cells[r + 1][cc] === '#'); };
        let end = c;
        if (!stacked(c)) while (cells[r][end + 1] === '#' && !stacked(end + 1)) end++;
        const below = r + 1 < cells.length && cells[r + 1][c] === '#';
        out.push({ x: x0, y: y0 + 4, w: Math.round(A.x0 + (end + 1) * CELL_W) - x0, h: below ? CELL_H : CELL_H - 8, kind: 'wall' });
        c = end;
      } else if (t === 'o') {
        out.push({ x: Math.round((x0 + x1) / 2) - 15, y: y0 + 8, w: 30, h: 26, kind: 'pillar' });
      } else if (t === '~') {
        if (!cut) cut = { x: x0, y: y0, x1: x1 };
        cut.x = Math.min(cut.x, x0); cut.x1 = Math.max(cut.x1, x1);
      }
    }
  }
  if (cut) out.push({ x: cut.x, y: cut.y, w: cut.x1 - cut.x, h: A.y1 - cut.y, kind: 'void' });
  return out;
}

// rettangoli pieni di una lettera: si allarga a destra, poi in giu finche la riga e tutta uguale
function cellRects(cells, ch) {
  const out = [], done = cells.map(function (row) { return row.map(function () { return false; }); });
  const free = function (r, c) { return cells[r] && cells[r][c] === ch && !done[r][c]; };
  for (let r = 0; r < cells.length; r++) {
    for (let c = 0; c < cells[r].length; c++) {
      if (!free(r, c)) continue;
      let c1 = c, r1 = r;
      while (free(r, c1 + 1)) c1++;
      for (;;) {
        let whole = true;
        for (let k = c; k <= c1 && whole; k++) if (!free(r1 + 1, k)) whole = false;
        if (!whole) break;
        r1++;
      }
      for (let i = r; i <= r1; i++) for (let k = c; k <= c1; k++) done[i][k] = true;
      const x = Math.round(A.x0 + c * CELL_W), y = A.y0 + r * CELL_H;
      out.push({ x: x, y: y, w: Math.round(A.x0 + (c1 + 1) * CELL_W) - x, h: (r1 - r + 1) * CELL_H });
    }
  }
  return out;
}

// parete di legno in una cella: di taglio se continua sopra o sotto, di fronte se continua di lato
function putPlank(room, cells, r, c, rnd) {
  const at = function (i, k) { return !!cells[i] && cells[i][k] === '='; };
  const flat = function (i, k) { return at(i, k - 1) || at(i, k + 1) || !(at(i - 1, k) || at(i + 1, k)); };
  const x0 = Math.round(A.x0 + c * CELL_W), x1 = Math.round(A.x0 + (c + 1) * CELL_W);
  const y0 = A.y0 + r * CELL_H, cy = y0 + CELL_H / 2;
  const wood = { hp: 3, maxHp: 3, tall: true };
  if (flat(r, c)) return putRect(room, 'plank', x0, cy - 7, x1 - x0, 14, rnd, Object.assign({ jl: at(r, c - 1), jr: at(r, c + 1) }, wood));
  // di taglio: si allunga fino a toccare la parete di fronte che sta sopra o sotto
  const top = at(r - 1, c) && flat(r - 1, c) ? cy - CELL_H + 7 : y0;
  const bottom = at(r + 1, c) && flat(r + 1, c) ? cy + CELL_H - 7 : y0 + CELL_H;
  return putRect(room, 'plank', Math.round((x0 + x1) / 2) - 6, top, 12, bottom - top, rnd, wood);
}

// arredi della stanza: ognuno al centro della sua cella
function furnish(room, cells, rnd) {
  const saloon = room.theme === 'saloon';
  const barrel = { pushable: true, kickable: true, hp: 3, maxHp: 3 };
  const crate = { pushable: true, kickable: true, hp: 2, maxHp: 2 };
  const fixed = function (kind, x, y, w, h) {
    const s = { kind: kind, x: x, y: y, w: w, h: h, seed: (rnd() * 1e9) | 0, tall: kind === 'piano' };
    room.staticProps.push(s);
    room.colliders.push({ type: 'rect', x: x, y: y, w: w, h: h });
  };
  const round = function (kind, x, y, r) {
    room.staticProps.push({ kind: kind, x: x, y: y, r: r, seed: (rnd() * 1e9) | 0 });
    room.colliders.push({ type: 'circle', x: x, y: y, r: r });
  };
  for (let r = 0; r < cells.length; r++) {
    for (let c = 0; c < cells[r].length; c++) {
      const t = cells[r][c];
      const x = Math.round(A.x0 + (c + 0.5) * CELL_W), y = Math.round(A.y0 + (r + 0.5) * CELL_H);
      if (t === '=') putPlank(room, cells, r, c, rnd);
      else if (t === 'n') room.marks.push({ x: x, y: y });
      else if (t === 'b' || (t === 'r' && saloon)) putCircle(room, 'barrel', x, y, 10, rnd, barrel);
      else if (t === 'c' || (t === 'h' && saloon)) putRect(room, 'crate', x - 11, y - 11, 22, 22, rnd, crate);
      else if (t === 'T' && saloon) {
        const tb = putCircle(room, 'table', x, y, 16, rnd, { flippable: true, hp: 8, maxHp: 8 });
        const a = rnd() < 0.5 ? 0 : Math.PI;
        const n = 1 + (rnd() < 0.5 ? 1 : 0);
        for (let i = 0; i < n; i++) addSmallAt(room, rnd() < 0.5 ? 'chair' : 'stool', 6, tb.x + Math.cos(a + i * Math.PI) * 26, tb.y + 4, rnd);
      } else if (t === 'T') putRect(room, 'wagon', x - 32, y - 15, 64, 30, rnd, { flippable: true, hp: 12, maxHp: 12 });
      else if (t === 'K' && saloon) {
        const bar = putRect(room, 'counter', x - 17, y - 20, 34, 116, rnd, { flippable: true, hp: 10, maxHp: 10, side: 'right' });
        const sx = x < CFG.door.centerX ? bar.x + bar.w + 9 : bar.x - 9;
        for (let sy = bar.y + 14; sy < bar.y + bar.h - 8; sy += 30) addSmallAt(room, 'stool', 5.5, sx, sy, rnd);
      } else if (t === 'K') fixed('fence', x - 27, y - 6, 54, 12);
      else if (t === 'p') { if (saloon) fixed('piano', x - 23, y - 13, 46, 26); else fixed('trough', x - 22, y - 9, 44, 18); }
      else if (t === 'h') fixed('hay', x - 13, y - 8, 26, 17);
      else if (t === 'r') round('rock', x, y, 11);
      else if (t === 'x') { if (saloon) addSmallAt(room, 'chair', 6, x, y, rnd); else round('cactus', x, y, 10); }
      else if (t === 's') addSmallAt(room, saloon ? 'stool' : 'bottle', saloon ? 5.5 : 4, x, y, rnd);
    }
  }
}

// arene dedicate dei boss: arredi pochi e leggibili, spazio per schivare i pattern
function layoutBossArena(room, rnd) {
  const arena = room.arena || 'duelo';
  if (arena === 'gola') {
    for (let i = 0; i < 3; i++) placeStatic(room, 'rock', { circle: true, rMin: 10, rMax: 14 }, rnd);
    for (let i = 0; i < 2; i++) addDynCircle(room, 'barrel', 10, rnd, { pushable: true, kickable: true, hp: 3, maxHp: 3 });
    if (rnd() < 0.7) addDynRect(room, 'wagon', 64, 30, rnd, { flippable: true, hp: 12, maxHp: 12 });
    return;
  }
  if (arena === 'confine') {
    addDynRect(room, 'counter', 34, 90 + Math.floor(rnd() * 26), rnd, { flippable: true, hp: 10, maxHp: 10, side: 'right' });
    addDynRect(room, 'crate', 22, 22, rnd, { pushable: true, kickable: true, hp: 2, maxHp: 2 });
    addDynCircle(room, 'barrel', 10, rnd, { pushable: true, kickable: true, hp: 3, maxHp: 3 });
    addDynCircle(room, 'table', 16, rnd, { flippable: true, hp: 8, maxHp: 8 });
    if (rnd() < 0.6) placeStatic(room, 'candelabra', { circle: true, rMin: 8, rMax: 10 }, rnd);
    return;
  }
  if (arena === 'tesoro') {
    addDynCircle(room, 'table', 16, rnd, { flippable: true, hp: 8, maxHp: 8 });
    addDynCircle(room, 'barrel', 10, rnd, { pushable: true, kickable: true, hp: 3, maxHp: 3 });
    addDynRect(room, 'crate', 22, 22, rnd, { pushable: true, kickable: true, hp: 2, maxHp: 2 });
    return;
  }
  // duello: il saloon del paese
  addDynCircle(room, 'table', 16, rnd, { flippable: true, hp: 8, maxHp: 8 });
  addDynCircle(room, 'table', 16, rnd, { flippable: true, hp: 8, maxHp: 8 });
  addDynCircle(room, 'barrel', 10, rnd, { pushable: true, kickable: true, hp: 3, maxHp: 3 });
  addDynCircle(room, 'barrel', 10, rnd, { pushable: true, kickable: true, hp: 3, maxHp: 3 });
  if (rnd() < 0.6) addDynRect(room, 'crate', 22, 22, rnd, { pushable: true, kickable: true, hp: 2, maxHp: 2 });
}

function layoutSecret(room, rnd) {
  addDynCircle(room, 'table', 16, rnd, { flippable: true, hp: 8, maxHp: 8 });
  addDynCircle(room, 'barrel', 10, rnd, { pushable: true, kickable: true, hp: 3, maxHp: 3 });
  addDynCircle(room, 'barrel', 10, rnd, { pushable: true, kickable: true, hp: 3, maxHp: 3 });
  addDynRect(room, 'crate', 22, 22, rnd, { pushable: true, kickable: true, hp: 2, maxHp: 2 });
}

function buildWalkGrid(room) {
  const cell = 8;
  const cols = Math.ceil((A.x1 - A.x0) / cell);
  const rows = Math.ceil((A.y1 - A.y0) / cell);
  const walk = new Uint8Array(cols * rows);
  for (let r = 0; r < rows; r++) {
    for (let c = 0; c < cols; c++) {
      const x = A.x0 + c * cell + cell / 2, y = A.y0 + r * cell + cell / 2;
      if (x < A.x0 + 11 || x > A.x1 - 11 || y < A.y0 + 11 || y > A.y1 - 11) continue;
      let ok = true;
      for (let k = 0; k < room.colliders.length; k++) if (colliderDistPoint(room.colliders[k], x, y) < 11) { ok = false; break; }
      if (ok) for (let k = 0; k < room.dyn.length; k++) { const p = room.dyn[k]; if (p.state === 'broken' || !p.big || !p.blocks) continue; if (dynGap(p, x, y) < 11) { ok = false; break; } }
      if (ok) walk[r * cols + c] = 1;
    }
  }
  return { cell: cell, cols: cols, rows: rows, walk: walk };
}
function cellAt(grid, x, y) {
  const c = clamp(Math.floor((x - A.x0) / grid.cell), 0, grid.cols - 1);
  const r = clamp(Math.floor((y - A.y0) / grid.cell), 0, grid.rows - 1);
  return r * grid.cols + c;
}
function cellWalk(grid, x, y) {
  if (!grid || x < A.x0 || x >= A.x1 || y < A.y0 || y >= A.y1) return false;
  const c = Math.floor((x - A.x0) / grid.cell), r = Math.floor((y - A.y0) / grid.cell);
  if (c < 0 || c >= grid.cols || r < 0 || r >= grid.rows) return false;
  return grid.walk[r * grid.cols + c] === 1;
}
function spotWalkable(room, x, y, rad) {
  const grid = room && room.grid; if (!grid) return false;
  const r = Math.max(3, (rad || 9) - 2.5);
  if (!cellWalk(grid, x, y)) return false;
  if (!cellWalk(grid, x - r, y) || !cellWalk(grid, x + r, y) || !cellWalk(grid, x, y - r) || !cellWalk(grid, x, y + r)) return false;
  return true;
}
function spotReachable(room, x, y) {
  if (!room || !room.grid || !room.reach) return false;
  return !!room.reach[cellAt(room.grid, x, y)];
}
function walkLineClear(room, x0, y0, x1, y1) {
  const grid = room && room.grid; if (!grid) return true;
  const dx = x1 - x0, dy = y1 - y0, d = Math.hypot(dx, dy);
  const steps = Math.max(1, Math.ceil(d / 6));
  for (let i = 1; i <= steps; i++) {
    const t = i / steps;
    if (!cellWalk(grid, x0 + dx * t, y0 + dy * t)) return false;
  }
  return true;
}
function nearestWalkCell(grid, tx, ty) {
  const c0 = clamp(Math.floor((tx - A.x0) / grid.cell), 0, grid.cols - 1);
  const r0 = clamp(Math.floor((ty - A.y0) / grid.cell), 0, grid.rows - 1);
  if (grid.walk[r0 * grid.cols + c0]) return r0 * grid.cols + c0;
  for (let rad = 1; rad <= 10; rad++) {
    for (let dr = -rad; dr <= rad; dr++) {
      for (let dc = -rad; dc <= rad; dc++) {
        if (Math.abs(dr) !== rad && Math.abs(dc) !== rad) continue;
        const nr = r0 + dr, nc = c0 + dc;
        if (nc < 0 || nc >= grid.cols || nr < 0 || nr >= grid.rows) continue;
        if (grid.walk[nr * grid.cols + nc]) return nr * grid.cols + nc;
      }
    }
  }
  return -1;
}
function computeFlowField(grid, tx, ty) {
  const n = grid.cols * grid.rows;
  const dist = new Uint16Array(n); dist.fill(65535);
  const start = nearestWalkCell(grid, tx, ty);
  if (start < 0) return { dist: dist, start: -1 };
  const q = new Int32Array(n);
  let h = 0, t = 0;
  q[t++] = start; dist[start] = 0;
  while (h < t) {
    const cur = q[h++];
    const cd = dist[cur] + 1;
    const cc = cur % grid.cols, cr = (cur / grid.cols) | 0;
    if (cc > 0) { const ni = cur - 1; if (grid.walk[ni] && dist[ni] === 65535) { dist[ni] = cd; q[t++] = ni; } }
    if (cc < grid.cols - 1) { const ni = cur + 1; if (grid.walk[ni] && dist[ni] === 65535) { dist[ni] = cd; q[t++] = ni; } }
    if (cr > 0) { const ni = cur - grid.cols; if (grid.walk[ni] && dist[ni] === 65535) { dist[ni] = cd; q[t++] = ni; } }
    if (cr < grid.rows - 1) { const ni = cur + grid.cols; if (grid.walk[ni] && dist[ni] === 65535) { dist[ni] = cd; q[t++] = ni; } }
  }
  return { dist: dist, start: start };
}
function buildVisStatic(room) {
  const vs = [];
  for (let i = 0; i < room.solids.length; i++) { const s = room.solids[i]; vs.push({ x: s.x, y: s.y, w: s.w, h: s.h }); }
  for (let i = 0; i < room.drapes.length; i++) { const d = room.drapes[i]; vs.push({ x: d.x, y: d.y, w: d.w, h: d.h }); }
  for (let i = 0; i < room.staticProps.length; i++) { const p = room.staticProps[i]; if (p.tall) vs.push({ x: p.x, y: p.y, w: p.w, h: p.h }); }
  return vs;
}
function losClear(room, x0, y0, x1, y1) {
  if (!room) return true;
  const vs = room.visStatic || [];
  for (let k = 0; k < vs.length; k++) {
    const c = vs[k];
    if (segRect(x0, y0, x1, y1, c.x - 1, c.y - 1, c.w + 2, c.h + 2)) return false;
  }
  const dyn = room.dyn;
  for (let k = 0; k < dyn.length; k++) {
    const pr = dyn[k];
    if (pr.state === 'broken' || !pr.tall) continue;
    if (pr.rectMode) {
      if (segRect(x0, y0, x1, y1, pr.x - 1, pr.y - 1, pr.w + 2, pr.h + 2)) return false;
    } else if (segCircle(x0, y0, x1, y1, pr.x, pr.y, pr.r + 1)) return false;
  }
  return true;
}
// Copertura: muri/pilastri/tende/arredi alti (losClear) oppure un arredo grande dietro cui si sta bassi.
function dynCoverBlocks(room, x, y, px, py) {
  if (!room) return false;
  const ax = px, ay = py - 1, bx = x, by = y - 2;
  for (let i = 0; i < room.dyn.length; i++) {
    const pr = room.dyn[i];
    if (pr.state === 'broken' || !pr.big || !pr.blocks) continue;
    if (pr.rectMode) { if (segRect(ax, ay, bx, by, pr.x, pr.y, pr.w, pr.h)) return true; }
    else if (segCircle(ax, ay, bx, by, pr.x, pr.y, pr.r)) return true;
  }
  return false;
}
function inCoverAt(room, x, y, px, py) {
  if (!losClear(room, x, y - 2, px, py - 1)) return true;
  return dynCoverBlocks(room, x, y, px, py);
}
function placeCrackCandidate(room, side, y, doors) {
  const sides = [side === 'R' ? 'R' : 'L', side === 'R' ? 'L' : 'R'];
  const ys = [y || 208, 208, 152, 266, 180, 240, 120, 296];
  for (let si = 0; si < sides.length; si++) {
    for (let yi = 0; yi < ys.length; yi++) {
      const sy = Math.round(44 + (ys[yi] - 44) * (room.sy || 1));
      if (sy < A.y0 + 56 || sy > A.y1 - 38) continue;
      const px = sides[si] === 'L' ? A.x0 + 30 : A.x1 - 30;
      const wall = sides[si] === 'L' ? 'W' : 'E';
      let ok = !['', '1'].some(function (i) { return doors && doors[wall + i] != null && Math.abs(doorSpot(wall + i).y - sy) < 48; });
      for (let k = 0; k < room.colliders.length && ok; k++) if (colliderDistPoint(room.colliders[k], px, sy) < 15) ok = false;
      for (let k = 0; k < room.dyn.length && ok; k++) if (room.dyn[k].big && dynGap(room.dyn[k], px, sy) < 15) ok = false;
      if (ok) return { side: sides[si], y: sy, broken: false, px: sides[si] === 'L' ? A.x0 + 9 : A.x1 - 9, py: sy };
    }
  }
  return null;
}
function bfsReach(grid, startCell) {
  const reach = new Uint8Array(grid.walk.length);
  if (!grid.walk[startCell]) return reach;
  const q = new Int32Array(grid.walk.length);
  let h = 0, t = 0;
  q[t++] = startCell; reach[startCell] = 1;
  while (h < t) {
    const cur = q[h++];
    const cc = cur % grid.cols, cr = (cur / grid.cols) | 0;
    const nb = [[cc - 1, cr], [cc + 1, cr], [cc, cr - 1], [cc, cr + 1]];
    for (let i = 0; i < 4; i++) {
      const nc = nb[i][0], nr = nb[i][1];
      if (nc < 0 || nc >= grid.cols || nr < 0 || nr >= grid.rows) continue;
      const ni = nr * grid.cols + nc;
      if (reach[ni] || !grid.walk[ni]) continue;
      reach[ni] = 1; q[t++] = ni;
    }
  }
  return reach;
}
// La griglia di camminamento tiene conto anche degli arredi grandi: quando
// uno di essi viene spostato, rovesciato o distrutto va ricostruita, altrimenti
// i campi di distanza dei nemici continuano a ragionare su ostacoli fantasma.
function markNavDirty(room) {
  if (!room) return;
  room.navDirty = true;
  if (!(room.navCD > 0)) room.navCD = 0.25;
}
function rebuildRoomNav(room) {
  if (!room) return;
  const grid = buildWalkGrid(room);
  room.grid = grid;
  let startCell = nearestWalkCell(grid, CFG.spawn.x, CFG.spawn.y);
  if (startCell < 0) {
    for (let i = 0; i < grid.walk.length && startCell < 0; i++) if (grid.walk[i]) startCell = i;
  }
  room.reach = startCell >= 0 ? bfsReach(grid, startCell) : new Uint8Array(grid.walk.length);
  room.navDirty = false;
  room.navCD = 0;
  const enemies = (G && G.enemies) || [];
  for (let i = 0; i < enemies.length; i++) {
    const e = enemies[i];
    e.nav = null;
    if (e.coverRef && e.coverRef.state === 'broken') { e.dest = null; e.destT = 0; e.travelT = 0; e.coverRef = null; }
    if (e.dest && (!spotWalkable(room, e.dest.x, e.dest.y, 10) || !spotReachable(room, e.dest.x, e.dest.y))) {
      e.dest = null; e.destT = 0; e.travelT = 0; e.coverRef = null;
    }
    if (e.peekDest && !spotWalkable(room, e.peekDest.x, e.peekDest.y, 10)) e.peekDest = null;
  }
}
function pickSpawns(room, grid, reach, count, rnd, from) {
  const src = from || CFG.spawn, minD = from ? 150 : 105;
  const hidden = [], open = [];
  let tries = 0;
  // posti scelti a mano dalla forma: prima quelli abbastanza lontani da chi entra
  const fixed = (room.marks || []).filter(function (m) {
    return Math.hypot(m.x - src.x, m.y - src.y) >= minD && spotWalkable(room, m.x, m.y, 11) && reach[cellAt(grid, m.x, m.y)];
  });
  for (let i = fixed.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = fixed[i]; fixed[i] = fixed[j]; fixed[j] = t; }
  fixed.length = Math.min(fixed.length, count);
  const pool = count * 5 + 10;
  const slots = FloorGen.slotsOf({ w: room.sx, h: room.sy }).map(function (k) { const d = doorSpot(k); d.dir = FloorGen.doorDir(k); return d; });
  while ((hidden.length + open.length) < pool && tries < 3400) {
    tries++;
    const x = A.x0 + 26 + rnd() * (A.x1 - A.x0 - 52);
    const y = A.y0 + 70 + rnd() * (A.y1 - A.y0 - 92);
    if (Math.hypot(x - src.x, y - src.y) < minD) continue;
    if (slots.some(function (d) {
      const dx = Math.abs(x - d.x), dy = Math.abs(y - d.y);
      return d.dir === 'N' ? dx < 54 && dy < 100 : d.dir === 'S' ? dx < 54 && dy < 72 : dy < 58 && dx < 64;
    })) continue;
    if (!spotWalkable(room, x, y, 11)) continue;
    const cell = cellAt(grid, x, y);
    if (!reach[cell]) continue;
    if (fixed.some(function (m) { return Math.hypot(m.x - x, m.y - y) < 46; })) continue;
    const seen = losClear(room, src.x, src.y - 4, x, y - 2);
    const list = seen ? open : hidden;
    let ok = true;
    for (let k = 0; k < list.length; k++) if (Math.hypot(list[k].x - x, list[k].y - y) < 46) { ok = false; break; }
    if (!ok) continue;
    list.push({ x: Math.round(x), y: Math.round(y) });
  }
  for (let i = hidden.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = hidden[i]; hidden[i] = hidden[j]; hidden[j] = t; }
  for (let i = open.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = open[i]; open[i] = open[j]; open[j] = t; }
  const picks = fixed.slice();
  let oi = 0, hi = 0;
  if (open.length && count > 1 && !picks.length) picks.push(open[oi++]);
  while (picks.length < count && hi < hidden.length) picks.push(hidden[hi++]);
  while (picks.length < count && oi < open.length) picks.push(open[oi++]);
  if (picks.length < count) return null;
  for (let i = picks.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = picks[i]; picks[i] = picks[j]; picks[j] = t; }
  return picks;
}
// porte della stanza: una per ogni casella che ha un vicino, piu l'uscita del boss
function makeRoomDoors(pnode, kind) {
  const doors = [];
  const add = function (key, target) {
    doors.push(Object.assign({ key: key, dir: FloorGen.doorDir(key), target: target, warnT: 0, knockT: 0 }, doorSpot(key)));
  };
  const pd = (pnode && pnode.doors) || {};
  FloorGen.DOOR_KEYS.forEach(function (k) { if (pd[k] != null) add(k, pd[k]); });
  if (kind === 'boss' && pd.N == null) add('N', 'next');
  if (kind === 'secret') add('S', 'back');
  return doors;
}
function doorByKey(room, key) {
  return (room && room.doors && room.doors.find(function (d) { return d.key === key; })) || null;
}
// punto dentro la stanza davanti a una porta, a off passi dal muro
function doorInside(key, off) {
  const d = doorSpot(key), dir = FloorGen.DIRS[FloorGen.doorDir(key)];
  return { x: d.x - dir[0] * off, y: d.y - dir[1] * off };
}
// punto d'ingresso nella stanza quando si arriva da una porta
function doorEntryPoint(room, key) { return key ? doorInside(key, 34) : { x: CFG.spawn.x, y: CFG.spawn.y }; }

// bottega: il banco del mercante a meta' stanza, la merce in fila davanti
const SHOP = { x: 320, y: 206, w: 116, h: 46, rowY: 262, gap: 74 };
function layoutShop(room) {
  room.colliders.push({ type: 'rect', x: SHOP.x - SHOP.w / 2, y: SHOP.y - SHOP.h, w: SHOP.w, h: SHOP.h, low: true });
  room.shop = { x: SHOP.x, y: SHOP.y, t: 0, saleT: 0, noT: 0, goods: null };
}
function buildRoom(cfg) {
  const isBossArena = cfg.kind === 'boss' || (cfg.kind === 'secret' && cfg.bossId === 'cuervo');
  const plain = cfg.kind === 'boss' || cfg.kind === 'secret';
  let def = (!plain && DATA.SHAPES[cfg.shapeId]) || DATA.SHAPES.open;
  // sala vuota di riserva, grande quanto le caselle della stanza
  if (def === DATA.SHAPES.open && cfg.w * cfg.h > 1) def = { name: def.name, grid: Array.from({ length: 7 * cfg.h }, function (_, r) { return cfg.cut && r > 6 ? '~'.repeat(13) + '.'.repeat(13) : '.'.repeat(13 * cfg.w); }) };
  const cut = def.grid[def.grid.length - 1].charAt(0) === '~' ? cfg.cut || 'SW' : null;
  const sx = def.grid[0].length / 13, sy = def.grid.length / 7;
  applyRoomBounds(sx, sy, cut);
  const roomW = A.x1 + 16, roomH = A.y1 + 22;
  for (let attempt = 0; attempt < 90; attempt++) {
    const seed = (((Math.random() * 0xffffffff) ^ ((cfg.node + 1) * 2654435761) ^ (attempt * 40503)) >>> 0) || 1;
    const rnd = ART.rng(seed);
    const grid0 = buildCells(def, rnd, cut);
    const solids = cellSolids(grid0.cells);
    const drapes = (def.drapes || []).map(function (d) {
      return { x: grid0.flip ? roomW - d.x - d.w : d.x, y: d.y, w: d.w, h: d.h, kind: d.kind };
    });
    const room = {
      floor: cfg.floor, node: cfg.node, theme: cfg.theme, shapeId: cfg.shapeId, shapeName: def.name,
      kind: cfg.kind, mod: cfg.mod || null, seed: seed, solids: solids, drapes: drapes, staticProps: [], colliders: [], dyn: [],
      hazard: cfg.hazard || null, bossId: cfg.bossId || null, arena: isBossArena ? (cfg.kind === 'boss' ? (cfg.arena || 'duelo') : 'tesoro') : null,
      pits: cellRects(grid0.cells, 'V'), bridges: cellRects(grid0.cells, 'B'), marks: [],
      spawnPoints: [], enemyCount: cfg.count || 0, bg: null, chestSpec: null, itemSpec: null, crack: null,
      grid: null, reach: null, navDirty: false, navCD: 0, visStatic: null, doors: [], reinforce: [], reinforceDone: false,
      // colonne con una porta a nord
      north: Array.from({ length: sx }, function (_, i) { return Array.isArray(cfg.north) ? !!cfg.north[i] : cfg.north !== false; }), cleared: false, rewarded: false, defs: null,
      sx: sx, sy: sy, cut: cut, w: roomW, h: roomH,
    };
    cellRects(grid0.cells, 'M').forEach(function (m) { m.kind = 'mass'; solids.push(m); });
    for (let i = 0; i < solids.length; i++) room.colliders.push({ type: 'rect', x: solids[i].x, y: solids[i].y, w: solids[i].w, h: solids[i].h, solid: true });
    // il dirupo ferma i piedi ma non i colpi ne la vista
    room.pits.forEach(function (p) { room.colliders.push({ type: 'rect', x: p.x, y: p.y, w: p.w, h: p.h, low: true }); });
    if (isBossArena) layoutBossArena(room, rnd);
    else if (cfg.kind === 'secret') layoutSecret(room, rnd);
    else furnish(room, grid0.cells, rnd);
    if (cfg.kind === 'shop') layoutShop(room);
    if (cfg.secret && !plain) room.crack = placeCrackCandidate(room, cfg.secretSide, cfg.secretY, cfg.doors);
    if (room.hazard === 'polvere') {
      const nk = cfg.mod === 'tesoro' ? 2 : 1;
      for (let i = 0; i < nk; i++) addDynCircle(room, 'powder', 10, rnd, { pushable: true, kickable: true, hp: 1, maxHp: 1, fuse: -1 });
    }
    room.visStatic = buildVisStatic(room);
    const grid = buildWalkGrid(room);
    room.grid = grid;
    const startCell = cellAt(grid, CFG.spawn.x, CFG.spawn.y);
    const reach = bfsReach(grid, startCell);
    room.reach = reach;
    if (!reach[startCell]) continue;
    // tutte le porte devono essere raggiungibili
    if (FloorGen.slotsOf({ w: sx, h: sy }).some(function (k) {
      const e = doorEntryPoint(room, k);
      return !reach[cellAt(grid, e.x, e.y)];
    })) continue;
    // la mappa promette una stanza segreta: se la crepa manca o non si raggiunge, si ritenta
    if (cfg.secret && cfg.kind !== 'secret' && cfg.kind !== 'boss') {
      if (!room.crack) continue;
      const cc = cellAt(grid, room.crack.side === 'L' ? A.x0 + 30 : A.x1 - 30, room.crack.y);
      if (!reach[cc] || !grid.walk[cc]) continue;
    }
    let pts = null;
    if (room.enemyCount > 0) {
      pts = pickSpawns(room, grid, reach, room.enemyCount, rnd);
      if (!pts) continue;
      room.spawnPoints = pts;
    }
    if (cfg.kind === 'boss') room.chestSpec = { kind: 'boss', spawned: false, taken: false };
    else if (cfg.chest) room.chestSpec = { kind: 'wood', spawned: false, taken: false };
    // piedistallo con un oggetto: l'id si sorteggia quando compare
    if (cfg.kind === 'secret' || cfg.kind === 'boss' || cfg.item) room.itemSpec = { id: null, spawned: false, taken: false };
    room.props = room.staticProps;
    room.bg = ART.buildBackground(room);
    return room;
  }
  return null;
}

// ============================================================
//  INGRESSO STANZA
// ============================================================
function refillSecondary(p) {
  const s = p.wep.secondary; if (!s) return;
  const def = DATA.WEAPONS[s.id];
  const add = Math.max(1, Math.ceil(def.reserveMax * 0.15));
  s.reserve = Math.min(def.reserveMax, s.reserve + add);
}

function isPreBossNode(node) {
  return G.floorPlan ? FloorGen.isPreBoss(G.floorPlan, node) : false;
}
function enemyCountFor(floor, kind, pnode, preBoss) {
  if (kind === 'boss' || kind === 'secret' || kind === 'start' || kind === 'event' || kind === 'shop') return 0;
  if (pnode && pnode.type === 'elite') {
    let c = floor >= 2 && Math.random() < 0.5 ? 3 : 2;
    if (preBoss) c = 2;
    return clamp(c, 2, 4);
  }
  const bonusP = floor === 1 ? (preBoss ? 0.12 : 0.45) : floor === 2 ? (preBoss ? 0.12 : 0.82) : (preBoss ? 0.15 : 0.95);
  let count = (floor === 1 ? 2 : 3) + Math.min(3, floor - 1) + (Math.random() < bonusP ? 1 : 0);
  if (pnode && pnode.type === 'treasure') count += 1;
  if (preBoss) count -= 1; // respiro prima del boss
  if (floor === 1 && pnode && (pnode.layer || 1) === 1) count = 3;
  if (Math.random() < 0.35) count += Math.random() < 0.5 ? 1 : -1;
  return clamp(count, 2, 6);
}
function pickReinforceType(floor) {
  const p1 = ['pistolero', 'melee', 'pistolero', 'cane', 'bandolero'];
  const p2 = ['pistolero', 'melee', 'cane', 'bandolero', 'lupo', 'cecchino', 'tiratore', 'dinamitardo', 'piromane', 'scudiero'];
  const p3 = ['pistolero', 'melee', 'bandolero', 'lupo', 'cecchino', 'tiratore', 'dinamitardo', 'caricatore', 'cavaliere', 'piromane', 'scudiero'];
  const pool = floor === 1 ? p1 : floor === 2 ? p2 : p3;
  return pool[Math.floor(Math.random() * pool.length)];
}
function rosterFor(floor, count, preBoss, pnode) {
  if (!pnode) return [];
  const pick = function (arr) { return arr[Math.floor(Math.random() * arr.length)]; };
  const allowed = floor === 1 ? ['pistolero', 'melee', 'cane', 'bandolero', 'scudiero']
    : floor === 2 ? ['pistolero', 'melee', 'cane', 'lupo', 'bandolero', 'cecchino', 'tiratore', 'dinamitardo', 'piromane', 'scudiero']
    : ['pistolero', 'melee', 'cane', 'lupo', 'bandolero', 'cecchino', 'tiratore', 'dinamitardo', 'piromane', 'scudiero', 'cavaliere', 'caricatore'];
  let pool;
  if (preBoss) pool = ['pistolero', 'pistolero', 'melee', 'melee', 'cane', 'bandolero', 'tiratore'];
  else if (floor === 1) pool = ['pistolero', 'pistolero', 'melee', 'melee', 'cane', 'bandolero', 'pistolero'];
  else if (floor === 2) pool = ['pistolero', 'pistolero', 'melee', 'cane', 'lupo', 'bandolero', 'bandolero', 'cecchino', 'tiratore', 'dinamitardo', 'piromane', 'scudiero', 'pistolero'];
  else pool = ['pistolero', 'pistolero', 'melee', 'cane', 'lupo', 'lupo', 'bandolero', 'cecchino', 'tiratore', 'dinamitardo', 'piromane', 'scudiero', 'cavaliere', 'pistolero'];
  // banda della stanza: a volte un tema (pistoleri, bestie, tiratori, pesanti) invece del solito misto
  const themes = [
    ['pistolero', 'pistolero', 'bandolero', 'pistolero', 'melee'],
    ['cane', 'lupo', 'cane', 'melee', 'lupo'],
    ['pistolero', 'cecchino', 'tiratore', 'bandolero', 'pistolero'],
    ['melee', 'scudiero', 'piromane', 'cavaliere', 'caricatore', 'melee'],
  ];
  if (!preBoss && Math.random() < 0.6) {
    const tpool = pick(themes).filter(function (t) { return allowed.indexOf(t) >= 0; });
    if (tpool.length >= 2) pool = tpool;
  }
  const out = [];
  // un nemico speciale garantito negli elite e, a volte, nelle stanze normali
  const specials = floor === 1 ? ['bandolero', 'scudiero']
    : floor === 2 ? ['cecchino', 'tiratore', 'dinamitardo', 'piromane', 'scudiero', 'bandolero', 'lupo']
    : ['cavaliere', 'caricatore', 'cecchino', 'tiratore', 'dinamitardo', 'piromane', 'scudiero', 'bandolero', 'lupo'];
  if (pnode.type === 'elite') out.push(pick(specials));
  else if (!preBoss && Math.random() < (floor === 1 ? 0.3 : 0.55)) out.push(pick(specials));
  let guard = 0;
  while (out.length < count && guard++ < 140) {
    const cand = pick(pool);
    let same = 0;
    let onlyType = true;
    for (let i = 0; i < out.length; i++) { if (out[i] === cand) same++; if (out[i] !== cand) onlyType = false; }
    if (same >= 2) continue;
    if (out.length === count - 1 && onlyType && out.length > 0) continue;
    out.push(cand);
  }
  while (out.length < count) out.push('pistolero');
  const shooters = ['pistolero', 'cecchino', 'dinamitardo', 'bandolero', 'tiratore', 'piromane'];
  let hasShooter = false;
  for (let i = 0; i < out.length; i++) if (shooters.indexOf(out[i]) >= 0) hasShooter = true;
  if (!hasShooter && out.length) out[out.length - 1] = 'pistolero';
  for (let i = out.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = out[i]; out[i] = out[j]; out[j] = t; }
  return out;
}

function makeEnemy(type, variant, x, y, rand, elite) {
  const def = CFG.enemy[type];
  const r = rand || Math.random;
  const e = {
    type: type, ai: def.ai || type, elite: false, variant: variant || 0, x: x, y: y, r: def.r, hp: def.hp, maxHp: def.hp,
    state: 'spawn', stateT: def.spawnTime, spawnPuffT: 0,
    aim: Math.atan2(G.player.y - y, G.player.x - x), moveAng: 0, walk: 0, moving: false,
    vx: 0, vy: 0, kx: 0, ky: 0, flash: 0, speed: def.speed * (1 + (r() * 2 - 1) * (def.speedVar || 0)),
    t: r() * 10, dead: false, removed: false, recoil: 0,
    shootCD: def.firstShotMin !== undefined ? def.firstShotMin + r() * (def.firstShotMax - def.firstShotMin)
      : def.firstThrowMin !== undefined ? def.firstThrowMin + r() * (def.firstThrowMax - def.firstThrowMin) : 0.6,
    aimT: 0, fireAng: 0, strafeDir: r() < 0.5 ? -1 : 1, strafeT: 0.8 + r() * 0.8,
    atkCD: 0.5 + r() * 0.8, hitDone: false, lockAng: 0,
    nav: null, dest: null, destT: 0, coverRef: null, mode: null, burstLeft: 0,
    peekDest: null, peekSide: r() < 0.5 ? -1 : 1, advance: false, lastPost: null, badSpot: null, lastCover: null, lastPostSpot: null, travelT: 0, advanceT: 0,
    seenNow: false, losT: 0, revealCD: 0, wakeT: 4.2 + r() * 3.6,
    stuckT: 0, sideT: 0, sideDir: 1, wantVx: 0, wantVy: 0,
    enterTo: null, flankT: 0, flankSign: 0, circleT: 0,
    phase: 1, bp: 'idle', bpT: 0.5, cycIdx: 0, transT: 0, stunT: 0, chargeT: 0,
    spiralAng: r() * TAU, fireT: 0, fired: false, nextPhase: 1, volley: 0, ringAng: 0, laserEnd: 0,
  };
  const hpMul = type === 'boss' ? 1 : CFG.enemyHp[Math.min(CFG.enemyHp.length, G.floor || 1) - 1];
  e.hp = e.maxHp = Math.round(def.hp * hpMul);
  if (def.shieldHp !== undefined) { e.shieldHp = def.shieldHp; e.shieldRegenT = def.shieldRegen; e.shieldBreakT = 0; e.blockT = 0; }
  if (elite && type !== 'boss') {
    e.elite = true;
    e.maxHp = e.hp = Math.round(Math.ceil(def.hp * 1.75) * hpMul);
    e.r = def.r + 1.2;
    e.speed *= 1.08;
  }
  return e;
}

// lo sfondo di una stanza pesa da 8 a 29 MB: si tiene solo quello in cui si e', gli altri si
// ridisegnano identici al rientro (il disegno dipende solo dal seme della stanza)
function keepOneBackground(room) {
  [G.rooms, G.secretRooms].forEach(function (all) {
    for (const id in all || {}) if (all[id] !== room) all[id].bg = null;
  });
  if (!room.bg) room.bg = ART.buildBackground(room);
}

function enterNode(floor, node, opts) {
  opts = opts || {};
  const plan = G.floorPlan, pnode = FloorGen.nodeOf(plan, node) || { type: 'combat', layer: 1, doors: {}, theme: null };
  const isEvent = FloorGen.EVENT_TYPES.indexOf(pnode.type) >= 0;
  const kind = pnode.type === 'boss' ? 'boss' : pnode.type === 'start' ? 'start' : isEvent ? 'event' : pnode.type === 'shop' ? 'shop' : 'combat';
  const isStart = !!(plan && node === plan.startId);
  if (!G.rooms) G.rooms = {};
  let room = G.rooms[node];
  const firstVisit = !pnode.visited;
  const preBoss = kind === 'combat' && isPreBossNode(node);
  const mod = pnode.type === 'treasure' ? 'tesoro' : (pnode.type === 'elite' ? 'elite' : null);
  if (!room) {
    const theme = pnode.theme || nextTheme();
    const shapeId = pnode.shapeId || (kind === 'boss' ? 'open' : kind === 'combat' ? pickShape(theme, null, pnode) : kind === 'shop' ? 'bottega' : 'atrio');
    // nelle stanze grandi come lo schermo sparano tutti insieme: un bandito in meno (non in quelle da piu caselle)
    let count = enemyCountFor(floor, kind, pnode, preBoss);
    if (kind === 'combat' && !FloorGen.isBig(pnode)) count = Math.max(2, count - 1);
    const hasChest = kind === 'combat' && !!pnode.chest;
    const hasItem = pnode.type === 'treasure' || (pnode.type === 'elite' && Math.random() < CFG.loot.elitePedestal);
    const bossId = kind === 'boss' ? (pnode.bossId || floorBossId(floor)) : null;
    const hazard = kind === 'boss' ? ((DATA.BOSSES[bossId] || {}).hazard || null) : (kind === 'combat' ? (pnode.hazard !== undefined ? pnode.hazard : pickHazard(floor, 'combat', pnode)) : null);
    const pd = pnode.doors || {};
    const north = kind === 'boss' ? true : [pd.N != null, pd.N1 != null];
    for (let attempt = 0; attempt < 5 && !room; attempt++) {
      const sid = kind === 'shop' ? 'bottega' : attempt >= 3 ? 'open' : (attempt >= 1 ? pickShape(theme, attempt === 1 ? shapeId : null, pnode) : shapeId);
      room = buildRoom({ floor: floor, node: node, w: pnode.w, h: pnode.h, cut: pnode.cut, doors: pd, theme: theme, shapeId: sid, kind: kind, count: count, chest: hasChest && attempt < 3, item: hasItem, secret: kind === 'combat' && !!pnode.secret, secretSide: pnode.secretSide, secretY: pnode.secretY, mod: mod, hazard: hazard, bossId: bossId, arena: bossId ? (DATA.BOSSES[bossId] || {}).arena : null, north: north });
    }
    if (!room) room = buildRoom({ floor: floor, node: node, w: pnode.w, h: pnode.h, cut: pnode.cut, doors: pd, theme: theme, shapeId: 'open', kind: kind, count: kind === 'boss' ? 0 : count, chest: hasChest, item: hasItem, secret: false, hazard: hazard, bossId: bossId, arena: bossId ? (DATA.BOSSES[bossId] || {}).arena : null, north: north });
    room.defs = { preBoss: preBoss, roster: [], eliteIdx: -1, bossId: bossId };
    if (kind === 'combat') {
      const roster = rosterFor(floor, count, preBoss, pnode);
      let eliteIdx = -1;
      if (pnode.type === 'elite') eliteIdx = 0;
      else if (roster.length >= 2) {
        let ec = mod === 'tesoro' ? 0.42 : (floor === 1 ? 0.12 : floor === 2 ? 0.25 : 0.34);
        if (G.runMod && G.runMod.id === 'taglia') ec = Math.min(0.8, ec + 0.18);
        if (Math.random() < ec) eliteIdx = Math.floor(Math.random() * roster.length);
      }
      room.defs.roster = roster; room.defs.eliteIdx = eliteIdx;
    }
    if (isEvent) room.ev = setupEvent(room, pnode.type);
    if (room.shop) room.shop.goods = makeGoods();
    G.rooms[node] = room;
  }
  applyRoomBounds(room.sx, room.sy, room.cut);
  keepOneBackground(room);
  room.doors = makeRoomDoors(pnode, room.kind);
  G.room = room; G.theme = room.theme; G.floor = floor; G.node = node;
  G.lastTheme = room.theme; G.lastShape = room.shapeId; if (room.hazard) G.lastHazard = room.hazard;
  G.boss = null; G.inSecret = false;
  pocketCoins();
  G.zaps = []; G.allies = []; G.train = null; if (G.player) { G.player.noon = null; G.player.clockT = 0; } G.enemies = []; G.pb = []; G.eb = []; G.bombs = []; G.booms = []; G.parts = []; G.ghosts = [];
  G.fires = []; G.strikes = []; G.hazardT = 1.2 + Math.random() * 0.8; G.roomHit = false; G.contractProg = null;
  G.texts = []; G.casings = []; G.hats = []; G.pickups = []; G.chests = [];
  G.air = []; G.gusts = []; G.airAcc = 0; G.gustT = room.hazard === 'sabbia' ? (0.25 + Math.random() * 0.45) : (1.5 + Math.random() * 2); G.tumble = null; G.tumbleT = 4 + Math.random() * 4;
  G.toast = null; G.interact = null; G.bossFirstReward = null; G.pendingToasts = [];
  const p = G.player;
  // posizione d'ingresso: davanti alla porta da cui si arriva (o al centro in basso)
  let sp = CFG.spawn;
  if (opts.spawnAt) sp = { x: clamp(opts.spawnAt.x, A.x0 + 26, A.x1 - 26), y: clamp(opts.spawnAt.y, A.y0 + 26, A.y1 - 26) };
  else if (opts.entry) sp = doorEntryPoint(room, opts.entry);
  p.x = sp.x; p.y = sp.y; p.vx = 0; p.vy = 0; p.kx = 0; p.ky = 0;
  p.rollT = 0; p.rollRecT = 0; p.rollCD = 0; p.rollIF = 0; p.iframe = 0.5; p.canDodge = false;
  p.recoil = 0; p.fireCD = 0; p.hitFlash = 0; p.dead = false; p.aim = -Math.PI / 2; p.moving = false; p.muzzleT = 0;
  p.switchCD = 0; p.secEmptyT = 0; p.frenzyT = 0; p.combo = 0; p.comboT = 0;
  const pri = p.wep.primary;
  pri.mag = DATA.WEAPONS.revolver.mag; pri.reloading = false; pri.reloadT = 0; pri.sinceShot = 0;
  if (p.wep.secondary) {
    const sec = p.wep.secondary;
    sec.reloading = false; sec.reloadT = 0; sec.sinceShot = 0;
    if (sec.mag <= 0 && sec.reserve <= 0) { p.wep.secondary = null; if (p.active === 'secondary') p.active = 'primary'; }
    else if (!opts.first) refillSecondary(p);
  }
  if (p.active === 'secondary' && !p.wep.secondary) p.active = 'primary';
  // stanza gia ripulita: si entra con le porte aperte e senza nemici
  if ((room.ev && room.ev.phase === 'idle') || room.shop) room.cleared = true;
  const wasCleared = !!room.cleared;
  G.door.state = wasCleared ? 'open' : 'closed'; G.door.openT = wasCleared ? 1 : 0; G.door.bumpMsg = 0;
  G.clearDelay = -1; G.bannerT = 0; G.hitstop = 0; G.slowT = 0; G.emptyFlash = 0; G.hurtFlash = 0; G.hudFlash = 0;
  G.trans = null; G.fade = 0;
  wantDash = false; wantInteract = false; wantReload = false; wantWeapon = 0; mouse.down = false;
  let hasElite = false;
  room.reinforce = room.reinforce || [];
  if (!wasCleared) {
    room.reinforce = [];
    if (room.kind === 'boss') {
      const bcfg = DATA.BOSSES[room.defs.bossId] || DATA.BOSSES.jefe;
      const b = makeEnemy('boss', 0, CFG.door.centerX, A.y0 + 84, Math.random);
      // il boss cresce con il piano, qualunque dei tre sia (l'ordine e casuale)
      const hpMul = floor === 1 ? 0.75 : floor === 2 ? 0.95 : floor === 3 ? 1.1 : 1.2;
      b.bossId = bcfg.id; b.hp = b.maxHp = Math.round(bcfg.hp * hpMul); b.r = bcfg.r; b.stateT = bcfg.spawnTime || 1.1;
      G.enemies.push(b); G.boss = b;
    } else if (room.kind === 'combat') {
      const roster = room.defs.roster, eliteIdx = room.defs.eliteIdx;
      // si entra da qualunque porta: i banditi stanno lontani da quella
      const pts = pickSpawns(room, room.grid, room.reach, roster.length, Math.random, sp) || room.spawnPoints;
      for (let i = 0; i < roster.length && i < pts.length; i++) {
        const pt = pts[i];
        const el = i === eliteIdx;
        G.enemies.push(makeEnemy(roster[i], Math.floor(Math.random() * 3) % 3, pt.x, pt.y, Math.random, el));
        if (el) hasElite = true;
      }
      // rinforzi da una porta della stanza dopo qualche secondo (con avviso)
      const rdoors = room.doors.filter(function (d) { return d.target !== 'next' && d.target !== 'back'; });
      if (!room.defs.preBoss && pnode.type !== 'elite' && rdoors.length && !room.reinforceDone) {
        let rn = 0;
        let rp = floor === 1 ? ((pnode.layer || 1) > 1 ? 0.32 : 0.15) : floor === 2 ? 0.7 : 0.88;
        if (G.runMod && G.runMod.id === 'taglia') rp = Math.min(0.98, rp + 0.12);
        if (Math.random() < rp) rn = 1;
        if (floor >= 2 && rn === 1 && rdoors.length > 1 && Math.random() < (floor === 2 ? 0.35 : 0.55)) rn = 2;
        rn = Math.min(rn, rdoors.length, 2);
        for (let i = 0; i < rn; i++) {
          const rel = floor >= 2 && Math.random() < (floor === 2 ? 0.14 : 0.26);
          room.reinforce.push({ t: 3.6 + i * 2.8 + Math.random() * 2.0, type: pickReinforceType(floor), door: rdoors[i % rdoors.length].key, state: 'wait', warnT: 0, done: false, elite: rel });
        }
        room.reinforceDone = true;
      }
      if (room.defs.preBoss) room.reinforceDone = true;
    }
  }
  // piedistallo e forziere: se erano gia apparsi ma non presi, ricompaiono
  respawnRewards(room);
  Sfx.setWind(room.hazard === 'sabbia' ? 0.17 : (room.theme === 'street' ? 0.10 : 0.035));
  Sfx.setMusicMood(room.kind === 'boss' ? 'boss' : (wasCleared || room.kind === 'start' || room.kind === 'event' || room.kind === 'shop' ? 'explore' : 'combat'));
  if (hasElite) Sfx.play('eliteSpawn');
  pnode.visited = true;
  G.mapOpen = false;
  if (opts.first) {
    G.state = 'playing'; G.fade = 0; G.runTime = 0; G.roomsVisited = 1;
    G.title = { main: T(G.daily ? 'SFIDA DEL GIORNO' : 'NOONFIRE'), sub: T('PIANO') + ' 1 - ' + T(floorAreaName(1)) + (G.runMod ? ' / ' + T(G.runMod.name) : '') + (G.daily ? ' / ' + G.daily.dateKey : ''), big: true, t: 0, life: 3.4 };
  } else {
    G.state = 'transitionIn'; G.stateT = CFG.transition.in; G.fade = 1;
    if (firstVisit) G.roomsVisited = (G.roomsVisited || 0) + 1;
    let ti = null;
    if (!wasCleared || (room.ev && !room.ev.done) || (room.shop && firstVisit)) {
      if (room.kind === 'boss') { const bc = DATA.BOSSES[room.defs.bossId] || DATA.BOSSES.jefe; ti = { main: bc.name, sub: bc.title, t: 0, life: 2.6 }; }
      else if (room.ev) ti = { main: EVENTS[room.ev.type].main, sub: EVENTS[room.ev.type].sub, t: 0, life: 2.6 };
      else if (room.shop) ti = { main: 'LA BOTTEGA', sub: 'TUTTO HA UN PREZZO', t: 0, life: 2.4 };
      else if (room.kind === 'secret') ti = { main: 'STANZA SEGRETA', sub: 'UN TESORO NASCOSTO', t: 0, life: 2.4 };
      else if (isStart && firstVisit) ti = { main: T('PIANO') + ' ' + floor + ' - ' + T(floorAreaName(floor)), sub: T('INGRESSO - TROVA IL BOSS'), t: 0, life: 2.4 };
      else ti = { main: T(themeLabel(room.theme)) + ' - ' + T(room.shapeName), sub: T(FloorGen.TYPE_DESC[pnode.type] || 'ELIMINA I BANDITI') + (room.hazard ? ' / ' + T(DATA.HAZARDS[room.hazard].short) : ''), t: 0, life: 1.5, small: true };
    }
    G.title = ti;
  }
}

function enterSecretRoom() {
  const floor = G.floor, origin = G.node;
  pocketCoins();
  G.secretFrom = origin;
  const prev = G.room;
  if (prev && prev.crack) G.secretReturn = { x: prev.crack.side === 'L' ? A.x0 + 38 : A.x1 - 38, y: prev.crack.y };
  if (!G.secretRooms) G.secretRooms = {};
  let room = G.secretRooms[origin];
  if (!room) {
    const theme = nextTheme();
    // nelle stanze segrete dei piani 2-3 si nasconde il boss segreto, finche non viene sconfitto
    const sb = (floor >= 2 && floor <= 3 && !SAVE.secretBoss) ? DATA.BOSSES.cuervo : null;
    room = buildRoom({ floor: floor, node: origin, theme: theme, shapeId: 'open', kind: 'secret', count: sb ? 0 : 2, chest: false, secret: false, bossId: sb ? 'cuervo' : null, north: false });
    if (!room) room = buildRoom({ floor: floor, node: origin, theme: theme, shapeId: 'open', kind: 'secret', count: 0, chest: false, secret: false, north: false });
    room.defs = { sb: sb };
    G.secretRooms[origin] = room;
  }
  applyRoomBounds(room.sx, room.sy, room.cut);
  keepOneBackground(room);
  room.doors = makeRoomDoors(null, 'secret');
  G.room = room; G.theme = room.theme; G.inSecret = true; G.lastTheme = room.theme; G.lastShape = room.shapeId; G.boss = null;
  G.enemies = []; G.pb = []; G.eb = []; G.bombs = []; G.booms = []; G.parts = []; G.ghosts = [];
  G.fires = []; G.strikes = []; G.hazardT = 2; G.roomHit = false;
  G.texts = []; G.casings = []; G.hats = []; G.pickups = []; G.chests = []; G.air = []; G.gusts = []; G.tumble = null; G.tumbleT = 4;
  G.toast = null; G.interact = null; G.pendingToasts = [];
  const p = G.player;
  p.x = CFG.spawn.x; p.y = CFG.spawn.y; p.vx = 0; p.vy = 0; p.kx = 0; p.ky = 0;
  p.rollT = 0; p.rollRecT = 0; p.rollCD = 0; p.rollIF = 0; p.iframe = 0.5; p.canDodge = false; p.fireCD = 0; p.hitFlash = 0; p.aim = -Math.PI / 2; p.moving = false; p.muzzleT = 0;
  p.frenzyT = 0; p.combo = 0; p.comboT = 0;
  p.wep.primary.mag = DATA.WEAPONS.revolver.mag; p.wep.primary.reloading = false; p.wep.primary.sinceShot = 0;
  if (p.wep.secondary) { p.wep.secondary.reloading = false; p.wep.secondary.sinceShot = 0; }
  const wasCleared = !!room.cleared;
  G.door.state = wasCleared ? 'open' : 'closed'; G.door.openT = wasCleared ? 1 : 0; G.door.bumpMsg = 0; G.clearDelay = -1; G.bannerT = 0; G.hitstop = 0; G.hurtFlash = 0; G.hudFlash = 0;
  G.trans = null; G.fade = 0;
  wantDash = false; wantInteract = false; wantReload = false; wantWeapon = 0; mouse.down = false;
  let roster = [];
  if (!wasCleared) {
    room.reinforce = [];
    const sb = room.defs.sb;
    if (sb) {
      const b = makeEnemy('boss', 0, CFG.door.centerX, A.y0 + 84, Math.random);
      b.bossId = sb.id; b.hp = b.maxHp = sb.hp; b.r = sb.r; b.stateT = sb.spawnTime || 1.1;
      G.enemies.push(b); G.boss = b;
    } else if (room.enemyCount > 0 && room.spawnPoints.length) {
      if (G.floor >= 3) roster = ['tiratore', 'lupo'];
      else if (G.floor === 2) roster = ['bandolero', 'lupo'];
      else roster = ['bandolero', 'cane'];
    }
    let secEliteSpawned = false;
    if (!sb) for (let i = 0; i < roster.length && i < room.spawnPoints.length; i++) {
      const pt = room.spawnPoints[i];
      const el = i === 0 && G.floor >= 2 && Math.random() < 0.3;
      if (el) secEliteSpawned = true;
      G.enemies.push(makeEnemy(roster[i], Math.floor(Math.random() * 3) % 3, pt.x, pt.y, Math.random, el));
    }
    if (secEliteSpawned) Sfx.play('eliteSpawn');
  }
  respawnRewards(room);
  Sfx.setWind(room.theme === 'street' ? 0.10 : 0.035);
  Sfx.setMusicMood(room.defs.sb && !wasCleared ? 'boss' : (G.enemies.length ? 'combat' : 'explore'));
  if (room.defs.sb && !wasCleared) Sfx.play('bossRoar');
  G.mapOpen = false;
  G.state = 'transitionIn'; G.stateT = CFG.transition.in; G.fade = 1;
  if (room.defs.sb && !wasCleared) { const sb = room.defs.sb; G.title = { main: sb.name, sub: sb.title, t: 0, life: 2.8 }; }
  else if (!wasCleared) G.title = { main: 'STANZA SEGRETA', sub: 'UN TESORO NASCOSTO', t: 0, life: 2.4 };
  else G.title = null;
  if (!wasCleared) G.roomsVisited++;
}
