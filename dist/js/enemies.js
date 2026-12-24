'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - enemies.js
   Proiettili e intelligenza dei nemici.
   ============================================================ */
// ============================================================
//  PROIETTILI E NEMICI
// ============================================================
function fireEB(x, y, ang, speed, r, dmg, kind) {
  if (G.turn) { allyShot(x, y, ang, speed, r, dmg); return; }
  G.eb.push({ x: x, y: y, px: x, py: y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, r: r, dmg: dmg, life: 3.5, kind: kind || 'bullet' });
}
function rayEnd(x0, y0, ang, maxDist, r) {
  const cx = Math.cos(ang), cy = Math.sin(ang);
  const step = 7;
  let d = 0;
  while (d < maxDist) {
    d += step;
    const x = x0 + cx * d, y = y0 + cy * d;
    if (x < A.x0 + 3 || x > A.x1 - 3 || y < A.y0 + 3 || y > A.y1 - 3) return d;
    if (hitCollider(x, y, r || 1)) return d;
  }
  return maxDist;
}

// rimbalzo dei proiettili del giocatore (potenziamento Rimbalzo): normali e riflessione
function rectNormal(b, c) {
  const cx = clamp(b.x, c.x, c.x + c.w), cy = clamp(b.y, c.y, c.y + c.h);
  const dx = b.x - cx, dy = b.y - cy;
  if (dx === 0 && dy === 0) {
    const l = b.x - c.x, r = c.x + c.w - b.x, t = b.y - c.y, bt = c.y + c.h - b.y;
    const mn = Math.min(l, r, t, bt);
    if (mn === l) return [-1, 0];
    if (mn === r) return [1, 0];
    if (mn === t) return [0, -1];
    return [0, 1];
  }
  if (dx === 0) return [0, dy > 0 ? 1 : -1];
  if (dy === 0) return [dx > 0 ? 1 : -1, 0];
  return Math.abs(dx) >= Math.abs(dy) ? [dx > 0 ? 1 : -1, 0] : [0, dy > 0 ? 1 : -1];
}
// Rimbalzo: dopo il muro il proiettile punta al bandito piu vicino nel cono e si rinforza
const RIMBALZO_CONE = Math.PI * 60 / 180, RIMBALZO_RANGE = 300, RIMBALZO_LIFE = 0.55, RIMBALZO_RADIUS = 1.5;
function rimbalzoSeek(b) {
  const sp = Math.hypot(b.vx, b.vy);
  if (sp < 1) return;
  const cur = Math.atan2(b.vy, b.vx);
  let best = null, bestD = RIMBALZO_RANGE + 1;
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (e.dead || e.state === 'spawn' || (e.type === 'boss' && e.bp === 'trans')) continue;
    if (b.hit.indexOf(e) >= 0) continue;
    const ex = e.x - b.x, ey = (e.y - 2) - b.y, d = Math.hypot(ex, ey);
    if (d > RIMBALZO_RANGE || d < 1) continue;
    const da = Math.abs(angDiff(Math.atan2(ey, ex), cur));
    if (da <= RIMBALZO_CONE && d < bestD) { bestD = d; best = e; }
  }
  if (!best) return;
  const t = bestD / sp;
  const a = Math.atan2((best.y - 2) + (best.vy || 0) * t - b.y, best.x + (best.vx || 0) * t - b.x);
  b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp;
}
function reflectBullet(b, nx, ny) {
  const dot = b.vx * nx + b.vy * ny;
  if (dot < 0) { b.vx -= 2 * dot * nx; b.vy -= 2 * dot * ny; }
  b.x += nx * 2.4; b.y += ny * 2.4;
  b.bounce -= 1; b.life = Math.max(b.life, RIMBALZO_LIFE);
  b.dmg += 1;
  if (!b.rimR) { b.rimR = true; b.r += RIMBALZO_RADIUS; }
  rimbalzoSeek(b);
  b.ang = Math.atan2(b.vy, b.vx);
  b.px = b.x; b.py = b.y;
  spawnSpark(b.x - nx * 2, b.y - ny * 2, -b.vx * 0.12 + (Math.random() - 0.5) * 45, -b.vy * 0.12 - 18 + (Math.random() - 0.5) * 45, '#8fd0e0', 0.22, 2);
  spawnRing(b.x, b.y, 2, 20, 0.12, '143,208,224', 0.5);
  shotBounced(b);
}
function bounceWall(b) {
  const outL = b.x < A.x0 + 2, outR = b.x > A.x1 - 2, outT = b.y < A.y0 + 2, outB = b.y > A.y1 - 2;
  if (!(outL || outR || outT || outB) || !(b.bounce > 0)) return false;
  if (outL) b.x = A.x0 + 2; else if (outR) b.x = A.x1 - 2;
  if (outT) b.y = A.y0 + 2; else if (outB) b.y = A.y1 - 2;
  if (outL) reflectBullet(b, 1, 0); else if (outR) reflectBullet(b, -1, 0);
  if (outT) reflectBullet(b, 0, 1); else if (outB) reflectBullet(b, 0, -1);
  return true;
}

const BULLET_SUBSTEP = 6; // px max per sotto-passo: evita il tunneling dei proiettili veloci
function bulletSteps(b, dt) {
  return Math.max(1, Math.ceil(Math.hypot(b.vx, b.vy) * dt / BULLET_SUBSTEP));
}
function updateBullets(dt) {
  const room = G.room, p = G.player;
  for (let i = G.pb.length - 1; i >= 0; i--) {
    const b = G.pb[i];
    b.px = b.x; b.py = b.y;
    b.hitProps.length = 0;
    b.life -= dt;
    let dead = b.life <= 0 && !comeBack(b);
    if (!dead && steerShot(b, dt)) continue;
    const steps = dead ? 0 : bulletSteps(b, dt), sdt = steps ? dt / steps : 0;
    for (let s = 0; s < steps && !dead; s++) {
      b.x += b.vx * sdt; b.y += b.vy * sdt;
      if (bounceWall(b)) continue;
      if (b.x < A.x0 + 2 || b.x > A.x1 - 2 || b.y < A.y0 + 2 || b.y > A.y1 - 2) {
        impactFx(clamp(b.x, A.x0 + 3, A.x1 - 3), clamp(b.y, A.y0 + 3, A.y1 - 3), b.vx, b.vy);
        if (comeBack(b, sdt)) continue;
        dead = true; break;
      }
      let hitS = false, bnx = 0, bny = 0;
      for (let k = 0; k < room.colliders.length && !hitS; k++) {
        const c = room.colliders[k];
        if (c.low) continue;
        if (c.type === 'rect') {
          if (pointRectDist(b.x, b.y, c.x, c.y, c.w, c.h) < b.r) { hitS = true; const nrm = rectNormal(b, c); bnx = nrm[0]; bny = nrm[1]; }
        } else if (Math.hypot(b.x - c.x, b.y - c.y) < c.r + b.r) {
          hitS = true; const dx = b.x - c.x, dy = b.y - c.y, d = Math.hypot(dx, dy) || 1; bnx = dx / d; bny = dy / d;
        }
      }
      if (hitS) {
        if (b.bounce > 0) { reflectBullet(b, bnx, bny); continue; }
        impactFx(b.x, b.y, b.vx, b.vy);
        if (comeBack(b, sdt * 2)) continue;
        dead = true; break;
      }
      for (let k = 0; k < room.dyn.length; k++) {
        const pr = room.dyn[k];
        if (pr.state === 'broken') continue;
        if (dynGap(pr, b.x, b.y) > b.r) continue;
        if (b.hitProps.indexOf(pr) >= 0) continue;
        const ang = Math.atan2(b.vy, b.vx);
        if (pr.big && pr.blocks) {
          // Palla di cannone: sfonda e prosegue
          damageProp(pr, b.cannon ? 99 : b.dmg, ang);
          impactFx(b.x, b.y, b.vx, b.vy);
          if (b.cannon) { b.hitProps.push(pr); continue; }
          if (comeBack(b, sdt * 2)) break;
          dead = true; break;
        }
        b.hitProps.push(pr);
        if (pr.kind === 'bottle') breakSmall(pr);
        else damageSmall(pr, ang, false);
      }
      if (dead) break;
      for (let k = 0; k < G.enemies.length; k++) {
        const e = G.enemies[k];
        if (e.dead || e.state === 'spawn') continue;
        if (b.hit.indexOf(e) >= 0) continue;
        if (Math.hypot(b.x - e.x, b.y - (e.y - 2)) > e.r + b.r + 1.5) continue;
        const res = hitEnemy(e, b);
        b.hit.push(e);
        if (res === false) continue;
        if (res === 'blocked') { dead = true; break; }
        shotHit(b, e);
        if (e.type === 'boss') { dead = true; break; }
        if (b.pierce > 1) b.pierce--;
        else if (synOn('ritorno') && comeBack(b)) b.hit.push(e); // Andata e ritorno: torna anche da un bandito
        else { dead = true; break; }
      }
    }
    if (dead) { shotEnd(b); G.pb.splice(i, 1); }
  }
  // proiettili nemici
  dt *= foeTime();
  for (let i = G.eb.length - 1; i >= 0; i--) {
    const b = G.eb[i];
    if (!b) break; // Ultimo respiro ha appena svuotato la stanza dai proiettili
    b.px = b.x; b.py = b.y;
    b.life -= dt;
    let dead = b.life <= 0;
    const steps = dead ? 0 : bulletSteps(b, dt), sdt = steps ? dt / steps : 0;
    for (let s = 0; s < steps && !dead; s++) {
      b.x += b.vx * sdt; b.y += b.vy * sdt;
      if (b.x < A.x0 + 2 || b.x > A.x1 - 2 || b.y < A.y0 + 2 || b.y > A.y1 - 2) {
        dead = true;
        spawnSpark(clamp(b.x, A.x0 + 3, A.x1 - 3), clamp(b.y, A.y0 + 3, A.y1 - 3), -b.vx * 0.12, -b.vy * 0.12, '#ffd24a', 0.2, 1);
        break;
      }
      if (hitCollider(b.x, b.y, b.r)) {
        dead = true;
        const ang = Math.atan2(b.vy, b.vx);
        if (room) {
          for (let k = 0; k < room.dyn.length; k++) {
            const pr = room.dyn[k];
            if (pr.state === 'broken') continue;
            if (dynGap(pr, b.x, b.y) > b.r + 2) continue;
            if (pr.big) damageProp(pr, b.dmg, ang);
            else if (pr.kind === 'bottle') breakSmall(pr);
            else damageSmall(pr, ang, false);
            break;
          }
        }
        spawnSpark(b.x, b.y, -b.vx * 0.15, -b.vy * 0.15, '#ffd24a', 0.22, 1);
        break;
      }
      if (p && !p.dead) {
        const d = Math.hypot(b.x - p.x, b.y - (p.y - 3));
        if (d < b.r + p.r + (p.rollIF > 0 ? 4 : 0) && p.rollIF > 0) {
          // schivata perfetta: attraversa o sfiora il proiettile durante la capriola
          collectDodge(p);
          dead = true;
          spawnSpark(b.x, b.y, 0, -30, '#ffe36a', 0.25, 2);
          break;
        } else if (d < b.r + p.r) {
          if (p.iframe <= 0) {
            damagePlayer(p, b.dmg, b.x - b.vx * 0.08, b.y - b.vy * 0.08);
            dead = true;
            break;
          }
        }
      }
    }
    if (dead) G.eb.splice(i, 1);
  }
}

function resolveSlash(e, def, ang) {
  const p = G.turn || G.player; if (p.dead) return;
  const dx = p.x - e.x, dy = p.y - e.y, d = Math.hypot(dx, dy);
  if (d < def.slashReach + p.r && Math.abs(angDiff(Math.atan2(dy, dx), ang)) < def.slashArc * 0.62) {
    if (p.rollIF > 0) collectDodge(p);
    else if (p.iframe <= 0) damagePlayer(p, def.dmg, e.x, e.y);
  }
  const room = G.room;
  if (!room) return;
  for (let k = 0; k < room.dyn.length; k++) {
    const pr = room.dyn[k];
    if (pr.state === 'broken') continue;
    const c = dynCenter(pr), dd = Math.hypot(c.x - e.x, c.y - e.y);
    if (dd < def.slashReach + dynApproxR(pr) * 0.6 && Math.abs(angDiff(Math.atan2(c.y - e.y, c.x - e.x), ang)) < 1.0) {
      if (pr.big) damageProp(pr, 1, ang);
      else if (pr.kind === 'bottle') breakSmall(pr);
      else damageSmall(pr, ang, false);
    }
  }
}

function stepEnemyKinematics(e, dt) {
  e.x += (e.vx + e.kx) * dt; e.y += (e.vy + e.ky) * dt;
  collide(e, e.r);
  // sbuffi di polvere periodici sotto i piedi mentre cammina o carica
  const mvx = e.vx || 0, mvy = e.vy || 0, msp = Math.hypot(mvx, mvy);
  if (e.moving && msp > 20 && !e.dead) {
    e.footT = (e.footT === undefined ? 0.18 : e.footT) - dt;
    if (e.footT <= 0) {
      e.footT = msp > 160 ? 0.09 : 0.24;
      spawnDust(e.x - mvx / msp * 5, e.y + 6, 1, 'dash');
    }
  } else e.footT = 0;
  const pl = G.player;
  if (pl && !pl.dead && pl.rollT <= 0 && e.state !== 'enter') {
    const dx = e.x - pl.x, dy = e.y - pl.y, rr = e.r + pl.r + 2, d2 = dx * dx + dy * dy;
    if (d2 < rr * rr) {
      const d = Math.sqrt(d2);
      if (d > 0.01) { e.x = pl.x + dx / d * rr; e.y = pl.y + dy / d * rr; }
      else { e.x = pl.x + rr; }
    }
  }
  e.kx -= e.kx * Math.min(1, dt * 8);
  e.ky -= e.ky * Math.min(1, dt * 8);
  if (e.flash > 0) e.flash = Math.max(0, e.flash - dt * 6);
  if (e.recoil > 0) e.recoil = Math.max(0, e.recoil - dt * 20);
}

// ------------------------------------------------------------
//  NAVIGAZIONE NEMICI: campo di distanze, steering, separazione
// ------------------------------------------------------------
function navDir(e, tx, ty, dt, room) {
  const grid = room && room.grid;
  const ddx = tx - e.x, ddy = ty - e.y, dd = Math.hypot(ddx, ddy) || 1;
  if (!grid || dd < 22) return { x: ddx / dd, y: ddy / dd };
  if (walkLineClear(room, e.x, e.y, tx, ty)) return { x: ddx / dd, y: ddy / dd };
  if (!e.nav || e.nav.tx !== tx || e.nav.ty !== ty) e.nav = { tx: tx, ty: ty, field: computeFlowField(grid, tx, ty), age: 0 };
  e.nav.age += dt;
  if (e.nav.age > 0.5) { e.nav.field = computeFlowField(grid, tx, ty); e.nav.age = 0; }
  const field = e.nav.field.dist;
  const c0 = cellAt(grid, e.x, e.y);
  const cc = c0 % grid.cols, cr = (c0 / grid.cols) | 0;
  let bestScore = 1e9, bc = -1, br = -1;
  for (let dr = -1; dr <= 1; dr++) {
    for (let dc = -1; dc <= 1; dc++) {
      if (!dr && !dc) continue;
      const nc = cc + dc, nr = cr + dr;
      if (nc < 0 || nc >= grid.cols || nr < 0 || nr >= grid.rows) continue;
      const ni = nr * grid.cols + nc;
      if (!grid.walk[ni]) continue;
      if (dc && dr && (!grid.walk[cr * grid.cols + nc] || !grid.walk[nr * grid.cols + cc])) continue;
      const sc = field[ni] + (dc && dr ? 0.45 : 0);
      if (sc < bestScore) { bestScore = sc; bc = nc; br = nr; }
    }
  }
  if (bc < 0 || bestScore >= 65000) return { x: ddx / dd, y: ddy / dd };
  const bx = A.x0 + bc * grid.cell + grid.cell / 2, by = A.y0 + br * grid.cell + grid.cell / 2;
  const vx = bx - e.x, vy = by - e.y, l = Math.hypot(vx, vy) || 1;
  return { x: vx / l, y: vy / l };
}
function enemySep(e) {
  let sx = 0, sy = 0;
  for (let i = 0; i < G.enemies.length; i++) {
    const o = G.enemies[i];
    if (o === e || o.dead || o.state === 'spawn') continue;
    const dx = e.x - o.x, dy = e.y - o.y, d = Math.hypot(dx, dy) || 0.01;
    const minD = e.r + o.r + 14;
    if (d < minD) { const k = (minD - d) / minD; sx += dx / d * k; sy += dy / d * k; }
  }
  return { x: sx, y: sy };
}
function moveEnemyToward(e, tx, ty, sp, dt) {
  const room = G.room, p = G.player;
  const dir = navDir(e, tx, ty, dt, room);
  let dx = dir.x, dy = dir.y;
  if (e.sideT > 0) {
    e.sideT -= dt;
    dx += -dir.y * e.sideDir * 0.85; dy += dir.x * e.sideDir * 0.85;
  }
  const l = Math.hypot(dx, dy) || 1; dx /= l; dy /= l;
  const sep = enemySep(e);
  let wx = dx * sp + sep.x * sp * 2.4, wy = dy * sp + sep.y * sp * 2.4;
  if (p && !p.dead) {
    const pdx = e.x - p.x, pdy = e.y - p.y, pd = Math.hypot(pdx, pdy) || 1;
    if (pd < e.r + p.r + 3) { wx += pdx / pd * 90; wy += pdy / pd * 90; }
  }
  const wl = Math.hypot(wx, wy);
  if (wl > sp * 1.25) { wx = wx / wl * sp * 1.25; wy = wy / wl * sp * 1.25; }
  e.wantVx = wx; e.wantVy = wy;
  const k = Math.min(1, dt * 10);
  e.vx += (wx - e.vx) * k; e.vy += (wy - e.vy) * k;
  const v = Math.hypot(e.vx, e.vy);
  if (v > 9) { e.moving = true; e.moveAng = Math.atan2(e.vy, e.vx); e.walk += dt * (7.5 + Math.min(7, v * 0.035)); }
  else e.moving = false;
}
function haltEnemy(e, dt) {
  e.wantVx = 0; e.wantVy = 0;
  const k = Math.min(1, dt * 14);
  e.vx += (0 - e.vx) * k; e.vy += (0 - e.vy) * k;
  if (Math.hypot(e.vx, e.vy) < 8) { e.vx = 0; e.vy = 0; e.moving = false; }
}
function revealEnemy(e) {
  e.revealCD = 2.6; e.seenNow = true;
  addText(e.x, e.y - (e.type === 'caricatore' ? 28 : 24), '!', e.elite ? '#ffe36a' : '#ffd24a', e.elite ? 1.7 : 1.4);
  if (e.type === 'cane') Sfx.play('bark', e.x);
  else if (e.type === 'lupo') Sfx.play('howl', e.x);
  else if (e.type === 'cavaliere') Sfx.play('neigh', e.x);
  else if (e.type === 'piromane') Sfx.play('aim', e.x);
  else if (e.type === 'scudiero') Sfx.play('clank', e.x);
  else if (e.ai === 'cecchino') Sfx.play('windup', e.x);
  else Sfx.play('aim', e.x);
}

// ------------------------------------------------------------
//  PUNTI UTILI: postazioni, coperture, affacci, fianchi
// ------------------------------------------------------------
function pickPost(e, p, rMin, rMax, tries, needLOS, avoid, minFrom) {
  const room = G.room;
  let best = null, bestScore = 1e9;
  for (let i = 0; i < tries * 10; i++) {
    const a = Math.random() * TAU, r = rMin + Math.random() * (rMax - rMin);
    const x = clamp(p.x + Math.cos(a) * r, A.x0 + 26, A.x1 - 26);
    const y = clamp(p.y + Math.sin(a) * r, A.y0 + 32, A.y1 - 26);
    const realD = Math.hypot(x - p.x, y - p.y);
    if (realD < rMin * 0.92 || realD > rMax + 12) continue;
    if (!spotWalkable(room, x, y, 11) || !spotReachable(room, x, y)) continue;
    if (needLOS && !losClear(room, x, y - 2, p.x, p.y - 3)) continue;
    if (avoid && Math.hypot(x - avoid.x, y - avoid.y) < minFrom) continue;
    let crowd = 0;
    for (let k = 0; k < G.enemies.length; k++) {
      const o = G.enemies[k]; if (o === e || o.dead) continue;
      if (Math.hypot(o.x - x, o.y - y) < 44) crowd++;
      if (o.dest && Math.hypot(o.dest.x - x, o.dest.y - y) < 38) crowd++;
    }
    // penalizza i percorsi che passano addosso al giocatore
    const abx = x - e.x, aby = y - e.y, ab2 = abx * abx + aby * aby || 1;
    const tp = clamp(((p.x - e.x) * abx + (p.y - e.y) * aby) / ab2, 0, 1);
    const nearP = Math.hypot(e.x + abx * tp - p.x, e.y + aby * tp - p.y);
    const cross = nearP < 48 ? (48 - nearP) * 4.2 : 0;
    const score = Math.hypot(x - e.x, y - e.y) * 0.55 + crowd * 95 + cross + Math.random() * 26;
    if (score < bestScore) { bestScore = score; best = { x: x, y: y }; }
  }
  return best;
}
function findCoverSpot(e, p) {
  const room = G.room;
  const px = p.x, py = p.y - 2;
  const cands = [];
  for (let i = 0; i < room.solids.length; i++) { const s = room.solids[i]; cands.push({ cx: s.x + s.w / 2, cy: s.y + s.h / 2, hw: s.w / 2, hh: s.h / 2, ref: null }); }
  for (let i = 0; i < room.staticProps.length; i++) {
    const s = room.staticProps[i];
    if (s.w) cands.push({ cx: s.x + s.w / 2, cy: s.y + s.h / 2, hw: s.w / 2, hh: s.h / 2, ref: null });
    else cands.push({ cx: s.x, cy: s.y, r: s.r, ref: null });
  }
  for (let i = 0; i < room.dyn.length; i++) {
    const o = room.dyn[i];
    if (o.state === 'broken' || !o.big || !o.blocks) continue;
    if (o.rectMode) cands.push({ cx: o.x + o.w / 2, cy: o.y + o.h / 2, hw: o.w / 2, hh: o.h / 2, ref: o });
    else cands.push({ cx: o.x, cy: o.y, r: o.r, ref: o });
  }
  let best = null, bestScore = 1e9;
  for (let i = 0; i < cands.length; i++) {
    const c = cands[i];
    const ddx = px - c.cx, ddy = py - c.cy, dc = Math.hypot(ddx, ddy) || 1;
    if (dc > 440) continue;
    const ux = ddx / dc, uy = ddy / dc;
    let tEx;
    if (c.r !== undefined) tEx = c.r;
    else {
      const tx = Math.abs(ux) > 0.001 ? c.hw / Math.abs(ux) : 1e9;
      const ty = Math.abs(uy) > 0.001 ? c.hh / Math.abs(uy) : 1e9;
      tEx = Math.min(tx, ty);
    }
    if (dc < tEx + e.r + 40) continue;
    let sx = 0, sy = 0, okSpot = false;
    const extras = [6, 10, 14, 18];
    for (let q = 0; q < extras.length && !okSpot; q++) {
      const gap = tEx + e.r + extras[q];
      const tx2 = c.cx - ux * gap, ty2 = c.cy - uy * gap;
      if (tx2 < A.x0 + 16 || tx2 > A.x1 - 16 || ty2 < A.y0 + 18 || ty2 > A.y1 - 18) continue;
      if (!spotWalkable(room, tx2, ty2, 11) || !spotReachable(room, tx2, ty2)) continue;
      if (!inCoverAt(room, tx2, ty2, px, py)) continue;
      sx = tx2; sy = ty2; okSpot = true;
    }
    if (!okSpot) continue;
    if (e.badSpot && e.badSpot.t > 0 && Math.hypot(sx - e.badSpot.x, sy - e.badSpot.y) < 34) continue;
    if (e.lastCover && Math.hypot(sx - e.lastCover.x, sy - e.lastCover.y) < 44) continue;
    const dp = Math.hypot(px - sx, py - sy);
    if (dp < 80 || dp > 310) continue;
    // da questa copertura deve esistere almeno un affaccio con visuale libera
    const pdx = px - sx, pdy = (py - 2) - sy, pdl = Math.hypot(pdx, pdy) || 1;
    const pnx = -pdy / pdl, pny = pdx / pdl;
    let canPeek = false;
    for (let sgn = -1; sgn <= 1 && !canPeek; sgn += 2) {
      for (let stp = 18; stp <= 50 && !canPeek; stp += 8) {
        const qx = sx + pnx * sgn * stp, qy = sy + pny * sgn * stp;
        if (qx < A.x0 + 14 || qx > A.x1 - 14 || qy < A.y0 + 18 || qy > A.y1 - 14) continue;
        if (!spotWalkable(room, qx, qy, 10)) continue;
        if (inCoverAt(room, qx, qy, px, py)) continue;
        if (losClear(room, qx, qy - 3, px, py - 3) && losClear(room, qx, qy - 9, px, py - 3)) canPeek = true;
      }
    }
    if (!canPeek) continue;
    let crowd = 0;
    for (let k = 0; k < G.enemies.length; k++) {
      const o = G.enemies[k]; if (o === e || o.dead) continue;
      if (Math.hypot(o.x - sx, o.y - sy) < 30) crowd++;
      if (o.dest && Math.hypot(o.dest.x - sx, o.dest.y - sy) < 34) crowd++;
    }
    if (crowd >= 2) continue;
    const score = Math.hypot(e.x - sx, e.y - sy) * 0.6 + Math.abs(dp - 165) * 0.35 + crowd * 70 + Math.random() * 26;
    if (score < bestScore) { bestScore = score; best = { x: sx, y: sy, ref: c.ref }; }
  }
  return best;
}
function findPeekSpot(e, p) {
  const room = G.room;
  const dx = p.x - e.x, dy = (p.y - 3) - (e.y - 2), d = Math.hypot(dx, dy) || 1;
  const nx = -dy / d, ny = dx / d;
  const biases = [0.12, 0.4, 0.75, 1.1];
  for (let s = 0; s < 2; s++) {
    const sg = e.peekSide;
    for (let bi = 0; bi < biases.length; bi++) {
      for (let step = 14; step <= 74; step += 8) {
        const sx = e.x + nx * sg * step + dx / d * (step * biases[bi]), sy = e.y + ny * sg * step + dy / d * (step * biases[bi]);
        if (sx < A.x0 + 14 || sx > A.x1 - 14 || sy < A.y0 + 16 || sy > A.y1 - 14) continue;
        if (!spotWalkable(room, sx, sy, 10)) continue;
        if (inCoverAt(room, sx, sy, p.x, p.y)) continue;
        if (!losClear(room, sx, sy - 3, p.x, p.y - 3) || !losClear(room, sx, sy - 9, p.x, p.y - 3)) continue;
        const ang = Math.atan2((p.y - 3) - (sy - 4), p.x - sx);
        if (rayEnd(sx, sy - 4, ang, 30, 2) < 26) continue;
        return { x: sx, y: sy };
      }
    }
    e.peekSide = -e.peekSide;
  }
  return null;
}
function pickFlankSign(e, p) {
  const fx = Math.cos(p.aim), fy = Math.sin(p.aim);
  let left = 0, right = 0;
  for (let i = 0; i < G.enemies.length; i++) {
    const o = G.enemies[i];
    if (o === e || o.dead || (o.ai !== 'melee' && o.ai !== 'cane')) continue;
    const ox = o.x - p.x, oy = o.y - p.y;
    if (Math.hypot(ox, oy) > 130) continue;
    const cross = fx * oy - fy * ox;
    if (cross > 0) left++; else right++;
  }
  if (left < right) return 1;
  if (right < left) return -1;
  return Math.random() < 0.5 ? 1 : -1;
}
function firePistolShot(e, def) {
  const mx = e.x + Math.cos(e.aim) * def.muzzleDist, my = e.y - 4 + Math.sin(e.aim) * def.muzzleDist;
  fireEB(mx, my, e.aim, def.bulletSpeed, def.bulletR, def.bulletDmg, 'bullet');
  Sfx.play('enemyShoot', e.x);
  e.recoil = 3; e.muzzleT = 0.06;
  spawnSmoke(mx, my, 1);
  spawnSpark(mx, my, Math.cos(e.aim) * 80, Math.sin(e.aim) * 80, '#ffd24a', 0.12, 2);
}
function fireSniperShot(e, def) {
  const mx = e.x + Math.cos(e.aim) * def.muzzleDist, my = e.y - 4 + Math.sin(e.aim) * def.muzzleDist;
  fireEB(mx, my, e.aim, def.bulletSpeed, def.bulletR, def.bulletDmg, 'heavy');
  Sfx.play(e.type === 'tiratore' ? 'tiratoreShot' : 'sniperShot', e.x);
  e.recoil = 4.5; e.muzzleT = 0.06;
  spawnSmoke(mx, my, 1.5);
  spawnSpark(mx, my, Math.cos(e.aim) * 110, Math.sin(e.aim) * 110, '#ffd24a', 0.14, 2);
}
function pistoleroBurstN(e) { return (e && e.elite) || G.floor >= 3 ? 3 : 2; }

// ------------------------------------------------------------
//  COMPORTAMENTI PER TIPO
// ------------------------------------------------------------
// PISTOLERO: cerca copertura dietro arredi/muri, si affaccia a raffica, si sposta se scoperto
function updatePistolero(e, dt, p, d, ta, los) {
  const def = CFG.enemy[e.type] || CFG.enemy.pistolero;
  e.shootCD -= dt; e.destT -= dt;
  if (e.badSpot && e.badSpot.t > 0) e.badSpot.t -= dt;
  if (e.state === 'chase') {
    const dd0 = e.dest ? Math.hypot(e.dest.x - e.x, e.dest.y - e.y) : 999;
    const atDest = !!e.dest && dd0 < 24;
    if (atDest) { e.destT -= dt; e.travelT = 0; } else if (e.dest) e.travelT = (e.travelT || 0) + dt;
    let need = !e.dest || (atDest && e.destT <= 0) || e.travelT > 2.4;
    if (!need && e.coverRef && e.coverRef.state === 'broken') need = true;
    if (!need && e.mode === 'cover' && atDest && !inCoverAt(G.room, e.dest.x, e.dest.y, p.x, p.y)) need = true;
    if (!need && e.mode === 'cover' && atDest && d < 88) { e.flankT = (e.flankT || 0) + dt; if (e.flankT > 0.4) need = true; } else e.flankT = 0;
    if (need) {
      e.peekDest = null; e.flankT = 0; e.travelT = 0; e.noLosT = 0;
      const spot = findCoverSpot(e, p);
      if (spot) {
        e.dest = { x: spot.x, y: spot.y }; e.coverRef = spot.ref; e.mode = 'cover'; e.lastCover = { x: spot.x, y: spot.y };
        e.destT = def.coverTMin + Math.random() * (def.coverTMax - def.coverTMin);
      } else {
        let post = pickPost(e, p, 115, 215, 3, true, e.lastPostSpot, 46);
        if (!post) post = pickPost(e, p, 115, 215, 2, true);
        if (!post) post = pickPost(e, p, 90, 260, 1, false);
        e.dest = post; e.coverRef = null; e.mode = 'post';
        if (post) e.lastPostSpot = { x: post.x, y: post.y };
        e.destT = 1.6 + Math.random() * 1.0;
      }
    }
    const dd = e.dest ? Math.hypot(e.dest.x - e.x, e.dest.y - e.y) : 999;
    if (dd > 14 && e.dest) {
      moveEnemyToward(e, e.dest.x, e.dest.y, e.speed * (d < 90 ? 1.12 : 1), dt);
      // puo sparare anche mentre si sposta, se ha la visuale libera
      if (d < 330 && los && e.losT >= 0.2 && e.shootCD <= 0) {
        e.state = 'aim'; e.stateT = def.aimTime * 0.85; e.burstLeft = d < 110 ? 1 : pistoleroBurstN(e); e.peekDest = null;
        Sfx.play('aim', e.x);
      }
      return;
    }
    haltEnemy(e, dt);
    if (!e.dest) {
      // nessun posto valido dove spostarsi: se ha visuale spara da fermo, senza aspettare
      e.destT = 0;
      if (los && e.shootCD <= 0 && e.losT >= 0.18) {
        e.state = 'aim'; e.stateT = def.aimTime; e.burstLeft = pistoleroBurstN(e);
        Sfx.play('aim', e.x);
      }
      return;
    }
    if (e.mode === 'post') {
      if (e.shootCD <= 0 && los && e.losT >= 0.18) {
        e.state = 'aim'; e.stateT = def.aimTime; e.burstLeft = pistoleroBurstN(e);
        Sfx.play('aim', e.x);
      } else if (!los) e.destT = Math.min(e.destT, 0.25);
    } else if (!los) {
      // in copertura senza visuale: non resta fermo ad aspettare, cerca subito un affaccio o un altro posto
      e.noLosT = (e.noLosT || 0) + dt;
      if (e.noLosT > 0.3) {
        const pk = findPeekSpot(e, p);
        if (pk) { e.peekDest = { x: pk.x, y: pk.y }; e.peekT = 0; e.noLosT = 0; e.state = 'peek'; }
        else { e.destT = 0; e.noLosT = 0; }
      }
    } else {
      e.noLosT = 0;
      if (e.shootCD <= 0) {
        const pk = findPeekSpot(e, p);
        if (pk) { e.peekDest = { x: pk.x, y: pk.y }; e.peekT = 0; e.state = 'peek'; }
        else if (e.losT >= 0.18) { e.state = 'aim'; e.stateT = def.aimTime; e.burstLeft = pistoleroBurstN(e); Sfx.play('aim', e.x); }
        else { if (e.dest) e.badSpot = { x: e.dest.x, y: e.dest.y, t: 5 }; e.destT = 0; }
      }
    }
    return;
  }
  if (e.state === 'peek') {
    if (!e.peekDest) { e.state = 'chase'; return; }
    e.peekT += dt;
    const pd = Math.hypot(e.peekDest.x - e.x, e.peekDest.y - e.y);
    moveEnemyToward(e, e.peekDest.x, e.peekDest.y, e.speed * 1.05, dt);
    if (pd < 8 || (los && e.losT >= 0.1 && pd < 14)) {
      e.state = 'aim'; e.stateT = def.aimTime; e.burstLeft = pistoleroBurstN(e);
      e.vx *= 0.2; e.vy *= 0.2;
      Sfx.play('aim', e.x);
    } else if (e.peekT > 1.1) { e.state = 'chase'; if (e.dest) e.badSpot = { x: e.dest.x, y: e.dest.y, t: 4 }; e.peekDest = null; e.destT = 0; if (e.shootCD > 0.2) e.shootCD = 0.2; }
    return;
  }
  if (e.state === 'aim' || e.state === 'burst') {
    haltEnemy(e, dt);
    if (!los) { e.state = 'chase'; e.burstLeft = 0; e.destT = 0; e.shootCD = Math.min(e.shootCD, 0.2); return; }
    e.aim = turnToward(e.aim, ta, def.turnSpeed * (e.state === 'burst' ? 1.2 : 1) * dt);
    e.stateT -= dt;
    if (e.stateT <= 0) {
      firePistolShot(e, def);
      e.burstLeft -= 1;
      if (e.burstLeft > 0) { e.state = 'burst'; e.stateT = def.burstGap; }
      else {
        e.shootCD = def.shootCDMin + Math.random() * (def.shootCDMax - def.shootCDMin);
        e.state = 'chase';
        if (e.mode === 'post') { e.dest = null; e.destT = 0; }
      }
    }
  }
}

// MELEE: fiancheggia il giocatore e colpisce di lato
// SPADACCINO: corpo a corpo puro. Corre dritto addosso al giocatore e, appena e a tiro,
// carica un fendente in dash: telegrafo breve, scatto in avanti, colpo in arrivo, recupero.
function updateMelee(e, dt, p, d, ta, los) {
  const def = CFG.enemy.melee;
  if (e.state === 'chase') {
    e.atkCD = Math.max(0, e.atkCD - dt);
    // inseguimento diretto: punta sempre al giocatore, nessun giro attorno
    moveEnemyToward(e, p.x, p.y, e.speed, dt);
    if (e.atkCD <= 0 && los && e.losT >= 0.12) {
      if (d <= def.attackRange + p.r * 0.5) {
        e.state = 'windup'; e.stateT = def.windup; e.hitDone = false; e.dash = false;
        haltEnemy(e, dt); Sfx.play('windup', e.x); return;
      }
      if (d <= def.dashRange) {
        e.state = 'windup'; e.stateT = def.dashWindup; e.hitDone = false; e.dash = true;
        haltEnemy(e, dt); Sfx.play('windup', e.x); addText(e.x, e.y - 24, '!', '#ffd24a', 1.1); return;
      }
    }
  } else if (e.state === 'windup') {
    haltEnemy(e, dt);
    e.aim = turnToward(e.aim, ta, (e.dash ? 9 : 4.2) * dt);
    e.stateT -= dt;
    if (e.stateT <= 0) {
      e.state = 'strike'; e.hitDone = false; e.lockAng = e.aim;
      if (e.dash) {
        e.stateT = def.dashTime;
        e.vx = Math.cos(e.lockAng) * def.dashSpeed; e.vy = Math.sin(e.lockAng) * def.dashSpeed;
        e.wantVx = e.vx; e.wantVy = e.vy; e.moving = true; e.moveAng = e.lockAng; e.walk += 4;
        spawnDust(e.x, e.y + 3, 5, 'dash'); Sfx.play('dash', e.x); Sfx.play('slash', e.x);
      } else {
        e.stateT = def.strikeTime; Sfx.play('slash', e.x);
      }
    }
  } else if (e.state === 'strike') {
    e.stateT -= dt;
    if (e.dash) {
      // scatto: velocita piena lungo la direzione bloccata; si ferma a fine dash o contro un ostacolo
      e.vx = Math.cos(e.lockAng) * def.dashSpeed; e.vy = Math.sin(e.lockAng) * def.dashSpeed;
      e.wantVx = e.vx; e.wantVy = e.vy; e.moving = true; e.moveAng = e.lockAng; e.walk += dt * 22;
      if (!e.hitDone) {
        const dd = Math.hypot(p.x - e.x, (p.y - 2) - e.y);
        if (dd <= def.slashReach + p.r + 2 && Math.abs(angDiff(Math.atan2((p.y - 2) - e.y, p.x - e.x), e.lockAng)) < def.slashArc * 0.72) {
          e.hitDone = true; resolveSlash(e, def, e.lockAng);
        }
      }
      if (e.stateT <= 0) { e.state = 'recover'; e.stateT = def.recover; e.vx *= 0.2; e.vy *= 0.2; }
    } else {
      haltEnemy(e, dt);
      if (!e.hitDone && e.stateT <= def.strikeTime - def.strikeAt) { e.hitDone = true; resolveSlash(e, def, e.lockAng); }
      if (e.stateT <= 0) { e.state = 'recover'; e.stateT = def.recover; }
    }
  } else if (e.state === 'recover') {
    haltEnemy(e, dt);
    e.stateT -= dt;
    if (e.stateT <= 0) { e.state = 'chase'; e.atkCD = e.dash ? def.dashCD : 0.12; e.dash = false; }
  }
}

// CECCHINO: fuoco di soppressione da lontano, poi cambia postazione
function updateCecchino(e, dt, p, d, ta, los) {
  const def = CFG.enemy[e.type] || CFG.enemy.cecchino;
  if (e.state === 'chase') {
    e.shootCD -= dt;
    if (e.advance) {
      e.advanceT = (e.advanceT || 0) - dt;
      if (e.advanceT <= 0) { e.advance = false; e.advanceT = 0; }
    }
    const ddNow = e.dest ? Math.hypot(e.dest.x - e.x, e.dest.y - e.y) : 999;
    const atDest = !!e.dest && ddNow < 20;
    if (atDest) { e.destT -= dt; e.travelT = 0; } else if (e.dest) e.travelT = (e.travelT || 0) + dt;
    let need = !e.advance && (!e.dest || (atDest && e.destT <= 0) || e.travelT > 2.6);
    if (!need && !e.advance && atDest && Math.hypot(e.dest.x - p.x, e.dest.y - p.y) < 150) need = true;
    if (need) {
      let post = null;
      const ref = e.lastPost;
      for (let t = 0; t < 4 && !post; t++) {
        const cand = pickPost(e, p, def.postMin, def.postMax, 3, true, ref, def.repostMin + t * 14);
        if (cand) post = cand;
      }
      if (post) { e.dest = post; e.lastPost = { x: post.x, y: post.y }; e.advance = false; e.destT = 1.6 + Math.random() * 1.3; e.travelT = 0; }
      else { e.advance = true; e.dest = null; e.destT = 0.6; e.advanceT = 0.6; }
    }
    if (e.advance) {
      moveEnemyToward(e, p.x, p.y, e.speed, dt);
      if (los && e.losT >= 0.15 && e.shootCD <= 0 && d < 300) {
        e.state = 'aim'; e.stateT = def.aimTime * 0.82; e.burstLeft = G.floor >= 3 ? 3 : 2; e.laserEnd = 520;
        haltEnemy(e, dt); Sfx.play('windup', e.x);
      }
      return;
    }
    const dd = e.dest ? Math.hypot(e.dest.x - e.x, e.dest.y - e.y) : 999;
    if (dd > 18 && e.dest) {
      moveEnemyToward(e, e.dest.x, e.dest.y, e.speed * (d < 110 ? 1.3 : 1), dt);
      return;
    }
    haltEnemy(e, dt);
    if (e.shootCD <= 0 && los && e.losT >= 0.15) {
      e.state = 'aim'; e.stateT = def.aimTime; e.burstLeft = G.floor >= 3 ? 3 : 2; e.laserEnd = 520;
      Sfx.play('windup', e.x);
    } else if (!los) e.destT = Math.min(e.destT, 0.2);
  } else if (e.state === 'aim' || e.state === 'burst') {
    haltEnemy(e, dt);
    if (!los) { e.state = 'chase'; e.burstLeft = 0; e.dest = null; e.destT = 0; e.laserEnd = 0; e.shootCD = Math.min(e.shootCD, 0.2); return; }
    e.aim = turnToward(e.aim, ta, def.turnSpeed * (e.state === 'burst' ? 1.6 : 1) * dt);
    e.stateT -= dt;
    e.laserEnd = rayEnd(e.x, e.y - 4, e.aim, 520, 2);
    if (e.stateT <= 0) {
      fireSniperShot(e, def);
      e.burstLeft -= 1;
      if (e.burstLeft > 0) { e.state = 'burst'; e.stateT = def.burstGap; }
      else {
        e.state = 'chase';
        e.shootCD = def.shootCDMin + Math.random() * (def.shootCDMax - def.shootCDMin);
        e.dest = null; e.advance = false; e.destT = 0;
      }
    }
  }
}

// DINAMITARDO: tiene la distanza, arretra se ti avvicini, lancia quando è il momento
function updateDinamitardo(e, dt, p, d, ta, los) {
  const def = CFG.enemy.dinamitardo;
  if (e.state === 'chase') {
    e.shootCD -= dt;
    const dd = e.dest ? Math.hypot(e.dest.x - e.x, e.dest.y - e.y) : 999;
    const atDest = !!e.dest && dd < 16;
    if (atDest) { e.destT -= dt; e.travelT = 0; } else if (e.dest) e.travelT = (e.travelT || 0) + dt;
    let need = !e.dest || (atDest && e.destT <= 0) || e.travelT > 4.5;
    if (!need && atDest && d < 130) need = true;
    if (need) {
      let spot = null;
      const avoid = e.dest;
      if (d < 140) spot = pickPost(e, p, 205, 295, 3, false, avoid, 50) || pickPost(e, p, 150, 300, 2, false);
      else spot = pickPost(e, p, 150, 255, 2, true, avoid, 40) || pickPost(e, p, 150, 255, 2, true) || pickPost(e, p, 120, 270, 2, false);
      if (spot) { e.dest = spot; e.destT = d < 140 ? 1.2 + Math.random() * 0.7 : 1.9 + Math.random() * 1.5; e.travelT = 0; }
      else e.destT = 0.35;
    }
    if (e.dest) moveEnemyToward(e, e.dest.x, e.dest.y, d < 132 ? def.retreatSpeed : e.speed, dt);
    if (e.shootCD <= 0 && los && e.losT >= 0.3 && d >= 118 && d <= 330) {
      e.state = 'throw'; e.stateT = def.windup; e.aimT = 0; e.hitDone = false;
      haltEnemy(e, dt); Sfx.play('windup', e.x); addText(e.x, e.y - 24, '!', '#ffd24a', 1.5);
    }
    return;
  }
  if (e.state === 'throw') {
    haltEnemy(e, dt);
    e.aim = turnToward(e.aim, ta, 5 * dt);
    e.stateT -= dt;
    e.aimT = clamp(1 - e.stateT / def.windup, 0, 1);
    if (e.stateT <= 0) {
      const lead = 0.24;
      const tx = p.x + p.vx * lead + (Math.random() - 0.5) * 26, ty = p.y + p.vy * lead + (Math.random() - 0.5) * 26;
      spawnBomb(e.x + Math.cos(e.aim) * 12, e.y - 6 + Math.sin(e.aim) * 12, tx, ty, def.bombT, 44, def.bombR, 'dinamite');
      Sfx.play('bombThrow', e.x);
      e.recoil = 2; e.aimT = 0;
      e.shootCD = def.throwCDMin + Math.random() * (def.throwCDMax - def.throwCDMin);
      e.state = 'recover'; e.stateT = 0.26;
      e.dest = null; e.destT = 0;
    }
  } else if (e.state === 'recover') {
    haltEnemy(e, dt);
    e.stateT -= dt;
    if (e.stateT <= 0) e.state = 'chase';
  }
}

// CANE: gira ai lati e sceglie il momento per avventarsi
function updateCane(e, dt, p, d, ta, los) {
  const def = CFG.enemy[e.type] || CFG.enemy.cane;
  if (e.state === 'chase') {
    e.atkCD -= dt;
    if (e.atkCD <= 0) { e.atkCD = 1.2 + Math.random() * 0.9; if (los && d < 250) Sfx.play(e.type === 'lupo' ? 'howl' : 'bark', e.x); }
    e.circleT += dt; e.flankT -= dt;
    const busy = (p.fireCD > 0.1) || p.wep.primary.reloading || !!(p.wep.secondary && p.active === 'secondary' && p.wep.secondary.reloading);
    const facingAway = Math.abs(angDiff(p.aim, Math.atan2(e.y - p.y, e.x - p.x))) > 1.05;
    if (d < def.lungeRange && los && e.losT >= 0.2 && (busy || facingAway || e.circleT > 1.0 || d < 38)) {
      e.state = 'windup'; e.stateT = def.windup; e.lockAng = ta; e.hitDone = false; e.circleT = 0; e.dest = null; e.flankT = 0;
      haltEnemy(e, dt); Sfx.play(e.type === 'lupo' ? 'howl' : 'bark', e.x); return;
    }
    if (!e.dest || e.flankT <= 0) {
      e.flankSign = pickFlankSign(e, p);
      e.flankT = 1.0 + Math.random() * 0.7;
      const ang = p.aim + e.flankSign * (1.45 + Math.random() * 0.8);
      const rad = 64 + Math.random() * 18;
      let fx = clamp(p.x + Math.cos(ang) * rad, A.x0 + 20, A.x1 - 20);
      let fy = clamp(p.y + Math.sin(ang) * rad, A.y0 + 26, A.y1 - 20);
      if (!spotWalkable(G.room, fx, fy, 10) || !spotReachable(G.room, fx, fy)) {
        fx = clamp(p.x + Math.cos(ang) * 44, A.x0 + 20, A.x1 - 20);
        fy = clamp(p.y + Math.sin(ang) * 44, A.y0 + 26, A.y1 - 20);
      }
      e.dest = { x: fx, y: fy };
    }
    if (d < 120 && los) moveEnemyToward(e, p.x, p.y, e.speed, dt);
    else moveEnemyToward(e, e.dest.x, e.dest.y, e.speed, dt);
  } else if (e.state === 'windup') {
    haltEnemy(e, dt);
    e.lockAng = turnToward(e.lockAng, ta, 2.8 * dt);
    e.aim = e.lockAng;
    e.stateT -= dt;
    if (e.stateT <= 0) { e.state = 'pounce'; e.stateT = def.pounceTime; e.hitDone = false; }
  } else if (e.state === 'pounce') {
    e.vx = Math.cos(e.lockAng) * def.pounceSpeed; e.vy = Math.sin(e.lockAng) * def.pounceSpeed;
    e.wantVx = e.vx; e.wantVy = e.vy;
    e.moving = true; e.walk += dt * 18; e.moveAng = e.lockAng; e.aim = e.lockAng;
    e.stateT -= dt;
    if (!e.hitDone) {
      const dd = Math.hypot(p.x - e.x, p.y - e.y);
      if (dd < e.r + p.r + 3) {
        e.hitDone = true;
        if (p.rollIF > 0) collectDodge(p);
        else if (p.iframe <= 0) damagePlayer(p, def.dmg, e.x, e.y);
      }
    }
    if (hitCollider(e.x + e.vx * dt * 1.3, e.y + e.vy * dt * 1.3, e.r * 0.7, true)) { e.state = 'recover'; e.stateT = def.recover + 0.12; e.vx = 0; e.vy = 0; }
    else if (e.stateT <= 0) { e.state = 'recover'; e.stateT = def.recover; }
  } else if (e.state === 'recover') {
    haltEnemy(e, dt);
    e.stateT -= dt;
    if (e.stateT <= 0) { e.state = 'chase'; e.circleT = 0; e.dest = null; e.flankT = 0; }
  }
}

// CARICATORE: si mette in linea, aspetta il momento buono e carica
function updateCaricatore(e, dt, p, d, ta, los) {
  const def = CFG.enemy.caricatore;
  if (e.state === 'chase') {
    e.shootCD -= dt; e.destT -= dt;
    const dd = e.dest ? Math.hypot(e.dest.x - e.x, e.dest.y - e.y) : 999;
    let need = !e.dest || e.destT <= 0 || dd < 18;
    if (need) {
      let spot = null;
      for (let i = 0; i < 22 && !spot; i++) {
        const a = Math.random() * TAU, r = 130 + Math.random() * 150;
        const x = clamp(p.x + Math.cos(a) * r, A.x0 + 26, A.x1 - 26), y = clamp(p.y + Math.sin(a) * r, A.y0 + 32, A.y1 - 26);
        if (!spotWalkable(G.room, x, y, 13) || !spotReachable(G.room, x, y)) continue;
        if (!losClear(G.room, x, y - 2, p.x, p.y - 3)) continue;
        const ang = Math.atan2((p.y - 2) - y, p.x - x), distp = Math.hypot(p.x - x, p.y - y);
        if (rayEnd(x, y, ang, Math.min(260, distp + 10), 8) < distp - 6) continue;
        let crowd = 0;
        for (let k = 0; k < G.enemies.length; k++) { const o = G.enemies[k]; if (o !== e && !o.dead && o.dest && Math.hypot(o.dest.x - x, o.dest.y - y) < 40) crowd++; }
        if (crowd) continue;
        spot = { x: x, y: y };
      }
      if (spot) { e.dest = spot; e.destT = 2.4 + Math.random() * 1.6; }
      else { e.dest = null; e.destT = 0.5; }
    }
    if (e.dest && dd >= 18) moveEnemyToward(e, e.dest.x, e.dest.y, e.speed, dt);
    else haltEnemy(e, dt);
    if (e.shootCD <= 0 && los && e.losT >= 0.34 && d < def.laneRange && d > 70) {
      const ang = Math.atan2((p.y - 2) - e.y, p.x - e.x);
      const clear = rayEnd(e.x, e.y, ang, Math.min(250, d + 12), e.r * 0.8) >= d - 4;
      if (clear) {
        e.state = 'windup'; e.stateT = def.windup; e.lockAng = ang; e.hitDone = false;
        haltEnemy(e, dt);
        Sfx.play('charge', e.x); addText(e.x, e.y - 26, '!', '#ff7a4a', 1.5);
      }
    }
  } else if (e.state === 'windup') {
    haltEnemy(e, dt);
    e.lockAng = turnToward(e.lockAng, ta, 1.9 * dt);
    e.aim = e.lockAng;
    e.stateT -= dt;
    if (e.stateT <= 0) { e.state = 'charge'; e.stateT = def.chargeTime; e.hitDone = false; spawnDust(e.x, e.y, 5, 'big'); }
  } else if (e.state === 'charge') {
    e.vx = Math.cos(e.lockAng) * def.chargeSpeed; e.vy = Math.sin(e.lockAng) * def.chargeSpeed;
    e.wantVx = e.vx; e.wantVy = e.vy;
    e.moving = true; e.walk += dt * 22; e.moveAng = e.lockAng; e.aim = e.lockAng;
    e.stateT -= dt;
    if (!e.hitDone) {
      const dd2 = Math.hypot(p.x - e.x, p.y - e.y);
      if (dd2 < e.r + p.r + 4) {
        e.hitDone = true;
        if (p.rollIF > 0) collectDodge(p);
        else if (p.iframe <= 0) {
          damagePlayer(p, def.hitDmg, e.x, e.y);
          const a = Math.atan2(p.y - e.y, p.x - e.x);
          p.kx += Math.cos(a) * 260; p.ky += Math.sin(a) * 260;
        }
      }
    }
    if (hitCollider(e.x + e.vx * dt * 1.5, e.y + e.vy * dt * 1.5, e.r * 0.85)) {
      e.state = 'stunned'; e.stateT = 1.05; e.vx = 0; e.vy = 0; e.wantVx = 0; e.wantVy = 0;
      Sfx.play('slam', e.x); addShake(4.2, 0.24); G.hitstop = Math.max(G.hitstop, 0.03);
      const ix = e.x + Math.cos(e.lockAng) * e.r, iy = e.y + Math.sin(e.lockAng) * e.r;
      for (let i = 0; i < 10; i++) { const aa = Math.random() * TAU, sp = 40 + Math.random() * 120; spawnSpark(ix, iy, Math.cos(aa) * sp, Math.sin(aa) * sp - 30, i % 2 ? '#e0c08a' : '#a08a6a', 0.5, 2); }
      spawnDust(ix, iy, 6, 'big');
      addText(e.x, e.y - 26, 'STORDITO', '#ffe36a');
      const room = G.room;
      if (room) {
        for (let k = 0; k < room.dyn.length; k++) {
          const pr = room.dyn[k];
          if (pr.state === 'broken') continue;
          const c = dynCenter(pr);
          if (Math.hypot(c.x - ix, c.y - iy) < 32 + dynApproxR(pr) * 0.5) {
            if (pr.big) damageProp(pr, 3, e.lockAng);
            else if (pr.kind === 'bottle') breakSmall(pr);
            else damageSmall(pr, e.lockAng, true);
          }
        }
      }
    } else if (e.stateT <= 0) { e.state = 'recover'; e.stateT = def.recover; e.vx = 0; e.vy = 0; }
  } else if (e.state === 'stunned') {
    haltEnemy(e, dt);
    e.stateT -= dt;
    if (e.stateT <= 0) { e.state = 'chase'; e.shootCD = 0.55 + Math.random() * 0.4; e.destT = 0; e.dest = null; }
  } else if (e.state === 'recover') {
    haltEnemy(e, dt);
    e.stateT -= dt;
    if (e.stateT <= 0) { e.state = 'chase'; e.shootCD = 0.5 + Math.random() * 0.4; e.destT = 0; e.dest = null; }
  }
}

// CAVALIERE: cavalca in linea, aspetta il momento buono e carica; se sbatte resta disarcionato
function updateCavaliere(e, dt, p, d, ta, los) {
  const def = CFG.enemy.cavaliere;
  if (e.state === 'chase') {
    e.shootCD -= dt; e.destT -= dt;
    const dd = e.dest ? Math.hypot(e.dest.x - e.x, e.dest.y - e.y) : 999;
    let need = !e.dest || e.destT <= 0 || dd < 20;
    if (need) {
      let spot = null;
      for (let i = 0; i < 24 && !spot; i++) {
        const a = Math.random() * TAU, r = 150 + Math.random() * 170;
        const x = clamp(p.x + Math.cos(a) * r, A.x0 + 24, A.x1 - 24), y = clamp(p.y + Math.sin(a) * r, A.y0 + 32, A.y1 - 24);
        if (!spotWalkable(G.room, x, y, 13) || !spotReachable(G.room, x, y)) continue;
        if (!losClear(G.room, x, y - 2, p.x, p.y - 3)) continue;
        const ang = Math.atan2((p.y - 2) - y, p.x - x), distp = Math.hypot(p.x - x, p.y - y);
        if (rayEnd(x, y, ang, Math.min(300, distp + 12), 9) < distp - 6) continue;
        let crowd = 0;
        for (let k = 0; k < G.enemies.length; k++) { const o = G.enemies[k]; if (o !== e && !o.dead && o.dest && Math.hypot(o.dest.x - x, o.dest.y - y) < 44) crowd++; }
        if (crowd) continue;
        spot = { x: x, y: y };
      }
      if (spot) { e.dest = spot; e.destT = 1.8 + Math.random() * 1.2; }
      else { e.dest = null; e.destT = 0.5; }
    }
    if (e.dest && dd >= 20) moveEnemyToward(e, e.dest.x, e.dest.y, e.speed, dt);
    else haltEnemy(e, dt);
    if (e.shootCD <= 0 && los && e.losT >= 0.3 && d < def.laneRange && d > 95) {
      const ang = Math.atan2((p.y - 2) - e.y, p.x - e.x);
      const clear = rayEnd(e.x, e.y, ang, Math.min(300, d + 16), e.r * 0.75) >= d - 4;
      if (clear) {
        e.state = 'windup'; e.stateT = def.windup; e.lockAng = ang; e.hitDone = false;
        haltEnemy(e, dt);
        Sfx.play('neigh', e.x); addText(e.x, e.y - 30, '!', '#ff7a4a', 1.6);
      }
    }
  } else if (e.state === 'windup') {
    haltEnemy(e, dt);
    e.lockAng = turnToward(e.lockAng, ta, 2.2 * dt);
    e.aim = e.lockAng; e.moving = false;
    e.stateT -= dt;
    if (Math.random() < dt * 16) spawnDust(e.x - Math.cos(e.lockAng) * 10, e.y + 8, 1, 'dash');
    if (e.stateT <= 0) { e.state = 'charge'; e.crashed = false; e.stateT = def.chargeTime; e.hitDone = false; spawnDust(e.x, e.y + 4, 7, 'big'); Sfx.play('charge', e.x); }
  } else if (e.state === 'charge') {
    e.vx = Math.cos(e.lockAng) * def.chargeSpeed; e.vy = Math.sin(e.lockAng) * def.chargeSpeed;
    e.wantVx = e.vx; e.wantVy = e.vy;
    e.moving = true; e.walk += dt * 26; e.moveAng = e.lockAng; e.aim = e.lockAng;
    e.stateT -= dt;
    if (!e.hitDone) {
      const dd2 = Math.hypot(p.x - e.x, p.y - e.y);
      if (dd2 < e.r + p.r + 2) {
        e.hitDone = true;
        if (p.rollIF > 0) collectDodge(p);
        else if (p.iframe <= 0) {
          damagePlayer(p, def.hitDmg, e.x, e.y);
          const a = Math.atan2(p.y - e.y, p.x - e.x);
          p.kx += Math.cos(a) * 300; p.ky += Math.sin(a) * 300;
        }
      }
    }
    if (hitCollider(e.x + e.vx * dt * 1.5, e.y + e.vy * dt * 1.5, e.r * 0.8)) {
      e.state = 'recover'; e.crashed = true; e.stateT = def.recover + 0.35; e.vx = 0; e.vy = 0; e.wantVx = 0; e.wantVy = 0;
      Sfx.play('slam', e.x); addShake(4, 0.24); G.hitstop = Math.max(G.hitstop, 0.03);
      const ix = e.x + Math.cos(e.lockAng) * e.r, iy = e.y + Math.sin(e.lockAng) * e.r;
      for (let i = 0; i < 10; i++) { const aa = Math.random() * TAU, sp = 40 + Math.random() * 120; spawnSpark(ix, iy, Math.cos(aa) * sp, Math.sin(aa) * sp - 30, i % 2 ? '#e0c08a' : '#a08a6a', 0.5, 2); }
      spawnDust(ix, iy, 6, 'big');
      addText(e.x, e.y - 32, 'DISARCIONATO', '#ffe36a');
      const room = G.room;
      if (room) {
        for (let k = 0; k < room.dyn.length; k++) {
          const pr = room.dyn[k];
          if (pr.state === 'broken') continue;
          const c = dynCenter(pr);
          if (Math.hypot(c.x - ix, c.y - iy) < 34 + dynApproxR(pr) * 0.5) {
            if (pr.kind === 'powder') igniteKeg(pr);
            else if (pr.big) damageProp(pr, 3, e.lockAng);
            else if (pr.kind === 'bottle') breakSmall(pr);
            else damageSmall(pr, e.lockAng, true);
          }
        }
      }
    } else if (e.stateT <= 0) { e.state = 'recover'; e.stateT = def.recover; e.vx = 0; e.vy = 0; }
  } else if (e.state === 'recover') {
    haltEnemy(e, dt);
    e.stateT -= dt;
    if (e.stateT <= 0) { e.state = 'chase'; e.shootCD = 0.6 + Math.random() * 0.5; e.destT = 0; e.dest = null; }
  }
}

// SCUDIERO: scudo frontale che ferma i proiettili; scoperto di lato, dietro e durante il colpo di scudo
function shieldUp(e) {
  if (!e || e.type !== 'scudiero' || e.dead) return false;
  if ((e.stunT || 0) > 0) return false;
  if (e.shieldHp <= 0) return false;
  return e.state !== 'windup' && e.state !== 'strike' && e.state !== 'recover';
}
function updateScudiero(e, dt, p, d, ta, los) {
  const def = CFG.enemy.scudiero;
  if (e.shieldHp < def.shieldHp) {
    e.shieldRegenT -= dt;
    if (e.shieldRegenT <= 0 && e.state === 'chase') { e.shieldHp++; e.shieldRegenT = def.shieldRegen; }
  }
  if (e.state === 'chase') {
    e.atkCD -= dt;
    moveEnemyToward(e, p.x, p.y, e.speed, dt);
    if (e.atkCD <= 0 && d <= def.bashRange + p.r && los) {
      e.state = 'windup'; e.stateT = def.windup; e.hitDone = false;
      haltEnemy(e, dt); Sfx.play('windup', e.x); addText(e.x, e.y - 26, '!', '#ffd24a', 1.2);
    }
  } else if (e.state === 'windup') {
    haltEnemy(e, dt);
    e.aim = turnToward(e.aim, ta, 1.3 * dt);
    e.stateT -= dt;
    if (e.stateT <= 0) { e.state = 'strike'; e.stateT = def.strikeTime; e.lockAng = e.aim; e.hitDone = false; Sfx.play('slash', e.x); }
  } else if (e.state === 'strike') {
    haltEnemy(e, dt);
    e.stateT -= dt;
    if (!e.hitDone && e.stateT <= def.strikeTime - def.strikeAt) {
      e.hitDone = true;
      resolveSlash(e, { slashReach: def.bashReach, slashArc: 1.05, dmg: def.dmg }, e.lockAng);
      addShake(1.4, 0.08);
    }
    if (e.stateT <= 0) { e.state = 'recover'; e.stateT = def.recover; }
  } else if (e.state === 'recover') {
    haltEnemy(e, dt);
    e.stateT -= dt;
    if (e.stateT <= 0) { e.state = 'chase'; e.atkCD = 0.55 + Math.random() * 0.35; }
  }
}

// PIROMANE: tiene la distanza e lancia molotov che lasciano zone di fuoco
function updatePiromane(e, dt, p, d, ta, los) {
  const def = CFG.enemy.piromane;
  if (e.state === 'chase') {
    e.shootCD -= dt;
    const dd = e.dest ? Math.hypot(e.dest.x - e.x, e.dest.y - e.y) : 999;
    const atDest = !!e.dest && dd < 16;
    if (atDest) { e.destT -= dt; e.travelT = 0; } else if (e.dest) e.travelT = (e.travelT || 0) + dt;
    let need = !e.dest || (atDest && e.destT <= 0) || e.travelT > 4.5;
    if (!need && atDest && d < 120) need = true;
    if (need) {
      let spot = null;
      const avoid = e.dest;
      if (d < 135) spot = pickPost(e, p, 190, 285, 3, false, avoid, 50) || pickPost(e, p, 140, 290, 2, false);
      else spot = pickPost(e, p, 140, 245, 2, true, avoid, 40) || pickPost(e, p, 140, 245, 2, true) || pickPost(e, p, 115, 260, 2, false);
      if (spot) { e.dest = spot; e.destT = d < 135 ? 1.1 + Math.random() * 0.6 : 1.8 + Math.random() * 1.3; e.travelT = 0; }
      else e.destT = 0.35;
    }
    if (e.dest) moveEnemyToward(e, e.dest.x, e.dest.y, d < 126 ? def.retreatSpeed : e.speed, dt);
    if (e.shootCD <= 0 && los && e.losT >= 0.3 && d >= 100 && d <= 310) {
      e.state = 'throw'; e.stateT = def.windup; e.aimT = 0; e.hitDone = false;
      haltEnemy(e, dt); Sfx.play('windup', e.x); addText(e.x, e.y - 24, '!', '#ff9a4a', 1.4);
    }
    return;
  }
  if (e.state === 'throw') {
    haltEnemy(e, dt);
    e.aim = turnToward(e.aim, ta, 5 * dt);
    e.stateT -= dt;
    e.aimT = clamp(1 - e.stateT / def.windup, 0, 1);
    if (e.stateT <= 0) {
      const lead = 0.22;
      const tx = p.x + p.vx * lead + (Math.random() - 0.5) * 24, ty = p.y + p.vy * lead + (Math.random() - 0.5) * 24;
      spawnBomb(e.x + Math.cos(e.aim) * 12, e.y - 6 + Math.sin(e.aim) * 12, tx, ty, def.bombT, 46, def.fireR, 'molotov', def.fireLife);
      Sfx.play('molotov', e.x);
      e.recoil = 2; e.aimT = 0;
      e.shootCD = def.throwCDMin + Math.random() * (def.throwCDMax - def.throwCDMin);
      e.state = 'recover'; e.stateT = 0.28;
      e.dest = null; e.destT = 0;
    }
  } else if (e.state === 'recover') {
    haltEnemy(e, dt);
    e.stateT -= dt;
    if (e.stateT <= 0) e.state = 'chase';
  }
}

function updateEnemy(e, dt, p) {
  e.t += dt;
  if (e.muzzleT > 0) e.muzzleT = Math.max(0, e.muzzleT - dt);
  if (e.dead) return;
  if (e.type === 'boss') { updateBoss(e, dt, p); return; }
  if (e.revealCD > 0) e.revealCD -= dt;
  if (e.blockT > 0) e.blockT = Math.max(0, e.blockT - dt);
  if (e.shieldBreakT > 0) e.shieldBreakT = Math.max(0, e.shieldBreakT - dt);
  if (e.state === 'spawn') {
    e.spawnPuffT -= dt;
    if (e.spawnPuffT <= 0) { e.spawnPuffT = 0.065; spawnDust(e.x + (Math.random() * 12 - 6), e.y + (Math.random() * 12 - 6), 2, 'spawn'); }
    e.stateT -= dt; e.vx = 0; e.vy = 0; e.moving = false;
    if (e.stateT <= 0) { e.state = 'idle'; spawnDust(e.x, e.y, 5, 'spawn'); }
    return;
  }
  if (e.state === 'enter') {
    const tx = e.enterTo ? e.enterTo.x : e.x, ty = e.enterTo ? e.enterTo.y : e.y;
    const dxe = tx - e.x, dye = ty - e.y, de = Math.hypot(dxe, dye) || 1;
    const sp = e.speed * 1.15;
    e.vx = dxe / de * sp; e.vy = dye / de * sp; e.wantVx = e.vx; e.wantVy = e.vy;
    e.moving = true; e.moveAng = Math.atan2(e.vy, e.vx); e.walk += dt * 10;
    e.aim = Math.atan2((p.y - 2) - e.y, p.x - e.x);
    e.stateT -= dt;
    if (e.stateT <= 0 || de < 5) { e.state = 'chase'; e.vx *= 0.3; e.vy *= 0.3; e.losT = 0; e.wakeT = 0; }
    stepEnemyKinematics(e, dt);
    return;
  }
  const room = G.room;
  const dx = p.x - e.x, dy = (p.y - 2) - e.y;
  const d = Math.hypot(dx, dy) || 1;
  const ta = Math.atan2(dy, dx);
  const los = !p.dead && losClear(room, e.x, e.y - 3, p.x, p.y - 3);
  if (los) e.losT = Math.min(1.5, e.losT + dt); else e.losT = Math.max(0, e.losT - dt * 2.5);
  if (e.state === 'idle') {
    e.wakeT -= dt;
    haltEnemy(e, dt);
    e.aim = turnToward(e.aim, ta, 3 * dt);
    if (!p.dead && (los || d < 150 || e.wakeT <= 0)) {
      e.state = 'chase';
      if (e.revealCD <= 0 && (los || d < 170)) revealEnemy(e);
    }
    stepEnemyKinematics(e, dt);
    return;
  }
  if (los && !e.seenNow && e.revealCD <= 0) revealEnemy(e);
  e.seenNow = los;
  if ((e.stunT || 0) > 0) {
    e.stunT -= dt;
    haltEnemy(e, dt);
    stepEnemyKinematics(e, dt);
    return;
  }
  e.aim = turnToward(e.aim, ta, ((e.ai === 'cane' || e.ai === 'melee') ? 11 : (e.ai === 'scudiero' ? 2.0 : 6)) * dt);
  const ai = e.ai || e.type;
  if (ai === 'pistolero') updatePistolero(e, dt, p, d, ta, los);
  else if (ai === 'melee') updateMelee(e, dt, p, d, ta, los);
  else if (ai === 'cecchino') updateCecchino(e, dt, p, d, ta, los);
  else if (ai === 'dinamitardo') updateDinamitardo(e, dt, p, d, ta, los);
  else if (ai === 'cane') updateCane(e, dt, p, d, ta, los);
  else if (ai === 'caricatore') updateCaricatore(e, dt, p, d, ta, los);
  else if (ai === 'cavaliere') updateCavaliere(e, dt, p, d, ta, los);
  else if (ai === 'scudiero') updateScudiero(e, dt, p, d, ta, los);
  else if (ai === 'piromane') updatePiromane(e, dt, p, d, ta, los);
  // anti-inceppamento
  const wantV = Math.hypot(e.wantVx || 0, e.wantVy || 0);
  const ox = e.x, oy = e.y;
  stepEnemyKinematics(e, dt);
  if (e.moving && wantV > 40 && e.state !== 'charge' && e.state !== 'pounce' && !(e.ai === 'melee' && e.state === 'strike')) {
    const moved = Math.hypot(e.x - ox, e.y - oy);
    if (moved < wantV * dt * 0.3) {
      e.stuckT += dt;
      if (e.stuckT > 0.28) { e.stuckT = 0; e.sideT = 0.42; e.sideDir = Math.random() < 0.5 ? -1 : 1; e.nav = null; }
    } else e.stuckT = Math.max(0, e.stuckT - dt * 2);
  }
}
