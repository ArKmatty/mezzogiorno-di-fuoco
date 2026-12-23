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
    // armi facoltative: width = larghezza finale in pixel
    arma_doppietta: { width: 69 }, arma_longcolt: { width: 50 }, arma_winchester: { width: 69 },
    arma_gemelli: { width: 42 }, arma_cannotto: { width: 50 },
  };
  const FEET = 8;
  const views = {}; // id -> [canvas ridotti alla grandezza vera]

  function bake(img, rects, spec) {
    const block = spec.width ? rects[0][2] / spec.width : rects[0][3] / spec.rows;
    return rects.map(([x, y, w, h]) => {
      const c = document.createElement('canvas');
      c.width = Math.max(1, Math.round(w / block)); c.height = Math.max(1, Math.round(h / block));
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false;
      g.drawImage(img, x, y, w, h, 0, 0, c.width, c.height);
      return c;
    });
  }
  // sprite multi-frame: un record del manifest puo' avere anims: { nome: [rect, ...] }
  // (o essere un foglio separato { base, anim, rects }). I frame finiscono in views[base].anims[nome].
  const manifest = typeof SPRITE_MANIFEST !== 'undefined' ? SPRITE_MANIFEST : {};
  const pendingAnims = {};
  function attachAnim(base, anim, frames) {
    if (views[base]) (views[base].anims = views[base].anims || {})[anim] = frames;
    else (pendingAnims[base] = pendingAnims[base] || {})[anim] = frames;
  }
  function flushAnims(base) {
    const pend = pendingAnims[base]; if (!pend || !views[base]) return;
    views[base].anims = Object.assign(views[base].anims || {}, pend);
    delete pendingAnims[base];
  }
  Object.keys(manifest).forEach((id) => {
    const ent = manifest[id];
    const base = ent.base && SPEC[ent.base] ? ent.base : null;
    if (!SPEC[id] && !base) return;
    const img = new Image();
    img.onload = () => {
      if (base) {
        // foglio di animazione separato: si aggiunge allo sprite base (es. toro_carica -> toro.anims.carica)
        attachAnim(base, ent.anim || 'default', bake(img, ent.rects, SPEC[base]));
        return;
      }
      views[id] = bake(img, ent.rects, SPEC[id]);
      if (ent.anims) Object.keys(ent.anims).forEach((a) => attachAnim(id, a, bake(img, ent.anims[a], SPEC[id])));
      flushAnims(id);
      // le armi entrano nello stesso archivio di revolver e carabina
      if (SPEC[id].width) ART.SPRITE_IMG[id] = Object.assign(views[id][0], { complete: true, naturalWidth: views[id][0].width });
    };
    img.src = ent.file;
  });

  // tinta piena di una vista: bianca per il colpo, calda per il caricamento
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
  function blit(g, id, index, tc, mirror, lift, feet) {
    const k = g.getTransform().a || 1, px = SPEC[id].px;
    const src = typeof index === 'number' ? views[id][index] : index, im = tc ? tint(src, tc) : src;
    const w = (im.width * px) / k, h = (im.height * px) / k;
    g.save();
    g.imageSmoothingEnabled = false;
    if (mirror) g.scale(-1, 1);
    g.drawImage(im, -w / 2, (feet === undefined ? FEET : feet) - h - lift, w, h);
    g.restore();
  }
  const bobOf = (g, s, px) => (s.moving && Math.sin(s.walk * 2) > 0 ? px / (g.getTransform().a || 1) : 0);

  // arma in mano all'altezza del fianco: questi sprite hanno gia' le braccia disegnate
  const WEAPON = { melee: 'blade', dinamitardo: 'bomb', piromane: 'bottle', verdugo: 'blade', cecchino: 'rifle', tiratore: 'rifle' };
  function hold(g, s, P, id, tc, hx, hy) {
    const kind = WEAPON[id] || 'revolver';
    const name = kind === 'rifle' ? 'carabina' : kind === 'revolver' ? 'revolver' : null;
    const img = name && ART.SPRITE_IMG[name];
    g.save();
    g.translate(hx, hy);
    if (img && img.complete && img.naturalWidth) {
      const k = g.getTransform().a || 1, w = img.width / k, h = img.height / k;
      g.rotate(s.aim);
      if (Math.cos(s.aim) < 0) g.scale(1, -1);
      const long = name === 'carabina';
      g.drawImage(tc ? tint(img, tc) : img, -(s.recoil || 0) - w * (long ? 0.34 : 0.16), -h * (long ? 0.55 : 0.68), w, h);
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
    if (s.hero || !SPEC[id] || !views[id] || views[id].length < 3) return gunslinger(g, s, P);
    const ax = Math.cos(s.aim), ay = Math.sin(s.aim), dir = ax < 0 ? -1 : 1;
    const view = ay > 0.5 ? 0 : ay < -0.5 ? 2 : 1; // fronte, lato destro, retro
    const tc = tintOf(P), px = SPEC[id].px;
    const k = g.getTransform().a || 1;
    const hand = () => {
      if (id === 'scudiero') { if (s.arm) { g.save(); g.scale(0.7, 0.7); ART.drawShield(g, s); g.restore(); } return; }
      const half = (views[id][view].width * px) / k / 2;
      hold(g, s, P, id, tc, view === 1 ? dir * 3 : dir * half * 0.7, FEET - (17 * px) / k);
    };
    if (view === 2) hand();
    blit(g, id, view, tc, view === 1 && ax < 0, bobOf(g, s, px));
    if (view !== 2) hand();
  };

  const brute = ART.drawBrute;
  ART.drawBrute = function (g, s, P) {
    const id = P.kind;
    if (id !== 'toro' || !views.toro || views.toro.length < 3) return brute(g, s, P);
    const ax = Math.cos(s.aim), ay = Math.sin(s.aim);
    const view = ay > 0.5 ? 0 : ay < -0.5 ? 2 : 1;
    // frame di carica (es. toro_carica.png, 3 pose): si scelgono in base al caricamento
    const charge = views.toro.anims && views.toro.anims.carica;
    let frame = view, anim = false;
    if (charge && charge.length && s.windup) {
      const k = Math.max(0, Math.min(0.999, s.windupK === undefined ? 0.5 : s.windupK));
      frame = charge[Math.min(charge.length - 1, Math.floor(k * charge.length))];
      anim = true;
    }
    g.save();
    if (s.windup && !anim) g.translate((ax < 0 ? -1 : 1) * 2, 0);
    blit(g, id, frame, tintOf(P), anim ? ax < 0 : (view === 1 && ax < 0), anim ? 0 : bobOf(g, s, SPEC.toro.px));
    g.restore();
  };

  // cane e lupo: tre pose di profilo (fermo, acquattato, balzo)
  const dog = ART.drawDog;
  ART.drawDog = function (g, s, P) {
    const id = P.kind;
    if (!SPEC[id] || !views[id]) return dog(g, s, P);
    const pose = s.state === 'windup' ? 1 : s.state === 'pounce' ? 2 : 0;
    blit(g, id, Math.min(pose, views[id].length - 1), tintOf(P), Math.cos(s.aim) < 0, pose ? 0 : bobOf(g, s, SPEC[id].px));
  };

  const rider = ART.drawRider;
  ART.drawRider = function (g, s, P, HP) {
    if (!views.cavaliere) return rider(g, s, P, HP);
    const dir = Math.cos(s.aim) < 0 ? -1 : 1, tc = tintOf(P), px = SPEC.cavaliere.px;
    const k = g.getTransform().a || 1, lift = bobOf(g, s, px * 2), im = views.cavaliere[0];
    blit(g, 'cavaliere', 0, tc, dir < 0, lift, 10);
    // le mani sulle redini stanno a circa (+17, -76) pixel veri dal centro della base
    hold(g, s, P, 'cavaliere', tc, (dir * 17 * px) / k, 10 - ((im.height - 47) * px) / k - lift);
  };

  ART.DOG_PAL.kind = 'cane';
  ART.WOLF_PAL.kind = 'lupo';
  ART.TORO_PAL.kind = 'toro';
})();
