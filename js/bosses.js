'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - bosses.js
   Pattern dei boss (EL JEFE, EL TORO, IL REVERENDO, EL CUERVO).
   ============================================================ */
// ============================================================
//  BOSS: EL JEFE, EL TORO, IL REVERENDO, EL CUERVO (3 FASI)
// ============================================================
function bossCfg(e) { return DATA.BOSSES[e && e.bossId] || DATA.BOSSES.jefe; }
function startBossPattern(e, name) {
  e.bp = name; e.fired = false; e.volley = 0; e.fireT = 0; e.hitDone = false; e.blinked = false;
  if (name === 'move') { e.bpT = 0.9 + Math.random() * 0.5; e.strafeDir = Math.random() < 0.5 ? -1 : 1; }
  else if (name === 'fan') { e.bpT = 0.5; Sfx.play('windup', e.x); }
  else if (name === 'ring') { e.bpT = 0.55; e.ringAng = Math.random() * TAU; Sfx.play('windup', e.x); }
  else if (name === 'bombs') { e.bpT = 0.45; Sfx.play('windup', e.x); }
  else if (name === 'spiral') { e.bpT = 2.3; e.fireT = 0; Sfx.play('bossRoar', e.x); addShake(2.5, 0.3); }
  else if (name === 'charge') { e.bpT = 0.62; e.lockAng = Math.atan2(G.player.y - 2 - e.y, G.player.x - e.x); Sfx.play('charge', e.x); addText(e.x, e.y - 32, '!', '#ff7a4a', 2); }
  else if (name === 'blink') { e.bpT = 0.62; Sfx.play('windup', e.x); addText(e.x, e.y - 32, '?', '#c9a0e0', 1.8); }
  else if (name === 'summon') { e.bpT = 0.5; Sfx.play('bossRoar', e.x); }
}
function bossFanCount(e) { const cfg = bossCfg(e); return (cfg.fanCount && cfg.fanCount[clamp(e.phase, 1, 3) - 1]) || 3; }
function bossRingCount(e) { const cfg = bossCfg(e); return (cfg.ringCount && cfg.ringCount[clamp(e.phase, 1, 3) - 1]) || 12; }
// a ogni cambio di fase il soffitto scarica botti: calciate contro il boss fanno male a lui
function dropBossKegs(ph) {
  const room = G.room; if (!room) return;
  const kegs = ['powder', 'barrel'];
  for (let i = 0; i < kegs.length; i++) {
    const pr = addDynCircle(room, kegs[i], 10, Math.random, { pushable: true, kickable: true, hp: 3, maxHp: 3 });
    if (pr) spawnDust(pr.x, pr.y, 8, 'big');
  }
  markNavDirty(room);
}
function startPhase(e, ph) {
  dropBossKegs(ph);
  const cfg = bossCfg(e);
  e.nextPhase = ph; e.bp = 'trans'; e.bpT = 1.35; e.transT = 1.35; e.cycIdx = 0; e.vx = 0; e.vy = 0; e.moving = false; e.hitDone = false; e.summonDone = false;
  Sfx.play('bossRoar', e.x); Sfx.play('phase', e.x);
  addShake(5, 0.5); G.hitstop = Math.max(G.hitstop, 0.07);
  addText(e.x, e.y - 36, ph === 2 ? cfg.phase2 : cfg.phase3, '#ff7a4a', 1.3);
  spawnDust(e.x, e.y, 10, 'big');
  for (let i = 0; i < 4; i++) { const a = i / 4 * TAU + 0.4; spawnBomb(e.x, e.y - 6, e.x + Math.cos(a) * 76, e.y + Math.sin(a) * 58 + 16, 1.05, 42, 30); }
}
function bossSummon(e) {
  const cfg = bossCfg(e), sm = cfg.summon;
  if (!sm || e.summonDone) return;
  e.summonDone = true;
  let alive = 0;
  for (let i = 0; i < G.enemies.length; i++) if (!G.enemies[i].dead && G.enemies[i].type !== 'boss') alive++;
  const n = Math.min(sm.n || 2, Math.max(0, 6 - alive));
  let spawned = 0;
  for (let k = 0; k < n * 6 && spawned < n; k++) {
    const a = Math.random() * TAU, rr = 46 + Math.random() * 46;
    const sx = clamp(e.x + Math.cos(a) * rr, A.x0 + 24, A.x1 - 24), sy = clamp(e.y + Math.sin(a) * rr, A.y0 + 34, A.y1 - 30);
    if (!spotWalkable(G.room, sx, sy, 12) || !spotReachable(G.room, sx, sy)) continue;
    let free = true;
    for (let j = 0; j < G.enemies.length; j++) { const o = G.enemies[j]; if (!o.dead && o !== e && Math.hypot(o.x - sx, o.y - sy) < o.r + 14) { free = false; break; } }
    if (!free) continue;
    const m = makeEnemy(sm.type, spawned % 3, sx, sy, Math.random);
    m.state = 'spawn'; m.stateT = 0.5; G.enemies.push(m);
    spawnDust(sx, sy, 4, 'spawn');
    spawned++;
  }
  if (spawned) { addText(e.x, e.y - 54, sm.text || 'EVOCA I MOSTRI!', '#ffd24a'); Sfx.play(sm.type === 'lupo' ? 'howl' : 'bark', e.x); }
}
function bossBlink(e, p) {
  let best = null;
  for (let i = 0; i < 48 && !best; i++) {
    const a = Math.random() * TAU, rr = 130 + Math.random() * 110;
    const x = clamp(p.x + Math.cos(a) * rr, A.x0 + 32, A.x1 - 32), y = clamp(p.y + Math.sin(a) * rr, A.y0 + 42, A.y1 - 30);
    if (!spotWalkable(G.room, x, y, 16) || !spotReachable(G.room, x, y)) continue;
    if (!losClear(G.room, x, y - 4, p.x, p.y - 3)) continue;
    if (Math.hypot(x - p.x, y - p.y) < 110) continue;
    best = { x: x, y: y };
  }
  if (!best) return;
  spawnDust(e.x, e.y, 8, 'big'); spawnRing(e.x, e.y, 8, 70, 0.25, '190,150,230', 0.6);
  for (let i = 0; i < 8; i++) { const a = i / 8 * TAU; spawnSpark(e.x, e.y - 4, Math.cos(a) * 70, Math.sin(a) * 50 - 30, '#b890e0', 0.35, 2); }
  e.x = best.x; e.y = best.y;
  spawnDust(e.x, e.y, 8, 'big'); spawnRing(e.x, e.y, 6, 60, 0.22, '190,150,230', 0.6);
  Sfx.play('dash', e.x);
}
function updateBoss(e, dt, p) {
  const cfg = bossCfg(e);
  if (e.state === 'spawn') {
    e.stateT -= dt; e.spawnPuffT -= dt;
    if (e.spawnPuffT <= 0) { e.spawnPuffT = 0.06; spawnDust(e.x + (Math.random() * 44 - 22), e.y + 8 + (Math.random() * 24 - 12), 3, 'spawn'); }
    if (e.stateT <= 0) { e.state = 'chase'; e.phase = 1; startBossPattern(e, 'move'); Sfx.play('bossRoar', e.x); addShake(4, 0.4); }
    return;
  }
  const dx = p.x - e.x, dy = (p.y - 2) - e.y, d = Math.hypot(dx, dy) || 1;
  const ta = Math.atan2(dy, dx);
  e.aim = turnToward(e.aim, ta, 3.4 * dt);
  if (e.bp === 'trans') {
    e.vx = 0; e.vy = 0; e.moving = false;
    e.transT -= dt;
    if (e.transT <= 0) { e.phase = e.nextPhase; e.bp = 'idle'; e.bpT = 0.12; e.cycIdx = 0; }
    stepEnemyKinematics(e, dt);
    return;
  }
  if (e.bp === 'idle') {
    e.vx = 0; e.vy = 0; e.moving = false;
    e.bpT -= dt;
    if (e.bpT <= 0) { const cyc = cfg.cyc[e.phase] || cfg.cyc[3]; startBossPattern(e, cyc[e.cycIdx % cyc.length]); e.cycIdx++; }
    stepEnemyKinematics(e, dt);
    return;
  }
  if (e.bp === 'blink') {
    e.vx = 0; e.vy = 0; e.moving = false;
    e.bpT -= dt;
    if (e.bpT <= 0) {
      bossBlink(e, p);
      e.blinked = true;
      e.bp = 'fan'; e.bpT = 0.24; e.volley = 0; e.fired = false;
      e.lockAng = Math.atan2(p.y - 2 - e.y, p.x - e.x);
      Sfx.play('windup', e.x);
    }
    stepEnemyKinematics(e, dt);
    return;
  }
  if (e.bp === 'summon') {
    e.vx = 0; e.vy = 0; e.moving = false;
    e.bpT -= dt;
    if (e.bpT <= 0) { bossSummon(e); e.bp = 'idle'; e.bpT = 0.3; }
    stepEnemyKinematics(e, dt);
    return;
  }
  if (e.bp === 'move') {
    const sp = e.phase === 1 ? cfg.speed : e.phase === 2 ? cfg.speed2 : cfg.speed3;
    const nx = dx / d, ny = dy / d;
    if (d < 130) { e.vx = -nx * sp; e.vy = -ny * sp; }
    else if (d > 180) { e.vx = nx * sp; e.vy = ny * sp; }
    else { e.vx = -ny * e.strafeDir * sp; e.vy = nx * e.strafeDir * sp; }
    e.moving = true; e.moveAng = Math.atan2(e.vy, e.vx); e.walk += dt * 7;
    e.bpT -= dt;
    if (e.bpT <= 0) { e.vx = 0; e.vy = 0; e.moving = false; e.bp = 'idle'; e.bpT = e.phase === 3 ? 0.12 : 0.28; }
    stepEnemyKinematics(e, dt);
    return;
  }
  if (e.bp === 'fan') {
    e.vx = 0; e.vy = 0; e.moving = false;
    e.bpT -= dt;
    if (e.bpT <= 0) {
      const n = bossFanCount(e);
      const total = 0.56, sp = cfg.fanSpeed;
      for (let i = 0; i < n; i++) {
        const a = e.aim + (n > 1 ? (i / (n - 1) - 0.5) * total : 0);
        const mx = e.x + Math.cos(a) * 17, my = e.y - 4 + Math.sin(a) * 17;
        fireEB(mx, my, a, sp, 3.8, 1, 'boss');
      }
      Sfx.play('bossShot', e.x);
      e.lastAct = 'fan'; e.recoil = 5.6; e.muzzleT = 0.06;
      for (let i = 0; i < 6; i++) { const a = e.aim + (Math.random() - 0.5) * 0.9; spawnSmoke(e.x + Math.cos(a) * 20, e.y - 4 + Math.sin(a) * 20, 1.2); }
      e.volley++;
      if (e.phase === 3 && e.volley < 2) { e.bpT = 0.3; Sfx.play('windup', e.x); }
      else { e.bp = 'idle'; e.bpT = 0.3; }
    }
    stepEnemyKinematics(e, dt);
    return;
  }
  if (e.bp === 'ring') {
    e.vx = 0; e.vy = 0; e.moving = false;
    e.bpT -= dt;
    if (e.bpT <= 0) {
      const n = bossRingCount(e);
      e.ringAng += 0.19;
      for (let i = 0; i < n; i++) {
        const a = e.ringAng + i / n * TAU;
        fireEB(e.x + Math.cos(a) * 13, e.y - 2 + Math.sin(a) * 13, a, cfg.ringSpeed, 3.4, 1, 'boss');
      }
      Sfx.play('bossShot', e.x);
      e.lastAct = 'ring'; e.recoil = 5.6;
      e.volley++;
      if (e.phase >= 2 && e.volley < 2) { e.bpT = 0.32; Sfx.play('windup', e.x); e.ringAng += Math.PI / n; }
      else { e.bp = 'idle'; e.bpT = 0.34; }
    }
    stepEnemyKinematics(e, dt);
    return;
  }
  if (e.bp === 'bombs') {
    e.vx = 0; e.vy = 0; e.moving = false;
    e.bpT -= dt;
    if (e.bpT <= 0) {
      const n = e.phase === 3 ? 3 : 2;
      for (let i = 0; i < n; i++) {
        const lead = 0.24;
        let tx = p.x + p.vx * lead + (Math.random() - 0.5) * 70, ty = p.y + p.vy * lead + (Math.random() - 0.5) * 70;
        spawnBomb(e.x, e.y - 8, tx, ty, cfg.bombT || 0.95, 46, 36);
      }
      Sfx.play('bombThrow', e.x); addText(e.x, e.y - 30, 'BOMBE!', '#ffd24a');
      e.lastAct = 'bombs'; e.recoil = 5.6;
      e.bp = 'idle'; e.bpT = 0.4;
    }
    stepEnemyKinematics(e, dt);
    return;
  }
  if (e.bp === 'spiral') {
    e.moving = true; e.vx = -dy / d * cfg.speed3 * 0.55; e.vy = dx / d * cfg.speed3 * 0.55;
    e.moveAng = Math.atan2(e.vy, e.vx); e.walk += dt * 8;
    e.bpT -= dt; e.fireT -= dt;
    if (e.fireT <= 0) {
      e.fireT = 0.085;
      e.spiralAng += 0.36;
      for (let k = 0; k < 2; k++) {
        const a = e.spiralAng + k * Math.PI;
        fireEB(e.x + Math.cos(a) * 14, e.y - 3 + Math.sin(a) * 14, a, cfg.spiralSpeed, 3.4, 1, 'boss');
      }
      if (Math.random() < 0.5) Sfx.play('enemyShoot', e.x);
    }
    if (e.bpT <= 0) { e.vx = 0; e.vy = 0; e.moving = false; e.bp = 'idle'; e.bpT = 0.3; }
    stepEnemyKinematics(e, dt);
    return;
  }
  if (e.bp === 'charge') {
    e.vx = 0; e.vy = 0; e.moving = false;
    e.bpT -= dt;
    if (e.bpT > 0.22) e.lockAng = turnToward(e.lockAng, ta, 1.9 * dt);
    if (e.bpT <= 0) { e.bp = 'bcharge'; e.bpT = 0.95; e.hitDone = false; spawnDust(e.x, e.y, 6, 'big'); addShake(2, 0.12); }
    stepEnemyKinematics(e, dt);
    return;
  }
  if (e.bp === 'bcharge') {
    e.vx = Math.cos(e.lockAng) * cfg.chargeSpeed * 0.92; e.vy = Math.sin(e.lockAng) * cfg.chargeSpeed * 0.92;
    e.aim = e.lockAng; e.moving = true; e.moveAng = e.lockAng; e.walk += dt * 20;
    e.bpT -= dt;
    if (!e.hitDone) {
      const dd = Math.hypot(p.x - e.x, p.y - e.y);
      if (dd < e.r + p.r + 6) {
        e.hitDone = true;
        if (p.rollIF > 0) collectDodge(p);
        else if (p.iframe <= 0) damagePlayer(p, 1, e.x, e.y);
      }
    }
    if (hitCollider(e.x + e.vx * dt * 1.6, e.y + e.vy * dt * 1.6, e.r * 0.85, true)) {
      e.bp = 'bstun'; e.bpT = 0.95; e.vx = 0; e.vy = 0;
      Sfx.play('slam', e.x); addShake(5, 0.3); G.hitstop = Math.max(G.hitstop, 0.04);
      const room = G.room;
      if (room) {
        const ix = e.x + Math.cos(e.lockAng) * e.r, iy = e.y + Math.sin(e.lockAng) * e.r;
        for (let k = 0; k < room.dyn.length; k++) {
          const pr = room.dyn[k]; if (pr.state === 'broken') continue;
          const c = dynCenter(pr);
          if (Math.hypot(c.x - ix, c.y - iy) < 36 + dynApproxR(pr) * 0.5) { if (pr.big) damageProp(pr, 3, e.lockAng); else if (pr.kind === 'bottle') breakSmall(pr); else damageSmall(pr, e.lockAng, true); }
        }
      }
      for (let k = 0; k < 12; k++) { const a = Math.random() * TAU, sp = 30 + Math.random() * 80; spawnSpark(e.x + Math.cos(e.lockAng) * 14, e.y + Math.sin(e.lockAng) * 14, Math.cos(a) * sp, Math.sin(a) * sp - 30, k % 2 ? '#ffe36a' : '#e07a4a', 0.4, 2); }
      spawnDust(e.x + Math.cos(e.lockAng) * 12, e.y + Math.sin(e.lockAng) * 12, 7, 'big');
      addText(e.x, e.y - 32, 'STORTO!', '#ffe36a');
    } else if (e.bpT <= 0) { e.bp = 'idle'; e.bpT = 0.25; e.vx = 0; e.vy = 0; e.moving = false; }
    stepEnemyKinematics(e, dt);
    return;
  }
  if (e.bp === 'bstun') {
    e.vx = 0; e.vy = 0; e.moving = false;
    e.bpT -= dt;
    // frenata: polvere che si alza dagli zoccoli nei primi istanti
    if (e.bpT > 0.5) {
      e.skidT = (e.skidT || 0) - dt;
      if (e.skidT <= 0) { e.skidT = 0.05; spawnDust(e.x - Math.cos(e.lockAng || 0) * 10, e.y + 7, 1, 'dash'); }
    }
    if (e.bpT <= 0) { e.bp = 'idle'; e.bpT = 0.15; }
    stepEnemyKinematics(e, dt);
    return;
  }
  e.vx = 0; e.vy = 0; e.moving = false; e.bp = 'idle'; e.bpT = 0.2;
  stepEnemyKinematics(e, dt);
}
