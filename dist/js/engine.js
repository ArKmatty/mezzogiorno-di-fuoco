'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - engine.js
   Collisioni, arredi dinamici, forzieri, bottino, bombe, pericoli, effetti, giocatore.
   ============================================================ */
// ============================================================
//  COLLISIONI E VISIBILITA
// ============================================================
function pushOutCircleRectXY(ent, r, cx, cy, cw, ch) {
  const nx = clamp(ent.x, cx, cx + cw), ny = clamp(ent.y, cy, cy + ch);
  const dx = ent.x - nx, dy = ent.y - ny;
  const d2 = dx * dx + dy * dy;
  if (d2 >= r * r) return;
  if (d2 > 1e-6) {
    const d = Math.sqrt(d2);
    ent.x += dx / d * (r - d); ent.y += dy / d * (r - d);
  } else {
    const l = ent.x - cx, rr = cx + cw - ent.x, t = ent.y - cy, b = cy + ch - ent.y;
    const m = Math.min(l, rr, t, b);
    if (m === l) ent.x = cx - r; else if (m === rr) ent.x = cx + cw + r;
    else if (m === t) ent.y = cy - r; else ent.y = cy + ch + r;
  }
}
function pushOutCircleRect(ent, r, c) { pushOutCircleRectXY(ent, r, c.x, c.y, c.w, c.h); }
function pushOutCircleCircleXY(ent, r, cx, cy, cr) {
  let dx = ent.x - cx, dy = ent.y - cy;
  const rr = r + cr, d2 = dx * dx + dy * dy;
  if (d2 >= rr * rr) return;
  let d = Math.sqrt(d2);
  if (d < 0.001) { dx = 1; dy = 0; d = 1; }
  ent.x += dx / d * (rr - d); ent.y += dy / d * (rr - d);
}
function pushOutCircleCircle(ent, r, c) { pushOutCircleCircleXY(ent, r, c.x, c.y, c.r); }
function collide(ent, r) {
  const room = G.room; if (!room) return;
  for (let it = 0; it < 2; it++) {
    for (let k = 0; k < room.colliders.length; k++) {
      const c = room.colliders[k];
      if (c.type === 'rect') pushOutCircleRect(ent, r, c); else pushOutCircleCircle(ent, r, c);
    }
  }
  const isPlayer = ent === G.player;
  for (let k = 0; k < room.dyn.length; k++) {
    const pr = room.dyn[k];
    if (pr.state === 'broken' || !pr.blocks) continue;
    if (isPlayer && pr.pushable && ent.rollT <= 0) {
      const c = dynCenter(pr);
      const dx = c.x - ent.x, dy = c.y - ent.y, d = Math.hypot(dx, dy) || 1;
      let depth;
      if (pr.rectMode) depth = circleRectDepth(ent.x, ent.y, r, pr.x, pr.y, pr.w, pr.h);
      else depth = r + pr.r - d;
      if (depth > 0.05) {
        const step = Math.min(depth, 1.8);
        moveDynBy(pr, dx / d * step, dy / d * step);
      }
    }
    if (pr.rectMode) pushOutCircleRectXY(ent, r, pr.x, pr.y, pr.w, pr.h);
    else pushOutCircleCircleXY(ent, r, pr.x, pr.y, pr.r);
  }
  ent.x = clamp(ent.x, A.x0 + r, A.x1 - r);
  ent.y = clamp(ent.y, A.y0 + r, A.y1 - r);
}
function hitCollider(x, y, r, walk) {
  const room = G.room; if (!room) return false;
  for (let k = 0; k < room.colliders.length; k++) {
    const c = room.colliders[k];
    if (c.low && !walk) continue;
    if (c.type === 'rect') {
      const nx = clamp(x, c.x, c.x + c.w), ny = clamp(y, c.y, c.y + c.h);
      const dx = x - nx, dy = y - ny;
      if (dx * dx + dy * dy < r * r) return true;
    } else {
      const dx = x - c.x, dy = y - c.y, rr = r + c.r;
      if (dx * dx + dy * dy < rr * rr) return true;
    }
  }
  for (let k = 0; k < room.dyn.length; k++) {
    const pr = room.dyn[k];
    if (pr.state === 'broken' || !pr.blocks) continue;
    if (dynGap(pr, x, y) < r) return true;
  }
  return false;
}
function segRect(x0, y0, x1, y1, rx, ry, rw, rh) {
  if (typeof rx === 'object') { const r = rx; rw = r.w; rh = r.h; ry = r.y; rx = r.x; }
  const dx = x1 - x0, dy = y1 - y0;
  let tmin = 0, tmax = 1;
  const p0 = -dx, p1 = dx, p2 = -dy, p3 = dy;
  const q0 = x0 - rx, q1 = rx + rw - x0, q2 = y0 - ry, q3 = ry + rh - y0;
  for (let i = 0; i < 4; i++) {
    const pp = i === 0 ? p0 : i === 1 ? p1 : i === 2 ? p2 : p3;
    const qq = i === 0 ? q0 : i === 1 ? q1 : i === 2 ? q2 : q3;
    if (pp === 0) { if (qq < 0) return false; }
    else {
      const t = qq / pp;
      if (pp < 0) { if (t > tmax) return false; if (t > tmin) tmin = t; }
      else { if (t < tmin) return false; if (t < tmax) tmax = t; }
    }
  }
  return true;
}
function segCircle(x0, y0, x1, y1, cx, cy, r) {
  const dx = x1 - x0, dy = y1 - y0;
  const l2 = dx * dx + dy * dy;
  let t = l2 > 0 ? ((cx - x0) * dx + (cy - y0) * dy) / l2 : 0;
  t = clamp(t, 0, 1);
  const px = x0 + dx * t, py = y0 + dy * t;
  const ex = cx - px, ey = cy - py;
  return ex * ex + ey * ey <= r * r;
}

// ============================================================
//  ARREDI DINAMICI: spinta, calcio, rovesciamento, distruzione
// ============================================================
function propFreeAt(pr, nx, ny) {
  const room = G.room; if (!room) return false;
  const cxp = pr.rectMode ? nx + pr.w / 2 : nx, cyp = pr.rectMode ? ny + pr.h / 2 : ny;
  const rr = pr.rectMode ? Math.min(pr.w, pr.h) / 2 - 0.5 : pr.r;
  if (cxp - rr < A.x0 + 2 || cxp + rr > A.x1 - 2 || cyp - rr < A.y0 + 8 || cyp + rr > A.y1 - 2) return false;
  for (let i = 0; i < room.colliders.length; i++) if (colliderDistPoint(room.colliders[i], cxp, cyp) < rr + 1) return false;
  for (let i = 0; i < room.dyn.length; i++) {
    const o = room.dyn[i];
    if (o === pr || o.state === 'broken' || !o.big) continue;
    const oc = dynCenter(o);
    const orr = o.rectMode ? Math.min(o.w, o.h) / 2 : o.r;
    if (Math.hypot(cxp - oc.x, cyp - oc.y) < rr + orr + 0.5) return false;
  }
  return true;
}
function moveDynBy(pr, dx, dy) {
  let hitX = false, hitY = false;
  const ox = pr.x, oy = pr.y;
  if (dx) { if (propFreeAt(pr, pr.x + dx, pr.y)) pr.x += dx; else hitX = true; }
  if (dy) { if (propFreeAt(pr, pr.x, pr.y + dy)) pr.y += dy; else hitY = true; }
  if (pr.big && (pr.x !== ox || pr.y !== oy)) markNavDirty(G && G.room);
  return { hitX: hitX, hitY: hitY };
}
function updateDynProps(dt) {
  const room = G.room; if (!room) return;
  const pl = G.player;
  for (let i = 0; i < room.dyn.length; i++) {
    const pr = room.dyn[i];
    pr.t += dt;
    if (pr.wob > 0) pr.wob = Math.max(0, pr.wob - dt * 3.5);
    if (pr.state === 'broken') continue;
    if (pr.kind === 'powder' && pr.fuse >= 0) {
      pr.fuse -= dt;
      if (pr.fuse <= 0) { explodeKeg(pr); continue; }
    }
    if (pr.kind === 'bottle' && pr.state === 'idle' && pl && !pl.dead && Math.hypot(pl.x - pr.x, pl.y - pr.y) < 7.5) { breakSmall(pr); continue; }
    if (pr.pushable || pr.state === 'loose') {
      const sp = Math.hypot(pr.vx, pr.vy);
      if (sp > 1) {
        const res = moveDynBy(pr, pr.vx * dt, pr.vy * dt);
        if (sp > 90 && ramEnemy(pr)) continue;
        if (res.hitX) pr.vx = 0;
        if (res.hitY) pr.vy = 0;
        const nsp = Math.hypot(pr.vx, pr.vy);
        const dec = 360 * dt;
        if (res.hitX || res.hitY || nsp <= dec) {
          pr.vx = 0; pr.vy = 0;
          if (pr.state === 'loose') { breakSmall(pr); continue; }
        } else { const k = (nsp - dec) / nsp; pr.vx *= k; pr.vy *= k; }
      } else if (pr.state === 'loose') { pr.vx = 0; pr.vy = 0; breakSmall(pr); continue; }
    }
  }
  if (pl && !pl.dead) collide(pl, pl.r);
  if (room.navDirty) {
    room.navCD = (room.navCD || 0) - dt;
    if (room.navCD <= 0) rebuildRoomNav(room);
  }
}

// casse, botti e sedie lanciate con un calcio: travolgono e stordiscono
function ramEnemy(pr) {
  const c = dynCenter(pr), rr = dynApproxR(pr);
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (e.dead || e.state === 'spawn' || (e.type === 'boss' && e.bp === 'trans')) continue;
    if (Math.hypot(e.x - c.x, e.y - c.y) > rr + e.r + 2) continue;
    if (e.state === 'idle') e.state = 'chase';
    if (pr.kind === 'powder') { explodeKeg(pr); return true; }
    const vx = pr.vx, vy = pr.vy;
    if (e.type !== 'boss') { e.stunT = Math.max(e.stunT || 0, pr.big ? 1.4 : 0.8); addText(e.x, e.y - 22, 'STORDITO', '#ffe36a'); }
    hitEnemy(e, { dmg: pr.big ? 2 : 1, vx: vx, vy: vy, knock: pr.big ? 180 : 90, x: c.x, y: c.y, r: 3, noShield: true, kind: 'heavy' });
    if (pr.big) breakBigProp(pr, Math.atan2(vy, vx)); else breakSmall(pr);
    return true;
  }
  return false;
}

// ---------------- pozze di whisky: si incendiano e bruciano solo i banditi ----------------
// bossoli e bruciature restano a terra, dipinti sullo sfondo; nel dirupo si perdono
function leaveMark(m) {
  const room = G.room; if (!room || (hitCollider(m.x, m.y, 1, true) && !hitCollider(m.x, m.y, 1))) return;
  (room.stains || (room.stains = [])).push(m);
  if (room.bg) ART.mark(room.bg.getContext('2d'), m);
}
function addBoom(x, y, r, life) {
  G.booms.push({ x: x, y: y, r: r, life: life, max: life });
  leaveMark({ x: x, y: y, r: r * 0.6, seed: Math.floor(Math.random() * 1e6) });
}
function spillWhisky(x, y) {
  const room = G.room; if (!room) return;
  (room.puddles || (room.puddles = [])).push({ x: x, y: y, r: 30, t: 0, burn: 0, tick: 0, seed: Math.random() * 1000 });
  Sfx.play('glass');
}
function touches(list, q, pad) {
  for (let i = 0; i < list.length; i++) if (Math.hypot(list[i].x - q.x, list[i].y - q.y) < q.r + pad(list[i])) return true;
  return false;
}
function updatePuddles(dt) {
  const list = G.room && G.room.puddles; if (!list) return;
  for (let i = list.length - 1; i >= 0; i--) {
    const q = list[i];
    q.t += dt;
    if (q.burn <= 0) {
      const lit = (q.auto > 0 && q.t >= q.auto) || (G.player.ups.fuoco && touches(G.pb, q, () => 0)) || touches(G.booms, q, (b) => b.r * 0.6) || touches(G.fires, q, (f) => f.r * 0.6) ||
        list.some((o) => o !== q && o.burn > 0 && Math.hypot(o.x - q.x, o.y - q.y) < o.r + q.r);
      if (lit) { q.burn = 4; Sfx.play('ignite'); addShake(1.4, 0.1); }
      else if (q.t > 20) list.splice(i, 1);
      continue;
    }
    q.burn -= dt; q.tick -= dt;
    if (q.burn <= 0) { leaveMark({ x: q.x, y: q.y, r: q.r * 0.8, seed: Math.floor(q.seed) }); list.splice(i, 1); continue; }
    if (Math.random() < dt * 22) spawnSpark(q.x + (Math.random() - 0.5) * q.r * 1.6, q.y + (Math.random() - 0.5) * q.r, 0, -36 - Math.random() * 40, Math.random() < 0.5 ? '#ffd24a' : '#ff7a2a', 0.35, 3);
    if (q.tick > 0) continue;
    q.tick = 0.7;
    for (let k = 0; k < G.enemies.length; k++) {
      const e = G.enemies[k];
      if (e.dead || e.state === 'spawn' || (e.type === 'boss' && e.bp === 'trans')) continue;
      if (Math.hypot(e.x - q.x, e.y - q.y) < q.r + e.r * 0.5) hitEnemy(e, { dmg: 1, vx: 0, vy: -1, knock: 0.01, x: e.x, y: e.y, r: 2, noShield: true, kind: 'heavy', burn: true });
    }
  }
}

function propDebris(pr, ang, big) {
  const c = dynCenter(pr);
  const n = big ? 10 : 6;
  for (let i = 0; i < n; i++) {
    const a = (ang || 0) + Math.PI + (Math.random() - 0.5) * 2.6, sp = 50 + Math.random() * 120;
    spawnSpark(c.x + (Math.random() * 14 - 7), c.y + (Math.random() * 10 - 5), Math.cos(a) * sp, Math.sin(a) * sp - 40, i % 3 === 0 ? '#c98f4e' : (i % 3 === 1 ? '#8a5530' : '#e0b070'), 0.45, i % 2 ? 2 : 3);
  }
  spawnDust(c.x, c.y, big ? 6 : 3, 'big');
}
function breakBigProp(pr, ang) {
  if (pr.state === 'broken') return;
  pr.state = 'broken'; pr.blocks = false; pr.vx = 0; pr.vy = 0;
  markNavDirty(G && G.room);
  propDebris(pr, ang || 0, true);
  if (pr.kind === 'barrel') { const c = dynCenter(pr); spillWhisky(c.x, c.y + 3); }
  Sfx.play('breakWood');
  addShake(1.6, 0.12);
  G.hitstop = Math.max(G.hitstop, 0.015);
}
function breakSmall(pr) {
  if (pr.state === 'broken') return;
  pr.state = 'broken'; pr.blocks = false; pr.vx = 0; pr.vy = 0;
  if (pr.kind === 'bottle') {
    Sfx.play('glass');
    for (let i = 0; i < 7; i++) {
      const a = Math.random() * TAU, sp = 40 + Math.random() * 90;
      spawnSpark(pr.x, pr.y - 2, Math.cos(a) * sp, Math.sin(a) * sp - 45, i % 2 ? '#bfe0e8' : '#fff6d0', 0.4, 2);
    }
  } else {
    Sfx.play('breakWood');
    propDebris(pr, Math.random() * TAU, false);
  }
}
function damageSmall(pr, ang, force) {
  if (pr.state === 'broken') return;
  if (pr.kind === 'bottle') { breakSmall(pr); return; }
  if (pr.state === 'idle' && !force) {
    pr.state = 'loose';
    const sp = 190 + Math.random() * 60;
    pr.vx = Math.cos(ang) * sp; pr.vy = Math.sin(ang) * sp; pr.wob = 1;
    Sfx.play('woodHit');
  } else breakSmall(pr);
}
function damageProp(pr, dmg, ang, foe) {
  if (pr.state === 'broken' || !pr.big) return;
  if (hitGimmick(pr, ang, foe)) return;
  // il barile rosso non si rompe: qualunque colpo ne accende la miccia
  if (pr.kind === 'powder') { igniteKeg(pr); return; }
  if (pr.state === 'idle' && pr.pushable) {
    const k = dmg * 55;
    pr.vx += Math.cos(ang) * k; pr.vy += Math.sin(ang) * k;
  }
  pr.hp -= dmg; pr.wob = 1;
  Sfx.play('woodHit');
  const c = dynCenter(pr);
  for (let i = 0; i < 4; i++) {
    const a = (ang || 0) + Math.PI + (Math.random() - 0.5) * 1.8, sp = 50 + Math.random() * 80;
    spawnSpark(c.x, c.y - 4, Math.cos(a) * sp, Math.sin(a) * sp - 40, i % 2 ? '#c98f4e' : '#e0b070', 0.4, 2);
  }
  if (pr.hp <= 0) breakBigProp(pr, ang);
}
function kickProp(pr, fromX, fromY) {
  if (pr.state === 'broken') return;
  const c = dynCenter(pr);
  const dx = c.x - fromX, dy = c.y - fromY, d = Math.hypot(dx, dy) || 1;
  const sp = pr.kind === 'barrel' ? 255 : 235;
  pr.vx = dx / d * sp; pr.vy = dy / d * sp; pr.wob = 1;
  Sfx.play(pr.kind === 'barrel' ? 'flip' : 'woodHit');
  addShake(1.2, 0.09);
  spawnDust(c.x, c.y + 4, 3, 'dash');
}
function kickSmall(pr, fromX, fromY) {
  if (pr.state !== 'idle') return;
  const dx = pr.x - fromX, dy = pr.y - fromY, d = Math.hypot(dx, dy) || 1;
  pr.state = 'loose'; pr.vx = dx / d * 250; pr.vy = dy / d * 250; pr.wob = 1;
  Sfx.play('woodHit');
}
function rectGapRect(rx, ry, rw, rh, col) {
  if (col.type === 'rect') {
    const dx = Math.max(col.x - (rx + rw), rx - (col.x + col.w), 0);
    const dy = Math.max(col.y - (ry + rh), ry - (col.y + col.h), 0);
    return Math.hypot(dx, dy);
  }
  return Math.max(0, pointRectDist(col.x, col.y, rx, ry, rw, rh) - col.r);
}
function coverSpotFree(self, rx, ry, w, h, ignorePlayer) {
  const room = G.room;
  if (rx < A.x0 + 2 || rx + w > A.x1 - 2 || ry < A.y0 + 8 || ry + h > A.y1 - 2) return false;
  for (let i = 0; i < room.colliders.length; i++) if (rectGapRect(rx, ry, w, h, room.colliders[i]) < 1) return false;
  for (let i = 0; i < room.dyn.length; i++) {
    const o = room.dyn[i];
    if (o === self || o.state === 'broken' || !o.big) continue;
    if (o.rectMode) { if (rectGapRect(rx, ry, w, h, { type: 'rect', x: o.x, y: o.y, w: o.w, h: o.h }) < 1.5) return false; }
    else if (Math.max(0, pointRectDist(o.x, o.y, rx, ry, w, h) - o.r) < 1.5) return false;
  }
  if (!ignorePlayer) {
    const pl = G.player;
    if (pl && circleRectDepth(pl.x, pl.y, pl.r - 1.5, rx, ry, w, h) > 0) return false;
  }
  return true;
}
function flipProp(pr) {
  if (!pr.flippable || pr.state !== 'idle') return false;
  const pl = G.player, c = dynCenter(pr);
  let dx = c.x - pl.x, dy = c.y - pl.y; const d = Math.hypot(dx, dy) || 1; dx /= d; dy /= d;
  let nw, nh;
  if (pr.orig === 'table') { if (Math.abs(dx) >= Math.abs(dy)) { nw = 16; nh = 42; } else { nw = 42; nh = 16; } }
  else { nw = pr.w; nh = pr.h; }
  const cands = [[dx * 8, dy * 8], [dx * 13, dy * 13], [dx * 4, dy * 4], [0, 0], [-dy * 9 + dx * 6, dx * 9 + dy * 6], [dy * 9 + dx * 6, -dx * 9 + dy * 6]];
  let bx = null, by = null;
  for (let pass = 0; pass < 2 && bx === null; pass++) {
    for (let i = 0; i < cands.length; i++) {
      let rx = Math.round(c.x + cands[i][0] - nw / 2), ry = Math.round(c.y + cands[i][1] - nh / 2);
      rx = clamp(rx, A.x0 + 4, A.x1 - 4 - nw); ry = clamp(ry, A.y0 + 10, A.y1 - 4 - nh);
      if (coverSpotFree(pr, rx, ry, nw, nh, pass === 1)) { bx = rx; by = ry; break; }
    }
  }
  if (bx === null) { addText(c.x, c.y - 22, 'TROPPO STRETTO', '#e0a070'); Sfx.play('empty'); return false; }
  pr.state = 'cover'; pr.rectMode = true; pr.x = bx; pr.y = by; pr.w = nw; pr.h = nh;
  // da che parte e' caduto: le gambe restano verso chi lo ha rovesciato
  pr.fall = nw < nh ? (dx < 0 ? 'o' : 'e') : dy < 0 ? 'n' : 's';
  pr.blocks = true; pr.tall = true; pr.pushable = false; pr.flippable = false; pr.kickable = false;
  pr.hp = pr.orig === 'table' ? 7 : pr.orig === 'counter' ? 10 : 12; pr.maxHp = pr.hp; pr.wob = 1; pr.t = 0;
  Sfx.play('flip'); addShake(2.0, 0.14);
  for (let i = 0; i < 5; i++) spawnDust(bx + Math.random() * nw, by + Math.random() * nh, 1, 'big');
  if (pr.orig !== 'wagon') for (let i = 0; i < 12; i++) spawnSpark(c.x, c.y - 6, dx * 60 + (Math.random() - 0.5) * 150, dy * 60 - 40 - Math.random() * 90, ['#f4e6c0', '#bfe0e8', '#4a9a5a', '#e8bc64'][i % 4], 0.6, i % 3 ? 2 : 3);
  // chi sta dove la copertura si abbatte resta stordito
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (e.dead || e.state === 'spawn' || e.type === 'boss' || pointRectDist(e.x, e.y, bx, by, nw, nh) > e.r + 14) continue;
    if (e.state === 'idle') e.state = 'chase';
    e.stunT = Math.max(e.stunT || 0, 1.2); addText(e.x, e.y - 22, 'STORDITO', '#ffe36a');
    hitEnemy(e, { dmg: 1, vx: dx * 100, vy: dy * 100, knock: 170, x: c.x, y: c.y, r: 3, noShield: true, kind: 'heavy' });
    addShake(3, 0.16); G.hitstop = Math.max(G.hitstop, 0.05);
  }
  collide(G.player, G.player.r);
  markNavDirty(G.room);
  return true;
}

// ---------------- interazione (tasto E) ----------------
function updateInteract() {
  G.interact = null;
  if (G.state !== 'playing' && G.state !== 'transitionIn') return;
  const pl = G.player; if (!pl || pl.dead) return;
  const room = G.room;
  let best = null, bestScore = 1e9;
  for (let i = 0; i < G.chests.length; i++) {
    const c = G.chests[i];
    if (c.open || c.spawnT > 0) continue;
    const d = Math.hypot(pl.x - c.x, pl.y - c.y);
    if (d < 30) { const sc = d - 100; if (sc < bestScore) { bestScore = sc; best = { type: 'chest', ref: c, x: c.x, y: c.y - 2, label: c.kind === 'item' ? (c.spec.price ? 'COMPRA' : 'PRENDI') : 'APRI' }; } }
  }
  const ck = room && room.crack;
  if (ck && (!ck.broken || secretPending()) && canBreakCrack()) {
    const d = Math.hypot(pl.x - ck.px, pl.y - ck.py);
    if (d < 34) { const sc = d - 100; if (sc < bestScore) { bestScore = sc; best = { type: 'crack', x: ck.px, y: ck.py, label: ck.broken ? 'ENTRA' : 'SFONDA' }; } }
  }
  if (room) {
    for (let i = 0; i < room.dyn.length; i++) {
      const pr = room.dyn[i];
      if (pr.state === 'broken') continue;
      const d = dynGap(pr, pl.x, pl.y);
      let label = null;
      if (pr.kind === 'cannon' && !pr.spent && pr.fuse < 0) label = 'ACCENDI';
      else if (pr.flippable && pr.state === 'idle') label = 'ROVESCIA';
      else if (pr.pushable && Math.hypot(pr.vx, pr.vy) < 5) label = 'SPINGI';
      else if (pr.kickable && pr.state === 'idle') label = 'CALCIA';
      if (!label || d > 24) continue;
      let sc = d;
      if (pr.flippable && pr.state === 'idle') sc = d - 30;
      else if (pr.pushable) sc = d - 18;
      if (sc < bestScore) {
        bestScore = sc;
        const c = dynCenter(pr);
        best = { type: 'prop', ref: pr, x: c.x, y: (pr.rectMode ? pr.y : pr.y - pr.r) - 6, label: label };
      }
    }
  }
  G.interact = eventInteract(pl) || best;
}
function doInteract() {
  const it = G.interact; if (!it) return;
  const pl = G.player;
  if (it.type === 'chest') { openChest(it.ref); return; }
  if (it.type === 'event') { startEvent(); return; }
  if (it.type === 'crack') { breakCrack(); return; }
  if (it.type === 'prop') {
    const pr = it.ref;
    if (pr.kind === 'cannon') lightCannon(pr);
    else if (pr.flippable && pr.state === 'idle') flipProp(pr);
    else if (pr.pushable) kickProp(pr, pl.x, pl.y);
    else if (pr.kickable && pr.state === 'idle') kickSmall(pr, pl.x, pl.y);
  }
}
function canBreakCrack() {
  const room = G.room;
  return !!room && room.crack && (room.kind !== 'combat' || (G.door.state === 'open' && room.cleared));
}
// una stanza segreta gia aperta resta raggiungibile finche il suo premio non e stato preso
function secretPending() {
  const s = G.secretRooms && G.secretRooms[G.node];
  return !!(s && ((s.chestSpec && !s.chestSpec.taken) || (s.itemSpec && !s.itemSpec.taken)));
}
// ---------------- chiave del boss ----------------
// senza elite nel piano la porta del boss e aperta
function floorNeedsKey() {
  const plan = G.floorPlan;
  return !!plan && !plan.hasKey && plan.nodes.some(function (n) { return n.type === 'elite'; });
}
function bossLocked(door) { return !!door && !!G.floorPlan && door.target === G.floorPlan.bossId && floorNeedsKey(); }
function giveBossKey() {
  G.floorPlan.hasKey = true;
  showToast({ kind: 'upgrade', title: 'CHIAVE', name: 'Chiave del boss', desc: 'La porta del boss si può aprire', col: '#ffd24a', icon: 'chiave' });
  addText(G.player.x, G.player.y - 40, 'CHIAVE!', '#ffe36a', 1.3);
  spawnRing(G.player.x, G.player.y - 4, 6, 70, 0.34, '255,230,120', 0.6);
  Sfx.play('itemGet');
}
function breakCrack() {
  const room = G.room; if (!room || !room.crack) return;
  if (room.crack.broken) { if (secretPending()) startSecretTransition(); return; }
  if (!canBreakCrack()) {
    addText(G.player.x, G.player.y - 26, 'PRIMA ELIMINA I BANDITI', '#ffd24a');
    return;
  }
  room.crack.broken = true;
  Sfx.play('secretOpen');
  addShake(5, 0.35);
  for (let i = 0; i < 14; i++) {
    const a = Math.random() * TAU, sp = 40 + Math.random() * 150;
    spawnSpark(room.crack.px, room.crack.py, Math.cos(a) * sp, Math.sin(a) * sp - 40, i % 2 ? '#c9a070' : '#8a6a48', 0.6, i % 3 === 0 ? 3 : 2);
  }
  spawnDust(room.crack.px, room.crack.py, 6, 'big');
  G.hitstop = Math.max(G.hitstop, 0.04);
  startSecretTransition();
}

// ============================================================
//  FORZIERI, POTENZIAMENTI, ARMI SECONDARIE
// ============================================================
function alreadyOwned(id) { const s = G.player.wep.secondary; return !!s && s.id === id; }
function giveSecondary(id) {
  const def = DATA.WEAPONS[id], p = G.player;
  if (p.wep.secondary && p.wep.secondary.id === id) {
    p.wep.secondary.mag = def.mag; p.wep.secondary.reserve = def.reserveMax;
    p.wep.secondary.reloading = false; p.wep.secondary.reloadT = 0;
    return { kind: 'weapon', title: 'ARMA RICARICATA', name: def.name, desc: 'CARICATORE E RISERVA PIENI', col: '#ffd24a', icon: id };
  }
  const replacing = !!p.wep.secondary;
  // per il riepilogo di fine corsa
  G.runWeapons = G.runWeapons || [];
  if (G.runWeapons.indexOf(id) < 0) G.runWeapons.push(id);
  p.wep.secondary = { id: id, mag: def.mag, reserve: def.reserveStart, reloading: false, reloadT: 0, sinceShot: 0 };
  p.active = 'secondary'; p.switchCD = 0.25; p.secEmptyT = 0;
  return { kind: 'weapon', title: replacing ? 'NUOVA ARMA' : 'ARMA SECONDARIA', name: def.name, desc: def.desc, col: '#ffd24a', icon: id };
}
const SYNERGIES = DATA.SYNERGIES;
function showToast(t) {
  if (!t) return;
  t.t = 0; t.life = t.life || 3.2;
  if (G.toast) { G.pendingToasts = G.pendingToasts || []; G.pendingToasts.push(t); }
  else G.toast = t;
}
function applyUpgrade(id) {
  const def = DATA.UPGRADES[id], p = G.player;
  p.ups[id] = (p.ups[id] || 0) + 1;
  if (!p.syn) p.syn = {};
  if (id === 'cuore') { p.maxHp += 1; p.hp = Math.min(p.maxHp, p.hp + 1); }
  let toast = { kind: 'upgrade', title: 'POTENZIAMENTO', name: def.name, desc: def.desc, col: def.col, icon: id };
  const active = [];
  for (let i = 0; i < SYNERGIES.length; i++) {
    const sy = SYNERGIES[i];
    if (p.syn[sy.id]) continue;
    if ((p.ups[sy.need[0]] || 0) > 0 && (p.ups[sy.need[1]] || 0) > 0) {
      p.syn[sy.id] = true;
      active.push(sy);
      Sfx.play('synergy');
      addText(p.x, p.y - 30, 'SINERGIA!', '#ffe36a', 1.2);
      spawnRing(p.x, p.y - 4, 8, 95, 0.36, '255,230,120', 0.6);
      for (let k = 0; k < 12; k++) { const a = k / 12 * TAU; spawnSpark(p.x, p.y - 6, Math.cos(a) * 85, Math.sin(a) * 60 - 40, k % 2 ? '#ffe36a' : '#fff6d0', 0.42, 2); }
    }
  }
  // un oggetto puo' chiudere piu' sinergie insieme: un avviso ciascuna
  const notes = active.map(function (sy) { return { kind: 'upgrade', title: 'SINERGIA!', name: sy.name, desc: sy.desc, col: '#ffe36a', icon: id, life: 3.4 }; });
  if (notes.length) toast = notes.shift();
  if (notes.length) G.pendingToasts = (G.pendingToasts || []).concat(notes);
  return toast;
}
// ---------------- BOTTINO A SCELTA (tre carte) ----------------
function upgradeWeight(id, p, shop) {
  const n = p.ups[id] || 0;
  // gli oggetti di soli numeri escono piu' in bottega, quelli che cambiano i colpi sui piedistalli
  const place = DATA.UPGRADES[id].plain ? (shop ? 1.4 : 0.55) : 1;
  if (id === 'cuore') return (p.maxHp >= 8 ? 0.35 : 0.85) * place;
  if (n > 0) return 0.85 / (1 + 0.22 * n) * place;
  // una spinta a chi completa una sinergia
  const pair = SYNERGIES.some(function (sy) { const k = sy.need.indexOf(id); return k >= 0 && p.ups[sy.need[1 - k]] > 0; });
  return (pair ? 1.45 : 1.15) * place;
}
// n potenziamenti distinti, scelti con gli stessi pesi del sorteggio casuale
function pickUpgrades(n, shop) {
  const p = G.player, ids = DATA.UPGRADE_IDS.slice(), out = [];
  while (out.length < n && ids.length) {
    let tot = 0;
    for (let i = 0; i < ids.length; i++) tot += upgradeWeight(ids[i], p, shop);
    let r = Math.random() * tot, k = 0;
    for (k = 0; k < ids.length; k++) { r -= upgradeWeight(ids[k], p, shop); if (r <= 0) break; }
    if (k >= ids.length) k = ids.length - 1;
    out.push(ids[k]); ids.splice(k, 1);
  }
  return out;
}
function upgradeDisplayName(id) { return (DATA.UPGRADES[id] || {}).name || id; }
// sinergie che coinvolgono un potenziamento: pronte (hai gia l'altro pezzo) o da completare
function synHintsFor(id, p) {
  const out = [];
  for (let i = 0; i < SYNERGIES.length; i++) {
    const sy = SYNERGIES[i];
    if (sy.need.indexOf(id) < 0) continue;
    const other = sy.need[0] === id ? sy.need[1] : sy.need[0];
    out.push({ name: sy.name, other: other, otherName: upgradeDisplayName(other), ready: (p.ups[other] || 0) > 0 });
  }
  return out.sort(function (a, b) { return b.ready - a.ready; });
}
function makeLootCard(type, id, p, titleOverride) {
  if (type === 'weapon') {
    const def = DATA.WEAPONS[id];
    const same = p.wep.secondary && p.wep.secondary.id === id;
    return { type: 'weapon', id: id, title: titleOverride || (same ? 'ARMA RICARICATA' : 'ARMA SECONDARIA'), name: def.name, desc: same ? 'CARICATORE E RISERVA PIENI' : def.desc, col: '#ffd24a', syn: [], same: !!same };
  }
  const def = DATA.UPGRADES[id], n = p.ups[id] || 0;
  return { type: 'upgrade', id: id, title: titleOverride || 'POTENZIAMENTO', name: def.name, desc: def.desc, col: def.col, syn: synHintsFor(id, p), level: n + 1, owned: n };
}
// la carta arma di un forziere, se ne esce una; il boss mette in palio l'arma sbloccata
function weaponCard(kind, reward) {
  const p = G.player, hasSec = !!p.wep.secondary, pool = weaponPool();
  if (reward) {
    const card = makeLootCard('weapon', reward, p, 'ARMA SBLOCCATA');
    card.desc = 'ORA È NEL TUO POOL PER SEMPRE';
    return card;
  }
  let wantWeapon;
  if (kind === 'boss') wantWeapon = !hasSec;
  else {
    const odds = CFG.loot[kind === 'gold' ? 'gold' : 'wood'];
    wantWeapon = Math.random() < (hasSec ? odds.withWeapon : odds.noWeapon);
  }
  if (!wantWeapon) return null;
  const others = pool.filter(function (id) { return !alreadyOwned(id); });
  let id;
  if (!hasSec) id = pool[Math.floor(Math.random() * pool.length)];
  else if (others.length) id = others[Math.floor(Math.random() * others.length)];
  else id = p.wep.secondary.id;
  return makeLootCard('weapon', id, p);
}
// tre carte per il premio di un evento: l'arma (se prevista) piu i potenziamenti
function buildLootChoices(kind) {
  const p = G.player, cards = [];
  const weapon = weaponCard(kind);
  if (weapon) cards.push(weapon);
  const ups = pickUpgrades(3 - cards.length);
  for (let i = 0; i < ups.length; i++) cards.push(makeLootCard('upgrade', ups[i], p));
  return cards;
}
// il giocatore sceglie una carta: si applica il bottino e si torna al gioco
function pickLootCard(i) {
  const L = G.loot; if (!L || G.state !== 'loot') return null;
  const card = L.cards[i]; if (!card) return null;
  if (card.type === 'event') { finishChoice(card.apply()); return card; }
  const p = G.player;
  const toast = card.type === 'weapon' ? giveSecondary(card.id) : applyUpgrade(card.id);
  if (card.title === 'ARMA SBLOCCATA') { toast.title = 'ARMA SBLOCCATA'; toast.desc = 'ORA È NEL TUO POOL PER SEMPRE'; }
  toast.life = 3.2;
  G.toast = null; // il avviso della carta scelta compare subito
  showToast(toast);
  Sfx.play('itemGet');
  G.loot = null; G.state = 'playing'; G.fade = 0;
  clearGameplayInput();
  return card;
}
// cambia le carte potenziamento del bottino (una volta per forziere)
function rerollLoot() {
  const L = G.loot; if (!L || G.state !== 'loot' || !(L.rerollsLeft > 0)) return false;
  const p = G.player;
  const oldIds = [];
  for (let i = 0; i < L.cards.length; i++) if (L.cards[i].type === 'upgrade') oldIds.push(L.cards[i].id);
  if (!oldIds.length) return false;
  let picks = null;
  for (let t = 0; t < 10; t++) {
    const ids = pickUpgrades(oldIds.length);
    let same = false;
    for (let k = 0; k < ids.length; k++) if (oldIds.indexOf(ids[k]) >= 0) same = true;
    if (!same) { picks = ids; break; }
  }
  if (!picks) picks = pickUpgrades(oldIds.length);
  let k = 0;
  for (let i = 0; i < L.cards.length; i++) {
    if (L.cards[i].type !== 'upgrade') continue;
    const card = makeLootCard('upgrade', picks[k++], p, L.cards[i].titleOverride || undefined);
    L.cards[i] = card;
  }
  L.rerollsLeft -= 1; L.sel = 1; L.t = 0;
  Sfx.play('switchW');
  return true;
}
// salta il bottino: cura 1 vita se sei ferito, altrimenti dollari
function skipLoot() {
  const L = G.loot; if (!L || G.state !== 'loot') return false;
  if (L.event) { finishChoice(null); return true; }
  const p = G.player;
  let msg;
  if (p.hp < p.maxHp) { p.hp += 1; msg = '+1 ' + T('VITA'); Sfx.play('heal'); }
  else { const c = 20 + 10 * (G.floor || 1); addCoins(c); msg = '+' + c + ' ' + T('DOLLARI'); }
  G.loot = null; G.state = 'playing'; G.fade = 0;
  clearGameplayInput();
  showToast({ kind: 'upgrade', title: 'BOTTINO SALTATO', name: msg, desc: 'Nessuna carta scelta', col: '#c9b48a', life: 2.4 });
  Sfx.play('itemGet');
  return true;
}
// ============================================================
//  BOTTEGA: merce sui piedistalli, si paga in dollari
// ============================================================
function makeGoods() {
  const S = CFG.shop, own = G.player.act, ids = pickUpgrades(2, true);
  const goods = [{ id: 'cura', price: S.heal }, { id: 'munizioni', price: S.ammo }, { id: ids[0], price: S.item }, { id: ids[1], price: S.item }];
  if (Math.random() < S.activeChance) goods[3] = { id: pickActive(own ? [own.id] : []), price: S.active };
  // la merce comprata non conta come forziere aperto
  goods.forEach(function (s, i) { s.counted = true; s.taken = false; s.x = SHOP.x + (i - 1.5) * SHOP.gap; s.y = SHOP.rowY; });
  return goods;
}
// perche' non si puo' comprare adesso; null se si puo'
function whyNotBuy(s) {
  const p = G.player, sec = p.wep.secondary;
  if (s.id === 'cura' && p.hp >= p.maxHp) return 'VITA PIENA';
  if (s.id === 'munizioni' && !sec) return "SERVE UN'ARMA SECONDARIA";
  if (s.id === 'munizioni' && sec.reserve >= DATA.WEAPONS[sec.id].reserveMax) return 'RISERVA PIENA';
  if (G.coins < s.price) return 'NON BASTANO I DOLLARI';
  return null;
}
function buyItem(c) {
  const s = c.spec, p = G.player, shop = G.room.shop, no = whyNotBuy(s);
  if (no) {
    Sfx.play('empty');
    if (shop) shop.noT = 0.7;
    addText(p.x, p.y - 28, no, '#e0a070');
    return false;
  }
  payCoins(s.price);
  Sfx.play('coin');
  s.price = 0;
  if (shop) { shop.saleT = 1.1; shop.noT = 0; }
  if (!DATA.GOODS[s.id]) { takeItem(c); return true; }
  c.open = true; c.t = 0; s.taken = true;
  if (s.id === 'cura') { p.hp = Math.min(p.maxHp, p.hp + 1); addText(p.x, p.y - 24, '+1 VITA', '#ff8a8a'); Sfx.play('heal'); }
  else { const sec = p.wep.secondary; sec.reserve = DATA.WEAPONS[sec.id].reserveMax; Sfx.play('ammo'); }
  G.hudFlash = 0.4;
  spawnRing(c.x, c.y - 14, 4, 60, 0.3, '255,230,140', 0.7);
  for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, sp = 40 + Math.random() * 90; spawnSpark(c.x, c.y - 18, Math.cos(a) * sp, Math.sin(a) * sp - 40, i % 2 ? itemDef(s.id).col : '#fff6d0', 0.5, 2); }
  return true;
}
function updateShop(dt) {
  const s = G.room && G.room.shop; if (!s) return;
  s.t += dt;
  if (s.saleT > 0) s.saleT -= dt;
  if (s.noT > 0) s.noT -= dt;
}
function findChestSpot(px, py) {
  const room = G.room;
  const cx = CFG.door.centerX, sy = CFG.spawn.y;
  const cands = [[px || cx, py || (sy - 150)], [cx - 70, sy - 146], [cx + 70, sy - 146], [cx, sy - 112], [cx - 130, sy - 162], [cx + 130, sy - 162], [cx, sy - 170]];
  // se le coperture occupano tutti i posti soliti, si allarga a cerchi
  for (let d = 40; d <= 200; d += 40) for (let a = 0; a < 8; a++) cands.push([cx + Math.cos(a * TAU / 8) * d, sy - 150 + Math.sin(a * TAU / 8) * d * 0.6]);
  for (let i = 0; i < cands.length; i++) {
    const x = cands[i][0], y = cands[i][1];
    let ok = x > A.x0 + 24 && x < A.x1 - 24 && y > A.y0 + 24 && y < A.y1 - 16;
    for (let k = 0; k < room.colliders.length && ok; k++) if (colliderDistPoint(room.colliders[k], x, y) < 22) ok = false;
    for (let k = 0; k < room.dyn.length && ok; k++) { const pr = room.dyn[k]; if (pr.big && dynGap(pr, x, y) < 20) ok = false; }
    for (let k = 0; k < G.chests.length && ok; k++) if (Math.hypot(x - G.chests[k].x, y - G.chests[k].y) < 48) ok = false;
    if (ok && Math.hypot(x - G.player.x, y - G.player.y) > 28) return { x: x, y: y };
  }
  return { x: cx, y: sy - 150 };
}
function spawnChest(kind) {
  const sp = findChestSpot(CFG.door.centerX, kind === 'boss' ? 186 : CFG.spawn.y - 150);
  G.chests.push({ x: sp.x, y: sp.y, kind: kind, open: false, spawnT: 0.7, t: 0 });
  Sfx.play('ammo');
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; spawnSpark(sp.x, sp.y, Math.cos(a) * (40 + Math.random() * 50), Math.sin(a) * (30 + Math.random() * 40) - 30, '#ffe36a', 0.45, 2); }
}
function spawnPedestal(spec) {
  if (!spec.id) spec.id = pickPedestalItem();
  const sp = findChestSpot(CFG.door.centerX, G.room.kind === 'boss' ? 186 : CFG.spawn.y - 150);
  G.chests.push({ x: sp.x, y: sp.y, kind: 'item', spec: spec, open: false, spawnT: 0.7, t: 0 });
  Sfx.play('ammo');
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; spawnSpark(sp.x, sp.y, Math.cos(a) * (40 + Math.random() * 50), Math.sin(a) * (30 + Math.random() * 40) - 30, itemDef(spec.id).col, 0.45, 2); }
}
// entrando in una stanza tornano i premi apparsi e non ancora presi
function respawnRewards(room) {
  if (room.shop) room.shop.goods.forEach(function (s) { if (!s.taken) G.chests.push({ x: s.x, y: s.y, kind: 'item', spec: s, open: false, spawnT: 0, t: 0 }); });
  if (room.itemSpec && room.itemSpec.spawned && !room.itemSpec.taken) spawnPedestal(room.itemSpec);
  if (room.chestSpec && room.chestSpec.spawned && !room.chestSpec.taken) spawnChest(room.chestSpec.kind);
}
function countChest() {
  if (G.runStats) { G.runStats.chests++; SAVE.counters.chests = (SAVE.counters.chests || 0) + 1; saveGame(); }
}
// prende l'oggetto dal piedistallo; nella stanza del tesoro puo scattare un'imboscata
function takeItem(c) {
  const room = G.room, p = G.player, first = !c.spec.counted;
  const active = !!DATA.ACTIVES[c.spec.id];
  if (active) takeActive(c);
  else {
  c.open = true; c.t = 0; c.spec.taken = true;
  if (first) countChest();
  const toast = applyUpgrade(c.spec.id); toast.life = 3.4;
  G.toast = null; showToast(toast);
  Sfx.play('itemGet');
  G.hudFlash = 0.4;
  spawnRing(c.x, c.y - 14, 4, 60, 0.3, '255,230,140', 0.7);
  for (let i = 0; i < 14; i++) { const a = Math.random() * TAU, sp = 40 + Math.random() * 90; spawnSpark(c.x, c.y - 18, Math.cos(a) * sp, Math.sin(a) * sp - 40, i % 2 ? DATA.UPGRADES[c.spec.id].col : '#fff6d0', 0.5, 2); }
  }
  if (first && room && room.mod === 'tesoro' && room.kind === 'combat' && rollAmbush(room, c.x, c.y, 0.32 + (G.floor - 1) * 0.06)) {
    // l'imboscata si paga
    dropCoins(c.x, c.y, Math.round(25 * (1 + 0.5 * (p.ups.fortuna || 0))));
  }
}
// l'imboscata richiude le porte e fa entrare altri banditi
function rollAmbush(room, x, y, chance) {
  const rdoors = (room.doors || []).filter(function (d) { return d.target !== 'next' && d.target !== 'back'; });
  if (!rdoors.length) return false;
  Sfx.play('gamble');
  if (Math.random() >= chance) return false;
  Sfx.play('trap');
  room.reinforce = room.reinforce || [];
  const nAmb = G.floor >= 3 ? 3 : 2;
  for (let i = 0; i < nAmb; i++) {
    room.reinforce.push({ t: 1.4 + i * 0.5, type: pickReinforceType(G.floor), door: rdoors[i % rdoors.length].key, state: 'wait', warnT: 0, done: false, elite: false });
  }
  // le porte si sigillano finche l'imboscata non e finita
  room.cleared = false;
  G.door.state = 'closed'; G.door.openT = 0; G.door.bumpMsg = 0; G.bannerT = 0; G.clearDelay = -1;
  // la scheda dell'oggetto si chiude prima che arrivino i banditi
  if (G.toast) G.toast.life = Math.min(G.toast.life, G.toast.t + 1.4);
  addText(x, y - 36, 'IMBOSCATA!', '#ff7a4a', 1.3);
  addShake(2.5, 0.2);
  return true;
}
function updateChests(dt) {
  for (let i = 0; i < G.chests.length; i++) {
    const c = G.chests[i];
    c.t += dt;
    if (c.spawnT > 0) c.spawnT -= dt;
  }
}
function openChest(c) {
  if (!c || c.open) return;
  if (c.kind === 'item') { if (c.spec.price) buyItem(c); else takeItem(c); return; }
  c.open = true; c.t = 0;
  const room = G.room, spec = room && room.chestSpec;
  if (spec) spec.taken = true;
  countChest();
  Sfx.play('chestOpen');
  const p = G.player, luck = p.ups.fortuna || 0;
  const cmul = 1 + 0.5 * luck;
  const gold = c.kind === 'gold', boss = c.kind === 'boss';
  // i potenziamenti stanno sui piedistalli: il forziere da al piu un'arma, tre carte solo come premio di un evento
  let reward = null;
  if (boss && G.bossFirstReward) { reward = G.bossFirstReward; G.bossFirstReward = null; }
  const event = !!(spec && spec.cards);
  let cards;
  if (event) cards = buildLootChoices(c.kind);
  else { const w = weaponCard(c.kind, reward); cards = w ? [w] : []; }
  if (cards.length) {
    G.loot = { t: 0, sel: cards.length > 1 ? 1 : 0, cards: cards, rerollsLeft: event ? 1 : 0 };
    G.state = 'loot';
    clearGameplayInput();
  }
  dropCoins(c.x, c.y, boss ? Math.round(20 * (1 + 0.35 * luck)) : Math.max(1, Math.round((gold ? 15 : 8) * cmul)));
  // il forziere cura se sei ferito; fortuna e forzieri d'oro aumentano le probabilita
  const healChance = 0.4 + 0.18 * luck + (gold ? 0.12 : 0);
  if (p.hp < p.maxHp && Math.random() < healChance) {
    const healAmt = Math.min(p.maxHp - p.hp, 1 + (luck >= 2 ? 1 : 0));
    p.hp += healAmt;
    addText(c.x, c.y - 26, '+' + healAmt + ' ' + T(healAmt > 1 ? 'VITE' : 'VITA'), '#ff8a8a');
    Sfx.play('heal');
  }
  if (Math.random() < 0.25 + 0.12 * luck + (gold ? 0.1 : 0)) {
    addHeart(c.x + (Math.random() * 16 - 8), c.y - 6);
    addText(c.x, c.y - 40, 'CUORE!', '#ff8a8a');
  }
  // munizioni per la secondaria
  if (p.wep.secondary) {
    addPickup(c.x - 8, c.y - 6);
    if (Math.random() < 0.5) addPickup(c.x + 8, c.y - 6);
  }
  G.hudFlash = 0.4;
  for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, sp = 40 + Math.random() * 90; spawnSpark(c.x, c.y - 6, Math.cos(a) * sp, Math.sin(a) * sp - 50, i % 2 ? '#ffe36a' : '#fff6d0', 0.5, 2); }
  Sfx.play('itemGet');
}

// ============================================================
//  BOTTINO MUNIZIONI (raro, solo armi secondarie) E BOMBE
// ============================================================
function addPickup(x, y) {
  const a = Math.random() * TAU, sp = 26 + Math.random() * 34;
  G.pickups.push({ kind: 'ammo2', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, h: 5, vh: 70 + Math.random() * 30, state: 'pop', restT: 0, t: Math.random() * 6 });
}
// dollari a terra: al massimo sei monete, ognuna puo' valerne piu' di uno
function dropCoins(x, y, n) {
  for (let left = n, k = Math.min(6, n); k > 0; k--) {
    const v = Math.ceil(left / k), a = Math.random() * TAU, sp = 30 + Math.random() * 46;
    left -= v;
    G.pickups.push({ kind: 'coin', value: v, x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, h: 5, vh: 70 + Math.random() * 50, state: 'pop', restT: 0, t: Math.random() * 6 });
  }
}
// uscendo dalla stanza le monete rimaste a terra finiscono in tasca
function pocketCoins() {
  let n = 0;
  G.pickups.forEach(function (pk) { if (pk.kind === 'coin') n += pk.value; });
  G.pickups = G.pickups.filter(function (pk) { return pk.kind !== 'coin'; });
  addCoins(n);
}
// cuore che recupera 1 punto vita (raro)
function addHeart(x, y) {
  const a = Math.random() * TAU, sp = 22 + Math.random() * 30;
  G.pickups.push({ kind: 'heart', x: x, y: y, vx: Math.cos(a) * sp, vy: Math.sin(a) * sp, h: 5, vh: 70 + Math.random() * 30, state: 'pop', restT: 0, t: Math.random() * 6 });
}
// probabilita di cuore da un bandito: bassa se sei quasi pieno, piu alta se sei messo male
function heartDropChance(p) {
  const missing = p.maxHp - p.hp;
  if (missing <= 0) return 0;
  return Math.min(0.42, 0.11 + 0.07 * Math.min(2, missing - 1) + (p.hp <= 1 ? 0.10 : 0));
}
function updatePickups(dt) {
  const p = G.player; if (!p) return;
  for (let i = G.pickups.length - 1; i >= 0; i--) {
    const pk = G.pickups[i];
    pk.t += dt;
    if (pk.state === 'pop') {
      const ox = pk.x, oy = pk.y;
      pk.x += pk.vx * dt; pk.y += pk.vy * dt; pk.h += pk.vh * dt; pk.vh -= 520 * dt;
      pk.x = clamp(pk.x, A.x0 + 8, A.x1 - 8); pk.y = clamp(pk.y, A.y0 + 8, A.y1 - 8);
      // niente bottino nel dirupo
      const pits = (G.room && G.room.pits) || [];
      if (pits.some(function (q) { return pk.x > q.x - 6 && pk.x < q.x + q.w + 6 && pk.y > q.y - 6 && pk.y < q.y + q.h + 6; })) { pk.x = ox; pk.y = oy; pk.vx = -pk.vx; pk.vy = -pk.vy; }
      if (pk.h <= 0) {
        pk.h = 0;
        if (Math.abs(pk.vh) > 55) { pk.vh = -pk.vh * 0.38; pk.vx *= 0.5; pk.vy *= 0.5; }
        else { pk.state = 'rest'; pk.vx = 0; pk.vy = 0; pk.vh = 0; pk.restT = 0; }
      }
    } else if (pk.state === 'rest') {
      pk.restT += dt;
      if (!p.dead) {
        const sec = p.wep.secondary;
        const want = pk.kind === 'coin' ? true : pk.kind === 'heart' ? p.hp < p.maxHp : (sec && sec.reserve < DATA.WEAPONS[sec.id].reserveMax);
        if (want) {
          const d = Math.hypot(p.x - pk.x, p.y - pk.y);
          let cleared = true;
          for (let k = 0; k < G.enemies.length; k++) if (!G.enemies[k].dead) { cleared = false; break; }
          if (d < CFG.pickup.magnet * (pk.kind === 'coin' ? 1.4 : 1) || (cleared && pk.restT > 0.25)) pk.state = 'magnet';
        }
      }
    } else if (pk.state === 'magnet') {
      if (p.dead) continue;
      if (pk.kind === 'coin') {
        const dxc = p.x - pk.x, dyc = p.y - pk.y, dc = Math.hypot(dxc, dyc) || 1, spc = Math.min(360, 160 + pk.t * 60);
        if (dc <= spc * dt + CFG.pickup.collect) {
          addCoins(pk.value);
          for (let k = 0; k < 4; k++) { const aa = Math.random() * TAU; spawnSpark(pk.x, pk.y - 4, Math.cos(aa) * 40, Math.sin(aa) * 40 - 24, k % 2 ? '#dfe8ee' : '#ffffff', 0.25, 1); }
          G.pickups.splice(i, 1);
          continue;
        }
        pk.x += dxc / dc * spc * dt; pk.y += dyc / dc * spc * dt;
        continue;
      }
      if (pk.kind === 'heart') {
        if (p.hp >= p.maxHp) { pk.state = 'rest'; pk.restT = 0; continue; }
        const dxh = p.x - pk.x, dyh = p.y - pk.y, dh = Math.hypot(dxh, dyh) || 1;
        const sph = Math.min(320, 140 + pk.t * 60);
        if (dh <= sph * dt + CFG.pickup.collect) {
          p.hp = Math.min(p.maxHp, p.hp + 1);
          G.hudFlash = 0.35;
          addText(p.x, p.y - 24, '+1 VITA', '#ff8a8a');
          Sfx.play('recover');
          for (let k = 0; k < 7; k++) { const aa = Math.random() * TAU; spawnSpark(pk.x, pk.y, Math.cos(aa) * (30 + Math.random() * 55), Math.sin(aa) * (30 + Math.random() * 55) - 24, k % 2 ? '#ff6a6a' : '#ffd0d0', 0.35, 2); }
          G.pickups.splice(i, 1);
          continue;
        }
        pk.x += dxh / dh * sph * dt; pk.y += dyh / dh * sph * dt;
        continue;
      }
      const sec = p.wep.secondary;
      if (!sec) { G.pickups.splice(i, 1); continue; }
      const def = DATA.WEAPONS[sec.id];
      const dx = p.x - pk.x, dy = p.y - pk.y, d = Math.hypot(dx, dy) || 1;
      const sp = Math.min(320, 140 + pk.t * 60);
      if (d <= sp * dt + CFG.pickup.collect) {
        const add = Math.max(1, Math.ceil(def.reserveMax * 0.25));
        const before = sec.reserve;
        sec.reserve = Math.min(def.reserveMax, sec.reserve + add);
        const got = sec.reserve - before;
        G.hudFlash = 0.35;
        if (got > 0) { addText(p.x, p.y - 24, '+' + got, '#9fd0e8'); Sfx.play('ammo'); }
        for (let k = 0; k < 5; k++) { const aa = Math.random() * TAU; spawnSpark(pk.x, pk.y, Math.cos(aa) * (30 + Math.random() * 50), Math.sin(aa) * (30 + Math.random() * 50) - 20, '#9fd0e8', 0.28, 1); }
        G.pickups.splice(i, 1);
        continue;
      }
      pk.x += dx / d * sp * dt; pk.y += dy / d * sp * dt;
    }
  }
}
function spawnBomb(sx, sy, tx, ty, T, hMax, r, kind, fireLife) {
  tx = clamp(tx, A.x0 + 14, A.x1 - 14); ty = clamp(ty, A.y0 + 12, A.y1 - 14);
  G.bombs.push({ sx: sx, sy: sy, tx: tx, ty: ty, x: sx, y: sy, h: 0, t: 0, T: T, hMax: hMax, r: r, spin: Math.random() * TAU, kind: kind || 'bomba', fireLife: fireLife || 3.2, friendly: !!G.turn });
}
function updateBombs(dt) {
  for (let i = G.bombs.length - 1; i >= 0; i--) {
    const b = G.bombs[i];
    if (!b) continue; // l'esplosione che uccide il boss svuota la lista a meta' giro
    b.t += b.friendly ? dt : dt * foeTime();
    const u = clamp(b.t / b.T, 0, 1);
    b.x = b.sx + (b.tx - b.sx) * u; b.y = b.sy + (b.ty - b.sy) * u;
    b.h = Math.sin(u * Math.PI) * b.hMax;
    if (u >= 1 && pullBeforeBoom(b, dt)) continue;
    if (u >= 1) { G.bombs.splice(i, 1); if (b.kind === 'whisky') spillBottle(b); else if (b.friendly) boomStrike({ x: b.tx, y: b.ty, r: b.r, friendly: true }); else if (b.kind === 'molotov') igniteMolotov(b); else explodeBomb(b); }
  }
}
function explodeBomb(b) {
  addBoom(b.tx, b.ty, b.r, 0.34);
  Sfx.play('explosion', b.tx);
  addShake(4.5, 0.26);
  G.hitstop = Math.max(G.hitstop, 0.03);
  const p = G.player;
  spawnDust(b.tx, b.ty, 8, 'big');
  for (let i = 0; i < 14; i++) { const a = Math.random() * TAU, sp = 60 + Math.random() * 180; spawnSpark(b.tx, b.ty, Math.cos(a) * sp, Math.sin(a) * sp - 30, i % 2 ? '#ffd24a' : '#e8761e', 0.45, i % 3 === 0 ? 3 : 2); }
  const room = G.room;
  if (room) {
    for (let i = 0; i < room.dyn.length; i++) {
      const pr = room.dyn[i];
      if (pr.state === 'broken') continue;
      const c = dynCenter(pr);
      if (Math.hypot(c.x - b.tx, c.y - b.ty) < b.r + dynApproxR(pr) * 0.5) {
        const ang = Math.atan2(c.y - b.ty, c.x - b.tx);
        if (!pr.big) { if (pr.kind === 'bottle') breakSmall(pr); else damageSmall(pr, ang, true); }
        else damageProp(pr, 2, ang);
      }
    }
  }
  if (!p.dead) {
    const d = Math.hypot(p.x - b.tx, p.y - b.ty);
    if (d < b.r + 2) {
      if (p.rollIF > 0) { if (d < b.r + 10) collectDodge(p); }
      else if (p.iframe <= 0) damagePlayer(p, 1, b.tx, b.ty);
    }
  }
}

// ============================================================
//  PERICOLI AMBIENTALI: POLVERE DA SPARO, DINAMITE, MOLOTOV
// ============================================================
function igniteKeg(pr, delay) {
  if (!pr || pr.state === 'broken' || pr.kind !== 'powder') return;
  if (pr.fuse >= 0 && pr.fuse < (delay === undefined ? 0.22 : delay)) return; // gia innescata
  pr.fuse = delay === undefined ? 0.22 : delay;
  pr.wob = 1;
  Sfx.play('trap');
  addText(pr.x, pr.y - 22, '!', '#ff7a4a', 1.3);
}
function explodeKeg(pr) {
  if (!pr || pr.state === 'broken') return;
  const cx = pr.x, cy = pr.y;
  pr.state = 'broken'; pr.fuse = -1; pr.brokenT = 0;
  addBoom(cx, cy, 74, 0.34);
  Sfx.play('explosion', cx); addShake(5.5, 0.3); G.hitstop = Math.max(G.hitstop, 0.035);
  spawnDust(cx, cy, 8, 'big');
  for (let i = 0; i < 18; i++) { const a = Math.random() * TAU, sp = 60 + Math.random() * 190; spawnSpark(cx, cy, Math.cos(a) * sp, Math.sin(a) * sp - 30, i % 3 === 0 ? '#ffd24a' : i % 2 ? '#e8761e' : '#ff5a3c', 0.5, i % 3 === 0 ? 3 : 2); }
  if (pr.mine) kegBlast(pr);
  // danno ad area: giocatore, nemici, arredi, altre botti
  const p = G.player;
  if (p && !p.dead) {
    const d = Math.hypot(p.x - cx, p.y - cy);
    if (d < 70 + p.r * 0.5) {
      if (p.rollIF > 0) { if (d < 78) collectDodge(p); }
      else if (p.iframe <= 0) damagePlayer(p, 1, cx, cy);
    }
  }
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (e.dead || e.state === 'spawn' || e.state === 'idle') continue;
    const d = Math.hypot(e.x - cx, e.y - cy);
    if (d > 72 + e.r) continue;
    if (e.type === 'boss' && e.bp === 'trans') continue;
    const dx = e.x - cx, dy = e.y - cy;
    hitEnemy(e, { dmg: pr.mine ? 5 : 3, vx: dx * 3, vy: dy * 3, knock: 170, x: cx, y: cy, r: 3, noShield: true, kind: 'heavy' });
  }
  const room = G.room;
  if (room) {
    // esplosione a catena delle altre botti di polvere
    for (let k = 0; k < room.dyn.length; k++) {
      const o = room.dyn[k];
      if (o === pr || o.state === 'broken') continue;
      const c = dynCenter(o);
      const d = Math.hypot(c.x - cx, c.y - cy);
      if (o.kind === 'powder') {
        if (d < 88) igniteKeg(o, 0.12 + Math.random() * 0.1);
      } else if (d < 70 + dynApproxR(o) * 0.5) {
        const ang = Math.atan2(c.y - cy, c.x - cx);
        if (!o.big) { if (o.kind === 'bottle') breakSmall(o); else damageSmall(o, ang, true); }
        else damageProp(o, 2, ang);
      }
    }
    markNavDirty(room);
    room.navCD = 0;
  }
}
function igniteMolotov(b) {
  const r = b.r || 30, life = b.fireLife || 3.2;
  G.fires.push({ x: b.tx, y: b.ty, r: r, life: life, max: life, t: 0, seed: Math.random() * 1000 });
  addBoom(b.tx, b.ty, r * 0.85, 0.24);
  Sfx.play('ignite', b.tx); addShake(2.2, 0.14);
  for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, sp = 30 + Math.random() * 120; spawnSpark(b.tx, b.ty, Math.cos(a) * sp, Math.sin(a) * sp - 34, i % 2 ? '#ffd24a' : '#ff7a2a', 0.42, i % 3 === 0 ? 3 : 2); }
  spawnDust(b.tx, b.ty, 3, 'dash');
}
function boomStrike(s) {
  addBoom(s.x, s.y, s.r + 6, 0.3);
  Sfx.play('explosion', s.x); addShake(3.6, 0.2); G.hitstop = Math.max(G.hitstop, 0.02);
  if (s.friendly && synOn('rogo')) addFlame(s.x, s.y, 28, 2.6);
  spawnDust(s.x, s.y, 6, 'big');
  for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, sp = 50 + Math.random() * 150; spawnSpark(s.x, s.y, Math.cos(a) * sp, Math.sin(a) * sp - 30, i % 2 ? '#ffd24a' : '#e8761e', 0.42, i % 3 === 0 ? 3 : 2); }
  const p = G.player;
  if (p && !p.dead && !s.friendly) {
    const d = Math.hypot(p.x - s.x, p.y - s.y);
    if (d < s.r + p.r * 0.6) {
      if (p.rollIF > 0) collectDodge(p);
      else if (p.iframe <= 0) damagePlayer(p, 1, s.x, s.y);
    }
  }
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (e.dead || e.state === 'spawn') continue;
    const d = Math.hypot(e.x - s.x, e.y - s.y);
    if (d > s.r + e.r) continue;
    if (e.type === 'boss' && e.bp === 'trans') continue;
    const dx = e.x - s.x, dy = e.y - s.y;
    hitEnemy(e, { dmg: 2, vx: dx * 4, vy: dy * 4, knock: 120, x: s.x, y: s.y, r: 2, noShield: true, kind: 'heavy', friendly: !!s.friendly });
  }
  const room = G.room;
  if (room) {
    for (let k = 0; k < room.dyn.length; k++) {
      const pr = room.dyn[k];
      if (pr.state === 'broken') continue;
      const c = dynCenter(pr);
      if (Math.hypot(c.x - s.x, c.y - s.y) < s.r + dynApproxR(pr) * 0.5) {
        if (pr.kind === 'powder') igniteKeg(pr);
        else {
          const ang = Math.atan2(c.y - s.y, c.x - s.x);
          if (!pr.big) { if (pr.kind === 'bottle') breakSmall(pr); else damageSmall(pr, ang, true); }
          else damageProp(pr, 2, ang);
        }
      }
    }
  }
}
function updateHazards(dt) {
  // zone di fuoco (molotov)
  for (let i = G.fires.length - 1; i >= 0; i--) {
    const f = G.fires[i];
    f.t += dt; f.life -= dt;
    if (f.life <= 0) { G.fires.splice(i, 1); continue; }
    if (Math.random() < dt * 16) {
      spawnSpark(f.x + (Math.random() - 0.5) * f.r * 1.5, f.y + (Math.random() - 0.5) * f.r * 1.2, (Math.random() - 0.5) * 26, -38 - Math.random() * 50, Math.random() < 0.5 ? '#ffd24a' : '#ff7a2a', 0.3 + Math.random() * 0.2, 2);
    }
    const p = G.player;
    if (p && !p.dead) {
      const k = f.life < 0.5 ? f.life / 0.5 : 1, rr = f.r * (0.55 + 0.45 * k);
      if (Math.hypot(p.x - f.x, p.y - f.y) < rr + p.r * 0.5) {
        if (p.rollIF > 0) collectDodge(p);
        else if (p.iframe <= 0) damagePlayer(p, 1, f.x, f.y);
      }
    }
  }
  // cariche di dinamite in arrivo
  for (let i = G.strikes.length - 1; i >= 0; i--) {
    const s = G.strikes[i];
    if (!s) continue;
    s.t += dt;
    if (s.t >= s.T) { G.strikes.splice(i, 1); boomStrike(s); }
  }
  updateGimmicks(dt);
  const room = G.room, p2 = G.player;
  if (room && room.hazard === 'dinamite' && p2 && !p2.dead) {
    let fighting = false;
    for (let i = 0; i < G.enemies.length; i++) if (!G.enemies[i].dead) { fighting = true; break; }
    if (fighting && !(G.boss && G.boss.bp === 'trans')) {
      G.hazardT -= dt;
      if (G.hazardT <= 0) {
        G.hazardT = 2.4 + Math.random() * 1.3;
        const n = G.floor >= 3 ? 2 : 1;
        for (let k = 0; k < n; k++) {
          const a = Math.random() * TAU, dist = 26 + Math.random() * 105;
          const x = clamp(p2.x + Math.cos(a) * dist, A.x0 + 18, A.x1 - 18);
          const y = clamp(p2.y + Math.sin(a) * dist, A.y0 + 20, A.y1 - 18);
          G.strikes.push({ x: x, y: y, t: 0, T: 0.95, r: 34 });
        }
        Sfx.play('knock');
      }
    }
  }
}
function updateContract() {
  if (!SAVE.contract || G.contractDone) return;
  const def = Contracts.contractById(SAVE.contract.id);
  if (!def) { SAVE.contract = null; return; }
  const pr = Contracts.progress(def, G.runStats);
  G.contractProg = pr;
  if (!pr.done) return;
  G.contractDone = true;
  SAVE.contract = null;
  SAVE.contractsDone = (SAVE.contractsDone || 0) + 1;
  saveGame();
  addCredits(def.reward, null, null, true);
  Sfx.play('itemGet');
  showToast({ kind: 'upgrade', title: 'CONTRATTO COMPLETATO', name: def.name, desc: '+' + def.reward + ' ' + T('CREDITI'), col: '#9be08a', life: 3.6 });
  addText(G.player.x, G.player.y - 30, '+' + def.reward + ' ' + T('CREDITI'), '#ffd24a');
}

// ============================================================
//  EFFETTI E PARTICELLE (aiutanti)
// ============================================================
function shakeScale() { return (typeof SAVE !== 'undefined' && SAVE && typeof SAVE.shake === 'number') ? SAVE.shake : 1; }
function addShake(mag, dur) {
  const m = mag * shakeScale();
  if (m <= 0.01) return;
  const cur = G.shakeT > 0 ? G.shakeMag * (G.shakeT / G.shakeDur) : 0;
  if (m >= cur) { G.shakeMag = m; G.shakeT = dur; G.shakeDur = dur; }
}
function addText(x, y, text, col, scale) { G.texts.push({ x: x, y: y, text: text, col: col, scale: scale || 1, life: 0.85, max: 0.85, vy: -34 }); }
function spawnSpark(x, y, vx, vy, col, life, size) { G.parts.push({ kind: 'spark', x: x, y: y, vx: vx, vy: vy, life: life, max: life, col: col, size: size || 1 }); }
function spawnDust(x, y, n, style) {
  const big = style === 'big' || style === 'spawn';
  const street = G.theme === 'street';
  for (let i = 0; i < n; i++) {
    const life = big ? 0.45 + Math.random() * 0.3 : 0.26 + Math.random() * 0.18;
    G.parts.push({
      kind: 'dust', x: x + (Math.random() * 6 - 3), y: y + (Math.random() * 4 - 2),
      vx: (Math.random() - 0.5) * (big ? 36 : 16) + (street ? 12 : 0), vy: (Math.random() - 0.5) * (big ? 24 : 10) - (big ? 8 : 2),
      life: life, max: life, r: big ? 3.2 : 2.2, grow: big ? 8 : 5,
      col: street ? '228,198,146' : '214,186,148', alpha: street ? 0.42 : 0.30,
    });
  }
  if (G.parts.length > 460) G.parts.splice(0, G.parts.length - 460);
}
function spawnRing(x, y, r0, grow, life, col, alpha) {
  G.parts.push({ kind: 'ring', x: x, y: y, vx: 0, vy: 0, life: life, max: life, r: r0, grow: grow, col: col, alpha: alpha || 0.5 });
  if (G.parts.length > 460) G.parts.splice(0, G.parts.length - 460);
}
function spawnSmoke(x, y, scale) {
  const k = scale || 1;
  G.parts.push({ kind: 'smoke', x: x, y: y, vx: (Math.random() - 0.5) * 16, vy: -14 - Math.random() * 12, life: 0.38, max: 0.38, r: 1.4 * k, grow: 3.6 * k, col: '150,146,146', alpha: 0.5 });
}
function impactFx(x, y, vx, vy) {
  const life = 0.28;
  G.parts.push({ kind: 'dust', x: x, y: y, vx: (Math.random() - 0.5) * 30, vy: (Math.random() - 0.5) * 30 - 6, life: life, max: life, r: 2.2, grow: 4.5, col: '224,196,150', alpha: 0.5 });
  const back = Math.atan2(-vy, -vx);
  for (let i = 0; i < 3; i++) { const a = back + (Math.random() - 0.5) * 2.2, sp = 40 + Math.random() * 70; spawnSpark(x, y, Math.cos(a) * sp, Math.sin(a) * sp - 20, i === 0 ? '#ffe36a' : '#c9a06a', 0.25, i === 0 ? 2 : 1); }
  Sfx.play('impact', x);
}
function addHat(x, y, pal, ang, power) {
  G.hats.push({ x: x, y: y, h: 4, vh: 150 + Math.random() * 55, vx: Math.cos(ang) * power * 0.5 + (Math.random() - 0.5) * 30, vy: Math.sin(ang) * power * 0.3 - 10, spin: Math.random() * TAU, pal: pal, life: 4.2, max: 4.2, landed: false });
}

// ============================================================
//  GIOCATORE
// ============================================================
function makePlayer() {
  return {
    x: CFG.spawn.x, y: CFG.spawn.y, vx: 0, vy: 0, kx: 0, ky: 0, r: CFG.player.r,
    hp: CFG.player.hpMax, maxHp: CFG.player.hpMax,
    aim: -Math.PI / 2, iframe: 0, rollT: 0, rollRecT: 0, rollCD: 0, rollIF: 0, rollDX: 1, rollDY: 0, rollAng: 0, rollSign: 1, rollGhostT: 0,
    canDodge: false, walk: 0, moving: false, moveAng: 0, recoil: 0, fireCD: 0,
    hitFlash: 0, dead: false, switchCD: 0, secEmptyT: 0, muzzleT: 0, muzzleA: 0, muzzleS: 1,
    wep: {
      primary: { id: SAVE.primary, mag: DATA.WEAPONS[SAVE.primary].mag, reserve: Infinity, reloading: false, reloadT: 0, sinceShot: 0 },
      secondary: null,
    },
    active: 'primary', ups: {}, syn: {}, frenzyT: 0, comboT: 0, combo: 0,
  };
}
function curSlot(p) { return p.wep[p.active]; }
function curDef(p) { return DATA.WEAPONS[curSlot(p).id]; }
function modFire(p) {
  let m = 1 / (1 + 0.35 * (p.ups.grilletto || 0));
  if (p.ups.calibro) m *= 1 + 0.20 * Math.min(3, p.ups.calibro);
  if ((p.frenzyT || 0) > 0) m /= 1.35 + 0.1 * Math.min(2, Math.max(0, (p.ups.frenesia || 0) - 1));
  return m;
}
function modReload(p) {
  return 1 / (1 + 0.67 * (p.ups.ricarica || 0));
}
function speedMul(p) {
  let m = 1 + 0.12 * (p.ups.stivali || 0);
  if ((p.frenzyT || 0) > 0) m += 0.20;
  return m;
}
function rollCdMul(p) {
  return Math.max(0.2, 1 - 0.40 * (p.ups.schivata || 0));
}

function startReload(p, which) {
  const slot = p.wep[which]; if (!slot || slot.reloading) return;
  const def = DATA.WEAPONS[slot.id];
  if (slot.mag >= def.mag) return;
  if (def.reserveMax !== undefined && slot.reserve <= 0) return;
  slot.reloading = true; slot.ejected = false;
  slot.reloadT = def.reloadTime * modReload(p);
  if (!def.melee) Sfx.play('reloadStart');
}
function finishReload(p, which) {
  const slot = p.wep[which]; if (!slot) return;
  const def = DATA.WEAPONS[slot.id];
  slot.reloading = false; slot.reloadT = 0; slot.ejected = false;
  if (def.reserveMax === undefined) {
    slot.mag = def.mag; if (!def.melee) Sfx.play('reloadDone');
    if (slot.id === 'revolver') Sfx.play('cock');
    return;
  }
  const need = def.mag - slot.mag;
  const take = Math.min(need, slot.reserve);
  slot.mag += take; slot.reserve -= take;
  Sfx.play('reloadDone');
  if (slot.id === 'revolver') Sfx.play('cock');
}
function switchWeapon(p, which) {
  if (p.switchCD > 0) return;
  const sec = p.wep.secondary;
  if (which === 2 && !sec) { addText(p.x, p.y - 26, 'NESSUNA SECONDARIA', '#c9b48a'); Sfx.play('empty'); p.switchCD = 0.2; return; }
  if (which === 3) { if (!sec) return; which = p.active === 'primary' ? 2 : 1; }
  const target = which === 2 ? 'secondary' : 'primary';
  if (target === p.active) return;
  if (target === 'secondary' && sec.mag <= 0 && sec.reserve <= 0) { addText(p.x, p.y - 26, 'ARMA A SECCO', '#e07058'); Sfx.play('empty'); p.switchCD = 0.2; return; }
  p.active = target; p.switchCD = 0.18; p.recoil = 0; p.secEmptyT = 0;
  Sfx.play('switchW');
}
function bounceCount(p) { return p.ups.rimbalzo || 0; }
function tryFire(p) {
  if (p.dead || p.switchCD > 0) return;
  if (p.rollT > 0 && !(p.ups.tuffo > 0)) return;
  const slot = curSlot(p), def = curDef(p);
  if (slot.reloading) return;
  if (slot.mag <= 0) {
    Sfx.play('dry');
    startReload(p, p.active);
    p.fireCD = Math.max(p.fireCD, 0.18);
    return;
  }
  const rollShot = p.rollT > 0;
  const tuffoN = p.ups.tuffo || 0;
  const freeRoll = rollShot && tuffoN > 0;
  // Mitragliatrice: durante la frenesia il tamburo non si svuota
  const free = freeRoll || ((p.frenzyT || 0) > 0 && synOn('raffica'));
  // Mirino e Ultimo colpo seguono il tamburo; con le altre primarie scattano ogni 6 colpi, come col revolver
  const six = def.kind === 'primary' && slot.id !== 'revolver' ? (p.sixN = (p.sixN || 0) % 6 + 1) : 0;
  const firstShot = six ? six === 1 : slot.mag === def.mag && !(free && !freeRoll);
  slot.mag -= 1; slot.sinceShot = 0; p.canDodge = true;
  if (free) slot.mag += 1;
  const justEmpty = !free && slot.mag === 0 && slot.id === 'revolver';
  const n = def.pellets || 1;
  const mira = p.ups.mira || 0;
  const spreadMul = Math.max(0.4, 1 - 0.3 * mira);
  const spdMul = 1 + 0.15 * mira;
  const ultN = p.ups.ultimo || 0;
  const ultimo = (six ? six === 6 : justEmpty) && ultN > 0;
  const dmgAdd = (p.ups.calibro || 0) + (firstShot ? mira * 2 : 0) + (ultimo ? 1 + ultN : 0) + (rollShot ? tuffoN : 0);
  const pierceAdd = (p.ups.perforante || 0) + (ultimo ? 1 + ultN : 0);
  const baseA = p.aim;
  const mx = p.x + Math.cos(baseA) * 13, my = p.y - 5 + Math.sin(baseA) * 13;
  if (def.melee) swingBlade(p, def, def.dmg + (!free && slot.mag === 0 ? 1 : 0) + dmgAdd, { pierce: pierceAdd, ultimo: ultimo, rollShot: rollShot });
  else fireVolley(p, def, baseA, (def.spread || 0) * spreadMul, {
    spd: spdMul,
    shot: { r: def.r, dmg: (def.dmg || 1) + dmgAdd, life: def.life, pierce: (def.pierce || 1) + pierceAdd, kind: (ultimo || slot.id === 'longcolt') ? 'heavy' : (n > 1 ? 'pellet' : 'bullet'), tuffo: rollShot, knock: (def.knock || 80) * 0.5, bounce: bounceCount(p) },
  }, ultimo, rollShot);
  // Candelotto: ogni tot colpi ne parte uno verso la mira, innocuo per chi lo lancia
  const din = p.ups.dinamite || 0;
  if (din) {
    p.shotN = (p.shotN || 0) + 1;
    if (p.shotN >= Math.max(5, 12 - 2 * din)) {
      p.shotN = 0;
      spawnBomb(p.x, p.y - 6, p.x + Math.cos(baseA) * 110, p.y + Math.sin(baseA) * 110, 0.6, 30, 36, 'dinamite');
      G.bombs[G.bombs.length - 1].friendly = true;
      Sfx.play('bombThrow');
    }
  }
  if (rollShot && tuffoN > 0) spawnRing(mx, my, 2, 15, 0.12, '155,224,138', 0.55);
  p.fireCD = def.fireDelay * modFire(p);
  if (!def.melee) shotKick(p, def, baseA, mx, my, n);
  Sfx.play(def.snd || 'shootHeavy');
  if (justEmpty) { G.emptyFlash = 0.42; Sfx.play('empty'); addText(p.x, p.y - 26, ultimo ? 'ULTIMO COLPO' : 'TAMBURO VUOTO', '#ffd24a'); }
  else if (ultimo) addText(p.x, p.y - 26, 'ULTIMO COLPO', '#ffd24a');
  if (ultimo) addShake(1.6, 0.08);
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (e.dead || e.state !== 'idle') continue;
    if (Math.hypot(e.x - p.x, e.y - p.y) < 340 || n > 1) e.state = 'chase';
  }
}
// punta dell'arma dell'eroe nel mondo (solo disegno: la traiettoria non cambia)
function gunTip(p, a) {
  const t = ART.heroTip;
  // HERO_S sta in render.js, che i test senza schermo non caricano
  return t && typeof HERO_S === 'number' ? { x: p.x + t[0] * HERO_S, y: p.y + t[1] * HERO_S } : { x: p.x + Math.cos(a) * 24, y: p.y - 14 + Math.sin(a) * 24 };
}
// rinculo, vampa, bossolo e fumo di un'arma da fuoco
function shotKick(p, def, baseA, mx, my, n) {
  p.recoil = def.recoil || 4;
  p.muzzleT = 0.07; p.muzzleA = baseA; p.muzzleS = n > 1 ? 1.6 : 1;
  if (def.knock) { p.kx -= Math.cos(baseA) * def.knock * 0.16; p.ky -= Math.sin(baseA) * def.knock * 0.16; }
  // screen shake solo per i colpi importanti (armi pesanti), non per il revolver
  if ((def.shake || 0) >= 1.6) addShake(def.shake, CFG.shake.shootT);
  const ca = baseA + Math.PI / 2 + (Math.random() - 0.5) * 0.6;
  G.casings.push({ x: mx, y: my, h: 9, vh: 70 + Math.random() * 30, vx: Math.cos(ca) * (40 + Math.random() * 30), vy: Math.sin(ca) * (22 + Math.random() * 16) - 6, ang: Math.random() * TAU, va: (Math.random() - 0.5) * 16 });
  const tip = gunTip(p, baseA);
  spawnSmoke(tip.x + Math.cos(baseA) * 4, tip.y + Math.sin(baseA) * 4, n > 1 ? 1.5 : 1);
  spawnSmoke(tip.x + (Math.random() - 0.5) * 5, tip.y - 2, n > 1 ? 1.2 : 0.8);
  for (let i = 0; i < (n > 1 ? 8 : 5); i++) {
    const fa = baseA + (Math.random() - 0.5) * (n > 1 ? 1.1 : 0.7), fs = 60 + Math.random() * 120;
    spawnSpark(tip.x, tip.y, Math.cos(fa) * fs, Math.sin(fa) * fs, i % 2 ? '#ffe36a' : '#ffb04a', 0.10 + Math.random() * 0.07, i % 3 === 0 ? 2 : 1);
  }
}
function updateWeapons(p, dt) {
  if (p.switchCD > 0) p.switchCD -= dt;
  if (p.secEmptyT > 0) p.secEmptyT -= dt;
  for (let w = 0; w < 2; w++) {
    const which = w === 0 ? 'primary' : 'secondary';
    const slot = p.wep[which]; if (!slot) continue;
    const def = DATA.WEAPONS[slot.id];
    slot.sinceShot += dt;
    if (slot.reloading) {
      slot.reloadT -= dt;
      const total = def.reloadTime * modReload(p);
      // l'arma si apre e i bossoli cadono (vedi 'ricarica' in sprites.js)
      if (!slot.ejected && slot.reloadT <= total * 0.84) {
        slot.ejected = true;
        if (!def.melee) {
          Sfx.play('eject');
          const d = Math.cos(p.aim) < 0 ? -1 : 1;
          for (let i = 0; i < 3; i++) G.casings.push({ x: p.x + d * 9, y: p.y + 4 + i, h: 14, vh: 25 + i * 12, vx: d * (i * 16 - 8), vy: 0, ang: i * 2, va: 6 - i * 5 });
        }
      }
      if (slot.reloadT <= 0) finishReload(p, which);
      continue;
    }
    if (slot.mag < def.mag) {
      const wait = slot.mag <= 0 ? def.reloadIdleEmpty : def.reloadIdle;
      if (slot.sinceShot >= wait) startReload(p, which);
    }
  }
  const sec = p.wep.secondary;
  if (sec && p.active === 'secondary' && !sec.reloading && sec.mag <= 0 && sec.reserve <= 0) {
    if (p.secEmptyT <= 0) { addText(p.x, p.y - 26, 'ARMA A SECCO', '#e07058'); p.secEmptyT = 1.0; }
    p.active = 'primary';
    Sfx.play('switchW');
  }
}

function startRoll(p, ix, iy) {
  if (!p || p.dead || p.rollT > 0 || p.rollRecT > 0 || p.rollCD > 0) return false;
  let dx = ix, dy = iy; const l = Math.hypot(dx, dy);
  if (l < 0.1) { dx = Math.cos(p.aim); dy = Math.sin(p.aim); }
  else { dx /= l; dy /= l; }
  p.rollT = CFG.player.rollTime; p.rollIF = CFG.player.rollIFrames;
  p.rollDX = dx; p.rollDY = dy; p.rollAng = Math.atan2(dy, dx);
  p.rollSign = dx >= 0 ? 1 : -1;
  p.rollCD = CFG.player.rollTime + CFG.player.rollRecover + CFG.player.rollCooldown * rollCdMul(p);
  p.rollRecT = 0; p.rollGhostT = 0;
  Sfx.play('dash');
  addShake(CFG.shake.dash, CFG.shake.dashT);
  spawnDust(p.x, p.y + 5, 7, 'dash');
  spawnRing(p.x, p.y + 5, 3, 24, 0.15, '240,214,170', 0.4);
  p.canDodge = true;
  return true;
}
// avanzamento della capriola (0 = partenza, 1 = fine)
function rollProgress(p) { return clamp(1 - p.rollT / CFG.player.rollTime, 0, 1); }
// quanto il corpo e' accucciato a palla: massimo a meta' capriola
function rollTuck(p) { return Math.sin(rollProgress(p) * Math.PI); }
// angolo del giro della capriola: giro completo con partenza e chiusura morbide (smoothstep)
function rollSpin(p) {
  const k = rollProgress(p);
  return p.rollSign * TAU * k * k * (3 - 2 * k);
}
function addGhost(p) {
  // la scia conserva il giro: ogni ombra resta inclinata come il corpo in quel punto del tuffo
  G.ghosts.push({ x: p.x, y: p.y, aim: p.aim, walk: p.walk, moveAng: p.rollAng, life: 0.2, max: 0.2, roll: true, k: rollProgress(p), spin: rollSpin(p), tuck: rollTuck(p) });
}
function collectDodge(p) {
  if (p.dead || !p.canDodge) return;
  p.canDodge = false;
  Sfx.play('dodgeOk');
  addText(p.x, p.y - 26, 'SCHIVATA!', '#ffe36a');
  G.hudFlash = 0.45; G.hitstop = Math.max(G.hitstop, 0.028);
  if (G.runStats && G.state !== 'hub') { G.runStats.dodges++; SAVE.counters.dodges = (SAVE.counters.dodges || 0) + 1; }
  spawnRing(p.x, p.y - 4, 6, 125, 0.24, '255,230,120', 0.65);
  for (let i = 0; i < 10; i++) { const a = i / 10 * TAU; spawnSpark(p.x, p.y - 6, Math.cos(a) * 70, Math.sin(a) * 50 - 40, i % 2 ? '#ffe36a' : '#fff6d0', 0.4, 2); }
  const pri = p.wep.primary, pdef = primDef(p), rdef = DATA.WEAPONS.revolver;
  if (pri.mag < pdef.mag) {
    pri.mag += 1;
    if (pri.reloading && pri.mag >= pdef.mag) { pri.reloading = false; pri.reloadT = 0; }
  } else if (p.wep.secondary) {
    const sec = p.wep.secondary, sdef = DATA.WEAPONS[sec.id];
    if (sec.reserve < sdef.reserveMax) sec.reserve = Math.min(sdef.reserveMax, sec.reserve + 1);
  }
  if ((p.ups.riflesso || 0) > 0) {
    const rad = (78 + 14 * Math.min(2, p.ups.riflesso - 1));
    Sfx.play('shockwave');
    spawnRing(p.x, p.y - 4, 10, rad * 1.05, 0.3, '255,240,180', 0.7);
    spawnRing(p.x, p.y - 4, 4, rad * 0.7, 0.22, '255,210,90', 0.5);
    addShake(2.4, 0.16);
    for (let i = 0; i < G.enemies.length; i++) {
      const e = G.enemies[i];
      if (e.dead || e.type === 'boss' || e.state === 'spawn') continue;
      const dx = e.x - p.x, dy = e.y - p.y, dd = Math.hypot(dx, dy) || 1;
      if (dd > rad + e.r) continue;
      const push = 250 * (1 - dd / (rad + e.r) * 0.5);
      e.kx += dx / dd * push; e.ky += dy / dd * push;
      e.stunT = Math.max(e.stunT || 0, 0.5);
      e.shootCD = Math.max(e.shootCD || 0, 0.4); e.atkCD = Math.max(e.atkCD || 0, 0.4);
      e.flash = Math.max(e.flash || 0, 0.4);
    }
    // colpo extra gratuito in direzione di mira
    const mx = p.x + Math.cos(p.aim) * 13, my = p.y - 5 + Math.sin(p.aim) * 13;
    const sp = rdef.speed * 1.08 * (1 + 0.12 * (p.ups.mira || 0));
    pushShot(mx, my, p.aim, sp, { r: rdef.r, dmg: 1 + (p.ups.calibro || 0), life: rdef.life, pierce: 1 + (p.ups.perforante || 0), kind: 'heavy', knock: (rdef.knock || 80) * 0.5, bounce: bounceCount(p) });
    Sfx.play('shoot');
    spawnSmoke(mx + Math.cos(p.aim) * 8, my + Math.sin(p.aim) * 8, 1);
    p.muzzleT = 0.07; p.muzzleA = p.aim; p.muzzleS = 1;
    for (let i = 0; i < G.enemies.length; i++) {
      const e = G.enemies[i];
      if (!e.dead && e.state === 'idle' && Math.hypot(e.x - p.x, e.y - p.y) < 340) e.state = 'chase';
    }
  }
}
function damagePlayer(p, dmg, fx, fy) {
  if (p.foe) { allyHit(p.foe, dmg, fx, fy); return; } // il colpo e' di un bandito passato dalla tua parte
  if (p.dead || p.iframe > 0 || p.rollIF > 0) return;
  p.hp = Math.max(0, p.hp - dmg);
  p.iframe = CFG.player.hitIFrames * (1 + 0.45 * (p.ups.sangue || 0));
  p.hurtGlow = true;
  p.hitFlash = 1;
  p.canDodge = false;
  p.fireCD = Math.max(p.fireCD, 0.12);
  const a = Math.atan2(p.y - fy, p.x - fx);
  p.kx += Math.cos(a) * CFG.player.knockback * 0.7; p.ky += Math.sin(a) * CFG.player.knockback * 0.7;
  if (G.runStats) G.roomHit = true;
  G.shakeMag = CFG.shake.hurt * shakeScale(); G.shakeT = CFG.shake.hurtT; G.shakeDur = CFG.shake.hurtT;
  G.hurtFlash = 0.5; G.hitstop = Math.max(G.hitstop, 0.055);
  Sfx.play('hurt');
  for (let i = 0; i < 6; i++) { const aa = Math.random() * TAU, sp = 30 + Math.random() * 60; spawnSpark(p.x, p.y - 6, Math.cos(aa) * sp, Math.sin(aa) * sp - 20, '#e07058', 0.3, 2); }
  if (p.hp <= 0 && !lastBreath(p)) killPlayer(p);
}
function killPlayer(p) {
  if (p.dead) return;
  p.dead = true; p.hp = 0; p.rollT = 0; p.rollRecT = 0; p.rollIF = 0; p.fireCD = 0; p.vx = 0; p.vy = 0;
  G.deathT = 0; G.hurtFlash = 0.7; G.hitstop = Math.max(G.hitstop, 0.12);
  Sfx.play('playerDie'); addShake(5, 0.35);
  // col costume classico il cappello che vola e' gia' nei fotogrammi della caduta
  if (SAVE.skin && SAVE.skin !== 'classico') addHat(p.x, p.y - 9, heroSet().pal, -Math.PI / 2, 150);
  for (let i = 0; i < 10; i++) { const aa = Math.random() * TAU, sp = 40 + Math.random() * 90; spawnSpark(p.x, p.y - 6, Math.cos(aa) * sp, Math.sin(aa) * sp - 30, i % 2 ? '#f2d8a8' : '#b5793a', 0.5, 2); }
  spawnDust(p.x, p.y, 8, 'big');
}

function exitRoom(key) {
  if (G.state !== 'playing') return;
  const d = doorByKey(G.room, key);
  if (bossLocked(d)) return;
  G.mapOpen = false;
  Sfx.play('newRoom');
  G.trans = { kind: 'door', door: key || null, target: d ? d.target : null };
  G.state = 'transitionOut'; G.stateT = CFG.transition.out; G.fade = 0;
  mouse.down = false; wantDash = false; wantInteract = false; wantReload = false; wantWeapon = 0;
}

function updatePlayer(dt) {
  const p = G.player; if (!p) return;
  if (p.dead) { p.recoil = Math.max(0, p.recoil - dt * 22); return; }
  if (p.iframe > 0) p.iframe -= dt;
  if (p.frenzyT > 0) p.frenzyT = Math.max(0, p.frenzyT - dt);
  if (p.comboT > 0) { p.comboT -= dt; if (p.comboT <= 0) { p.comboT = 0; p.combo = 0; } }
  if (p.hitFlash > 0) p.hitFlash = Math.max(0, p.hitFlash - dt * 5);
  if (p.fireCD > 0) p.fireCD -= dt;
  if (p.rollCD > 0) p.rollCD -= dt;
  if (p.rollIF > 0) p.rollIF -= dt;
  if (p.rollRecT > 0) p.rollRecT = Math.max(0, p.rollRecT - dt);
  p.recoil = Math.max(0, p.recoil - dt * 22);
  if (p.muzzleT > 0) p.muzzleT = Math.max(0, p.muzzleT - dt);
  p.aim = Math.atan2(mouse.y + view.y - (p.y - 5), mouse.x + view.x - p.x);
  if (wantWeapon) { switchWeapon(p, wantWeapon); wantWeapon = 0; }
  if (wantReload) {
    wantReload = 0;
    const sl = curSlot(p);
    if (p.rollT <= 0 && !sl.reloading && sl.mag < curDef(p).mag) startReload(p, p.active);
  }
  let ix = 0, iy = 0;
  if (keyDown('left')) ix -= 1;
  if (keyDown('right')) ix += 1;
  if (keyDown('up')) iy -= 1;
  if (keyDown('down')) iy += 1;
  const il = Math.hypot(ix, iy);
  if (il > 0) { ix /= il; iy /= il; }
  // Tonico: per un po' i passi sbandano
  if (p.dizzyT > 0 && il > 0) { const a = Math.atan2(iy, ix) + Math.sin(G.runTime * 4.2) * 0.75; ix = Math.cos(a) * 0.82; iy = Math.sin(a) * 0.82; }
  const locked = G.state === 'transitionIn' || G.state === 'transitionOut';
  if (wantActive) { wantActive = false; if (!locked) useActive(p); }
  if (wantDash) {
    wantDash = false;
    // capriola: solo se quella precedente e il recupero sono finiti
    if (!locked && p.rollT <= 0 && p.rollRecT <= 0 && p.rollCD <= 0) startRoll(p, ix, iy);
  }
  if (p.rollT > 0) {
    const k = 1 - clamp(p.rollT / CFG.player.rollTime, 0, 1);
    p.rollT -= dt;
    p.rollGhostT -= dt;
    if (p.rollGhostT <= 0) { addGhost(p); p.rollGhostT = CFG.player.ghostEvery; }
    const sp = CFG.player.rollSpeed * (k > 0.72 ? 1 - (k - 0.72) / 0.28 * 0.3 : 1);
    p.vx = p.rollDX * sp; p.vy = p.rollDY * sp;
    p.moving = true; p.moveAng = p.rollAng; p.walk += dt * 20;
    if (p.rollT <= 0) {
      p.rollT = 0; p.rollRecT = CFG.player.rollRecover;
      p.vx *= 0.3; p.vy *= 0.3;
      spawnDust(p.x, p.y + 4, 5, 'dash');
      spawnRing(p.x, p.y + 4, 4, 34, 0.16, '240,214,170', 0.32);
    }
  } else {
    const rec = p.rollRecT > 0 ? 0.68 : 1;
    const sp = CFG.player.speed * speedMul(p) * rec;
    p.vx += (ix * sp - p.vx) * Math.min(1, dt * 16);
    p.vy += (iy * sp - p.vy) * Math.min(1, dt * 16);
    if (ix !== 0 || iy !== 0) {
      if (!p.moving) p.walk = 0; // si parte sempre dallo stesso piede
      p.moving = true; p.moveAng = Math.atan2(iy, ix);
      const before = Math.floor(p.walk / Math.PI);
      p.walk += dt * (9.5 + 2 * Math.min(1, Math.hypot(p.vx, p.vy) / sp));
      if (Math.floor(p.walk / Math.PI) !== before) Sfx.play('step');
    } else p.moving = false;
  }
  // sbuffi di polvere periodici sotto i piedi mentre cammina
  if (p.moving && p.rollT <= 0) {
    p.footT = (p.footT === undefined ? 0.22 : p.footT) - dt;
    if (p.footT <= 0) { p.footT = 0.3; spawnDust(p.x - Math.cos(p.moveAng) * 5, p.y + 5, 1, 'dash'); }
  } else p.footT = 0;
  p.kx -= p.kx * Math.min(1, dt * 9);
  p.ky -= p.ky * Math.min(1, dt * 9);
  p.x += (p.vx + p.kx) * dt; p.y += (p.vy + p.ky) * dt;
  collide(p, p.r);
  if (!locked && G.room && G.room.doors) {
    const doors = G.room.doors, open = G.door.state === 'open', half = CFG.door.exitHalfW;
    for (let i = 0; i < doors.length; i++) {
      const d = doors[i];
      let inDoor = false;
      if (d.dir === 'N') inDoor = p.y <= d.y + 13 && Math.abs(p.x - d.x) <= half;
      else if (d.dir === 'S') inDoor = Math.abs(p.y - d.y) <= 13 && Math.abs(p.x - d.x) <= half;
      else if (d.dir === 'W') inDoor = Math.abs(p.x - d.x) <= 13 && Math.abs(p.y - d.y) <= half;
      else if (d.dir === 'E') inDoor = Math.abs(p.x - d.x) <= 13 && Math.abs(p.y - d.y) <= half;
      if (!inDoor) continue;
      const locked = bossLocked(d);
      if (open && !locked) { exitRoom(d.key); return; }
      if (G.door.bumpMsg <= 0) {
        G.door.bumpMsg = 0.9;
        if (open) Sfx.play('empty');
        addText(p.x, p.y - 26, open ? 'SERVE LA CHIAVE' : (G.boss && !G.boss.dead ? 'SCONFIGGI IL BOSS' : 'ELIMINA I BANDITI'), '#ffd24a');
      }
    }
  }
  if (G.door.bumpMsg > 0) G.door.bumpMsg -= dt;
  updateWeapons(p, dt);
  updateBlade(p, dt);
  if (mouse.down && !locked && p.fireCD <= 0 && (p.rollT <= 0 || (p.ups.tuffo || 0) > 0)) tryFire(p);
}
