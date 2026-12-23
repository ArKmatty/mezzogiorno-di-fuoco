'use strict';
/* MEZZOGIORNO DI FUOCO - chars.js
   Personaggi in vista 3/4: in piedi, con faccia, busto e gambe. Sostituisce i disegni
   dall'alto di art.js mantenendo le stesse chiamate (ART.drawGunslinger, drawDog, ...).
   Origine = centro della hitbox; i piedi poggiano a y = +8. */
(function () {
  const INK = '#120a0a';
  // le primitive originali: i colori dei personaggi non passano dal tema dell'interfaccia
  const rect = ART.rect;
  const r = (g, x, y, w, h, c) => rect(g, x, y, w, h, c);
  const el = (g, x, y, rx, ry, c) => ART.ell(g, x, y, rx, ry, c);
  // forme con contorno d'inchiostro: la sagoma resta leggibile anche sul pavimento scuro
  const box = (g, x, y, w, h, c) => { r(g, x - 1, y - 1, w + 2, h + 2, INK); r(g, x, y, w, h, c); };
  const orb = (g, x, y, rx, ry, c) => { el(g, x, y, rx + 1, ry + 1, INK); el(g, x, y, rx, ry, c); };

  // cappello, maschera e dettagli per tipo di personaggio
  const LOOK = {
    hero: { hat: 'cowboy', feather: true, scarf: true },
    pistolero: { hat: 'cowboy', mask: '#d8352f' },
    melee: { hat: 'bowler', scar: true },
    cecchino: { hat: 'flat', duster: true, lens: true },
    scudiero: { hat: 'bowler', wide: 2 },
    piromane: { hat: 'band', goggles: true, apron: '#6b3f22' },
    dinamitardo: { hat: 'bowler', sticks: true },
    bandolero: { hat: 'sombrero', belt: true, mask: '#e0b43a' },
    tiratore: { hat: 'top', mask: '#3f6fb0' },
    jefe: { hat: 'sombrero', belt: true, mustache: true, wide: 2 },
    reverendo: { hat: 'top', duster: true, collar: true },
    cuervo: { hat: 'hood', duster: true, beak: true },
    verdugo: { hat: 'hood', eyes: '#ff4a3a', wide: 3 },
    viejo: { hat: 'flat', mustache: true },
    roco: { hat: 'band', apron: '#4a3524', wide: 2 },
    rosa: { hat: 'sombrero', feather: true },
    piano: { hat: 'bowler', collar: true },
  };
  const GUN = { melee: 'blade', cecchino: 'rifle', tiratore: 'rifle', dinamitardo: 'bomb', piromane: 'bottle', scudiero: 'none', verdugo: 'blade', viejo: 'none', roco: 'none', rosa: 'none', piano: 'none' };

  function legs(g, P, s) {
    const step = s.moving ? Math.sin(s.walk) : 0;
    [[-4, step], [1, -step]].forEach(([x, k]) => {
      const lift = Math.max(0, k) * 2;
      box(g, x, 1 - lift, 3, 5, P.baseDk);
      box(g, x - (x < 0 ? 1 : 0), 6 - lift, 4, 2, P.boot);
      r(g, x, 6 - lift, 2, 1, P.bootHi);
    });
  }
  function torso(g, P, L, back, bob) {
    const w = 11 + (L.wide || 0), x = -Math.floor(w / 2);
    box(g, x, -7 + bob, w, 9, P.cloth);
    r(g, x, -7 + bob, w, 2, P.clothHi);
    r(g, x + w - 3, -5 + bob, 3, 7, P.clothDk);
    if (L.duster) { box(g, x, 1 + bob, 3, 4, P.cloth); box(g, x + w - 3, 1 + bob, 3, 4, P.clothDk); }
    r(g, x, -1 + bob, w, 1, INK);
    r(g, -1, -1 + bob, 2, 1, P.gold);
    if (back) return;
    r(g, -2, -6 + bob, 4, 5, P.base);
    if (L.apron) r(g, -3, -3 + bob, 6, 6, L.apron);
    if (L.belt) for (let i = 0; i < 6; i++) r(g, x + 1 + i * 1.7, -6 + i + bob, 2, 2, i % 2 ? P.gold : P.boot);
    if (L.sticks) for (let i = 0; i < 3; i++) { r(g, -4 + i * 3, -5 + bob, 2, 4, '#e0433f'); r(g, -4 + i * 3, -6 + bob, 1, 1, '#ffd76a'); }
    if (L.collar) { r(g, -2, -7 + bob, 4, 2, '#f2ead8'); r(g, 0, -4 + bob, 1, 4, P.gold); r(g, -1, -3 + bob, 3, 1, P.gold); }
  }
  function head(g, P, L, face, dir, bob) {
    const y = -11.5 + bob;
    orb(g, 0, y, 4.5, 4, L.hat === 'hood' ? P.hat : face === 'back' ? P.hatDk : P.skin);
    if (face !== 'back') {
      const ex = face === 'side' ? dir * 2 : 0;
      if (L.hat === 'hood') {
        el(g, ex, y + 0.5, 3, 2.6, INK);
        if (L.beak) { box(g, ex + (dir > 0 ? 0 : -5), y, 5, 2, '#e8ddc0'); r(g, ex - 1, y - 1, 1, 1, '#ffd76a'); }
        else { r(g, ex - 2, y, 1, 1, L.eyes || '#ffd76a'); r(g, ex + 1, y, 1, 1, L.eyes || '#ffd76a'); }
      } else {
        if (face === 'front') { r(g, -2, y - 1, 1, 2, INK); r(g, 2, y - 1, 1, 2, INK); } else r(g, ex, y - 1, 1, 2, INK);
        if (L.mask) { r(g, -4, y + 1, 9, 3, L.mask); r(g, -1, y + 4, 3, 1, L.mask); }
        if (L.mustache) { r(g, ex - 3, y + 1, 7, 2, '#2a140c'); }
        if (L.scar) r(g, ex + 1, y, 1, 3, '#a83a34');
        if (L.goggles) { r(g, -4, y - 2, 9, 3, INK); r(g, ex - 3, y - 1, 2, 1, '#ffb347'); r(g, ex + 1, y - 1, 2, 1, '#ffb347'); }
        if (L.lens) { r(g, ex + 1, y - 2, 3, 3, P.gold); r(g, ex + 2, y - 1, 1, 1, '#bfefff'); }
      }
    }
    hat(g, P, L, y - 3);
  }
  function hat(g, P, L, y) {
    const k = L.hat;
    if (k === 'hood') { orb(g, 0, y, 5, 2.5, P.hat); box(g, -1, y - 4, 3, 2, P.hat); return; }
    if (k === 'band') { box(g, -4, y - 1, 9, 2, P.cloth); box(g, 4, y, 3, 2, P.clothDk); return; }
    const brim = k === 'sombrero' ? 11 : k === 'flat' ? 9 : k === 'bowler' || k === 'top' ? 6 : 8;
    const high = k === 'top' ? 8 : k === 'sombrero' ? 6 : k === 'flat' ? 3 : 5;
    orb(g, 0, y, brim, k === 'sombrero' ? 2.5 : 1.8, P.hat);
    r(g, -brim + 2, y - 1, brim, 1, P.hatHi);
    if (k === 'bowler') orb(g, 0, y - 2, 4, 3, P.hat);
    else box(g, -4, y - high, 8, high, P.hat);
    r(g, -4, y - high + (k === 'bowler' ? 1 : 0), 3, 1, P.hatHi);
    r(g, -4, y - 2, 8, 1, P.band);
    if (L.feather) { r(g, 4, y - 6, 2, 5, '#e84c3e'); r(g, 5, y - 8, 2, 3, '#ff7a5c'); }
  }
  function scarf(g, P, dir, t, moving) {
    for (let i = 0; i < 6; i++) {
      const wave = Math.sin(t * (moving ? 12 : 4) - i) * (moving ? 1.4 : 0.6);
      box(g, -dir * (4 + i * 2), -8 + wave + i * 0.4, 2, i < 4 ? 3 : 2, i < 4 ? P.cloth : P.clothHi);
    }
  }
  // arma impugnata, ruotata verso la mira
  function weapon(g, P, kind, aim, recoil) {
    if (kind === 'none') return;
    g.save();
    g.translate(0, -3);
    g.rotate(aim);
    if (Math.cos(aim) < 0) g.scale(1, -1);
    const x = 7 - recoil;
    if (kind === 'rifle') { box(g, x - 3, -1, 6, 3, '#7a4a28'); box(g, x + 3, -1, 11, 2, '#aab2bd'); }
    else if (kind === 'blade') { box(g, x, -1, 3, 2, '#7a4a28'); box(g, x + 3, -3, 10, 3, '#d6dde6'); r(g, x + 3, -3, 10, 1, '#ffffff'); }
    else if (kind === 'bomb') { orb(g, x + 3, -1, 3.5, 3.5, '#35323c'); r(g, x + 3, -7, 1, 3, '#c89a5a'); r(g, x + 3, -8, 2, 2, '#ffd76a'); }
    else if (kind === 'bottle') { box(g, x, -2, 6, 4, '#4f8a4a'); box(g, x + 6, -1, 2, 2, '#d8c8a0'); r(g, x + 8, -3, 3, 3, '#ff8a2a'); }
    else { box(g, x, -2, 4, 3, '#aab2bd'); box(g, x + 4, -2, 5, 2, '#d6dde6'); box(g, x, 1, 2, 3, '#7a4a28'); }
    orb(g, x, 0.5, 1.8, 1.8, P.skin);
    g.restore();
  }

  // scudo dello Scudiero: l'immagine arriva dal set del nemico (s.arm), assente quando e' abbassato
  function shield(g, s) {
    g.save();
    g.translate(Math.cos(s.aim), -3);
    g.rotate(s.aim);
    g.drawImage(s.arm, -32, -32, 64, 64);
    g.restore();
  }

  function gunslinger(g, s, P) {
    const kind = P.kind || 'pistolero', L = LOOK[kind] || LOOK.pistolero;
    const ax = Math.cos(s.aim), ay = Math.sin(s.aim);
    const face = ay > 0.5 ? 'front' : ay < -0.5 ? 'back' : 'side', dir = ax < 0 ? -1 : 1;
    const bob = s.moving ? -Math.abs(Math.round(Math.sin(s.walk))) : 0;
    const gun = () => weapon(g, P, GUN[kind] || 'revolver', s.aim, s.recoil || 0);
    if (face === 'back') gun();
    if (L.scarf && face !== 'back') scarf(g, P, dir, s.t || 0, s.moving);
    legs(g, P, s);
    torso(g, P, L, face === 'back', bob);
    box(g, dir > 0 ? -8 - (L.wide || 0) / 2 : 6 + (L.wide || 0) / 2, -6 + bob, 2, 6, P.clothDk);
    head(g, P, L, face, dir, bob);
    if (L.scarf && face === 'back') scarf(g, P, dir, s.t || 0, s.moving);
    if (face !== 'back') gun();
    if (kind === 'scudiero' && s.arm) shield(g, s);
  }

  // bruto e Toro: spalle enormi, testa bassa con le corna
  function brute(g, s, P) {
    const ax = Math.cos(s.aim), ay = Math.sin(s.aim), dir = ax < 0 ? -1 : 1, lean = s.windup ? dir * 2 : 0;
    const step = s.moving ? Math.sin(s.walk) * 1.5 : 0;
    box(g, -7, 1 - Math.max(0, step), 5, 7, P.hideDk);
    box(g, 2, 1 - Math.max(0, -step), 5, 7, P.hideDk);
    orb(g, lean, -5, 11, 8, P.hide);
    el(g, lean - 2, -8, 7, 3, P.hideHi);
    orb(g, lean - 11, -1, 3.5, 5, P.hideHi);
    orb(g, lean + 11, -1, 3.5, 5, P.hideHi);
    const hx = lean + ax * 3, hy = -11 + Math.max(0, ay) * 3;
    orb(g, hx, hy, 5, 4.5, P.hideHi);
    [-1, 1].forEach((k) => { box(g, hx + k * 5 - 1, hy - 4, 3, 2, '#efe3c0'); box(g, hx + k * 7 - 1, hy - 7, 2, 4, '#efe3c0'); });
    if (ay > -0.5) { r(g, hx - 3, hy - 1, 2, 2, '#ff4a3a'); r(g, hx + 1, hy - 1, 2, 2, '#ff4a3a'); r(g, hx - 1, hy + 2, 3, 2, '#d8b84a'); }
  }

  // cane e coyote di profilo
  function dog(g, s, P) {
    const dir = Math.cos(s.aim) < 0 ? -1 : 1, run = s.moving ? Math.sin(s.walk * 1.4) * 2 : 0;
    const body = P.fur, hi = P.furHi, dk = P.furDk;
    g.save();
    g.scale(dir, 1);
    [[-7, run], [-3, -run], [3, -run], [6, run]].forEach(([x, k]) => box(g, x + k, 2, 2, 6, dk));
    orb(g, -1, 0, 8, 4.5, body);
    el(g, -2, -2, 6, 1.8, hi);
    box(g, -11, -4 + Math.sin(s.t * 9), 4, 2, body);
    orb(g, 8, -4, 4, 3.5, body);
    box(g, 10, -3, 5, 3, hi);
    r(g, 14, -3, 1, 1, INK);
    box(g, 6, -10, 2, 4, dk);
    box(g, 9, -9, 2, 3, dk);
    r(g, 9, -5, 2, 1, s.mad ? '#ff4a3a' : '#ffd76a');
    if (s.mad) { r(g, 11, 0, 4, 1, '#ffffff'); }
    g.restore();
  }

  // cavaliere: cavallo di profilo e bandito in sella
  function rider(g, s, P, HP) {
    const dir = Math.cos(s.aim) < 0 ? -1 : 1, run = s.moving ? Math.sin(s.walk) * 2.5 : 0;
    const body = HP.fur, hi = HP.furHi, dk = HP.furDk;
    g.save();
    g.scale(dir, 1);
    [[-9, run], [-5, -run], [5, -run], [9, run]].forEach(([x, k]) => { box(g, x + k, 2, 2, 8, dk); r(g, x + k, 9, 2, 1, INK); });
    orb(g, 0, 0, 12, 6, body);
    el(g, -2, -3, 9, 2, hi);
    box(g, -15, -3, 3, 9, dk);
    box(g, 9, -10, 5, 9, body);
    orb(g, 14, -11, 4, 3, body);
    box(g, 16, -10, 4, 3, hi);
    box(g, 11, -16, 2, 3, dk);
    box(g, 8, -11, 2, 8, dk);
    r(g, 15, -12, 1, 1, INK);
    g.restore();
    g.save();
    g.translate(-dir * 2, -9);
    const L = LOOK.pistolero;
    torso(g, P, L, false, 0);
    head(g, P, L, 'side', dir, 0);
    weapon(g, P, 'revolver', s.aim, 0);
    g.restore();
  }

  // ogni palette ricorda a chi appartiene
  Object.keys(ART.BANDIT_SETS).forEach((type) => ART.BANDIT_SETS[type].forEach((set) => (set.pal.kind = type)));
  Object.keys(ART.BOSS_SETS).forEach((id) => (ART.BOSS_SETS[id].pal.kind = id));
  ART.HERO_PAL.kind = 'hero';
  // i boss vestono di scuro: stoffe schiarite per staccarli dal pavimento
  const lift = (col) => '#' + [1, 3, 5].map((i) => Math.round(parseInt(col.slice(i, i + 2), 16) * 0.65 + 255 * 0.35).toString(16).padStart(2, '0')).join('');
  ['reverendo', 'cuervo', 'verdugo'].forEach((id) => {
    const set = ART.BOSS_SETS[id];
    if (set) ['cloth', 'clothHi', 'clothDk', 'hat', 'hatHi'].forEach((k) => (set.pal[k] = lift(set.pal[k])));
  });
  const makeHeroSet = ART.makeHeroSet;
  ART.makeHeroSet = (pal) => makeHeroSet(Object.assign({}, pal, { kind: 'hero' }));
  ART.drawGunslinger = gunslinger;
  ART.drawBrute = brute;
  ART.drawDog = dog;
  ART.drawRider = rider;
  ART.drawFoeWeapon = weapon;
  ART.drawShield = shield;
})();
