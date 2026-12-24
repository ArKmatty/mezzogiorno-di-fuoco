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

function shapeValid(solids, k) {
  k = k || 1;
  const cx = CFG.door.centerX, cy = Math.round((A.y0 + A.y1) / 2);
  for (let i = 0; i < solids.length; i++) {
    const s = solids[i];
    if (s.x < A.x0 || s.y < A.y0 || s.x + s.w > A.x1 || s.y + s.h > A.y1) return false;
    if (s.x < cx + 54 * k && s.x + s.w > cx - 54 * k && s.y < A.y0 + 86 * k) return false;
    if (pointRectDist(CFG.spawn.x, CFG.spawn.y, s.x, s.y, s.w, s.h) < 44) return false;
    if (pointRectDist(cx, A.y0 + 84 * k, s.x, s.y, s.w, s.h) < 30 * k) return false;
    // passaggi liberi davanti alle porte laterali e in basso
    if (pointRectDist(cx, A.y1 - 34, s.x, s.y, s.w, s.h) < 22) return false;
    if (pointRectDist(A.x0 + 34, cy, s.x, s.y, s.w, s.h) < 22) return false;
    if (pointRectDist(A.x1 - 34, cy, s.x, s.y, s.w, s.h) < 22) return false;
  }
  return true;
}

// tight: accanto a un altro arredo (scenette), con poco spazio in mezzo
function dynPlaceOk(room, x, y, rad, small, tight) {
  // il margine copre il disegno (sprite piu' alti del loro ingombro)
  const near = (room.drapes || []).some(function (d) { return x + rad + 10 > d.x && x - rad - 10 < d.x + d.w && y + rad + 18 > d.y - 14 && y - rad - 18 < d.y + d.h; });
  if (near) return false;
  const k = room.k || 1, cx = CFG.door.centerX;
  if (x - rad < A.x0 + 14 || x + rad > A.x1 - 14 || y - rad < A.y0 + (small ? 10 : 26) || y + rad > A.y1 - 14) return false;
  if (Math.hypot(x - CFG.spawn.x, y - CFG.spawn.y) < 54 + rad) return false;
  if (pointRectDist(x, y, cx - 36 * k, 44, 72 * k, (small ? 40 : 72) * k) < rad + (small ? 8 : 18) * k) return false;
  if (Math.hypot(x - cx, y - (A.y0 + 84 * k)) < rad + 34) return false;
  // niente arredi davanti alle porte laterali e a quella in basso
  const cy = (A.y0 + A.y1) / 2;
  if (Math.abs(y - cy) < 30 + rad && (x < A.x0 + 34 + rad || x > A.x1 - 34 - rad)) return false;
  if (Math.abs(x - cx) < 34 + rad && y > A.y1 - 34 - rad) return false;
  if (room.crack && Math.hypot(x - room.crack.px, y - room.crack.py) < rad + 32) return false;
  for (let i = 0; i < room.colliders.length; i++) if (colliderDistPoint(room.colliders[i], x, y) < rad + (tight ? 4 : 13)) return false;
  for (let i = 0; i < room.staticProps.length; i++) if (staticGap(room.staticProps[i], x, y) < rad + (tight ? 4 : 20)) return false;
  for (let i = 0; i < room.dyn.length; i++) {
    const o = room.dyn[i];
    const oc = dynCenter(o);
    if (Math.hypot(x - oc.x, y - oc.y) < rad + dynApproxR(o) + (tight ? 2 : 20)) return false;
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

// sposta un arredo appena piazzato accanto a un altro, se ci sta
function huddle(room, p, anchor, rnd) {
  if (!p || !anchor) return p;
  const rad = p.rectMode ? Math.max(p.w, p.h) / 2 : p.r;
  const ac = anchor.w ? { x: anchor.x + anchor.w / 2, y: anchor.y + anchor.h / 2 } : anchor;
  const reach = (anchor.w ? Math.max(anchor.w, anchor.h) / 2 : anchor.r) + rad;
  const i = room.dyn.indexOf(p), si = room.staticProps.indexOf(p);
  // tolto dagli elenchi mentre si cerca il posto, per non scontrarsi con se stesso
  let col = null;
  if (i >= 0) room.dyn.splice(i, 1);
  if (si >= 0) { room.staticProps.splice(si, 1); col = room.colliders.splice(room.colliders.findIndex(function (c) { return c.x === p.x && c.y === p.y; }), 1)[0]; }
  const a0 = rnd() < 0.5 ? 0 : Math.PI;
  for (let t = 0; t < 24; t++) {
    const a = a0 + (rnd() - 0.5) * (0.6 + t * 0.25), d = reach + 4 + (t % 4) * 3;
    const cx = Math.round(ac.x + Math.cos(a) * d), cy = Math.round(ac.y + Math.sin(a) * d * 0.8);
    if (!dynPlaceOk(room, cx, cy, rad, false, true)) continue;
    p.x = p.w ? Math.round(cx - p.w / 2) : cx;
    p.y = p.h ? Math.round(cy - p.h / 2) : cy;
    break;
  }
  if (i >= 0) room.dyn.splice(i, 0, p);
  if (col) { col.x = p.x; col.y = p.y; room.staticProps.push(p); room.colliders.push(col); }
  return p;
}

function addDynCircle(room, kind, r, rnd, extra, small) {
  for (let t = 0; t < (small ? 60 : 150); t++) {
    const x = Math.round(A.x0 + 18 + r + rnd() * (A.x1 - A.x0 - 36 - 2 * r));
    const y = small
      ? Math.round(A.y0 + 20 + r + rnd() * (A.y1 - A.y0 - 38 - 2 * r))
      : Math.round(A.y0 + 30 + r + rnd() * (A.y1 - A.y0 - 46 - 2 * r));
    if (!dynPlaceOk(room, x, y, r, !!small)) continue;
    const p = Object.assign({
      kind: kind, orig: kind, x: x, y: y, r: r, seed: (rnd() * 1e9) | 0, rectMode: false,
      big: !small, blocks: !small, flippable: false, pushable: false, kickable: false,
      state: 'idle', hp: 3, maxHp: 3, vx: 0, vy: 0, t: rnd() * 6, wob: 1, col: null, hi: null,
    }, extra || {});
    p.hp = p.hp || 3; p.maxHp = p.hp;
    room.dyn.push(p);
    return p;
  }
  return null;
}
function addDynRect(room, kind, w, h, rnd, extra) {
  const rad = Math.max(w, h) / 2;
  for (let t = 0; t < 150; t++) {
    const x = Math.round(A.x0 + 18 + rnd() * (A.x1 - A.x0 - 36 - w));
    const y = Math.round(A.y0 + 30 + rnd() * (A.y1 - A.y0 - 46 - h));
    if (!dynPlaceOk(room, x + w / 2, y + h / 2, rad)) continue;
    const p = Object.assign({
      kind: kind, orig: kind, x: x, y: y, w: w, h: h, seed: (rnd() * 1e9) | 0, rectMode: true,
      big: true, blocks: true, tall: kind === 'counter' || kind === 'wagon', flippable: false, pushable: false, kickable: false,
      state: 'idle', hp: 4, maxHp: 4, vx: 0, vy: 0, t: rnd() * 6, wob: 1,
    }, extra || {});
    p.hp = p.hp || 4; p.maxHp = p.hp;
    room.dyn.push(p);
    return p;
  }
  return null;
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

// dettagli che riempiono le stanze grandi: piccoli, non bloccano e si possono calciare
function dressRoom(room, rnd) {
  if (room.kind !== 'combat' && room.kind !== 'event') return;
  if (room.theme === 'saloon') {
    for (let i = 0; i < 3; i++) addDynCircle(room, 'stool', 6, rnd, { kickable: true, hp: 1 }, true);
    for (let i = 0; i < 3; i++) addDynCircle(room, 'bottle', 4, rnd, { kickable: true, hp: 1 }, true);
    addDynCircle(room, 'table', 16, rnd, { flippable: true, hp: 8, maxHp: 8 });
  } else {
    addDynCircle(room, 'barrel', 10, rnd, { pushable: true, kickable: true, hp: 3, maxHp: 3 });
    addDynRect(room, 'crate', 22, 22, rnd, { pushable: true, kickable: true, hp: 2, maxHp: 2 });
    for (let i = 0; i < 3; i++) addDynCircle(room, 'bottle', 4, rnd, { kickable: true, hp: 1 }, true);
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

function layoutRoom(room, rnd) {
  const theme = room.theme, kind = room.kind;
  if (kind === 'secret') {
    addDynCircle(room, 'table', 16, rnd, { flippable: true, hp: 8, maxHp: 8 });
    addDynCircle(room, 'barrel', 10, rnd, { pushable: true, kickable: true, hp: 3, maxHp: 3 });
    addDynCircle(room, 'barrel', 10, rnd, { pushable: true, kickable: true, hp: 3, maxHp: 3 });
    addDynRect(room, 'crate', 22, 22, rnd, { pushable: true, kickable: true, hp: 2, maxHp: 2 });
    return;
  }
  if (theme === 'saloon') {
    if (rnd() < 0.55) placeStatic(room, 'piano', { rect: true, w: 46, h: 26 }, rnd);
    let counter = null;
    if (rnd() < 0.62) {
      const ch = 102 + Math.floor(rnd() * 28);
      counter = addDynRect(room, 'counter', 34, ch, rnd, { flippable: true, hp: 10, maxHp: 10, side: 'right' });
      if (counter) {
        const leftSide = counter.x + counter.w / 2 < CFG.door.centerX;
        const sx = leftSide ? counter.x + counter.w + 9 : counter.x - 9;
        for (let sy = counter.y + 14; sy < counter.y + counter.h - 8; sy += 30) addSmallAt(room, 'stool', 5.5, sx, sy, rnd);
      }
    }
    const tables = counter ? 1 + (rnd() < 0.5 ? 1 : 0) : 2;
    for (let i = 0; i < tables; i++) {
      const tb = addDynCircle(room, 'table', 15 + Math.round(rnd() * 2), rnd, { flippable: true, hp: 8, maxHp: 8 });
      if (!tb) continue;
      const nc = 1 + Math.floor(rnd() * 2);
      for (let k = 0; k < nc; k++) {
        const a = rnd() * TAU;
        addSmallAt(room, rnd() < 0.5 ? 'chair' : 'stool', rnd() < 0.5 ? 6 : 5.5, tb.x + Math.cos(a) * (tb.r + 10), tb.y + Math.sin(a) * (tb.r + 10), rnd);
      }
    }
    // scorte: botti e cassa stanno insieme
    const nbar = 1 + (rnd() < 0.55 ? 1 : 0);
    let stock = null;
    for (let i = 0; i < nbar; i++) { const b = huddle(room, addDynCircle(room, 'barrel', 10, rnd, { pushable: true, kickable: true, hp: 3, maxHp: 3 }), stock, rnd); stock = stock || b; }
    if (rnd() < 0.45) huddle(room, addDynRect(room, 'crate', 22, 22, rnd, { pushable: true, kickable: true, hp: 2, maxHp: 2 }), stock, rnd);
    const nb = 2 + Math.floor(rnd() * 3);
    const cols = [['#3f7a4a', '#9fdc9a'], ['#9a5a24', '#f0c070'], ['#6a4a8a', '#c9a0e0'], ['#2f6a8c', '#8fd0e0']];
    for (let i = 0; i < nb; i++) {
      const cc = cols[Math.floor(rnd() * cols.length)];
      addSmallAt(room, 'bottle', 4, A.x0 + 40 + rnd() * (A.x1 - A.x0 - 80), A.y0 + 70 + rnd() * (A.y1 - A.y0 - 110), rnd, { col: cc[0], hi: cc[1], kickable: false });
    }
  } else {
    let load = rnd() < 0.62 ? addDynRect(room, 'wagon', 64, 30, rnd, { flippable: true, hp: 12, maxHp: 12 }) : null;
    const ncr = 2 + Math.floor(rnd() * 2);
    for (let i = 0; i < ncr; i++) { const c = huddle(room, addDynRect(room, 'crate', 22, 22, rnd, { pushable: true, kickable: true, hp: 2, maxHp: 2 }), load, rnd); load = load || c; }
    let pair = null;
    for (let i = 0; i < 2; i++) { const b = huddle(room, addDynCircle(room, 'barrel', 10, rnd, { pushable: true, kickable: true, hp: 3, maxHp: 3 }), pair, rnd); pair = pair || b; }
    const nc = 1 + (rnd() < 0.6 ? 1 : 0);
    let plant = null;
    for (let i = 0; i < nc; i++) plant = placeStatic(room, 'cactus', { circle: true, rMin: 9, rMax: 12 }, rnd) || plant;
    const nr = 1 + Math.floor(rnd() * 2);
    for (let i = 0; i < nr; i++) huddle(room, placeStatic(room, 'rock', { circle: true, rMin: 9, rMax: 13 }, rnd), plant, rnd);
    const deco = rnd();
    if (deco < 0.35) placeStatic(room, 'trough', { rect: true, w: 44, h: 18 }, rnd);
    else if (deco < 0.65) placeStatic(room, 'hay', { rect: true, w: 26, h: 17 }, rnd);
    else placeStatic(room, 'fence', { rect: true, w: 54, h: 12 }, rnd);
    if (rnd() < 0.5) {
      const cols = [['#3f7a4a', '#9fdc9a'], ['#9a5a24', '#f0c070']];
      const cc = cols[Math.floor(rnd() * cols.length)];
      addSmallAt(room, 'bottle', 4, A.x0 + 50 + rnd() * (A.x1 - A.x0 - 100), A.y0 + 80 + rnd() * (A.y1 - A.y0 - 120), rnd, { col: cc[0], hi: cc[1], kickable: false });
    }
  }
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
function placeCrackCandidate(room, side, y, k) {
  k = k || 1;
  const sides = [side === 'R' ? 'R' : 'L', side === 'R' ? 'L' : 'R'];
  const ys = [(y || 208) * k, 208 * k, 152 * k, 266 * k, 180 * k, 240 * k, 120 * k, 296 * k];
  for (let si = 0; si < sides.length; si++) {
    for (let yi = 0; yi < ys.length; yi++) {
      const sy = Math.round(44 + (ys[yi] - 44) * k);
      if (sy < A.y0 + 56 || sy > A.y1 - 38) continue;
      const px = sides[si] === 'L' ? A.x0 + 30 : A.x1 - 30;
      let ok = true;
      for (let k = 0; k < room.colliders.length && ok; k++) if (colliderDistPoint(room.colliders[k], px, sy) < 15) ok = false;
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
function pickSpawns(room, grid, reach, count, rnd) {
  const hidden = [], open = [];
  let tries = 0;
  const pool = count * 5 + 10;
  while ((hidden.length + open.length) < pool && tries < 3400) {
    tries++;
    const x = A.x0 + 26 + rnd() * (A.x1 - A.x0 - 52);
    const y = A.y0 + 70 + rnd() * (A.y1 - A.y0 - 92);
    const k = room.k || 1, cy = (A.y0 + A.y1) / 2;
    if (Math.hypot(x - CFG.spawn.x, y - CFG.spawn.y) < 105) continue;
    if (Math.abs(x - CFG.door.centerX) < 54 * k && (y < A.y0 + 100 * k || y > A.y1 - 72)) continue;
    if (Math.abs(y - cy) < 58 && (x < A.x0 + 64 || x > A.x1 - 64)) continue;
    if (!spotWalkable(room, x, y, 11)) continue;
    const cell = cellAt(grid, x, y);
    if (!reach[cell]) continue;
    const seen = losClear(room, CFG.spawn.x, CFG.spawn.y - 4, x, y - 2);
    const list = seen ? open : hidden;
    let ok = true;
    for (let k = 0; k < list.length; k++) if (Math.hypot(list[k].x - x, list[k].y - y) < 46) { ok = false; break; }
    if (!ok) continue;
    list.push({ x: Math.round(x), y: Math.round(y) });
  }
  for (let i = hidden.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = hidden[i]; hidden[i] = hidden[j]; hidden[j] = t; }
  for (let i = open.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = open[i]; open[i] = open[j]; open[j] = t; }
  const picks = [];
  let oi = 0, hi = 0;
  if (open.length && count > 1) picks.push(open[oi++]);
  while (picks.length < count && hi < hidden.length) picks.push(hidden[hi++]);
  while (picks.length < count && oi < open.length) picks.push(open[oi++]);
  if (picks.length < count) return null;
  for (let i = picks.length - 1; i > 0; i--) { const j = Math.floor(rnd() * (i + 1)); const t = picks[i]; picks[i] = picks[j]; picks[j] = t; }
  return picks;
}
// porte della stanza: una per ogni vicino del piano, piu l'uscita del boss
function makeRoomDoors(pnode, kind) {
  const doors = [];
  const cx = CFG.door.centerX, cy = Math.round((A.y0 + A.y1) / 2);
  const add = function (dir, target) {
    const x = dir === 'W' ? A.x0 : dir === 'E' ? A.x1 : cx;
    const y = dir === 'N' ? A.y0 : dir === 'S' ? A.y1 : cy;
    doors.push({ dir: dir, target: target, x: x, y: y, warnT: 0, knockT: 0 });
  };
  const pd = (pnode && pnode.doors) || {};
  for (let i = 0; i < FloorGen.DIR_LIST.length; i++) {
    const dir = FloorGen.DIR_LIST[i];
    if (pd[dir] != null) add(dir, pd[dir]);
  }
  if (kind === 'boss' && pd.N == null) add('N', 'next');
  if (kind === 'secret') add('S', 'back');
  return doors;
}
function doorByDir(room, dir) {
  if (!room || !room.doors) return null;
  for (let i = 0; i < room.doors.length; i++) if (room.doors[i].dir === dir) return room.doors[i];
  return null;
}
// punto d'ingresso nella stanza quando si arriva da una porta
function doorEntryPoint(room, dir) {
  const cx = CFG.door.centerX, cy = Math.round((A.y0 + A.y1) / 2), off = 34;
  if (dir === 'N') return { x: cx, y: A.y0 + off };
  if (dir === 'S') return { x: cx, y: A.y1 - off };
  if (dir === 'W') return { x: A.x0 + off, y: cy };
  if (dir === 'E') return { x: A.x1 - off, y: cy };
  return { x: CFG.spawn.x, y: CFG.spawn.y };
}

function buildRoom(cfg) {
  const shapeDef = DATA.SHAPES[cfg.shapeId] || DATA.SHAPES.open;
  const k = (cfg.kind === 'boss' || cfg.kind === 'secret') ? 1 : (cfg.scale || 1);
  const isBossArena = cfg.kind === 'boss' || (cfg.kind === 'secret' && cfg.bossId === 'cuervo');
  applyRoomBounds(k);
  const roomW = A.x1 + 16, roomH = A.y1 + 22;
  for (let attempt = 0; attempt < 90; attempt++) {
    const seed = (((Math.random() * 0xffffffff) ^ ((cfg.node + 1) * 2654435761) ^ (attempt * 40503)) >>> 0) || 1;
    const rnd = ART.rng(seed);
    const solids = scaleShapeList(shapeDef.build(rnd), k);
    if (!shapeValid(solids, k)) continue;
    const noDrapes = cfg.kind === 'boss' || cfg.kind === 'secret';
    const drapes = (noDrapes ? [] : scaleShapeList(shapeDef.drapes ? shapeDef.drapes(rnd) : [], k)).filter(function (d) {
      // i capi possono appoggiarsi a un muro, il mezzo no
      const ex = d.w > d.h ? d.w * 0.2 : 0, ey = d.h > d.w ? d.h * 0.2 : 0;
      return !solids.some(function (s) { return d.x + ex < s.x + s.w && d.x + d.w - ex > s.x && d.y + ey < s.y + s.h && d.y + d.h - ey > s.y; });
    });
    const room = {
      floor: cfg.floor, node: cfg.node, theme: cfg.theme, shapeId: cfg.shapeId, shapeName: shapeDef.name,
      kind: cfg.kind, mod: cfg.mod || null, seed: seed, solids: solids, drapes: drapes, staticProps: [], colliders: [], dyn: [],
      hazard: cfg.hazard || null, bossId: cfg.bossId || null, arena: isBossArena ? (cfg.kind === 'boss' ? (cfg.arena || 'duelo') : 'tesoro') : null,
      spawnPoints: [], enemyCount: cfg.count || 0, bg: null, chestSpec: null, crack: null,
      grid: null, reach: null, navDirty: false, navCD: 0, visStatic: null, doors: [], reinforce: [], reinforceDone: false,
      north: cfg.north !== false, cleared: false, rewarded: false, defs: null,
      k: k, w: roomW, h: roomH,
    };
    for (let i = 0; i < solids.length; i++) room.colliders.push({ type: 'rect', x: solids[i].x, y: solids[i].y, w: solids[i].w, h: solids[i].h, solid: true });
    if (cfg.secret && cfg.kind !== 'secret' && cfg.kind !== 'boss') {
      room.crack = placeCrackCandidate(room, cfg.secretSide, cfg.secretY, k);
    }
    if (isBossArena) layoutBossArena(room, rnd); else { layoutRoom(room, rnd); dressRoom(room, rnd); }
    if (room.hazard === 'polvere') {
      const nk = cfg.mod === 'tesoro' ? 4 : 3;
      for (let i = 0; i < nk; i++) addDynCircle(room, 'powder', 10, rnd, { pushable: true, kickable: true, hp: 1, maxHp: 1, fuse: -1 });
    }
    room.visStatic = buildVisStatic(room);
    const grid = buildWalkGrid(room);
    room.grid = grid;
    const startCell = cellAt(grid, CFG.spawn.x, CFG.spawn.y);
    const reach = bfsReach(grid, startCell);
    room.reach = reach;
    if (!reach[startCell]) continue;
    if (!reach[cellAt(grid, CFG.door.centerX, A.y0 + 34)]) continue;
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
    if (cfg.kind === 'secret') room.chestSpec = { kind: 'gold', spawned: false, taken: false };
    else if (cfg.kind === 'boss') room.chestSpec = { kind: 'boss', spawned: false, taken: false };
    else if (cfg.chest) room.chestSpec = { kind: cfg.mod === 'tesoro' ? 'gold' : 'wood', spawned: false, taken: false };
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
  if (kind === 'boss' || kind === 'secret' || kind === 'start' || kind === 'event') return 0;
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
  if (def.shieldHp !== undefined) { e.shieldHp = def.shieldHp; e.shieldRegenT = def.shieldRegen; e.shieldBreakT = 0; e.blockT = 0; }
  if (elite && type !== 'boss') {
    e.elite = true;
    e.maxHp = e.hp = Math.ceil(def.hp * 1.75);
    e.r = def.r + 1.2;
    e.speed *= 1.08;
  }
  return e;
}

function enterNode(floor, node, opts) {
  opts = opts || {};
  const plan = G.floorPlan, pnode = FloorGen.nodeOf(plan, node) || { type: 'combat', layer: 1, doors: {}, theme: null };
  const isEvent = FloorGen.EVENT_TYPES.indexOf(pnode.type) >= 0;
  const kind = pnode.type === 'boss' ? 'boss' : pnode.type === 'start' ? 'start' : isEvent ? 'event' : 'combat';
  const isStart = !!(plan && node === plan.startId);
  if (!G.rooms) G.rooms = {};
  let room = G.rooms[node];
  const firstVisit = !pnode.visited;
  const preBoss = kind === 'combat' && isPreBossNode(node);
  const mod = pnode.type === 'treasure' ? 'tesoro' : (pnode.type === 'elite' ? 'elite' : null);
  if (!room) {
    const theme = pnode.theme || nextTheme();
    const shapeId = pnode.shapeId || (kind === 'boss' ? 'open' : pickShape(theme, null));
    const scale = pnode.scale || (kind === 'boss' ? 1 : 1.4);
    const count = enemyCountFor(floor, kind, pnode, preBoss);
    const hasChest = mod === 'tesoro' || (kind === 'combat' && !!pnode.chest);
    const bossId = kind === 'boss' ? (pnode.bossId || floorBossId(floor)) : null;
    const hazard = kind === 'boss' ? ((DATA.BOSSES[bossId] || {}).hazard || null) : (kind === 'combat' ? (pnode.hazard !== undefined ? pnode.hazard : pickHazard(floor, 'combat', pnode)) : null);
    const north = kind === 'boss' ? true : !!(pnode.doors && pnode.doors.N);
    for (let attempt = 0; attempt < 5 && !room; attempt++) {
      const sid = attempt >= 3 ? 'open' : (attempt >= 1 ? pickShape(theme, attempt === 1 ? shapeId : null) : shapeId);
      room = buildRoom({ floor: floor, node: node, theme: theme, shapeId: sid, kind: kind, count: count, chest: hasChest && attempt < 3, secret: kind === 'combat' && !!pnode.secret, secretSide: pnode.secretSide, secretY: pnode.secretY, mod: mod, scale: scale, hazard: hazard, bossId: bossId, arena: bossId ? (DATA.BOSSES[bossId] || {}).arena : null, north: north });
    }
    if (!room) room = buildRoom({ floor: floor, node: node, theme: theme, shapeId: 'open', kind: kind, count: kind === 'boss' ? 0 : count, chest: hasChest, secret: false, scale: scale, hazard: hazard, bossId: bossId, arena: bossId ? (DATA.BOSSES[bossId] || {}).arena : null, north: north });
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
    G.rooms[node] = room;
  }
  applyRoomBounds(room.k);
  room.doors = makeRoomDoors(pnode, room.kind);
  G.room = room; G.theme = room.theme; G.floor = floor; G.node = node;
  G.lastTheme = room.theme; G.lastShape = room.shapeId; if (room.hazard) G.lastHazard = room.hazard;
  G.boss = null; G.inSecret = false;
  G.enemies = []; G.pb = []; G.eb = []; G.bombs = []; G.booms = []; G.parts = []; G.ghosts = [];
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
  if (room.ev && room.ev.phase === 'idle') room.cleared = true;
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
      for (let i = 0; i < roster.length && i < room.spawnPoints.length; i++) {
        const pt = room.spawnPoints[i];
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
          room.reinforce.push({ t: 3.6 + i * 2.8 + Math.random() * 2.0, type: pickReinforceType(floor), dir: rdoors[i % rdoors.length].dir, state: 'wait', warnT: 0, done: false, elite: rel });
        }
        room.reinforceDone = true;
      }
      if (room.defs.preBoss) room.reinforceDone = true;
    }
  }
  // forziere della stanza: se era gia apparso ma non e stato aperto, ricompare
  if (room.chestSpec && room.chestSpec.spawned && !room.chestSpec.taken) spawnChest(room.chestSpec.kind);
  Sfx.setWind(room.hazard === 'sabbia' ? 0.17 : (room.theme === 'street' ? 0.10 : 0.035));
  Sfx.setMusicMood(room.kind === 'boss' ? 'boss' : (wasCleared || room.kind === 'start' || room.kind === 'event' ? 'explore' : 'combat'));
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
    if (!wasCleared || (room.ev && !room.ev.done)) {
      if (room.kind === 'boss') { const bc = DATA.BOSSES[room.defs.bossId] || DATA.BOSSES.jefe; ti = { main: bc.name, sub: bc.title, t: 0, life: 2.6 }; }
      else if (room.ev) ti = { main: EVENTS[room.ev.type].main, sub: EVENTS[room.ev.type].sub, t: 0, life: 2.6 };
      else if (room.kind === 'secret') ti = { main: 'STANZA SEGRETA', sub: 'UN TESORO NASCOSTO', t: 0, life: 2.4 };
      else if (isStart && firstVisit) ti = { main: T('PIANO') + ' ' + floor + ' - ' + T(floorAreaName(floor)), sub: T('INGRESSO - TROVA IL BOSS'), t: 0, life: 2.4 };
      else ti = { main: T(themeLabel(room.theme)) + ' - ' + T(room.shapeName), sub: T(FloorGen.TYPE_DESC[pnode.type] || 'ELIMINA I BANDITI') + (room.hazard ? ' / ' + T(DATA.HAZARDS[room.hazard].short) : ''), t: 0, life: 2.0 };
    }
    G.title = ti;
  }
}

function enterSecretRoom() {
  const floor = G.floor, origin = G.node;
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
  applyRoomBounds(room.k);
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
  if (room.chestSpec && room.chestSpec.spawned && !room.chestSpec.taken) spawnChest(room.chestSpec.kind);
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
