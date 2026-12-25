'use strict';
/* ============================================================
   NOONFIRE - items.js
   Effetti degli oggetti sui colpi e sinergie.
   Gli effetti si sommano da soli: ogni colpo del giocatore (shot: true) passa di qui
   quando parte, vola, rimbalza, colpisce e finisce. Le schegge (shard: true) ereditano
   gli effetti ma non si dividono e non tornano indietro.
   ============================================================ */
const ITEM = {
  maxShots: 110,      // tetto ai proiettili del giocatore: oltre, niente schegge ne' raggiere
  maxPuddles: 14,     // tetto a pozze e fiamme per stanza
  maxZaps: 10,        // scosse visibili insieme
  maxOrbit: 8,        // colpi che girano intorno al giocatore (Avvoltoi)
  zapRange: 95, zapDmg: 0.5,
  poisonTime: 3, poisonEvery: 0.75, poisonDmg: 0.5, poisonSpread: 62,
  starRadius: 30, starTurn: 3.4, starHit: 0.5, starBlock: 0.9,
};
function upN(id) { return (G.player && G.player.ups[id]) || 0; }
function synOn(id) { return !!(G.player && G.player.syn && G.player.syn[id]); }
function canHurt(e) { return !e.dead && e.state !== 'spawn' && !(e.type === 'boss' && e.bp === 'trans'); }
function nearestFoe(x, y, range, skip, test) {
  let best = null, bd = range;
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (!canHurt(e) || (skip && skip.indexOf(e) >= 0)) continue;
    const d = Math.hypot(e.x - x, e.y - 2 - y);
    if (d < bd && (!test || test(e))) { bd = d; best = e; }
  }
  return best;
}
function turnShot(b, a) {
  const sp = Math.hypot(b.vx, b.vy);
  b.vx = Math.cos(a) * sp; b.vy = Math.sin(a) * sp; b.ang = a;
}
// danno piccolo e silenzioso (veleno, scosse): niente fermo immagine ne' spinta
function chipHurt(e, dmg, ang) {
  if (!canHurt(e)) return;
  if (e.state === 'idle') e.state = 'chase';
  e.hp -= dmg; e.flash = Math.max(e.flash || 0, 0.45);
  afterDamage(e, ang || 0);
}

// ---------------- partenza ----------------
function pushShot(x, y, a, speed, o) {
  const b = Object.assign({
    x: x, y: y, px: x, py: y, vx: Math.cos(a) * speed, vy: Math.sin(a) * speed, ang: a,
    r: 2.6, dmg: 1, life: 1, pierce: 1, kind: 'bullet', hit: [], hitProps: [], knock: 40, bounce: 0, shot: true,
  }, o);
  b.pierceMax = b.pierce;
  if (synOn('cannone') && !b.shard) { b.cannon = true; b.r += 3; }
  G.pb.push(b);
  return b;
}
// un colpo di tamburo: quanti proiettili partono, da dove e con che angolo
function fireVolley(p, def, baseA, spread, o, ultimo, rollShot) {
  const mx = p.x + Math.cos(baseA) * 13, my = p.y - 5 + Math.sin(baseA) * 13;
  const twin = Math.min(2, upN('doppia')), pellets = def.pellets || 1;
  const n = pellets > 1 ? pellets + 2 * twin : 1 + twin;
  const speed = function () { return def.speed * o.spd * (0.93 + Math.random() * 0.14); };
  const wob = pellets === 1 ? (Math.random() - 0.5) * spread : 0, sp1 = speed();
  let first = null;
  for (let i = 0; i < n; i++) {
    let a = baseA + wob, x = mx, y = my;
    if (pellets > 1) a = baseA + (i / (n - 1) - 0.5) * spread + (Math.random() - 0.5) * 0.06;
    else if (n > 1) { const off = (i - (n - 1) / 2) * 7; x += -Math.sin(baseA) * off; y += Math.cos(baseA) * off; }
    const b = pushShot(x, y, a, pellets > 1 ? speed() : sp1, Object.assign({}, o.shot));
    if (pellets === 1 && twin) b.dmg *= 0.75;
    if (!first) first = b;
  }
  // Gran finale e Girandola: gli altri colpi partono a raggiera
  const rays = ultimo && synOn('finale') ? 12 : rollShot && synOn('girandola') ? 8 : 0;
  for (let i = 1; i < rays && G.pb.length < ITEM.maxShots; i++) {
    pushShot(p.x, p.y - 5, baseA + i / rays * TAU, def.speed * 0.8, { r: def.r, dmg: 1 + upN('calibro'), life: 0.7, bounce: o.shot.bounce, pierce: 1 + upN('perforante'), tuffo: rollShot });
  }
  if (rays) spawnRing(p.x, p.y - 4, 6, 120, 0.22, '255,220,120', 0.7);
  // Fiaschetta: ogni tanto un colpo porta whisky
  const flask = upN('fiaschetta');
  if (flask) {
    p.flaskN = (p.flaskN || 0) + 1;
    if (p.flaskN >= Math.max(3, 7 - flask)) { p.flaskN = 0; first.whisky = true; }
  }
}

// ---------------- volo ----------------
// Calamita, colpi di ritorno e Avvoltoi. Restituisce true se il colpo per ora non va mosso.
function steerShot(b, dt) {
  const p = G.player;
  if (b.orb) {
    b.orb.t += dt; b.orb.a += dt * 6;
    b.x = p.x + Math.cos(b.orb.a) * 26; b.y = p.y - 5 + Math.sin(b.orb.a) * 20;
    b.ang = b.orb.a + Math.PI / 2;
    b.vx = Math.cos(b.ang) * 160; b.vy = Math.sin(b.ang) * 160;
    const foe = b.orb.t > 0.35 && nearestFoe(b.x, b.y, 200, null, function (e) { return losClear(G.room, b.x, b.y, e.x, e.y - 2); });
    if (!foe && b.orb.t < 5) { b.life = 1; return true; }
    const a = foe ? Math.atan2(foe.y - 2 - b.y, foe.x - b.x) : p.aim;
    b.orb = null; b.back = false; b.spent = true; b.hit = []; b.life = 0.8; b.px = b.x; b.py = b.y;
    b.vx = Math.cos(a) * 560; b.vy = Math.sin(a) * 560; b.ang = a;
    return false;
  }
  if (b.back) {
    const dx = p.x - b.x, dy = p.y - 5 - b.y;
    if (Math.hypot(dx, dy) < 16) {
      if (synOn('avvoltoi') && G.pb.filter(function (o) { return o.orb; }).length < ITEM.maxOrbit) {
        b.orb = { a: Math.atan2(-dy, -dx), t: 0 };
        return true;
      }
      b.life = 0;
      spawnRing(p.x, p.y - 5, 3, 40, 0.12, '201,212,224', 0.5);
      return true;
    }
    turnShot(b, Math.atan2(dy, dx));
    return false;
  }
  const mag = upN('calamita') * (clockOn() ? 3 : 1);
  if (mag && b.shot) {
    const cur = Math.atan2(b.vy, b.vx);
    const foe = nearestFoe(b.x, b.y, 110 + 30 * mag, b.hit, function (e) { return Math.abs(angDiff(Math.atan2(e.y - 2 - b.y, e.x - b.x), cur)) < 1.2; });
    if (foe) {
      const d = angDiff(Math.atan2(foe.y - 2 - b.y, foe.x - b.x), cur), m = (5 + 2.5 * mag) * dt;
      turnShot(b, cur + clamp(d, -m, m));
    }
  }
  return false;
}
// Ferro di cavallo: contro un muro o a fine corsa il colpo torna dal tiratore
function comeBack(b, dt) {
  if (!b.shot || b.shard || b.back || b.spent || b.whisky || !upN('ferro')) return false;
  b.back = true; b.hit = [];
  b.x -= b.vx * (dt || 0); b.y -= b.vy * (dt || 0);
  b.x = clamp(b.x, A.x0 + 4, A.x1 - 4); b.y = clamp(b.y, A.y0 + 4, A.y1 - 4);
  b.life = 1.3; b.pierce = b.pierceMax;
  b.dmg += upN('ferro') - 1;
  if (synOn('ritorno')) { b.pierce = b.pierceMax = 99; b.dmg += 1; b.noRamp = true; }
  turnShot(b, Math.atan2(G.player.y - 5 - b.y, G.player.x - b.x));
  spawnRing(b.x, b.y, 2, 26, 0.12, '201,212,224', 0.55);
  return true;
}
function splitShot(b, skip, count) {
  if (!b.shot || b.shard) return;
  const a = Math.atan2(b.vy, b.vx), n = Math.min(4, count);
  for (let i = 0; i < n && G.pb.length < ITEM.maxShots; i++) {
    pushShot(b.x, b.y, a + (n === 1 ? 0 : (i / (n - 1) - 0.5) * 1.3), 430, { r: 1.9, dmg: Math.max(0.5, b.dmg * 0.5), life: clockOn() ? 0.75 : 0.3, kind: 'scheggia', shard: true, hit: skip ? [skip] : [], knock: 20 });
  }
}
// rimbalzo su muro o arredo
function shotBounced(b) {
  if (synOn('flipper')) splitShot(b, null, 1 + upN('punte'));
  if (synOn('linea')) {
    const foe = nearestFoe(b.x, b.y, 135);
    if (foe) zap(b.x, b.y, foe, 1, upN('telegrafo') - 1, []);
  }
}

// ---------------- impatto ----------------
function shotHit(b, e) {
  if (b.ally && upN('serpente') && !e.dead) poison(e);
  if (!b.shot) return;
  if (upN('punte')) splitShot(b, e, 1 + upN('punte'));
  if (upN('serpente') && !e.dead) poison(e);
  const wire = upN('telegrafo');
  if (wire) {
    const next = nearestFoe(e.x, e.y - 2, ITEM.zapRange, [e]);
    if (next) zap(e.x, e.y - 4, next, ITEM.zapDmg, wire - 1, [e]);
    if (wetWire()) shockPuddles(e.x, e.y, e);
  }
}
// il colpo e' finito: quello col whisky lascia la pozza
function shotEnd(b) {
  if (!b.whisky) return;
  b.whisky = false;
  if (overPit(b.x, b.y)) return;
  trimPuddles();
  spillWhisky(clamp(b.x, A.x0 + 14, A.x1 - 14), clamp(b.y, A.y0 + 12, A.y1 - 12));
  const q = G.room.puddles[G.room.puddles.length - 1];
  if (synOn('flambe')) { q.r = 36; q.burn = 4; Sfx.play('ignite'); }
  else { q.r = 26; q.auto = 1.5; }
}
function overPit(x, y) {
  const inside = function (q) { return x > q.x && x < q.x + q.w && y > q.y && y < q.y + q.h; };
  return (G.room.pits || []).some(inside) && !(G.room.bridges || []).some(inside);
}
function trimPuddles() {
  const list = G.room.puddles || (G.room.puddles = []);
  while (list.length >= ITEM.maxPuddles) list.splice(Math.max(0, list.findIndex(function (q) { return q.flame; })), 1);
}
// fiamma a terra senza whisky: esplosioni (Rogo) e capriola (Scia infernale)
function addFlame(x, y, r, burn) {
  if (!G.room || overPit(x, y)) return;
  trimPuddles();
  G.room.puddles.push({ x: x, y: y, r: r, t: 0, burn: burn, tick: 0.1, seed: Math.random() * 1000, flame: true });
}

// ---------------- scossa ----------------
function zap(x, y, e, dmg, jumps, done) {
  G.zaps = G.zaps || [];
  if (G.zaps.length >= ITEM.maxZaps) return;
  G.zaps.push({ x0: x, y0: y, x1: e.x, y1: e.y - 4, life: 0.18, max: 0.18, seed: Math.floor(Math.random() * 1e6) });
  Sfx.play('zap');
  done = done.concat(e);
  const ex = e.x, ey = e.y;
  chipHurt(e, dmg, Math.atan2(ey - y, ex - x));
  if (wetWire()) shockPuddles(ex, ey, e);
  if (jumps > 0) {
    const next = nearestFoe(ex, ey - 2, ITEM.zapRange, done);
    if (next) zap(ex, ey - 4, next, dmg, jumps - 1, done);
  }
}
// Corto circuito: la pozza conduce e fulmina tutti quelli che ci stanno dentro
function shockPuddles(x, y) {
  const list = G.room && G.room.puddles; if (!list) return;
  for (let i = 0; i < list.length; i++) {
    const q = list[i];
    if (q.flame || q.shockT > 0 || Math.hypot(q.x - x, q.y - y) > q.r + 8) continue;
    q.shockT = 0.5;
    Sfx.play('zap');
    spawnRing(q.x, q.y, 6, 110, 0.2, '143,208,255', 0.7);
    for (let k = 0; k < G.enemies.length; k++) {
      const e = G.enemies[k];
      if (Math.hypot(e.x - q.x, e.y - q.y) < q.r + e.r) chipHurt(e, 1, 0);
    }
  }
}

// ---------------- veleno ----------------
function poison(e) {
  if (!(e.poisT > 0)) e.poisTick = ITEM.poisonEvery;
  e.poisT = ITEM.poisonTime;
}
function spreadPoison(e) {
  if (!(e.poisT > 0)) return;
  e.poisT = 0;
  spawnRing(e.x, e.y - 4, 5, 150, 0.3, '140,220,90', 0.6);
  for (let i = 0; i < G.enemies.length; i++) {
    const o = G.enemies[i];
    if (o !== e && canHurt(o) && Math.hypot(o.x - e.x, o.y - e.y) < ITEM.poisonSpread) poison(o);
  }
}
// Gas di palude: chi e' avvelenato e prende fuoco esplode
function gasBlast(e) {
  e.poisT = 0;
  spawnRing(e.x, e.y - 4, 8, 210, 0.3, '160,230,90', 0.8);
  boomStrike({ x: e.x, y: e.y, r: 46, friendly: true });
}

// ---------------- ogni fotogramma ----------------
function starCount() { return Math.min(3, upN('stella')); }
function starPos(p, i) {
  const a = (p.starA || 0) + i / starCount() * TAU;
  return { x: p.x + Math.cos(a) * ITEM.starRadius, y: p.y - 4 + Math.sin(a) * ITEM.starRadius };
}
function updateStars(p, dt) {
  const n = starCount();
  if (!n) return;
  p.starA = (p.starA || 0) + dt * ITEM.starTurn;
  p.starCD = p.starCD || [0, 0, 0];
  for (let i = 0; i < n; i++) {
    const s = starPos(p, i);
    if (p.starCD[i] > 0) p.starCD[i] -= dt;
    for (let k = 0; k < G.enemies.length; k++) {
      const e = G.enemies[k];
      if (!canHurt(e) || e.starT > 0 || Math.hypot(e.x - s.x, e.y - 2 - s.y) > e.r + 7) continue;
      e.starT = ITEM.starHit;
      hitEnemy(e, { dmg: 1, vx: e.x - p.x, vy: e.y - p.y, knock: 60, x: s.x, y: s.y, r: 4, noShield: true, kind: 'heavy', friendly: true });
    }
    for (let k = G.eb.length - 1; k >= 0 && !(p.starCD[i] > 0); k--) {
      const b = G.eb[k];
      if (Math.hypot(b.x - s.x, b.y - s.y) > b.r + 8) continue;
      G.eb.splice(k, 1);
      p.starCD[i] = ITEM.starBlock;
      Sfx.play('clank');
      spawnRing(s.x, s.y, 3, 46, 0.16, '255,227,106', 0.8);
      if (synOn('mittente')) {
        const foe = nearestFoe(s.x, s.y, 420);
        const a = foe ? Math.atan2(foe.y - 2 - s.y, foe.x - s.x) : Math.atan2(-b.vy, -b.vx);
        pushShot(s.x, s.y, a, 480, { dmg: 2, kind: 'heavy' });
      }
    }
  }
}
function updateItems(dt) {
  const p = G.player;
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (e.starT > 0) e.starT -= dt;
    if (e.dead || !(e.poisT > 0)) continue;
    e.poisT -= dt; e.poisTick -= dt;
    if (Math.random() < dt * 5) spawnSpark(e.x + (Math.random() - 0.5) * 12, e.y - 8, 0, -20, '#9be05a', 0.4, 2);
    if (e.poisTick <= 0) { e.poisTick += ITEM.poisonEvery; chipHurt(e, ITEM.poisonDmg * Math.max(1, upN('serpente')), -Math.PI / 2); }
  }
  if (G.zaps) for (let i = G.zaps.length - 1; i >= 0; i--) { G.zaps[i].life -= dt; if (G.zaps[i].life <= 0) G.zaps.splice(i, 1); }
  const pud = (G.room && G.room.puddles) || [];
  for (let i = 0; i < pud.length; i++) if (pud[i].shockT > 0) pud[i].shockT -= dt;
  if (!p || p.dead) return;
  updateStars(p, dt);
  // Scia infernale: la capriola lascia fuoco
  if (p.rollT > 0 && synOn('scia')) {
    if (!p.trail || Math.hypot(p.x - p.trail.x, p.y - p.trail.y) > 18) { p.trail = { x: p.x, y: p.y }; addFlame(p.x, p.y + 4, 15, 1.8); }
  } else p.trail = null;
}
// Candelotto con Lazo: prima di scoppiare risucchia i banditi. true = la miccia brucia ancora
function pullBeforeBoom(b, dt) {
  if (!b.friendly || !synOn('pacco')) return false;
  if (b.fuse === undefined) { b.fuse = 0.5; Sfx.play('trap'); }
  b.fuse -= dt;
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (!canHurt(e) || e.type === 'boss') continue;
    const dx = b.tx - e.x, dy = b.ty - e.y, d = Math.hypot(dx, dy) || 1;
    if (d > 105 || d < 10) continue;
    e.kx = dx / d * 190; e.ky = dy / d * 190;
  }
  return b.fuse > 0;
}
// Ultimo respiro: una volta per piano il colpo mortale lascia 1 vita
function lastBreath(p) {
  if (!synOn('respiro') || p.breathFloor === G.floor) return false;
  p.breathFloor = G.floor;
  p.hp = 1; p.iframe = 2; p.hurtGlow = true;
  Sfx.play('synergy');
  addText(p.x, p.y - 34, 'ULTIMO RESPIRO!', '#ff8a8a', 1.4);
  spawnRing(p.x, p.y - 4, 8, 170, 0.45, '255,120,110', 0.8);
  G.eb = [];
  return true;
}
