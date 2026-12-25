'use strict';
/* ============================================================
   NOONFIRE - melee.js
   Il fendente del machete: un arco davanti all'eroe che ferisce, rompe e taglia i proiettili.
   Il danno passa dalle stesse funzioni dei colpi, cosi' gli oggetti valgono anche qui;
   quelli nati per i proiettili (Rimbalzo, Calamita, Ferro, Canna doppia, Traforo) hanno un effetto loro.
   ============================================================ */
const BLADE = { time: 0.14, half: 65 * Math.PI / 180, reachUp: 8, lunge: 230, lungeRange: 30, backDelay: 0.16 };

function primDef(p) { return DATA.WEAPONS[p.wep.primary.id]; }
function inArc(bl, dx, dy, r) {
  const d = Math.hypot(dx, dy);
  if (d - r > bl.reach) return false;
  if (bl.full) return true;
  const slack = Math.atan2(r, Math.max(1, d)), a = Math.atan2(dy, dx);
  return Math.abs(angDiff(a, bl.ang)) < bl.half + slack || (bl.back && Math.abs(angDiff(a, bl.ang + Math.PI)) < bl.half + slack);
}
// o: pierce, ultimo, rollShot
function swingBlade(p, def, dmg, o) {
  let ang = p.aim;
  const reach = def.reach + BLADE.reachUp * o.pierce + (synOn('cannone') ? 6 : 0);
  // Calamita: un passo svelto verso il bandito appena fuori portata
  const mag = upN('calamita');
  if (mag && p.rollT <= 0) {
    const foe = nearestFoe(p.x, p.y - 2, reach + BLADE.lungeRange + 15 * mag, null, function (e) {
      return Math.abs(angDiff(Math.atan2(e.y - p.y, e.x - p.x), ang)) < 0.8 && losClear(G.room, p.x, p.y - 3, e.x, e.y - 2);
    });
    if (foe) {
      ang = Math.atan2(foe.y - p.y, foe.x - p.x);
      if (Math.hypot(foe.x - p.x, foe.y - p.y) > reach) { p.kx += Math.cos(ang) * BLADE.lunge; p.ky += Math.sin(ang) * BLADE.lunge; }
    }
  }
  p.bladeSide = -(p.bladeSide || -1);
  p.blade = {
    t: BLADE.time, ang: ang, half: BLADE.half, reach: reach, side: p.bladeSide, back: upN('doppia') > 0,
    full: (o.ultimo && synOn('finale')) || (o.rollShot && synOn('girandola')),
  };
  cutArc(p, def, p.blade, dmg, o.rollShot);
  // Ferro di cavallo: la lama torna indietro
  const ferro = upN('ferro');
  p.recut = ferro ? { t: BLADE.backDelay, dmg: dmg * 0.5 * ferro * (synOn('ritorno') ? 2 : 1), def: def } : null;
  // Fiaschetta: ogni tanto la lama lascia whisky in punta
  const flask = upN('fiaschetta');
  if (flask) {
    p.flaskN = (p.flaskN || 0) + 1;
    if (p.flaskN >= Math.max(3, 7 - flask)) { p.flaskN = 0; shotEnd({ whisky: true, x: p.x + Math.cos(ang) * reach, y: p.y + Math.sin(ang) * reach }); }
  }
}
function cutArc(p, def, bl, dmg, rollShot) {
  const room = G.room, foes = G.enemies.slice(), walls = { visStatic: room.visStatic, dyn: [] };
  for (let i = 0; i < foes.length; i++) {
    const e = foes[i], dx = e.x - p.x, dy = e.y - p.y;
    if (!canHurt(e) || !inArc(bl, dx, dy, e.r) || !losClear(room, p.x, p.y - 3, e.x, e.y - 2)) continue;
    const a = Math.atan2(dy, dx), behind = bl.back && !bl.full && Math.cos(angDiff(a, bl.ang)) < 0;
    const hit = {
      x: e.x - Math.cos(a) * e.r, y: e.y - 2 - Math.sin(a) * e.r, vx: Math.cos(a), vy: Math.sin(a), ang: a,
      r: def.r, dmg: dmg * (behind ? 0.75 : 1), pierce: 1, pierceMax: 1, kind: 'blade', shot: true, tuffo: rollShot, knock: def.knock, hit: [],
    };
    const res = hitEnemy(e, hit);
    if (res !== false && res !== 'blocked') shotHit(hit, e);
  }
  const props = room.dyn.slice();
  for (let i = 0; i < props.length; i++) {
    const pr = props[i];
    if (pr.state === 'broken') continue;
    const c = dynCenter(pr), dx = c.x - p.x, dy = c.y - p.y;
    if (!inArc(bl, dx, dy, dynApproxR(pr) * 0.6) || !losClear(walls, p.x, p.y - 3, c.x, c.y)) continue;
    const a = Math.atan2(dy, dx);
    if (pr.big) damageProp(pr, synOn('cannone') ? 99 : dmg, a);
    else if (pr.kind === 'bottle') breakSmall(pr);
    else damageSmall(pr, a, false);
  }
}
// la lama taglia i proiettili per tutta la durata del gesto
function updateBlade(p, dt) {
  const rc = p.recut;
  if (rc) {
    rc.t -= dt;
    if (rc.t <= 0) {
      p.recut = null;
      p.bladeSide = -p.bladeSide;
      p.blade = Object.assign({}, p.blade || { ang: p.aim, half: BLADE.half, reach: rc.def.reach }, { t: BLADE.time, side: p.bladeSide });
      Sfx.play('slash');
      cutArc(p, rc.def, p.blade, rc.dmg, false);
    }
  }
  const bl = p.blade;
  if (!bl) return;
  for (let i = G.eb.length - 1; i >= 0 && bl.t > 0; i--) {
    const b = G.eb[i];
    if (!inArc(bl, b.x - p.x, b.y - (p.y - 3), b.r + 3)) continue;
    G.eb.splice(i, 1);
    Sfx.play('clank');
    spawnRing(b.x, b.y, 2, 40, 0.14, '234,242,255', 0.8);
    // Rimbalzo: il proiettile tagliato torna a chi l'ha sparato
    if (upN('rimbalzo')) {
      const foe = nearestFoe(b.x, b.y, 420), a = foe ? Math.atan2(foe.y - 2 - b.y, foe.x - b.x) : Math.atan2(-b.vy, -b.vx);
      pushShot(b.x, b.y, a, 480, { dmg: upN('rimbalzo'), kind: 'heavy' });
    }
  }
  bl.t -= dt;
  // la forma resta finche' un ritorno in attesa ne ha bisogno
  if (bl.t <= 0 && !p.recut) p.blade = null;
}
// quanto e' ruotata la lama rispetto alla mira, da un lato all'altro dell'arco
function bladeSwing(p) {
  const bl = p.blade;
  if (!bl || bl.t <= 0) return 0;
  const k = clamp(1 - bl.t / BLADE.time, 0, 1), q = 1 - (1 - k) * (1 - k);
  return angDiff(bl.ang, p.aim) + bl.side * (bl.full ? Math.PI : bl.half) * (2 * q - 1);
}
