'use strict';
/* ============================================================
   NOONFIRE - actives.js
   Oggetti attivabili: se ne porta uno solo, si usa col tasto destro
   e si ricarica pulendo le stanze (p.act = { id, charge }).
   ============================================================ */
const ACTIVE = {
  chance: 0.32, chanceOwned: 0.2,           // quanto spesso un piedistallo ne offre uno
  clock: 4, clockSlow: 0.35, clockBoss: 0.6,
  noon: 0.55, noonSlow: 0.12, noonMax: 8,
  sticky: 0.6,
  trainWarn: 0.95, trainSpeed: 640, trainLen: 296, trainHalf: 26, trainDmg: 10, trainBoss: 8,
  dizzy: 4,
};
function itemDef(id) { return DATA.UPGRADES[id] || DATA.ACTIVES[id] || DATA.GOODS[id]; }
function pickActive(skip) {
  const ids = DATA.ACTIVE_IDS.filter(function (id) { return skip.indexOf(id) < 0; });
  return ids[Math.floor(Math.random() * ids.length)];
}
// cosa mettere su un piedistallo nuovo
function pickPedestalItem() {
  const own = G.player.act;
  if (Math.random() < (own ? ACTIVE.chanceOwned : ACTIVE.chance)) return pickActive(own ? [own.id] : []);
  return pickUpgrades(1)[0];
}
function activeReady(p) { return !!p.act && p.act.charge >= DATA.ACTIVES[p.act.id].rooms; }
function chargeActive(p) {
  if (!p || !p.act || activeReady(p)) return;
  p.act.charge += 1;
  if (activeReady(p)) { addText(p.x, p.y - 30, 'OGGETTO PRONTO', '#ffe36a', 1.1); Sfx.play('ammo'); }
}
// oggetti presi che cambiano l'effetto di quello attivabile
function activeBoosts(id, p) {
  return DATA.ACTIVES[id].boost.filter(function (k) { return (p.ups[k] || 0) > 0; });
}
// prende l'attivabile dal piedistallo: quello che avevi resta li' al suo posto
function takeActive(c) {
  const p = G.player, spec = c.spec, def = DATA.ACTIVES[spec.id], old = p.act;
  if (!spec.counted) { spec.counted = true; countChest(); }
  p.act = { id: spec.id, charge: spec.charge === undefined ? def.rooms : spec.charge };
  G.toast = null;
  showToast({ kind: 'upgrade', title: 'CLIC DESTRO PER USARLO', name: def.name, desc: def.desc, col: def.col, icon: spec.id, life: 3.4 });
  Sfx.play('itemGet');
  G.hudFlash = 0.4;
  spawnRing(c.x, c.y - 14, 4, 60, 0.3, '255,230,140', 0.7);
  if (old) { spec.id = old.id; spec.charge = old.charge; }
  else { c.open = true; c.t = 0; spec.taken = true; }
}
function useActive(p) {
  if (!p || p.dead || !p.act || G.state !== 'playing') return false;
  if (!activeReady(p)) {
    Sfx.play('empty'); G.actShake = 0.3;
    return false;
  }
  if (USE[p.act.id](p) === false) { Sfx.play('empty'); return false; }
  p.act.charge = 0;
  G.hudFlash = 0.35;
  return true;
}
function aimPoint(p, range) {
  const dx = mouse.x + view.x - p.x, dy = mouse.y + view.y - p.y, d = Math.hypot(dx, dy) || 1, k = Math.min(1, range / d);
  return { x: p.x + dx * k, y: p.y + dy * k };
}
function refuse(p, msg) { addText(p.x, p.y - 28, msg, '#c9b48a'); return false; }

const USE = {
  barile(p) {
    let spot = null;
    for (let i = 0; i < 8 && !spot; i++) {
      const a = p.aim + (i % 2 ? 1 : -1) * Math.ceil(i / 2) * 0.7, x = p.x + Math.cos(a) * 26, y = p.y + Math.sin(a) * 26;
      if (x > A.x0 + 14 && x < A.x1 - 14 && y > A.y0 + 14 && y < A.y1 - 14 && !hitCollider(x, y, 11, true)) spot = { x: x, y: y, a: a };
    }
    if (!spot) return refuse(p, "NON C'È SPAZIO");
    const pr = putCircle(G.room, 'powder', spot.x, spot.y, 10, Math.random, { pushable: true, kickable: true, hp: 1, maxHp: 1, fuse: -1, mine: true });
    pr.vx = Math.cos(spot.a) * 190; pr.vy = Math.sin(spot.a) * 190;
    markNavDirty(G.room);
    Sfx.play('woodHit'); spawnDust(spot.x, spot.y + 6, 5, 'dash');
  },
  whisky(p) {
    const q = aimPoint(p, 200);
    spawnBomb(p.x, p.y - 6, q.x, q.y, 0.5, 34, 46, 'whisky');
    G.bombs[G.bombs.length - 1].friendly = true;
    Sfx.play('bombThrow');
  },
  treno(p) {
    const q = aimPoint(p, 1e4);
    G.train = { y: clamp(q.y, A.y0 + 44, A.y1 - 22), dir: Math.cos(p.aim) < 0 ? -1 : 1, t: 0, x: 0, hit: [], smoke: 0, puffs: [] };
    G.train.x = G.train.dir > 0 ? A.x0 : A.x1;
    Sfx.play('whistle');
  },
  orologio(p) {
    p.clockT = ACTIVE.clock;
    Sfx.play('clock');
    spawnRing(p.x, p.y - 4, 10, 420, 0.7, '150,215,235', 0.8);
  },
  mezzogiorno(p) {
    const list = [];
    for (let i = 0; i < G.enemies.length && list.length < ACTIVE.noonMax; i++) {
      const e = G.enemies[i];
      if (!canHurt(e) || e.x < view.x || e.x > view.x + W || e.y < view.y || e.y > view.y + H) continue;
      if (losClear(G.room, p.x, p.y - 3, e.x, e.y - 2)) list.push(e);
    }
    if (!list.length) return refuse(p, 'NESSUN BERSAGLIO');
    p.noon = { t: ACTIVE.noon, list: list };
    Sfx.play('clock');
  },
  tonico(p) {
    const again = synOn('respiro') && p.breathFloor === G.floor;
    if (p.hp >= p.maxHp && !again) return refuse(p, 'VITA PIENA');
    const heal = Math.min(p.maxHp - p.hp, 1 + (upN('cuore') ? 1 : 0));
    p.hp += heal;
    if (again) p.breathFloor = null; // Ultimo respiro torna disponibile
    p.dizzyT = ACTIVE.dizzy;
    if (heal) addText(p.x, p.y - 28, '+' + heal + ' ' + T(heal > 1 ? 'VITE' : 'VITA'), '#ff8a8a');
    Sfx.play('heal');
    for (let i = 0; i < 10; i++) { const a = Math.random() * TAU; spawnSpark(p.x, p.y - 10, Math.cos(a) * 45, Math.sin(a) * 30 - 30, i % 2 ? '#ff8a8a' : '#9be05a', 0.45, 2); }
  },
  taglia(p) {
    const q = aimPoint(p, 1e4);
    const e = nearestFoe(q.x, q.y, 90, null, function (o) { return o.type !== 'boss'; });
    if (!e) return refuse(p, 'PUNTA UN BANDITO');
    recruit(e);
  },
  dado(p) {
    const list = G.chests.filter(function (c) { return c.kind === 'item' && !c.open && !DATA.GOODS[c.spec.id]; });
    if (!list.length) return refuse(p, 'NESSUN PIEDISTALLO');
    list.forEach(function (c) {
      const old = c.spec.id;
      let id = old;
      if (DATA.ACTIVES[old]) id = pickActive([old, 'dado']);
      else for (let t = 0; t < 30 && id === old; t++) id = pickUpgrades(1)[0];
      c.spec.id = id; c.spec.charge = undefined; c.spawnT = 0.35;
      spawnRing(c.x, c.y - 20, 4, 70, 0.3, '255,240,205', 0.8);
      for (let i = 0; i < 12; i++) { const a = i / 12 * TAU; spawnSpark(c.x, c.y - 20, Math.cos(a) * 70, Math.sin(a) * 50, i % 2 ? itemDef(id).col : '#fff6d0', 0.45, 2); }
    });
    Sfx.play('gamble');
  },
};

// ---------------- tempo rallentato ----------------
// quanto scorre il tempo per un bandito (o per i proiettili nemici, senza argomento)
function foeTime(e) {
  const p = G.player;
  if (!p) return 1;
  let k = 1;
  if (p.noon) k = ACTIVE.noonSlow;
  else if (p.clockT > 0) k = e && e.type === 'boss' ? ACTIVE.clockBoss : ACTIVE.clockSlow;
  if (e && e.type !== 'boss' && inSticky(e)) k *= ACTIVE.sticky;
  return k;
}
function inSticky(e) {
  const list = (G.room && G.room.puddles) || [];
  for (let i = 0; i < list.length; i++) if (list[i].sticky && Math.hypot(e.x - list[i].x, e.y - list[i].y) < list[i].r) return true;
  return false;
}
function clockOn() { return !!(G.player && G.player.clockT > 0); }

// ---------------- barile e bottiglia ----------------
function kegBlast(pr) {
  if (upN('fuoco')) addFlame(pr.x, pr.y, 40, 3.2);
  const n = upN('dinamite') ? 2 + upN('dinamite') : 0;
  for (let i = 0; i < Math.min(5, n); i++) {
    const a = i / n * TAU + 0.5;
    spawnBomb(pr.x, pr.y - 4, pr.x + Math.cos(a) * 72, pr.y + Math.sin(a) * 58, 0.55, 34, 34, 'dinamite');
    G.bombs[G.bombs.length - 1].friendly = true;
  }
}
function wetWire() { return synOn('corto') || (upN('telegrafo') > 0 && !!G.player.act && G.player.act.id === 'whisky'); }
function spillBottle(b) {
  Sfx.play('glass');
  for (let i = 0; i < 10; i++) { const a = Math.random() * TAU; spawnSpark(b.tx, b.ty, Math.cos(a) * 90, Math.sin(a) * 60 - 40, i % 3 ? '#d9902a' : '#dff0ea', 0.4, 2); }
  if (overPit(b.tx, b.ty)) return;
  trimPuddles();
  spillWhisky(b.tx, b.ty);
  const q = G.room.puddles[G.room.puddles.length - 1];
  q.r = upN('fiaschetta') ? 60 : 46; q.sticky = true;
  if (upN('fuoco')) { q.burn = 5; Sfx.play('ignite'); } else q.auto = 2.6;
  if (upN('telegrafo')) shockPuddles(q.x, q.y);
}

// ---------------- treno ----------------
function trainSpan(tr) { return tr.dir > 0 ? [tr.x - ACTIVE.trainLen, tr.x] : [tr.x, tr.x + ACTIVE.trainLen]; }
function updateTrain(dt) {
  const tr = G.train; if (!tr) return;
  const before = tr.t;
  tr.t += dt;
  if (tr.t < ACTIVE.trainWarn) return;
  if (before < ACTIVE.trainWarn) { Sfx.play('train'); addShake(5, 1.2); }
  tr.x += tr.dir * ACTIVE.trainSpeed * dt;
  const sp = trainSpan(tr), half = ACTIVE.trainHalf;
  for (let i = tr.puffs.length - 1; i >= 0; i--) if ((tr.puffs[i].t += dt) > 0.8) tr.puffs.splice(i, 1);
  if (sp[0] > A.x1 || sp[1] < A.x0) { if (!tr.puffs.length) G.train = null; return; }
  const over = function (x, y, r) { return x > sp[0] - r && x < sp[1] + r && Math.abs(y - tr.y) < half + r; };
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (!canHurt(e) || tr.hit.indexOf(e) >= 0 || !over(e.x, e.y, e.r * 0.5)) continue;
    tr.hit.push(e);
    hitEnemy(e, { dmg: e.type === 'boss' ? ACTIVE.trainBoss : ACTIVE.trainDmg, vx: tr.dir * 3, vy: e.y < tr.y ? -2 : 2, knock: 300, x: e.x, y: e.y, r: 4, noShield: true, kind: 'heavy', friendly: true });
  }
  for (let i = G.eb.length - 1; i >= 0; i--) if (over(G.eb[i].x, G.eb[i].y, 0)) G.eb.splice(i, 1);
  const dyn = G.room.dyn, ang = tr.dir > 0 ? 0 : Math.PI;
  for (let i = 0; i < dyn.length; i++) {
    const pr = dyn[i];
    if (pr.state === 'broken') continue;
    const c = dynCenter(pr);
    if (!over(c.x, c.y, 4)) continue;
    if (pr.kind === 'powder') igniteKeg(pr, 0.05);
    else if (pr.big) damageProp(pr, 99, ang);
    else if (pr.kind === 'bottle') breakSmall(pr);
    else damageSmall(pr, ang, true);
  }
  // chi l'ha chiamato viene solo spinto via dai binari
  const p = G.player;
  if (!p.dead && over(p.x, p.y, p.r)) { p.ky = (p.y < tr.y ? -1 : 1) * 330; p.iframe = Math.max(p.iframe, 0.25); }
  tr.smoke -= dt;
  if (tr.smoke <= 0) { tr.smoke = 0.05; spawnDust(tr.x - tr.dir * 40, tr.y + 10, 2, 'big'); tr.puffs.push({ x: tr.x - tr.dir * 49, y: tr.y - 84, t: 0, s: tr.puffs.length }); }
}

// ---------------- mezzogiorno ----------------
function noonFire(p) {
  const list = p.noon.list, def = DATA.WEAPONS.revolver;
  p.noon = null;
  const keep = p.flaskN;
  for (let i = 0; i < list.length; i++) {
    const e = list[i];
    if (!canHurt(e)) continue;
    const a = Math.atan2(e.y - 2 - (p.y - 5), e.x - p.x), n = e.type === 'boss' ? 3 : 1;
    for (let k = 0; k < n && G.pb.length < ITEM.maxShots; k++) {
      fireVolley(p, def, a + (k - (n - 1) / 2) * 0.05, 0, { spd: 1.35, shot: { r: def.r, dmg: 2 + upN('calibro'), life: 1.2, pierce: 1 + upN('perforante'), kind: 'heavy', bounce: upN('rimbalzo') } }, false, false);
    }
  }
  p.flaskN = keep;
  p.recoil = 5; p.muzzleT = 0.07; p.muzzleA = p.aim; p.muzzleS = 1.8;
  Sfx.playShot('shoot'); addShake(4, 0.22);
  spawnRing(p.x, p.y - 5, 6, 220, 0.3, '255,227,106', 0.8);
}

// ---------------- manifesto di taglia ----------------
// il bandito lascia G.enemies: la stanza si considera pulita anche con lui in piedi
function recruit(e) {
  G.enemies.splice(G.enemies.indexOf(e), 1);
  e.ally = true; e.state = 'chase'; e.stateT = 0; e.poisT = 0; e.burnT = 0; e.flash = 0; e.stunT = 0; e.leaveT = 1.6; e.nav = null;
  (G.allies || (G.allies = [])).push(e);
  Sfx.play('synergy');
  addText(e.x, e.y - 32, 'DALLA TUA PARTE!', '#9be08a', 1.2);
  spawnRing(e.x, e.y - 4, 6, 130, 0.35, '140,224,138', 0.8);
}
function updateAllies(dt) {
  const list = G.allies; if (!list) return;
  for (let i = list.length - 1; i >= 0; i--) {
    const e = list[i], foe = nearestFoe(e.x, e.y, 1e9);
    if (!foe) {
      haltEnemy(e, dt); stepEnemyKinematics(e, dt); e.t += dt;
      if (e.state !== 'chase') e.state = 'chase';
      if (G.door.state === 'open') e.leaveT -= dt;
      if (e.leaveT <= 0) { spawnDust(e.x, e.y, 8, 'big'); list.splice(i, 1); }
      continue;
    }
    // il bersaglio ha la forma che l'IA si aspetta dal giocatore; i suoi colpi passano da G.turn
    G.turn = Object.assign(Object.create(G.player), { x: foe.x, y: foe.y, vx: foe.vx || 0, vy: foe.vy || 0, kx: 0, ky: 0, r: foe.r, dead: false, iframe: 0, rollIF: 0, rollT: 0, ups: {}, foe: foe });
    try { updateEnemy(e, dt, G.turn); } finally { G.turn = null; }
  }
}
function allyHit(foe, dmg, x, y) {
  hitEnemy(foe, { dmg: dmg + 1, vx: foe.x - x, vy: foe.y - y, knock: 70, x: foe.x, y: foe.y, r: 3, kind: 'heavy', friendly: true });
  if (upN('serpente') && !foe.dead) poison(foe);
}
function allyShot(x, y, ang, speed, r, dmg) {
  G.pb.push({ x: x, y: y, px: x, py: y, vx: Math.cos(ang) * speed, vy: Math.sin(ang) * speed, ang: ang, r: r, dmg: dmg + 0.5, life: 3, pierce: 1, kind: 'bullet', hit: [], hitProps: [], knock: 40, bounce: 0, friendly: true, ally: true });
}

// ---------------- ogni fotogramma ----------------
function updateActives(dt) {
  const p = G.player;
  if (G.actShake > 0) G.actShake -= dt;
  updateTrain(dt);
  updateAllies(dt);
  if (!p || p.dead) return;
  if (p.clockT > 0) p.clockT -= dt;
  if (p.dizzyT > 0) p.dizzyT -= dt;
  if (p.noon) { p.noon.t -= dt; if (p.noon.t <= 0) noonFire(p); }
}
