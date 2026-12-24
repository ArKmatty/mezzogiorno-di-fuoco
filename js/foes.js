/* Sprite di nemici, animali e boss caricati da assets/sprites/<id>.png.
   I riquadri di ritaglio stanno in sprite-manifest.js (node scripts/sprites.js).
   Senza file, o finche' l'immagine non e' pronta, resta il disegno a codice. */
(function () {
  // rows = altezza in pixel "veri" della prima vista; px = pixel del canvas per ogni pixel vero
  const SPEC = {
    melee: { rows: 64, px: 2 }, cecchino: { rows: 64, px: 2 }, scudiero: { rows: 63, px: 2 },
    piromane: { rows: 61, px: 2 }, dinamitardo: { rows: 64, px: 2 }, bandolero: { rows: 64, px: 2 },
    tiratore: { rows: 64, px: 2 },
    jefe: { rows: 64, px: 2.25 }, reverendo: { rows: 64, px: 2.25 }, cuervo: { rows: 64, px: 2.25 },
    verdugo: { rows: 63, px: 2.375 }, toro: { rows: 128, px: 1.35 },
    cane: { rows: 60, px: 1.5 }, lupo: { rows: 54, px: 1.5 }, cavaliere: { rows: 123, px: 1.5 },
    caricatore: { rows: 76, px: 2 },
    // armi facoltative: width = larghezza finale in pixel
    arma_doppietta: { width: 69 }, arma_longcolt: { width: 50 }, arma_winchester: { width: 69 },
    arma_gemelli: { width: 42 }, arma_cannotto: { width: 50 }, arma_machete: { width: 56 },
  };
  const FEET = 8;
  // scala del contesto anche se e' ruotato: leggere solo "a" ingigantiva armi e sprite in rotazione
  const scaleOf = (g) => { const m = g.getTransform(); return Math.hypot(m.a, m.b) || 1; };
  const views = {}; // id -> [canvas ridotti alla grandezza vera]

  const blocks = {}; // id -> pixel del file per ogni pixel vero
  function bake(img, rects, spec, fixed) {
    const block = fixed || (spec.width ? rects[0][2] / spec.width : rects[0][3] / spec.rows);
    return rects.map(([x, y, w, h]) => {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w / block)); c.height = Math.max(1, Math.round(h / block));
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
      return c;
    });
  }
  // animazioni facoltative: <id>_<nome>.png = una o piu' figure di profilo rivolte a destra,
  // disegnate alla stessa scala di <id>.png. Si caricano in views[id].anims[nome].
  const waiting = {};
  function attach(base, anim, img, rects) {
    if (!views[base]) { (waiting[base] = waiting[base] || []).push([anim, img, rects]); return; }
    (views[base].anims = views[base].anims || {})[anim] = bake(img, rects, SPEC[base], blocks[base]);
  }
  const manifest = typeof SPRITE_MANIFEST !== 'undefined' ? SPRITE_MANIFEST : {};
  Object.keys(manifest).forEach((id) => {
    const ent = manifest[id];
    if (ent.base ? !SPEC[ent.base] : !SPEC[id]) return;
    const img = new Image();
    img.onload = () => {
      if (ent.base) { attach(ent.base, ent.anim, img, ent.rects); return; }
      const spec = SPEC[id];
      blocks[id] = spec.width ? ent.rects[0][2] / spec.width : ent.rects[0][3] / spec.rows;
      views[id] = bake(img, ent.rects, spec);
      (waiting[id] || []).forEach((w) => attach(id, w[0], w[1], w[2]));
      delete waiting[id];
      // le armi entrano nello stesso archivio di revolver e carabina
      if (spec.width) ART.SPRITE_IMG[id] = Object.assign(views[id][0], { complete: true, naturalWidth: views[id][0].width });
    };
    img.src = ent.file;
  });
  // frame di camminata o attacco, se qualcuno li ha aggiunti
  function animFrame(id, s) {
    const a = views[id].anims;
    if (!a) return null;
    if (a.attack && s.recoil > 0.5) return a.attack[Math.min(a.attack.length - 1, Math.floor((1 - Math.min(1, s.recoil / 4.5)) * a.attack.length))];
    if (a.walk && s.moving) return a.walk[Math.floor(Math.abs(s.walk || 0) / (Math.PI * 2) * a.walk.length) % a.walk.length];
    return null;
  }

  const tints = new WeakMap();
  function tint(src, color) {
    const col = color || '#ffffff';
    let byCol = tints.get(src);
    if (!byCol) { byCol = {}; tints.set(src, byCol); }
    let c = byCol[col];
    if (!c) {
      c = document.createElement('canvas'); c.width = src.width; c.height = src.height;
      const g = c.getContext('2d');
      g.drawImage(src, 0, 0);
      g.globalCompositeOperation = 'source-in'; g.fillStyle = col; g.fillRect(0, 0, c.width, c.height);
      byCol[col] = c;
    }
    return c;
  }
  const isFlash = (c) => c === '#ffffff';
  const tintOf = (P) => P.tint || (isFlash(P.cloth) ? '#ffffff' : null);

  // disegna una vista con i piedi su FEET e la base centrata sull'origine
  function blit(g, id, index, tc, mirror, lift, feet, parts, anchor) {
    const k = scaleOf(g), px = SPEC[id].px;
    const src = typeof index === 'number' ? views[id][index] : index, im = tc ? tint(src, tc) : src;
    const w = (im.width * px) / k, h = (im.height * px) / k;
    g.save();
    g.imageSmoothingEnabled = false;
    if (mirror) g.scale(-1, 1);
    const top = (feet === undefined ? FEET : feet) - h;
    if (parts && parts.anim && !parts.corpse) ART.drawBody(g, im, w, h, top, px / k, parts);
    // con anchor il bordo destro (muso) resta fermo anche se la coda cambia la larghezza
    else g.drawImage(im, anchor ? (anchor * px) / k / 2 - w : -w / 2, top - lift, w, h);
    g.restore();
  }
  const bobOf = (g, s, px) => (s.moving && Math.sin(s.walk * 2) > 0 ? px / (scaleOf(g)) : 0);

  // arma in mano all'altezza del fianco: questi sprite hanno gia' le braccia disegnate
  const WEAPON = { melee: 'blade', dinamitardo: 'bomb', piromane: 'bottle', verdugo: 'blade', cecchino: 'rifle', tiratore: 'rifle' };
  function hold(g, s, P, id, tc, hx, hy) {
    const kind = WEAPON[id] || 'revolver';
    const name = kind === 'rifle' ? 'carabina' : kind === 'revolver' ? 'revolver' : kind === 'blade' ? 'arma_machete' : null;
    const img = name && ART.SPRITE_IMG[name];
    g.save();
    g.translate(hx, hy);
    if (img && img.complete && img.naturalWidth) {
      const k = scaleOf(g), w = img.width / k, h = img.height / k;
      g.rotate(s.aim);
      if (Math.cos(s.aim) < 0) g.scale(1, -1);
      const long = name === 'carabina';
      // punto dell'impugnatura, in frazioni dell'immagine
      const gx = name === 'arma_machete' ? 0.14 : long ? 0.34 : 0.16, gy = name === 'arma_machete' ? 0.5 : long ? 0.55 : 0.68;
      g.drawImage(tc ? tint(img, tc) : img, -(s.recoil || 0) - w * gx, -h * gy, w, h);
      if (!tc && kind !== 'blade') ART.muzzleFlash(g, s, -(s.recoil || 0) + w * (1 - gx), -h * gy + h * 0.25);
    } else {
      // i disegni a codice hanno pixel piu' grossi: ridotti per stare in proporzione
      g.scale(0.65, 0.65);
      g.translate(-Math.cos(s.aim) * 5, 3 - Math.sin(s.aim) * 5);
      ART.drawFoeWeapon(g, P, kind, s.aim, s.recoil || 0);
    }
    g.restore();
  }

  const gunslinger = ART.drawGunslinger;
  ART.drawGunslinger = function (g, s, P) {
    const id = P.kind;
    if (s.hero || (!s.corpse && ART.framesReady(id)) || !SPEC[id] || !views[id] || views[id].length < 3) return gunslinger(g, s, P);
    const ax = Math.cos(s.aim), ay = Math.sin(s.aim), dir = ax < 0 ? -1 : 1;
    const view = ay > 0.5 ? 0 : ay < -0.5 ? 2 : 1; // fronte, lato destro, retro
    const tc = tintOf(P), px = SPEC[id].px;
    const k = scaleOf(g);
    const hand = () => {
      if (id === 'scudiero') { if (s.arm) { g.save(); g.scale(0.7, 0.7); ART.drawShield(g, s); g.restore(); } return; }
      const half = (views[id][view].width * px) / k / 2;
      // il machete si impugna nella mano avanti
      const side = WEAPON[id] === 'blade' && ART.SPRITE_IMG.arma_machete ? 8 : 3;
      hold(g, s, P, id, tc, view === 1 ? dir * side : dir * half * 0.7, FEET - ((WEAPON[id] === 'blade' ? 21 : 17) * px) / k + ART.breathOf(s, px / k));
    };
    // morto: l'arma vola via girando
    if (s.corpse) {
      blit(g, id, view, tc, view === 1 && ax < 0, 0);
      const q = Math.min(1, s.corpseT / 0.45);
      g.save();
      g.translate(-dir * (6 + 20 * q), 4 - Math.sin(q * Math.PI) * 22);
      g.rotate(q * 9);
      hold(g, { aim: 0, recoil: 0 }, P, id, tc, 0, 0);
      g.restore();
      return;
    }
    if (view === 2) hand();
    const frame = view === 1 ? animFrame(id, s) : null;
    blit(g, id, frame || view, tc, view === 1 && ax < 0, frame ? 0 : bobOf(g, s, px), undefined, frame ? null : s);
    if (view !== 2) hand();
  };

  const brute = ART.drawBrute;
  ART.drawBrute = function (g, s, P) {
    const id = P.kind;
    if (id === 'caricatore' && s.foe && !s.corpse && ART.framesReady(id)) return ART.drawCharger(g, s, tintOf(P));
    if ((id !== 'toro' && id !== 'caricatore') || !views[id] || views[id].length < 3) return brute(g, s, P);
    const ax = Math.cos(s.aim), ay = Math.sin(s.aim);
    const view = ay > 0.5 ? 0 : ay < -0.5 ? 2 : 1;
    // carica: toro_charge_windup / _lunge / _skid (oppure toro_carica.png con le tre pose)
    const a = views[id].anims || {}, step = s.chargeFrame;
    const pose = step && (a['charge_' + step] ? a['charge_' + step][0] : a.carica && a.carica[{ windup: 0, lunge: 1, skid: 2 }[step]]);
    const walk = !step && view === 1 ? animFrame(id, s) : null;
    const left = step ? Math.cos(s.lockAng === undefined ? s.aim : s.lockAng) < 0 : ax < 0;
    g.save();
    if (s.windup && !pose) g.translate((ax < 0 ? -1 : 1) * 2, 0);
    blit(g, id, pose || walk || view, tintOf(P), pose ? left : view === 1 && ax < 0, pose || walk ? 0 : bobOf(g, s, SPEC[id].px), undefined, pose || walk ? null : s);
    g.restore();
  };

  // cane e lupo: tre pose di profilo (fermo, acquattato, balzo)
  const dog = ART.drawDog;
  ART.drawDog = function (g, s, P) {
    const id = P.kind;
    if (id === 'lupo' && s.foe && !s.corpse && ART.framesReady(id)) return ART.drawWolf(g, s, tintOf(P));
    if (!SPEC[id] || !views[id]) return dog(g, s, P);
    const pose = s.state === 'windup' ? 1 : s.state === 'pounce' ? 2 : 0;
    const a = views[id].anims || {}, left = Math.cos(s.aim) < 0, tc = tintOf(P);
    // animazioni disegnate (per ora solo il cane): morte, colpo, ringhio, balzo, respiro
    let fr = null, anchor = 0;
    if (a.death && s.corpse) fr = a.death[Math.min(a.death.length - 1, Math.floor(s.corpseT / 0.08))];
    else if (a.death && s.hit) fr = a.death[0];
    else if (a.attack && s.state === 'windup') fr = a.attack[Math.floor((s.t || 0) * 9) % 2];
    else if (a.attack && s.state === 'pounce') fr = a.attack[2];
    else if (a.attack && s.state === 'recover') fr = a.attack[3];
    else if (a.idle && !s.moving) { fr = a.idle[Math.floor((s.t || 0) * 10) % a.idle.length]; anchor = a.idle[0].width; }
    if (fr) { blit(g, id, fr, tc, left, 0, undefined, null, anchor); return; }
    const walk = pose ? null : animFrame(id, s);
    blit(g, id, walk || Math.min(pose, views[id].length - 1), tintOf(P), Math.cos(s.aim) < 0, pose || walk ? 0 : bobOf(g, s, SPEC[id].px));
  };

  const rider = ART.drawRider;
  ART.drawRider = function (g, s, P, HP) {
    if (s.foe && ART.framesReady('cavaliere')) return ART.drawHorseman(g, s, tintOf(P));
    if (!views.cavaliere) return rider(g, s, P, HP);
    const dir = Math.cos(s.aim) < 0 ? -1 : 1, tc = tintOf(P), px = SPEC.cavaliere.px;
    const k = scaleOf(g), lift = bobOf(g, s, px * 2), im = views.cavaliere[0];
    const walk = animFrame('cavaliere', s);
    blit(g, 'cavaliere', walk || 0, tc, dir < 0, walk ? 0 : lift, 10);
    // le mani sulle redini stanno a circa (+17, -76) pixel veri dal centro della base
    hold(g, s, P, 'cavaliere', tc, (dir * 17 * px) / k, 10 - ((im.height - 47) * px) / k - lift);
  };

  ART.DOG_PAL.kind = 'cane';
  ART.WOLF_PAL.kind = 'lupo';
  ART.TORO_PAL.kind = 'toro';
  ART.BRUTE_PAL.kind = 'caricatore';
})();
