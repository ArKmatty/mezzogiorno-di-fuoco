'use strict';
/* ============================================================
   NOONFIRE - gimmicks.js
   Una meccanica per luogo, scelta come pericolo della stanza (pickHazard):
   campana (paese), carrelli (gola), ceri (missione), cannone (forte).
   Fanno male anche al giocatore, ma si usano contro i banditi.
   ============================================================ */
const GIMMICK = {
  cartEvery: 5.5, cartWarn: 1.3, cartSpeed: 430, cartLen: 56, cartHalf: 13, cartDmg: 6,
  candles: 4, flameN: 5, flameGap: 21, flameR: 15, flameT: 4,
  bellStun: 1.5, bellCD: 12,
  fuse: 1, ballSpeed: 640, ballR: 12, ballDmg: 10, muzzle: 24, minRange: 280,
};
function roomFighting() { return G.enemies.some(function (e) { return !e.dead; }); }

// ---------------- preparazione della stanza ----------------
// righe libere da parete a parete, lontane dalle porte: ci passa il binario
function trackRows(cells, doors) {
  const last = cells.length - 1;
  return cells.map(function (_, r) { return r; }).filter(function (r) {
    if (r === 0 || r === last) return false;
    // la riga delle porte laterali va bene solo se li' non c'e' una porta
    if (r % 7 === 3 && ['E', 'W'].some(function (k) { return doors && doors[k + (r > 6 ? '1' : '')] != null; })) return false;
    if (/[MV#=~oB]/.test(cells[r].join(''))) return false;
    // il bancone scende di due celle sotto la sua lettera
    return ![r, r - 1, r - 2].some(function (k) { return cells[k] && cells[k].indexOf('K') >= 0; });
  });
}
function shapeHasTrack(id, node) {
  const def = DATA.SHAPES[id];
  return !def.drapes && trackRows(def.grid.map(function (s) { return s.split(''); }), node && node.doors).length > 0;
}
// binario: va scelto prima degli arredi, che su quella riga non ci devono stare
function layTrack(room, cells, doors, rnd) {
  const rows = room.drapes.length ? [] : trackRows(cells, doors);
  if (!rows.length) { room.hazard = null; return; }
  const r = rows[Math.floor(rnd() * rows.length)], dir = rnd() < 0.5 ? 1 : -1;
  for (let c = 0; c < cells[r].length; c++) if (cells[r][c] !== 'n') cells[r][c] = '.';
  room.track = { y: Math.round(A.y0 + (r + 0.5) * CELL_H), dir: dir, t: GIMMICK.cartEvery * 0.45, run: false, x: 0, hit: [] };
}
// ceri, campana e cannone: arredi veri, con ingombro
function placeGimmick(room, rnd) {
  if (room.hazard === 'ceri') {
    const n = GIMMICK.candles + (room.sx * room.sy > 1 ? 2 : 0), opt = { hp: 1 };
    // a coppie, a specchio quando c'e' posto
    for (let i = 0; i < n; i += 2) {
      const a = addDynCircle(room, 'candle', 7, rnd, opt);
      if (!a) break;
      const mx = A.x0 + A.x1 - a.x;
      if (dynPlaceOk(room, mx, a.y, 7)) putCircle(room, 'candle', mx, a.y, 7, rnd, opt); else addDynCircle(room, 'candle', 7, rnd, opt);
    }
    if (!room.dyn.some(function (p) { return p.kind === 'candle'; })) room.hazard = null;
  } else if (room.hazard === 'campana') {
    if (!addDynCircle(room, 'bell', 12, rnd, { hp: 1, cd: 0 })) room.hazard = null;
  } else if (room.hazard === 'cannone') {
    let best = null;
    for (let y = A.y0 + 60; y < A.y1 - 40; y += 14) for (let s = 1; s >= -1; s -= 2) {
      const x = s > 0 ? A.x0 + 40 : A.x1 - 40;
      if (!dynPlaceOk(room, x, y, 17)) continue;
      const len = shotRange(room, x, y, s) + rnd() * 90;
      if (!best || len > best.len) best = { x: x, y: y, dir: s, len: len };
    }
    if (!best || best.len < GIMMICK.minRange) { room.hazard = null; return; }
    putRect(room, 'cannon', best.x - 21, best.y - 11, 42, 22, rnd, { hp: 1, dir: best.dir, fuse: -1, spent: false });
  }
}
// quanta strada fa la palla prima di un muro (gli arredi li sfonda, il dirupo lo scavalca)
function shotRange(room, x, y, dir) {
  let end = dir > 0 ? A.x1 : A.x0;
  room.colliders.forEach(function (c) {
    if (c.low) return;
    const x0 = c.type === 'rect' ? c.x : c.x - c.r, x1 = c.type === 'rect' ? c.x + c.w : c.x + c.r;
    const y0 = c.type === 'rect' ? c.y : c.y - c.r, y1 = c.type === 'rect' ? c.y + c.h : c.y + c.r;
    if (y + GIMMICK.ballR <= y0 || y - GIMMICK.ballR >= y1) return;
    if (dir > 0 ? x0 > x : x1 < x) end = dir > 0 ? Math.min(end, x0) : Math.max(end, x1);
  });
  return Math.abs(end - x);
}

// ---------------- colpi sugli arredi speciali ----------------
// chiamata da damageProp: true se il colpo e' gia' risolto. foe = colpo di un bandito
function hitGimmick(pr, ang, foe) {
  if (pr.kind === 'candle') { toppleCandle(pr, ang || 0); return true; }
  if (pr.kind === 'bell') { if (!foe) ringBell(pr); return true; }
  if (pr.kind === 'cannon') { if (!foe) lightCannon(pr); return true; }
  return false;
}
function toppleCandle(pr, ang) {
  if (pr.state === 'broken') return;
  pr.state = 'broken'; pr.blocks = false; pr.fall = ang;
  markNavDirty(G.room);
  Sfx.play('clank', pr.x); Sfx.play('ignite', pr.x); addShake(1.6, 0.12);
  const ux = Math.cos(ang), uy = Math.sin(ang);
  for (let i = 0; i < GIMMICK.flameN; i++) {
    const x = pr.x + ux * GIMMICK.flameGap * (i + 0.4), y = pr.y + uy * GIMMICK.flameGap * (i + 0.4);
    if (x < A.x0 + 6 || x > A.x1 - 6 || y < A.y0 + 6 || y > A.y1 - 6 || G.room.colliders.some(function (c) { return !c.low && colliderDistPoint(c, x, y) < 4; })) break;
    addFlame(x, y, GIMMICK.flameR, GIMMICK.flameT);
    const q = G.room.puddles[G.room.puddles.length - 1];
    if (q && q.x === x && q.y === y) q.hot = true; // brucia anche il giocatore
  }
}
function ringBell(pr) {
  pr.wob = 1;
  if (pr.cd > 0) { Sfx.play('clank', pr.x); return; }
  pr.cd = GIMMICK.bellCD; pr.swing = 1.6;
  Sfx.play('bell', pr.x); addShake(2.4, 0.2);
  for (let i = 0; i < 3; i++) spawnRing(pr.x, pr.y - 18, 10 + i * 14, 420, 0.6, '255,227,106', 0.8 - i * 0.2);
  G.enemies.forEach(function (e) {
    if (!canHurt(e) || e.type === 'boss') return;
    if (e.state === 'idle') e.state = 'chase';
    e.stunT = Math.max(e.stunT || 0, GIMMICK.bellStun);
    addText(e.x, e.y - 22, 'STORDITO', '#ffe36a');
  });
}
function lightCannon(pr) {
  if (pr.spent || pr.fuse >= 0) return;
  pr.fuse = GIMMICK.fuse;
  Sfx.play('trap', pr.x);
}
function fireCannon(pr) {
  pr.fuse = -1; pr.spent = true; pr.kick = 1;
  const x = pr.x + pr.w / 2 + pr.dir * GIMMICK.muzzle, y = pr.y + pr.h / 2;
  G.ball = { x: x, y: y, dir: pr.dir, left: shotRange(G.room, x, y, pr.dir), hit: [], from: pr };
  Sfx.play('explosion', x); addShake(6, 0.3); G.hitstop = Math.max(G.hitstop, 0.03);
  spawnDust(x, y, 10, 'big');
  for (let i = 0; i < 14; i++) spawnSpark(x, y - 4, pr.dir * (80 + Math.random() * 200), (Math.random() - 0.5) * 120, i % 2 ? '#ffd24a' : '#e8761e', 0.4, i % 3 ? 2 : 3);
}

// ---------------- travolgere: treno, carrello e palla ----------------
// over(x, y, r) dice se un punto e' sotto la corsa; hit ricorda chi e' gia' stato preso
function sweepFoes(over, hit, dmg, y, dir, friendly) {
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (!canHurt(e) || hit.indexOf(e) >= 0 || !over(e.x, e.y, e.r * 0.5)) continue;
    hit.push(e);
    hitEnemy(e, { dmg: e.type === 'boss' ? Math.min(dmg, ACTIVE.trainBoss) : dmg, vx: dir * 3, vy: e.y < y ? -2 : 2, knock: 300, x: e.x, y: e.y, r: 4, noShield: true, kind: 'heavy', friendly: friendly });
  }
}
function sweepProps(over, ang, skip) {
  const dyn = G.room.dyn;
  for (let i = 0; i < dyn.length; i++) {
    const pr = dyn[i];
    if (pr.state === 'broken' || pr === skip) continue;
    const c = dynCenter(pr);
    if (!over(c.x, c.y, 4)) continue;
    if (pr.kind === 'powder') igniteKeg(pr, 0.05);
    else if (pr.big) damageProp(pr, 99, ang);
    else if (pr.kind === 'bottle') breakSmall(pr);
    else damageSmall(pr, ang, true);
  }
}
function sweepPlayer(over, fx, fy) {
  const p = G.player;
  if (!p || p.dead || !over(p.x, p.y, p.r * 0.5)) return;
  if (p.rollIF > 0) collectDodge(p);
  else if (p.iframe <= 0) damagePlayer(p, 1, fx, fy);
}

// ---------------- ogni fotogramma ----------------
function cartSpan(tr) { return tr.dir > 0 ? [tr.x - GIMMICK.cartLen, tr.x] : [tr.x, tr.x + GIMMICK.cartLen]; }
function updateCart(tr, dt) {
  if (!tr.run) {
    if (!roomFighting()) { tr.t = 0; return; }
    const before = tr.t;
    tr.t += dt;
    if (before < GIMMICK.cartEvery && tr.t >= GIMMICK.cartEvery) Sfx.play('whistle', tr.dir > 0 ? A.x0 : A.x1);
    if (tr.t < GIMMICK.cartEvery + GIMMICK.cartWarn) return;
    tr.run = true; tr.hit = []; tr.x = tr.dir > 0 ? A.x0 : A.x1;
    Sfx.play('train', tr.x); addShake(2, 0.5);
  }
  tr.x += tr.dir * GIMMICK.cartSpeed * dt;
  const sp = cartSpan(tr);
  // il prossimo torna dalla parte opposta
  if (sp[0] > A.x1 || sp[1] < A.x0) { tr.run = false; tr.t = 0; tr.dir = -tr.dir; return; }
  const over = function (x, y, r) { return x > sp[0] - r && x < sp[1] + r && Math.abs(y - tr.y) < GIMMICK.cartHalf + r; };
  sweepFoes(over, tr.hit, GIMMICK.cartDmg, tr.y, tr.dir, false);
  sweepProps(over, tr.dir > 0 ? 0 : Math.PI);
  sweepPlayer(over, tr.x - tr.dir * GIMMICK.cartLen, tr.y);
  if (Math.random() < dt * 30) spawnSpark(tr.x - tr.dir * (10 + Math.random() * 40), tr.y + 12, -tr.dir * 60, -20 - Math.random() * 40, '#ffd24a', 0.25, 2);
}
function updateBall(dt) {
  const b = G.ball; if (!b) return;
  const step = Math.min(b.left, GIMMICK.ballSpeed * dt), x0 = b.x;
  b.x += b.dir * step; b.left -= step;
  const lo = Math.min(x0, b.x) - GIMMICK.ballR, hi = Math.max(x0, b.x) + GIMMICK.ballR;
  // le coperture larghe si prendono dal bordo, non dal centro
  const over = function (x, y, r) { return x > lo - r && x < hi + r && Math.abs(y - b.y) < GIMMICK.ballR + r; };
  sweepFoes(over, b.hit, GIMMICK.ballDmg, b.y, b.dir, true);
  G.room.dyn.forEach(function (pr) {
    if (pr.state === 'broken' || pr === b.from) return;
    if (dynGap(pr, clamp(dynCenter(pr).x, lo, hi), b.y) >= GIMMICK.ballR) return;
    if (pr.big) damageProp(pr, 99, b.dir > 0 ? 0 : Math.PI);
    else if (pr.kind === 'bottle') breakSmall(pr);
    else damageSmall(pr, b.dir > 0 ? 0 : Math.PI, true);
  });
  sweepPlayer(over, x0 - b.dir * 20, b.y);
  if (b.left > 0) return;
  G.ball = null;
  spawnDust(b.x, b.y, 8, 'big'); addShake(3, 0.2); Sfx.play('slam', b.x);
}
function updateGimmicks(dt) {
  const room = G.room; if (!room) return;
  if (room.track) updateCart(room.track, dt);
  updateBall(dt);
  for (let i = 0; i < room.dyn.length; i++) {
    const pr = room.dyn[i];
    if (pr.kind === 'bell') { pr.cd = Math.max(0, pr.cd - dt); pr.swing = Math.max(0, (pr.swing || 0) - dt); }
    else if (pr.kind === 'cannon') {
      pr.kick = Math.max(0, (pr.kick || 0) - dt * 2.5);
      if (pr.fuse < 0) continue;
      pr.fuse -= dt;
      if (Math.random() < dt * 40) spawnSpark(pr.x + pr.w / 2 - pr.dir * 15, pr.y - 12, (Math.random() - 0.5) * 60, -40 - Math.random() * 40, '#ffd24a', 0.25, 2);
      if (pr.fuse <= 0) fireCannon(pr);
    }
  }
  const p = G.player, list = room.puddles;
  if (p && !p.dead && list) for (let i = 0; i < list.length; i++) {
    const q = list[i];
    // l'ultimo mezzo secondo la fiamma sta morendo: non ferisce piu'
    if (q.hot && q.burn > 0.5 && q.t > 0.25 && Math.hypot(p.x - q.x, p.y + 4 - q.y) < q.r * 0.8 + p.r * 0.3) sweepPlayer(function () { return true; }, q.x, q.y);
  }
}

// ---------------- disegno ----------------
// binario fisso: trema quando il carrello sta per passare
function drawTrack(g, t) {
  const tr = G.room.track; if (!tr) return;
  const warn = !tr.run && tr.t > GIMMICK.cartEvery, jit = warn || tr.run ? Math.round(Math.sin(t * 70)) / 3 : 0;
  g.save();
  const rw = G.room.w;
  g.beginPath(); g.rect(0, tr.y - 20, rw, 44); g.clip();
  if (!SCENERY.strip(g, 'arr_gola_binario', 0, tr.y - 20 + jit, rw, 40)) for (let x = A.x0 + 16; x < A.x1 + 16; x += 32) if (x > view.x - 20 && x < view.x + W + 20) itemFx(g, 'fx_binari', 0, x, tr.y + 3 + jit, {});
  if (warn) {
    // frecce che scorrono nel verso di arrivo
    g.globalAlpha = 0.8 + 0.2 * Math.sin(t * 18);
    const run = (t * 90) % 48;
    for (let x = A.x0 - 48; x < A.x1 + 48; x += 48) {
      const cx = tr.dir > 0 ? x + run : A.x1 - (x - A.x0) - run;
      for (let i = 0; i < 6; i++) ART.rect(g, Math.round(cx - tr.dir * i), Math.round(tr.y + 3 - i), 3, 1 + i * 2, '#ff7a3c');
    }
  }
  g.restore();
}
function drawCart(g, tr, t) {
  const img = SCENERY.get('arr_carrello'), cx = tr.x - tr.dir * GIMMICK.cartLen / 2, by = tr.y + 13 + Math.round(Math.sin(t * 44) * 0.6) / 1.5;
  g.save();
  g.beginPath(); g.rect(0, tr.y - 60, G.room.w, 90); g.clip();
  if (img) SCENERY.put(g, img, cx, by);
  else ART.rect(g, cx - GIMMICK.cartLen / 2, by - 30, GIMMICK.cartLen, 28, '#7d4a28');
  g.restore();
}
// linea di tiro mentre la miccia brucia
function drawCannonAim(g, t) {
  G.room.dyn.forEach(function (pr) {
    if (pr.kind !== 'cannon' || pr.fuse < 0) return;
    const x = pr.x + pr.w / 2 + pr.dir * GIMMICK.muzzle, y = pr.y + pr.h / 2, len = shotRange(G.room, x, y, pr.dir), r = GIMMICK.ballR;
    g.save();
    g.globalAlpha = 0.18 + 0.1 * Math.sin(t * 20);
    ART.rect(g, pr.dir > 0 ? x : x - len, y - r, len, r * 2, '#ff7a3c');
    g.globalAlpha = 0.85; g.strokeStyle = '#ff7a3c'; g.lineWidth = 1; g.setLineDash([8, 5]); g.lineDashOffset = -pr.dir * t * 60;
    g.beginPath(); g.moveTo(x, y - r); g.lineTo(x + pr.dir * len, y - r); g.moveTo(x, y + r); g.lineTo(x + pr.dir * len, y + r); hazardStroke(g);
    g.restore();
  });
}
// true se l'arredo e' uno di questi e il disegno c'e'
function drawGimmickProp(g, pr, t) {
  if (pr.kind === 'candle') {
    const img = SCENERY.get('arr_candelabro'); if (!img) return true;
    SCENERY.put(g, img, pr.x, pr.y + 9);
    [[-12, -23], [-0.5, -28], [7.5, -23]].forEach(function (f, i) { itemFx(g, 'fx_fiamma', fxFrame('fx_fiamma', t, i * 4 + pr.seed % 12), pr.x + (i === 0 ? -8 : f[0]), pr.y + f[1], { ay: 0.95, scale: 0.34 }); });
    return true;
  }
  if (pr.kind === 'bell') {
    const post = SCENERY.get('arr_campana_telaio'), bell = SCENERY.get('arr_campana'); if (!post || !bell) return true;
    const by = pr.y + 12, top = by - 38, w = bell.width * 2 / 3, h = bell.height * 2 / 3;
    SCENERY.put(g, post, pr.x, by);
    g.save();
    g.imageSmoothingEnabled = false;
    g.translate(pr.x, top);
    g.rotate(pr.swing > 0 ? Math.sin(pr.swing * 13) * 0.5 * Math.min(1, pr.swing) : pr.wob > 0 ? Math.sin(pr.t * 40) * pr.wob * 0.08 : 0);
    g.drawImage(bell, -w / 2, 0, w, h);
    g.restore();
    // quattro tacche: si riaccendono finche' la campana e' muta
    if (pr.cd > 0) for (let i = 0; i < 4; i++) ART.rect(g, Math.round(pr.x) - 9 + i * 5, Math.round(by) + 3, 3, 2, pr.cd < GIMMICK.bellCD * (1 - i / 4) - GIMMICK.bellCD / 4 + 0.01 ? '#ffe36a' : '#3a2018');
    return true;
  }
  if (pr.kind === 'cannon') {
    const img = SCENERY.get('arr_cannone'); if (!img) return true;
    const cx = pr.x + pr.w / 2 - pr.dir * (pr.kick || 0) * 5;
    g.save();
    g.translate(cx, 0); if (pr.dir < 0) g.scale(-1, 1);
    SCENERY.put(g, img, 0, pr.y + pr.h + 3);
    g.restore();
    return true;
  }
  return false;
}
function drawFallenCandle(g, pr) {
  const img = SCENERY.get('arr_candelabro_giu'); if (!img) return;
  g.save();
  g.translate(pr.x, 0); if (Math.cos(pr.fall || 0) < 0) g.scale(-1, 1);
  SCENERY.put(g, img, 6, pr.y + 9);
  g.restore();
}
