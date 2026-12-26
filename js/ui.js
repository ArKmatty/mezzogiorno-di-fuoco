'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - ui.js
   HUD, schermate, bivio, rifugio, menu, pausa.
   ============================================================ */
// ============================================================
//  HUD E INTERFACCIA DI GIOCO
// ============================================================
const UI_STYLE = {
  ink: '#17100d',
  panel: '#211812',
  panelLift: '#302116',
  paper: '#ead9b7',
  paperBright: '#fff0d0',
  brass: '#bd914c',
  brassBright: '#e3bd70',
  muted: '#a99578',
  rule: '#57402b',
  wine: '#63251f',
  wineBright: '#8b3428',
};

function panel(g, x, y, w, h) {
  ART.frame(g, x, y, w, h, { rivets: false });
}
function flatPanel(g, x, y, w, h, accent) {
  const edge = accent || UI_STYLE.brass;
  ART.rect(g, x + 2, y + 3, w, h, 'rgba(0,0,0,0.25)');
  ART.rect(g, x, y, w, h, UI_STYLE.ink);
  ART.rect(g, x + 1, y + 1, w - 2, h - 2, UI_STYLE.panel);
  ART.rect(g, x + 1, y, w - 2, 1, edge);
  ART.rect(g, x + 1, y + h - 1, w - 2, 1, '#100b09');
  ART.rect(g, x, y + 1, 1, h - 2, '#6d5335');
  ART.rect(g, x + w - 1, y + 1, 1, h - 2, '#100b09');
  ART.rect(g, x, y, 3, h, edge);
}
// ---------------- materiali: legno (sistema), carta (bottino e contratti), ferro (arsenale), stoffa (sarto) ----------------
const INK = '#140b08', OTT = '#e2b85f', OTTH = '#ffe9a0', OTTD = '#7d5722', CREMA = '#fff0cd';
function mLegno(g, x, y, w, h) {
  ART.rect(g, x + 3, y + 4, w, h, 'rgba(0,0,0,0.4)'); ART.rect(g, x - 1, y - 1, w + 2, h + 2, INK);
  ART.rect(g, x, y, w, h, '#4a2e1a'); ART.rect(g, x, y, w, 1, '#6d4727');
  ART.rect(g, x + 4, y + 4, w - 8, h - 8, INK); ART.rect(g, x + 5, y + 5, w - 10, h - 10, '#22140d');
  const r = ART.rng(7);
  for (let py = y + 5; py < y + h - 5; py += 22) {
    ART.rect(g, x + 5, py, w - 10, 1, '#190e09');
    for (let k = 0; k < 6; k++) ART.rect(g, x + 10 + (r() * (w - 60) | 0), py + 5 + (r() * 12 | 0), 18 + (r() * 22 | 0), 1, '#2a1910');
  }
  ART.rect(g, x + 5, y + 5, w - 10, 1, OTTD);
  [[x + 1, y + 1], [x + w - 4, y + 1], [x + 1, y + h - 4], [x + w - 4, y + h - 4]].forEach((p) => { ART.rect(g, p[0], p[1], 3, 3, OTTD); ART.rect(g, p[0], p[1], 2, 2, OTT); });
}
const PAPER = { edge: '#3a2112', rim: '#c19a62', base: '#ead3a6', hi: '#fff0cb', dk: '#dfc491', lt: '#f3e0b8' };
function mCarta(g, x, y, w, h, seed, tone) {
  const P = tone || PAPER;
  ART.rect(g, x + 3, y + 5, w, h, 'rgba(0,0,0,0.42)');
  // bordo strappato: tacche a pixel, fisse grazie al seme
  const edge = (pad, col) => {
    const q = ART.rng(seed || 11);
    for (let i = 0; i < w; i += 3) { const a = q() * 2.6 | 0, b = q() * 3.4 | 0; ART.rect(g, x + i, y + a - pad, Math.min(3, w - i), h - a - b + pad * 2, col); }
    for (let j = 3; j < h - 3; j += 3) { const a = q() * 2 | 0, b = q() * 2 | 0; ART.rect(g, x - a - pad, y + j, w + a + b + pad * 2, 3, col); }
  };
  edge(1, P.edge); edge(0, P.rim);
  ART.rect(g, x + 3, y + 4, w - 6, h - 8, P.base); ART.rect(g, x + 3, y + 4, w - 6, 1, P.hi);
  const r = ART.rng((seed || 11) + 1);
  for (let k = 0; k < w * h / 700; k++) ART.rect(g, x + 5 + (r() * (w - 14) | 0), y + 6 + (r() * (h - 14) | 0), 2 + (r() * 5 | 0), 1, r() > 0.5 ? P.dk : P.lt);
}
function chiodo(g, x, y) { ART.ell(g, x + 1, y + 2, 3.6, 3.6, 'rgba(60,30,10,0.35)'); ART.ell(g, x, y, 3.4, 3.4, INK); ART.ell(g, x, y, 2.5, 2.5, '#8d949c'); ART.rect(g, x - 1, y - 2, 2, 1, '#e8eef2'); }
function mFerro(g, x, y, w, h) {
  ART.rect(g, x + 3, y + 4, w, h, 'rgba(0,0,0,0.42)'); ART.rect(g, x - 1, y - 1, w + 2, h + 2, '#0b0d10');
  ART.rect(g, x, y, w, h, '#59626c'); ART.rect(g, x, y, w, 1, '#98a4ae'); ART.rect(g, x, y, 1, h, '#7c8791');
  ART.rect(g, x, y + h - 1, w, 1, '#2b3138'); ART.rect(g, x + w - 1, y, 1, h, '#363d45');
  ART.rect(g, x + 7, y + 7, w - 14, h - 14, '#15191d'); ART.rect(g, x + 8, y + 8, w - 16, h - 16, '#2b3239');
  const r = ART.rng(5);
  for (let k = 0; k < 90; k++) ART.rect(g, x + 9 + (r() * (w - 50) | 0), y + 9 + (r() * (h - 20) | 0), 8 + (r() * 26 | 0), 1, r() > 0.5 ? '#303840' : '#262c33');
  for (let k = 0; k <= 6; k++) {
    const i = x + 3 + Math.round(k * (w - 9) / 6);
    [y + 2, y + h - 5].forEach((q) => { ART.rect(g, i, q, 3, 3, '#23282e'); ART.rect(g, i, q, 2, 2, '#aab5bf'); });
  }
}
function mStoffa(g, x, y, w, h) {
  ART.rect(g, x + 3, y + 4, w, h, 'rgba(0,0,0,0.42)'); ART.rect(g, x - 1, y - 1, w + 2, h + 2, INK); ART.rect(g, x, y, w, h, '#5b1f2a');
  for (let j = 0; j < h; j += 4) for (let i = (j / 4 % 2) * 2; i < w; i += 4) ART.rect(g, x + i, y + j, 2, 2, '#642531');
  ART.rect(g, x, y, w, 2, '#7d3340'); ART.rect(g, x, y + h - 2, w, 2, '#3a121b');
  for (let i = x + 5; i < x + w - 7; i += 7) { ART.rect(g, i, y + 5, 4, 1, '#e9c98d'); ART.rect(g, i, y + h - 6, 4, 1, '#e9c98d'); }
  for (let j = y + 7; j < y + h - 9; j += 7) { ART.rect(g, x + 5, j, 1, 4, '#e9c98d'); ART.rect(g, x + w - 6, j, 1, 4, '#e9c98d'); }
}
// ---------------- tasti: capsula chiara con una parola accanto ----------------
const textW = (s) => uiMeasure(s, 10);
function capW(k) { return Math.max(15, Math.ceil(textW(k)) + 8); }
function keyCap(g, k, x, y) {
  const w = capW(k), h = 14;
  ART.rect(g, x - 1, y - 1, w + 2, h + 4, INK); ART.rect(g, x, y, w, h + 2, '#a5824c'); ART.rect(g, x, y, w, h - 1, '#f2dcae'); ART.rect(g, x, y, w, 1, '#fffbe6');
  ART.uiText(g, k, x + w / 2, y + 3, '#2a140c', { align: 'center', size: 10 });
  return w;
}
// riga di coppie [tasto, azione] centrata su cx
function capRow(g, list, cx, y, col) {
  let total = -14;
  list.forEach((l) => { total += capW(l[0]) + 5 + textW(l[1]) + 14; });
  let x = Math.round(cx - total / 2);
  list.forEach((l) => {
    x += keyCap(g, l[0], x, y) + 5;
    ART.uiText(g, l[1], x, y + 3, col || CREMA, { size: 10, shadow: col && col !== CREMA && col < '#8' ? null : INK });
    x += Math.round(textW(l[1])) + 14;
  });
}
// ---------------- disegno di un'arma, largo w: quello vero se c'e' ----------------
const gunCache = {};
function gunImage(id) {
  const all = ART.SPRITE_IMG, img = all && (all['arma_' + id] || all[id]);
  return img && img.complete && img.naturalWidth ? img : null;
}
// lit: schiarita e con contorno, per leggerla anche sul gioco
function gunArt(g, id, cx, cy, w, lit) {
  let img = gunImage(id);
  if (!img) {
    const s = w / 13;
    g.save(); g.translate(cx - w / 2, cy - 2.5 * s); g.scale(s, s); ART.icons.weapon(g, id, 0, 0, true); g.restore();
    return;
  }
  const h = w * img.height / img.width;
  if (lit && typeof document !== 'undefined' && document.createElement) {
    if (!gunCache[id]) {
      const c = document.createElement('canvas'); c.width = img.width + 2; c.height = img.height + 2;
      const x = c.getContext('2d');
      [[0, 1], [2, 1], [1, 0], [1, 2]].forEach((d) => x.drawImage(img, d[0], d[1]));
      x.globalCompositeOperation = 'source-in'; x.fillStyle = INK; x.fillRect(0, 0, c.width, c.height);
      x.globalCompositeOperation = 'source-over'; x.drawImage(img, 1, 1);
      x.globalCompositeOperation = 'lighter'; x.globalAlpha = 0.35; x.drawImage(img, 1, 1);
      gunCache[id] = c;
    }
    img = gunCache[id];
  }
  g.save(); g.imageSmoothingEnabled = false; g.drawImage(img, cx - w / 2, cy - h / 2, w, h); g.restore();
}
function woodButton(g, x, y, w, h, sel) {
  if (typeof SCENERY === 'undefined') return false;
  if (!SCENERY.nine(g, sel ? 'ui_button_sel' : 'ui_button', x, y, w, h, 10)) return false;
  if (!sel) ART.rect(g, x + 4, y + 4, w - 8, h - 8, 'rgba(14,7,4,0.30)');
  return true;
}
function uiHeading(g, str, x, y, size, opt) {
  opt = Object.assign({ col: UI_STYLE.paperBright, weight: 700, shadow: 'rgba(0,0,0,0.55)' }, opt || {});
  return ART.displayText(g, sentence(str), x, y, Object.assign(opt, { size: size || 17 }));
}
// Nomi propri che restano maiuscoli anche nel testo in minuscolo.
const PROPER = {
  'EL JEFE': 'El Jefe', 'EL TORO': 'El Toro', 'IL REVERENDO': 'Il Reverendo', 'EL VERDUGO': 'El Verdugo', 'EL CUERVO': 'El Cuervo',
  'IL FORESTIERO': 'Il Forestiero', 'IL DORATO': 'Il Dorato', 'IL SINDACO': 'Il Sindaco',
  'DONNA ROSA': 'Donna Rosa', 'EL PIANISTA': 'El Pianista', 'LONG COLT': 'Long Colt',
};
// Trasforma i testi tutti maiuscoli dei dati in frasi leggibili (iniziale maiuscola, resto minuscolo).
function sentence(str) {
  str = String(I18N.tr(String(str == null ? '' : str))).trim();
  if (!str) return '';
  const up = str.toUpperCase();
  if (PROPER[up]) return PROPER[up];
  if (/[a-zàèéìòù]/.test(str)) return str;
  let out = str.toLowerCase();
  out = out.charAt(0).toUpperCase() + out.slice(1);
  out = out.replace(/(\s[-/:·]\s)([a-zàèéìòù])/g, function (m, a, c) { return a + c.toUpperCase(); });
  return out;
}
function uiMeasure(str, size, weight) {
  str = String(I18N.tr(String(str == null ? '' : str)));
  const scale = size >= 12 ? 2 : 1;
  return ART.uiTextWidth(str, scale, (weight || 0) >= 650 && scale >= 2);
}
function uiWrap(text, maxW, size, weight) {
  text = I18N.tr(String(text == null ? '' : text));
  const words = text.split(/\s+/).filter(Boolean);
  const lines = [];
  let cur = '';
  for (let i = 0; i < words.length; i++) {
    const test = cur ? cur + ' ' + words[i] : words[i];
    if (!cur || uiMeasure(test, size, weight) <= maxW) cur = test;
    else { lines.push(cur); cur = words[i]; }
  }
  if (cur) lines.push(cur);
  return lines;
}
function uiTruncate(text, maxW, size, weight) {
  let s = String(I18N.tr(String(text == null ? '' : text)));
  if (uiMeasure(s, size, weight) <= maxW) return s;
  while (s.length > 1 && uiMeasure(s.replace(/\s+$/, '') + '..', size, weight) > maxW) s = s.slice(0, -1);
  return s.replace(/\s+$/, '') + '..';
}
// Pillola con tasto [e] e azione: usata nel rifugio e sopra gli oggetti interagibili.
function keyPillWidth(label) { return 5 + 13 + 5 + uiMeasure(label, 11, 600) + 8; }
function drawKeyPill(g, label, x, y, opt) {
  opt = opt || {};
  const w = keyPillWidth(label), h = 17;
  ART.rect(g, x, y, w, h, 'rgba(20,15,12,0.95)');
  ART.rect(g, x, y, w, 1, opt.border || '#6b5036');
  ART.rect(g, x, y + h - 1, w, 1, '#2a1f17');
  ART.rect(g, x, y, 2, h, opt.accent || '#e2b85f');
  ART.rect(g, x + 5, y + 2, 13, 13, opt.key || '#e2b85f');
  ART.rect(g, x + 5, y + 2, 13, 1, '#ffe9a0');
  ART.rect(g, x + 5, y + 14, 13, 1, '#b07f3e');
  ART.uiText(g, 'e', x + 12, y + 5, '#1d110b', { align: 'center', size: 10, weight: 700 });
  ART.uiText(g, label, x + 23, y + 5, opt.col || '#ffe9c0', { size: 11, weight: 600 });
  return w;
}
function drawBossBar(g, t) {
  const b = G.boss; if (!b || b.dead || (G.title && G.title.boss)) return;
  if (b.barAt === undefined) b.barAt = t;
  const w = 252, x = 194, y = 23, f = clamp(b.hp / b.maxHp, 0, 1) * clamp((t - b.barAt) / 0.5, 0, 1);
  const col = b.phase === 1 ? '#b3222a' : b.phase === 2 ? '#c94a1c' : '#d92f2b';
  const hi = b.phase === 1 ? '#e8564a' : b.phase === 2 ? '#f08a3a' : '#ff7a62';
  ART.rect(g, x - 4, y - 3, w + 8, 20, INK); ART.rect(g, x - 3, y - 2, w + 6, 18, OTTD); ART.rect(g, x - 3, y - 2, w + 6, 1, OTTH);
  ART.rect(g, x - 2, y - 1, w + 4, 16, '#3a2414'); ART.rect(g, x, y + 1, w, 12, INK); ART.rect(g, x + 1, y + 2, w - 2, 10, '#3a1015');
  const fw = Math.round((w - 2) * f);
  ART.rect(g, x + 1, y + 2, fw, 10, col); ART.rect(g, x + 1, y + 2, fw, 3, hi); ART.rect(g, x + 1, y + 10, fw, 2, 'rgba(40,0,0,0.4)');
  [1 / 3, 2 / 3].forEach((q) => { const s = x + Math.round(w * q); ART.rect(g, s - 2, y - 2, 4, 18, INK); ART.rect(g, s - 1, y - 2, 2, 18, OTT); ART.diamond(g, s, y + 7, 4, INK); ART.diamond(g, s, y + 7, 3, OTTH); });
  [x - 9, x + w + 9].forEach((q) => { ART.ell(g, q, y + 7, 14, 14, INK); ART.ell(g, q, y + 7, 13, 13, OTT); ART.ell(g, q, y + 7, 11.5, 11.5, OTTD); ART.ell(g, q, y + 7, 10.5, 10.5, '#2a1010'); drawUpIcon(g, 'stella', q, y + 7, 1.35); });
  const name = sentence(bossCfg(b).name || 'Boss'), nw = uiMeasure(name, 12, 700);
  ART.rect(g, 320 - nw / 2 - 11, 2, nw + 22, 19, INK); ART.rect(g, 320 - nw / 2 - 10, 3, nw + 20, 17, '#7a1c20');
  ART.rect(g, 320 - nw / 2 - 10, 3, nw + 20, 1, OTT); ART.rect(g, 320 - nw / 2 - 10, 19, nw + 20, 1, OTT);
  ART.uiText(g, name, 320, 5, '#ffe9c0', { align: 'center', size: 12, weight: 700, shadow: '#3a0c10' });
  if (b.bp === 'trans') {
    g.save(); g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 22);
    ART.uiText(g, 'Cambio fase!', 320, y + 2, '#fff6d0', { align: 'center', size: 10, weight: 700, outline: '#4a0e14' });
    g.restore();
  }
}
function hudStatusPill(g, x, y, label, col, textCol, frac) {
  const lw = uiMeasure(label, 10, 600);
  const barW = frac != null ? 30 : 0;
  const w = 7 + lw + (barW ? 5 + barW : 0) + 6;
  ART.rect(g, x, y, w, 13, 'rgba(18,13,10,0.92)');
  ART.rect(g, x, y, w, 1, '#5a4330'); ART.rect(g, x, y + 12, w, 1, '#2a1f17');
  ART.rect(g, x, y, 2, 13, col);
  ART.uiText(g, label, x + 7, y + 3, textCol || '#ffe9c0', { size: 10, weight: 600 });
  if (barW) {
    const bx = x + 7 + lw + 5;
    ART.rect(g, bx, y + 4, barW, 5, '#0d0706');
    ART.rect(g, bx + 1, y + 5, barW - 2, 3, '#3a1a18');
    ART.rect(g, bx + 1, y + 5, Math.max(1, Math.round((barW - 2) * frac)), 3, col);
  }
  return w + 5;
}
const HUD_OUT = { size: 10, outline: INK };
// quadrante tondo: si riempie in senso orario, verde quando e' pronto
function hudDial(g, cx, cy, k, icon, ready) {
  ART.ell(g, cx, cy, 12, 12, INK); ART.ell(g, cx, cy, 11, 11, '#3a2a1c');
  if (k > 0) {
    g.fillStyle = ready ? '#7fd06a' : '#d49a3a';
    g.beginPath(); g.moveTo(cx, cy); g.arc(cx, cy, 10.67, -Math.PI / 2, -Math.PI / 2 + Math.PI * 2 * k); g.fill();
  }
  ART.ell(g, cx, cy, 8.5, 8.5, '#1c120d');
  g.save(); if (!ready) g.globalAlpha = 0.55; drawUpIcon(g, icon, cx, cy, 1.05); g.restore();
}
// proiettile in piedi; vuoto resta la sagoma del bossolo
function hudBullet(g, x, y, full, s) {
  const q = (a, b, w, h, c) => ART.rect(g, x + a * s, y + b * s, w * s, h * s, c);
  q(-1, 0, 6, 10, INK); q(0, -1, 4, 12, INK);
  if (full) { q(0, 3, 4, 7, '#e0a130'); q(0, 0, 4, 3, '#d9dde0'); q(1, 0, 1, 10, '#fff0a0'); q(3, 3, 1, 7, '#a86a1c'); }
  else { q(0, 0, 4, 10, '#4a372a'); q(1, 1, 2, 8, '#2a1c14'); }
}
// colpi da mostrare: in ricarica rientrano uno alla volta
function hudAmmo(w, def, isPrimary, p) {
  if (!w.reloading) return w.mag;
  const k = clamp(1 - w.reloadT / (def.reloadTime * modReload(p)), 0, 1);
  const target = isPrimary ? def.mag : Math.min(def.mag, w.mag + w.reserve);
  return w.mag + Math.floor(k * (target - w.mag));
}
// riga di un'arma: quella in mano e' piu' grande; restituisce l'altezza usata
function hudGun(g, y, w, id, isPrimary, active, t) {
  const p = G.player, def = DATA.WEAPONS[id], h = active ? 20 : 14, step = active ? 8 : 6, s = active ? 4 / 3 : 1;
  g.save(); if (!active) g.globalAlpha *= 0.8;
  gunArt(g, id, active ? 28 : 31, y + h / 2, active ? 38 : 28, true);
  const n = def.melee ? 0 : def.mag, x0 = 52, shown = hudAmmo(w, def, isPrimary, p);
  for (let i = 0; i < n; i++) hudBullet(g, x0 + i * step, y + (active ? 4 : 3), i < shown, s);
  const xe = x0 + n * step + 5;
  if (isPrimary) {
    g.save(); g.translate(xe, y + h / 2 - 3); g.scale(s, s); ART.icons.infinity(g, 0, 0, CREMA); g.restore();
    // ultimo colpo pronto: l'ultimo bossolo pulsa e un'etichetta lo segnala
    if ((p.ups.ultimo || 0) > 0 && (id === 'revolver' ? w.mag === 1 && !w.reloading : p.sixN === 5)) {
      g.save(); g.globalAlpha = 0.55 + 0.45 * Math.sin(t * 12);
      ART.uiText(g, T('ULTIMO'), xe + 16, y + h / 2 - 4, '#ff7a5a', HUD_OUT);
      g.restore();
    }
  } else {
    ART.uiText(g, String(w.reserve), xe, y + h / 2 - 4, w.reserve > 0 ? CREMA : '#ff8a6a', HUD_OUT);
  }
  g.restore();
  return h + 2;
}
// etichetta sotto la minimappa, allineata a destra; restituisce la y successiva
function hudTag(g, y, label, col, icon) {
  const w = uiMeasure(label, 10) + 20, x = 634 - w;
  ART.rect(g, x - 1, y - 1, w + 2, 15, INK); ART.rect(g, x, y, w, 13, 'rgba(28,18,12,0.92)');
  icon(x + 3, y + 3);
  ART.uiText(g, label, x + 15, y + 3, col, { size: 10 });
  return y + 17;
}
function drawHUD(g, t) {
  const p = G.player; if (!p) return;
  const covered = (r) => [p].concat(G.enemies, G.boss ? [G.boss] : []).some((e) => !e.dead && e.x - view.x + 6 > r.x && e.x - view.x - 6 < r.x + r.w && e.y - view.y + 4 > r.y && e.y - view.y - 20 < r.y + r.h);

  // ---- alto a sinistra: vita, armi, capriola e oggetto ----
  const L = { x: 6, y: 5, w: 130, h: p.wep.secondary ? 90 : 74 };
  g.save(); if (covered(L)) g.globalAlpha = 0.75;
  const nHearts = Math.min(p.maxHp, 12);
  for (let i = 0; i < nHearts; i++) {
    g.save(); g.translate(9 + (i % 10) * 16.67, 8 + (i / 10 | 0) * 14); g.scale(5 / 3, 5 / 3); ART.icons.heart(g, 0, 0, i < p.hp); g.restore();
  }
  let y = nHearts > 10 ? 40 : 26;
  y += hudGun(g, y, p.wep.primary, p.wep.primary.id, true, p.active === 'primary', t);
  if (p.wep.secondary) y += hudGun(g, y, p.wep.secondary, p.wep.secondary.id, false, p.active === 'secondary', t);
  y += 4;
  const rtot = CFG.player.rollTime + CFG.player.rollRecover + CFG.player.rollCooldown;
  const rollReady = p.rollCD <= 0 && p.rollT <= 0 && p.rollRecT <= 0;
  hudDial(g, 21, y + 11, rollReady ? 1 : clamp(1 - p.rollCD / rtot, 0, 1), 'stivali', rollReady);
  if (p.act) {
    const def = DATA.ACTIVES[p.act.id], x = 50 + (G.actShake > 0 ? Math.round(Math.sin(t * 60) * 2) : 0);
    hudDial(g, x, y + 11, clamp(p.act.charge / def.rooms, 0, 1), def.id, activeReady(p));
  }
  let pillX = 7;
  if ((p.frenzyT || 0) > 0) pillX += hudStatusPill(g, pillX, y + 27, 'frenesia', '#ff7a4a', '#ffb08a', clamp(p.frenzyT / 2.4, 0, 1));
  if ((p.combo || 0) >= 2) pillX += hudStatusPill(g, pillX, y + 27, 'combo x' + p.combo, '#ffd24a', '#ffe9a0', null);
  g.restore();

  // ---- alto a destra: stanza, piano, dollari, minimappa ----
  const R = { x: 500, y: 5, w: 134, h: 36 };
  g.save(); if (covered(R)) g.globalAlpha = 0.75;
  const floorTxt = T('Piano') + ' ' + G.floor + '/' + DATA.FLOOR_COUNT;
  ART.uiText(g, floorTxt, 632, 8, CREMA, { align: 'right', size: 10, outline: INK });
  ART.uiText(g, T('Stanza') + ' ' + (G.roomsVisited || 1), 632 - uiMeasure(floorTxt, 10) - 10, 8, '#cdb68e', { align: 'right', size: 10, outline: INK });
  const cflash = G.creditFlash > 0, coins = String(G.coins), cw = uiMeasure(coins, 12);
  drawUpIcon(g, 'dollaro', 632 - cw - 11, 29, cflash ? 1.35 : 1.15);
  ART.uiText(g, coins, 632, 22, cflash ? '#ffffff' : '#dfe8ee', { align: 'right', size: 12, outline: INK });
  g.restore();
  drawBossBar(g, t);
  let ty = drawMinimap(g, t) + 5;

  // ---- sotto la minimappa, solo quando servono: banditi, pericolo, contratto ----
  let alive = 0;
  for (let i = 0; i < G.enemies.length; i++) if (!G.enemies[i].dead) alive++;
  const pending = !!(G.room && G.room.reinforce && G.room.reinforce.some((r) => !r.done));
  if ((alive > 0 || pending) && !(G.boss && !G.boss.dead)) {
    ty = hudTag(g, ty, alive + (pending ? '+' : ''), '#f2d8a0', (x, y2) => ART.icons.bandit(g, x, y2));
  }
  const hz = G.room && G.room.hazard && DATA.HAZARDS[G.room.hazard];
  if (hz) ty = hudTag(g, ty, sentence(hz.short), hz.color, (x, y2) => { for (let i = 0; i < 4; i++) ART.rect(g, x + 4 - i, y2 + i * 2, 1 + i * 2, 2, hz.color); });
  const cdef = SAVE.contract && !G.contractDone && Contracts.contractById(SAVE.contract.id);
  if (cdef) {
    const pr = G.contractProg || Contracts.progress(cdef, G.runStats);
    const done = pr.goals.filter((q) => q.done).length;
    hudTag(g, ty, done + '/' + pr.goals.length, '#a8d898', (x, y2) => { ART.rect(g, x + 1, y2 - 1, 7, 9, '#efe0c0'); ART.rect(g, x + 2, y2 + 1, 5, 1, '#8a6e4c'); ART.rect(g, x + 2, y2 + 3, 4, 1, '#8a6e4c'); ART.rect(g, x + 4, y2 + 5, 3, 3, '#a82a24'); });
  }
}

// ---------------- minimappa sempre visibile, centrata sulla stanza corrente ----------------
const MINI_ICONS = {
  treasure: ['..1..', '.111.', '11111', '.111.', '.1.1.'],
  boss: ['.111.', '10101', '11111', '.111.', '.1.1.'],
  elite: ['1...1', '.1.1.', '..1..', '.1.1.', '1...1'],
  event: ['..1..', '..1..', '..1..', '.....', '..1..'],
  shop: ['.1111', '1.1..', '.111.', '..1.1', '1111.'],
};
const MINI_COLORS = { treasure: '#ffd24a', boss: '#ff5a4a', elite: '#ff9a3a', event: '#6fc8ff', shop: '#9be08a' };
function minimapCells(plan, curId) {
  // note: visitate, corrente e stanze con una porta verso una visitata
  const known = {};
  plan.nodes.forEach((n) => {
    if (!n.visited && n.id !== curId) return;
    known[n.id] = true;
    FloorGen.neighborsOf(plan, n.id).forEach((e) => { known[e.id] = true; });
  });
  return plan.nodes.filter((n) => known[n.id]);
}
// sagoma di una stanza sulle mappe: un rettangolo, o due bracci (larghi aw, alti ah) se e' a L
function fillRoom(g, n, x, y, w, h, aw, ah, pad, col) {
  g.fillStyle = col;
  g.beginPath();
  g.rect(x - pad, y - pad, w + pad * 2, (n.cut ? ah : h) + pad * 2);
  if (n.cut) g.rect((n.cut === 'SW' ? x + w - aw : x) - pad, y - pad, aw + pad * 2, h + pad * 2);
  g.fill();
}
function drawMinimap(g, t) {
  const plan = G.floorPlan; if (!plan || G.mapOpen) return 42;
  const cur = planNode(); if (!cur) return 42;
  const CW = 15, CH = 11;
  const near = minimapCells(plan, cur.id).filter((n) => n.gx <= cur.gx + cur.w + 1 && n.gx + n.w > cur.gx - 2 && n.gy <= cur.gy + cur.h + 1 && n.gy + n.h > cur.gy - 2);
  const xs = near.map((n) => n.gx - cur.gx), ys = near.map((n) => n.gy - cur.gy);
  const x0 = Math.min(0, ...xs), y0 = Math.min(0, ...ys);
  const w = (Math.max(...near.map((n, i) => xs[i] + n.w)) - x0) * CW + 6, h = (Math.max(...near.map((n, i) => ys[i] + n.h)) - y0) * CH + 6, x = 634 - w, y = 46;
  g.save();
  // si fa trasparente quando qualcuno passa li sotto
  const under = [G.player].concat(G.enemies).some((e) => e && !e.dead && e.x - view.x > x - 12 && e.y - view.y < y + h + 16 && e.y - view.y > y - 12);
  g.globalAlpha = under ? 0.3 : 0.92;
  ART.rect(g, x - 1, y - 1, w + 2, h + 2, INK);
  ART.rect(g, x, y, w, h, 'rgba(16,9,6,0.8)');
  for (let i = 0; i < near.length; i++) {
    const n = near[i], dx = n.gx - cur.gx, dy = n.gy - cur.gy;
    const rx = x + 3 + (dx - x0) * CW, ry = y + 3 + (dy - y0) * CH, here = n.id === cur.id;
    const nw = n.w * CW, nh = n.h * CH, ix = n.cut ? rx + (n.cut === 'SW' ? CW : 0) : rx + (nw - CW >> 1), iy = n.cut ? ry : ry + (nh - CH >> 1);
    fillRoom(g, n, rx, ry, nw - 1, nh - 1, CW - 1, CH - 1, 0, '#080403');
    fillRoom(g, n, rx, ry, nw - 1, nh - 1, CW - 1, CH - 1, -1, here ? '#fff0cc' : n.visited ? '#b08a58' : '#4d3a29');
    // passaggi tra stanze visitate
    if (n.visited) {
      FloorGen.neighborsOf(plan, n.id).forEach((e) => {
        const c = FloorGen.doorCells(n, e.key), px = rx + (c.x - n.gx) * CW, py = ry + (c.y - n.gy) * CH;
        if (e.dir === 'E') ART.rect(g, px + CW - 2, py + 4, 3, 2, '#b08a58');
        if (e.dir === 'S') ART.rect(g, px + 5, py + CH - 2, 3, 3, '#b08a58');
      });
    }
    const icon = MINI_ICONS[n.type];
    if (icon && !(here && n.type !== 'boss')) {
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
        if (icon[r][c] !== '1') continue;
        ART.rect(g, ix + 5 + c, iy + 3 + r, 1, 1, '#140a06');
        ART.rect(g, ix + 4 + c, iy + 2 + r, 1, 1, MINI_COLORS[n.type]);
      }
    }
  }
  if (plan.hasKey) drawUpIcon(g, 'chiave', x - 11, y + 9, 1.2);
  g.restore();
  return y + h;
}

function drawTitleCard(g, t) {
  const ti = G.title; if (!ti) return;
  const k = clamp(Math.min(ti.t / 0.3, (ti.life - ti.t) / 0.4), 0, 1);
  if (k <= 0) return;
  g.save();
  g.globalAlpha = k;
  if (ti.small) {
    // stanza di combattimento: solo scritta, in alto, per non coprire i nemici
    ART.uiText(g, sentence(ti.main), 320, 40, '#fff0cd', { align: 'center', size: 14, weight: 700, outline: '#140b08', shadow: '#140b08' });
    ART.uiText(g, sentence(ti.sub), 320, 58, '#e8d6b0', { align: 'center', size: 10, outline: '#140b08' });
  } else if (ti.big) {
    const w = Math.min(600, ART.textWidth(ti.main, 3) + 56);
    ART.ribbon(g, 320, 92, w, 30, { col: '#7c1c22', hi: '#c23a2e', dk: '#4a0e14', edge: '#f2b134' });
    ART.title(g, ti.main, 320, 97, 3, { align: 'center' });
    ART.uiText(g, sentence(ti.sub), 320, 129, '#ffe9c0', { align: 'center', size: 11, weight: 600, outline: '#1d110b' });
  } else {
    const w = Math.min(600, ART.textWidth(ti.main, 2) + 44);
    if (ti.boss) g.translate(0, 150);
    ART.ribbon(g, 320, 70, w, 22, { col: '#7c1c22', hi: '#c23a2e', dk: '#4a0e14', edge: '#f2b134' });
    ART.title(g, ti.main, 320, 74, 2, { align: 'center' });
    ART.uiText(g, sentence(ti.sub), 320, 98, '#ffe9c0', { align: 'center', size: 11, weight: 600, outline: '#1d110b' });
  }
  g.restore();
}
function drawBanner(g, t) {
  if (G.bannerT <= 0) return;
  const k = clamp(Math.min(G.bannerT / 0.4, (2.8 - G.bannerT) / 0.25), 0, 1);
  if (k <= 0) return;
  g.save();
  g.globalAlpha = k;
  // scritta sobria in alto: due filetti d'ottone, nessun nastro
  const y = 66, head = T('Via libera'), sub = T('La porta è aperta');
  const hw = uiMeasure(head, 18, 700);
  for (const dir of [-1, 1]) {
    const x0 = 320 + dir * (hw / 2 + 10);
    ART.rect(g, Math.min(x0, x0 + dir * 46), y + 9, 46, 1, 'rgba(226,184,95,0.75)');
    ART.rect(g, x0 + dir * 46 - 1, y + 8, 3, 3, '#e2b85f');
  }
  ART.uiText(g, head, 320, y, '#fff0cd', { align: 'center', size: 18, weight: 700, outline: '#140b08', shadow: '#140b08' });
  ART.uiText(g, sub, 320, y + 23, '#e8d6b0', { align: 'center', size: 10, outline: '#140b08' });
  g.restore();
}
// l'avviso sta in alto; se c'e' una scritta centrale scende sotto di lei
function toastY() {
  const ti = G.title;
  if (ti) return ti.big ? 146 : ti.small ? 74 : 116;
  return G.bannerT > 0 ? 106 : G.boss && !G.boss.dead ? 46 : 54;
}
function drawToast(g, t) {
  const ts = G.toast; if (!ts) return;
  const k = clamp(Math.min(ts.t / 0.2, (ts.life - ts.t) / 0.3), 0, 1);
  if (k <= 0) return;
  const name = sentence(ts.name), head = sentence(ts.title);
  const lines = uiWrap(sentence(ts.desc || ''), 300, 10, 500).slice(0, 2);
  const nw = uiMeasure(name, 12), hw = uiMeasure(head, 10);
  const w = Math.round(66 + Math.max.apply(null, [nw + 10 + hw].concat(lines.map((l) => uiMeasure(l, 10)))) + 16);
  const h = 26 + Math.max(1, lines.length) * 11, x = Math.round(320 - w / 2), y = toastY() - Math.round((1 - Math.min(1, ts.t / 0.2)) * 10);
  g.save(); g.globalAlpha = k;
  mCarta(g, x, y, w, h, 11);
  const ix = x + 32, iy = y + Math.round(h / 2);
  ART.ell(g, ix, iy, 27, 27, INK); ART.ell(g, ix, iy, 25.5, 25.5, ts.col || '#c9913c'); ART.ell(g, ix, iy, 23, 23, '#2a1712');
  if (ts.kind === 'weapon' && ts.icon) gunArt(g, ts.icon, ix, iy, 42, true);
  else if (!drawUpIcon(g, ts.icon, ix, iy, 2.6)) { ART.diamond(g, ix, iy, 10, '#0d0706'); ART.diamond(g, ix, iy, 8, ts.col || '#ffd24a'); ART.diamond(g, ix, iy - 1, 4, '#fff3c4'); }
  ART.uiText(g, name, x + 66, y + 7, '#6d1a1c', { size: 12 });
  ART.uiText(g, head, x + 66 + nw + 10, y + 10, '#8a5a34', { size: 10 });
  for (let i = 0; i < lines.length; i++) ART.uiText(g, lines[i], x + 66, y + 24 + i * 11, '#45261a', { size: 10 });
  g.restore();
}
function drawSoundMsg(g, t) {
  let msg = null;
  if (G.muteMsg > 0) msg = G.muted ? 'Audio disattivato · m per riattivare' : 'Audio attivo · m per disattivare';
  else if (G.volMsg > 0) msg = T('Volume') + ' ' + Math.round(G.volVal * 100) + '%' + (G.muted ? ' · ' + T('muto') : '');
  if (!msg) return;
  const tw = uiMeasure(msg, 10, 600), w = tw + 22;
  const x = Math.round(320 - w / 2), y = 50, h = 17;
  ART.rect(g, x + 2, y + 2, w, h, 'rgba(0,0,0,0.3)');
  ART.rect(g, x, y, w, h, 'rgba(20,15,12,0.94)');
  ART.rect(g, x, y, w, 1, '#654b31'); ART.rect(g, x, y + h - 1, w, 1, '#30231a');
  ART.rect(g, x, y, 2, h, '#e2b85f');
  ART.uiText(g, msg, 320, y + 5, '#ffe9c0', { align: 'center', size: 10, weight: 600 });
}
// anello sottile con quattro tacche, un pixel per 2/3 di unita', con l'ombra bruna sotto
const RETICLE = ['.....a.....', '.....a.....', '...aaaaa...', '..a.....a..', '..a.....a..', 'aaa.....aaa', '..a.....a..', '..a.....a..', '...aaaaa...', '.....a.....', '.....a.....'];
function drawReticle(g) {
  const u = 2 / 3, x = Math.round(mouse.x * 3) / 3, y = Math.round(mouse.y * 3) / 3;
  const x0 = x - 5.5 * u, y0 = y - 5.5 * u;
  const p = G.player, dot = p && p.active === 'secondary' ? '#ffd24a' : '#f6ecd0';
  for (const [off, col, mid] of [[u, 'rgba(42,26,18,0.85)', 'rgba(42,26,18,0.85)'], [0, '#e6cf8e', dot]]) {
    RETICLE.forEach((row, j) => [...row].forEach((ch, i) => { if (ch === 'a') ART.rect(g, x0 + i * u + off, y0 + j * u + off, u, u, col); }));
    ART.rect(g, x0 + 5 * u + off, y0 + 5 * u + off, u, u, mid);
  }
}
function drawHurt(g, t) {
  const p = G.player;
  let k = G.hurtFlash * 0.9;
  if (p && !p.dead && p.hp <= 1) k = Math.max(k, 0.24 + 0.14 * Math.sin(t * 5));
  if (k <= 0.01) return;
  g.save();
  const col = '#b3272c';
  for (let i = 0; i < 10; i++) {
    g.globalAlpha = clamp(k, 0, 1) * (0.11 - i * 0.009);
    ART.rect(g, i * 6, i * 4, W - i * 12, 5, col);
    ART.rect(g, i * 6, H - i * 4 - 5, W - i * 12, 5, col);
    ART.rect(g, i * 6, i * 4, 6, H - i * 8, col);
    ART.rect(g, W - i * 6 - 6, i * 4, 6, H - i * 8, col);
  }
  g.restore();
}

// ============================================================
//  SCHERMATE: FINE CORSA, VITTORIA, BIVIO, MENU, AIUTO
// ============================================================
// sconfitta: carta grigia e polverosa; vittoria: carta dorata
const END_LOSS = {
  back: 'rgba(14,18,28,0.9)', title: '#3d4258', ink: '#23252e', soft: '#565a66', rule: '#8b8a86', disc: '#6a6d78', well: '#24252c',
  paper: { edge: '#1c1d24', rim: '#8d897e', base: '#c9c5b8', hi: '#dedbd0', dk: '#b4b0a4', lt: '#d6d3c8' },
};
const END_WIN = {
  back: 'rgba(48,26,4,0.86)', title: '#8e2f12', ink: '#3a1c08', soft: '#7d5016', rule: '#c8932e', disc: '#c8932e', well: '#33200f',
  paper: { edge: '#4a2a06', rim: '#e0ac3c', base: '#f4d993', hi: '#fff3c0', dk: '#e8c677', lt: '#fbe7ae' },
};
function drawRunPaper(g, c) {
  g.fillStyle = c.back; g.fillRect(0, 0, W, H);
  ART.vignette(g, '#000000', 1.3);
  mCarta(g, 92, 10, 456, 340, 17, c.paper);
}
function medal(g, c, x, y, r) { ART.ell(g, x, y, r + 1.5, r + 1.5, INK); ART.ell(g, x, y, r + 0.7, r + 0.7, c.disc); ART.ell(g, x, y, r - 1, r - 1, c.well); }
// numeri della corsa su due colonne, poi armi e potenziamenti raccolti
function drawRunSummary(g, c) {
  const p = G.player;
  const rows = [
    ['Piano raggiunto', G.floor + ' / ' + DATA.FLOOR_COUNT],
    ['Stanze superate', String(G.roomsCleared)],
    ['Banditi uccisi', String(G.kills)],
    ['Tempo di gioco', pad2(Math.floor(G.runTime / 60)) + ':' + pad2(Math.floor(G.runTime % 60))],
    ['Dollari raccolti', '$ ' + G.coinsGot],
    ['Crediti guadagnati', '+' + (G.runCredits || 0)],
    ['Crediti totali', String(SAVE.credits)],
  ];
  if (G.runUnlocks && G.runUnlocks.length) rows.push(['Nuove armi', G.runUnlocks.map((id) => sentence(DATA.WEAPONS[id].name)).join(', ')]);
  for (let i = 0; i < rows.length; i++) {
    const x = 112 + (i % 2) * 214, y = 86 + (i >> 1) * 17, lw = uiMeasure(rows[i][0], 10);
    ART.uiText(g, rows[i][0], x, y, c.soft, { size: 10 });
    ART.uiText(g, uiTruncate(rows[i][1], 196 - lw - 8, 10), x + 196, y, c.ink, { size: 10, align: 'right' });
    ART.rect(g, x, y + 12, 196, 1, c.rule);
  }
  const head = (label, y) => {
    ART.uiText(g, label, 320, y, c.title, { align: 'center', size: 10 });
    const half = uiMeasure(label, 10) / 2 + 8;
    ART.rect(g, 112, y + 5, 208 - half, 1, c.rule); ART.rect(g, 320 + half, y + 5, 208 - half, 1, c.rule);
  };
  head('Armi', 170);
  const guns = [p.wep.primary.id].concat(G.runWeapons || []);
  const bw = Math.min(58, Math.floor(408 / guns.length) - 4), x0 = 320 - (guns.length * (bw + 4) - 4) / 2;
  guns.forEach((id, i) => {
    const x = Math.round(x0 + i * (bw + 4));
    ART.rect(g, x - 1, 184, bw + 2, 30, c.disc); ART.rect(g, x, 185, bw, 28, c.well);
    gunArt(g, id, x + bw / 2, 199, bw - 8, true);
  });
  head('Potenziamenti', 228);
  const got = DATA.UPGRADE_IDS.filter((id) => p.ups[id] > 0).map((id) => ({ icon: id, n: p.ups[id] }));
  if (p.act) got.unshift({ icon: p.act.id, n: 1 });
  if (!got.length) ART.uiText(g, 'Nessuno', 320, 254, c.soft, { align: 'center', size: 10 });
  const max = 26, shown = got.length > max ? got.slice(0, max - 1) : got;
  const count = shown.length + (got.length > max ? 1 : 0);
  for (let i = 0; i < count; i++) {
    const row = Math.floor(i / 13), inRow = Math.min(13, count - row * 13);
    const x = 320 - (inRow - 1) * 15 + (i % 13) * 30, y = 258 + row * 30, u = shown[i];
    medal(g, c, x, y, 12);
    if (!u) { ART.uiText(g, '+' + (got.length - shown.length), x, y - 5, CREMA, { align: 'center', size: 10 }); continue; }
    drawUpIcon(g, u.icon, x, y, 1.45);
    if (u.n > 1) ART.uiText(g, 'x' + u.n, x + 14, y + 4, '#ffffff', { align: 'right', size: 10, outline: INK });
  }
}
// due scelte affiancate: il clic in basso a sinistra riprova, altrove si va al rifugio
function endKeys(g, c) {
  capRow(g, [['R', 'riprova subito']], 230, 322, c.ink);
  capRow(g, [['INVIO', 'torna al rifugio']], 410, 322, c.ink);
}
function drawGameOver(g, t) {
  const c = END_LOSS;
  drawRunPaper(g, c);
  ART.uiText(g, 'Sei caduto', 320, 24, c.title, { align: 'center', px: 36, shadow: c.paper.hi });
  ART.uiText(g, 'La polvere copre le tue tracce', 320, 62, c.soft, { align: 'center', size: 10 });
  drawRunSummary(g, c);
  if (G.overlayT > 0.6) endKeys(g, c);
}
function drawVictory(g, t) {
  const c = END_WIN;
  drawRunPaper(g, c);
  ART.rect(g, 100, 18, 440, 1, c.rule); ART.rect(g, 100, 341, 440, 1, c.rule);
  ART.uiText(g, 'Hai vinto', 320, 24, c.title, { align: 'center', px: 36, shadow: '#ffd24a' });
  ART.star(g, 196, 42, 9, '#b8771a'); ART.star(g, 444, 42, 9, '#b8771a');
  const bossName = sentence((DATA.BOSSES[floorBossId(G.floor)] || {}).name || 'Il boss');
  ART.uiText(g, uiTruncate(T('Il confine è libero') + ' · ' + bossName + ' ' + T('è caduto'), 420, 10), 320, 62, c.soft, { align: 'center', size: 10 });
  drawRunSummary(g, c);
  if (G.overlayT > 0.8) endKeys(g, c);
}

// ============================================================
//  RIFUGIO: il saloon tra una corsa e l'altra
// ============================================================
// postazioni del rifugio: il eroe ci cammina vicino e preme E (niente opzioni cliccabili)
const HUB_POSTS = [
  { id: 'road', label: 'La strada', desc: 'Parti per la spedizione', x: 320, y: 46, w: 92, h: 50, npc: null, ax: 320, ay: 68, reach: 36, pmx: 320, pmy: 78 },
  { id: 'bullets', label: 'Viejo', desc: 'Il bancone: storie e consigli', x: 76, y: 140, w: 96, h: 60, npc: 'Viejo', ax: 76, ay: 164, reach: 36, pmx: 76, pmy: 54 },
  { id: 'arsenal', label: 'Arsenale', desc: 'Armi da sbloccare per il pool', x: 508, y: 250, w: 62, h: 64, npc: 'Roco', ax: 508, ay: 284, reach: 36, pmx: 508, pmy: 186 },
  { id: 'piano', label: 'El pianista', desc: 'Due parole e un motivetto', x: 66, y: 210, w: 66, h: 50, npc: 'El Pianista', ax: 120, ay: 240, reach: 34, pmx: 118, pmy: 160 },
  { id: 'contracts', label: 'Contratti', desc: 'Firma un contratto: tre obiettivi, una ricompensa', x: 404, y: 80, w: 52, h: 36, npc: null, ax: 404, ay: 108, reach: 34, pmx: 404, pmy: 32 },
  { id: 'trophies', label: 'Trofei', desc: 'La bacheca dei boss sconfitti', x: 164, y: 73, w: 56, h: 28, npc: null, ax: 164, ay: 96, reach: 32, pmx: 164, pmy: 40 },
];
// arredi solidi del saloon del rifugio (stessi del fondale)
const HUB_COLLIDERS = [
  { type: 'rect', x: 28, y: 100, w: 96, h: 50 },   // bancone e Viejo
  { type: 'circle', x: 74, y: 268, r: 17 },    // tavolini accanto al piano
  { type: 'circle', x: 168, y: 292, r: 17 },
  { type: 'circle', x: 142, y: 134, r: 10 },   // barile in fondo al bancone
  { type: 'rect', x: 136, y: 60, w: 56, h: 26 },   // trofei
  { type: 'rect', x: 382, y: 66, w: 44, h: 30 },   // bacheca
  { type: 'rect', x: 41, y: 194, w: 50, h: 28 },    // pianoforte
  { type: 'circle', x: 120, y: 216, r: 7 },     // pianista
  { type: 'rect', x: 478, y: 244, w: 61, h: 24 },  // banco da lavoro
  { type: 'circle', x: 508, y: 240, r: 7 },     // Roco
  { type: 'rect', x: 544, y: 196, w: 50, h: 22 },  // armeria
  { type: 'rect', x: 544, y: 282, w: 24, h: 24 },
  { type: 'circle', x: 588, y: 262, r: 10 },
  { type: 'circle', x: 592, y: 292, r: 10 },
];
function hubPal(over) {
  const p = {};
  for (const k in ART.HERO_PAL) p[k] = ART.HERO_PAL[k];
  for (const k in over) p[k] = over[k];
  return p;
}
const HUB_NPC_PALS = {
  viejo: hubPal({ cloth: '#6a5a3a', clothHi: '#8f7c54', clothDk: '#4a3d26', hat: '#7a6a4a', hatHi: '#a1906a', hatDk: '#4f4430', band: '#3a2a1a', bandHi: '#5a4428', base: '#8a7a5a', baseHi: '#b0a07c', baseDk: '#5c5038', gold: '#c9b48a' }),
  roco: hubPal({ cloth: '#7a3a24', clothHi: '#a85a38', clothDk: '#522416', hat: '#5a3a22', hatHi: '#84582f', hatDk: '#3a2414', band: '#2c1c12', bandHi: '#4a3220', base: '#4a5a3a', baseHi: '#6e8058', baseDk: '#2f3a24', gold: '#d9b04a' }),
  rosa: hubPal({ cloth: '#7a2f5a', clothHi: '#a85080', clothDk: '#521c3a', hat: '#d9c9a2', hatHi: '#f2e6c8', hatDk: '#a89670', band: '#7a2f5a', bandHi: '#a85080', base: '#7a2f5a', baseHi: '#a85080', baseDk: '#521c3a', gold: '#ffd24a', hatGold: '#ffd24a' }),
  piano: hubPal({ cloth: '#2c2c3a', clothHi: '#4a4a60', clothDk: '#1a1a24', hat: '#1e1e28', hatHi: '#34344a', hatDk: '#101018', band: '#8a2a2a', bandHi: '#b8403a' }),
};
function hubMsg(text) { hub.msg = text; hub.msgT = 2.6; }
// arsenale: scheda 0 = primarie (si comprano e si impugnano), 1 = secondarie (entrano nelle casse)
const HUB_TABS = [{ label: 'Primarie', x: 252, w: 78 }, { label: 'Secondarie', x: 334, w: 88 }];
function hubGuns() { return hub.tab === 1 ? DATA.LOCKED_WEAPONS : DATA.PRIMARIES; }
function hubGunOwned(id) { return (hub.tab === 1 ? SAVE.unlocked : SAVE.primaries).indexOf(id) >= 0; }
function hubSetTab(i) { hub.tab = i; hub.sel2 = i === 0 ? Math.max(0, DATA.PRIMARIES.findIndex((w) => w.id === SAVE.primary)) : 0; Sfx.play('switchW'); }
function hubShopRows() {
  const out = [];
  if (hub.mode === 'arsenal') { const n = hubGuns().length; for (let i = 0; i < n; i++) out.push({ x: 116, y: 80 + i * 52, w: 408, h: 48, i: i }); }
  else if (hub.mode === 'tailor') { for (let i = 0; i < DATA.SKINS.length; i++) out.push({ x: 214, y: 76 + i * 34, w: 324, h: 30, i: i }); }
  else if (hub.mode === 'contracts') { const offs = hub.offers || []; for (let i = 0; i < offs.length; i++) out.push({ x: 92 + i * 156, y: 76, w: 144, h: 216, i: i }); }
  return out;
}
function hubPushOut(c, r) {
  if (c.type === 'rect') {
    const nx = clamp(hub.px, c.x, c.x + c.w), ny = clamp(hub.py, c.y, c.y + c.h);
    const dx = hub.px - nx, dy = hub.py - ny, d2 = dx * dx + dy * dy;
    if (d2 >= r * r) return;
    if (d2 > 1e-6) { const d = Math.sqrt(d2); hub.px += dx / d * (r - d); hub.py += dy / d * (r - d); }
    else {
      const l = hub.px - c.x, rr = c.x + c.w - hub.px, t = hub.py - c.y, b = c.y + c.h - hub.py;
      const mn = Math.min(l, rr, t, b);
      if (mn === l) hub.px = c.x - r; else if (mn === rr) hub.px = c.x + c.w + r; else if (mn === t) hub.py = c.y - r; else hub.py = c.y + c.h + r;
    }
  } else {
    const dx = hub.px - c.x, dy = hub.py - c.y, rr = r + c.r, d2 = dx * dx + dy * dy;
    if (d2 >= rr * rr) return;
    const d = Math.sqrt(d2) || 1;
    hub.px = c.x + dx / d * rr; hub.py = c.y + dy / d * rr;
  }
}
// camminata libera nel rifugio: WASD/frecce, collisioni con arredi e abitanti, E per interagire
function updateHubWalk(dt) {
  if (hub.mode !== 'main') { hub.moving = false; hub.vx = 0; hub.vy = 0; return; }
  let ix = 0, iy = 0;
  if (keyDown('left')) ix -= 1;
  if (keyDown('right')) ix += 1;
  if (keyDown('up')) iy -= 1;
  if (keyDown('down')) iy += 1;
  const il = Math.hypot(ix, iy);
  if (il > 0) { ix /= il; iy /= il; }
  const sp = 112;
  hub.vx += (ix * sp - hub.vx) * Math.min(1, dt * 14);
  hub.vy += (iy * sp - hub.vy) * Math.min(1, dt * 14);
  hub.px += hub.vx * dt; hub.py += hub.vy * dt;
  for (let k = 0; k < HUB_COLLIDERS.length; k++) hubPushOut(HUB_COLLIDERS[k], 7);
  hub.px = clamp(hub.px, 33, 607); hub.py = clamp(hub.py, 72, 323);
  const spd = Math.hypot(hub.vx, hub.vy);
  if (spd > 12) { hub.moving = true; hub.aim = Math.atan2(hub.vy, hub.vx); hub.walk += dt * (9 + spd * 0.045); }
  else { hub.moving = false; hub.walk = 0; }
  let best = -1, bestD = 1e9;
  for (let i = 0; i < HUB_POSTS.length; i++) {
    const p = HUB_POSTS[i];
    const d = Math.hypot(hub.px - p.ax, hub.py - p.ay);
    if (d <= p.reach && d < bestD) { bestD = d; best = i; }
  }
  hub.near = best; hub.sel = best >= 0 ? best : 0;
}
function hubKey(code, key) {
  if (hub.mode === 'main') {
    if (isGameKey(code, 'interact') || code === 'Enter' || code === 'NumpadEnter') { if (hub.near >= 0) hubActivate(hub.near); }
    else if (code === 'Escape' || code === 'Backspace') toMenu();
  } else if (hub.mode === 'dialog') {
    if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space' || code === 'Escape') hubDialogNext();
  } else if (hub.mode === 'arsenal' || hub.mode === 'tailor' || hub.mode === 'contracts') {
    if (hub.mode === 'arsenal' && ['ArrowLeft', 'KeyA', 'ArrowRight', 'KeyD'].indexOf(code) >= 0) { hubSetTab(hub.tab === 1 ? 0 : 1); return; }
    const n = hub.mode === 'arsenal' ? hubGuns().length : hub.mode === 'tailor' ? DATA.SKINS.length : (hub.offers ? hub.offers.length : 1);
    if (code === 'ArrowLeft' || code === 'KeyA' || code === 'ArrowUp' || code === 'KeyW') { hub.sel2 = (hub.sel2 + n - 1) % n; Sfx.play('switchW'); }
    else if (code === 'ArrowRight' || code === 'KeyD' || code === 'ArrowDown' || code === 'KeyS') { hub.sel2 = (hub.sel2 + 1) % n; Sfx.play('switchW'); }
    else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') hubBuy();
    else if (code === 'Escape' || code === 'Backspace') { hub.mode = 'main'; Sfx.play('switchW'); }
  }
}
function hubHover() {
  if (hub.mode === 'arsenal' || hub.mode === 'tailor' || hub.mode === 'contracts') {
    const rows = hubShopRows();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) { hub.sel2 = r.i; return; }
    }
  }
}
function hubClick() {
  if (hub.mode === 'main') return;
  if (hub.mode === 'dialog') { hubDialogNext(); return; }
  if (hub.mode === 'arsenal' || hub.mode === 'tailor' || hub.mode === 'contracts') {
    if (hub.mode === 'arsenal' && mouse.y >= 40 && mouse.y <= 57) {
      for (let i = 0; i < HUB_TABS.length; i++) if (mouse.x >= HUB_TABS[i].x && mouse.x <= HUB_TABS[i].x + HUB_TABS[i].w) { hubSetTab(i); return; }
    }
    const rows = hubShopRows();
    for (let i = 0; i < rows.length; i++) {
      const r = rows[i];
      if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) { hub.sel2 = r.i; hubBuy(); return; }
    }
    hub.mode = 'main'; Sfx.play('switchW');
  }
}
function hubActivate(i) {
  const p = HUB_POSTS[i]; if (!p) return; hub.sel = i;
  if (p.id === 'road') { Sfx.play('doorOpen'); startRun(); return; }
  if (p.id === 'arsenal') { hub.mode = 'arsenal'; hubSetTab(0); return; }
  if (p.id === 'tailor') { hub.mode = 'tailor'; hub.sel2 = 0; Sfx.play('switchW'); return; }
  if (p.id === 'contracts') {
    hub.mode = 'contracts';
    const seed = (hub.tick || 1) * 131 + (SAVE.contractsDone || 0) * 17 + (SAVE.runs || 0) * 7;
    hub.offers = Contracts.offers(seed, 3);
    hub.sel2 = 0;
    if (SAVE.contract) { for (let i = 0; i < hub.offers.length; i++) if (hub.offers[i].id === SAVE.contract.id) hub.sel2 = i; }
    Sfx.play('switchW'); return;
  }
  if (p.id === 'trophies') { hub.mode = 'dialog'; hub.npc = 'Bacheca dei trofei'; hub.line = 0; hub.lines = trophyLines(); Sfx.play('switchW'); return; }
  hub.mode = 'dialog'; hub.npc = p.npc; hub.line = 0;
  hub.lines = p.id === 'bullets' ? viejoLines() : pianistaLines();
  Sfx.play(p.id === 'piano' ? 'itemGet' : 'switchW');
}
function hubDialogNext() {
  hub.line++;
  if (!hub.lines || hub.line >= hub.lines.length) { hub.mode = 'main'; hub.lines = null; Sfx.play('switchW'); return; }
  Sfx.play('switchW');
}
function hubBuy() {
  if (hub.mode === 'contracts') {
    const off = hub.offers && hub.offers[hub.sel2]; if (!off) return;
    if (SAVE.contract && SAVE.contract.id === off.id) { hubMsg(T('Contratto già firmato: ') + sentence(off.name)); return; }
    if (SAVE.contract && SAVE.contract.id !== off.id) { hubMsg('Hai già un contratto attivo'); Sfx.play('empty'); return; }
    SAVE.contract = { id: off.id }; saveGame();
    hub.mode = 'main'; Sfx.play('itemGet');
    hubMsg(T('Contratto firmato: ') + sentence(off.name) + ' · ' + off.reward + ' ' + T('crediti'));
    return;
  }
  if (hub.mode === 'arsenal') {
    const it = hubGuns()[hub.sel2]; if (!it) return;
    const def = DATA.WEAPONS[it.id], wname = sentence(def.name), prim = hub.tab !== 1;
    // la primaria comprata si impugna subito
    const take = function () { if (prim) { SAVE.primaries.push(it.id); SAVE.primary = it.id; } else SAVE.unlocked.push(it.id); saveGame(); Sfx.play('itemGet'); };
    if (hubGunOwned(it.id)) {
      if (!prim) { hubMsg(wname + T(' è già nel tuo pool')); return; }
      if (SAVE.primary !== it.id) { SAVE.primary = it.id; saveGame(); Sfx.play('cock'); }
      hubMsg(wname + T(' in mano: parti con questa'));
      return;
    }
    const ch = Contracts.challenge(it.challenge, SAVE.counters);
    if (ch && ch.done) {
      take();
      hubMsg(wname + T(' sbloccata con la sfida!'));
      return;
    }
    if (SAVE.credits < it.cost) { hubMsg(T('Crediti insufficienti: servono ') + it.cost); Sfx.play('empty'); return; }
    SAVE.credits -= it.cost; take();
    hubMsg(wname + T(prim ? ' in mano: parti con questa' : ' sbloccata: ora si trova nelle casse'));
    return;
  }
  if (hub.mode === 'tailor') {
    const sk = DATA.SKINS[hub.sel2]; if (!sk) return;
    const owned = SAVE.skins.indexOf(sk.id) >= 0, sname = sentence(sk.name);
    if (!owned) {
      if (SAVE.credits < sk.cost) { hubMsg(T('Crediti insufficienti: servono ') + sk.cost); Sfx.play('empty'); return; }
      SAVE.credits -= sk.cost; SAVE.skins.push(sk.id); saveGame(); Sfx.play('itemGet');
    }
    if (SAVE.skin !== sk.id) { SAVE.skin = sk.id; saveGame(); hubMsg(sname + T(' in dosso')); Sfx.play('switchW'); }
    else hubMsg(sname + T(' è già in dosso'));
  }
}
function viejoLines() {
  const out = [];
  if (SAVE.runs === 0) out.push('Benvenuto al rifugio, forestiero. Qui si torna dopo ogni sparatoria.');
  else if (SAVE.wins > 0) out.push('Il confine è libero grazie a te. Ma i banditi tornano sempre.');
  else out.push('Sei tornato con le ossa rotte? Capita. Almeno i crediti restano.');
  out.push('Le casse danno solo le armi del tuo pool. Le altre le compri da Roco.');
  if (SAVE.bossKills.length === 0) out.push("Il primo boss ti lascia un'arma nuova. Sempre. Prova a batterlo.");
  else if (SAVE.bossKills.length < DATA.FLOOR_COUNT) out.push(TF('Hai messo a terra {n} boss. Gli altri ti aspettano con un\'arma in più.', { n: SAVE.bossKills.length }));
  else out.push('Tutti i boss a terra. Tre armi nuove, e il confine è tuo.');
  out.push('Se sei messo male, i cuori dei banditi e i forzieri ti rimettono in piedi.');
  return out;
}
function trophyLines() {
  const out = [];
  const names = [['jefe', 'El Jefe'], ['toro', 'El Toro'], ['reverendo', 'Il Reverendo'], ['verdugo', 'El Verdugo']];
  for (let i = 0; i < names.length; i++) out.push(T(names[i][1]) + ': ' + T(SAVE.bossKills.indexOf(names[i][0]) >= 0 ? 'battuto, trofeo in bacheca.' : 'ancora in piedi, nessun trofeo.'));
  out.push(T('El Cuervo (segreto):') + ' ' + T(SAVE.secretBoss ? 'battuto, il tesoro è tuo.' : 'vive nelle stanze segrete dei piani 2 e 3.'));
  out.push("Sconfiggi un boss per ogni coppa. Le coppe dei primi tre boss valgono un'arma nuova.");
  return out;
}
function pianistaLines() {
  const all = [
    'Questa è una ballata in mi minore. La suono sempre prima di uno scontro.',
    SAVE.wins > 0 ? 'Si dice che il confine sia libero. Stasera suono allegro.' : 'Si dice che El Jefe non dorma mai. Io invece sì.',
    SAVE.bossKills.length >= DATA.FLOOR_COUNT ? 'Tutti i boss a terra: stasera offrono tutti. Quasi.' : 'Batti un boss e ti sentirai un eroe. E suonerai meglio.',
    'Il twang viene dalla chitarra. Il fischio dalla gola. Le pallottole dalla capriola.',
  ];
  const k = (SAVE.runs + (hub.tick || 0)) % all.length;
  return [all[k], 'Il rumore di questa valle è cambiato. Ascolta bene la prossima sparatoria.'];
}
function drawHubPerson(g, x, y, pal, aim, t, arm, moving, walk, moveAng, hero) {
  ART.ell(g, x + 1, y + 6, 8.5, 4.5, 'rgba(0,0,0,0.28)');
  g.save(); g.translate(Math.round(x), Math.round(y));
  ART.drawGunslinger(g, { aim: aim, moving: !!moving, moveAng: moveAng || 0, walk: walk || 0, recoil: 0, arm: arm || null, bowler: false, flaps: false, hero: !!hero, t: t }, pal);
  g.restore();
}
function drawHub(g, t) {
  if (!hub.bg) hub.bg = ART.buildMenuBackground(false);
  g.drawImage(hub.bg, 0, 0, W, H);
  ART.drawDoor(g, { openT: 1 }, t); // l'uscita verso la strada, aperta e illuminata
  // zerbino davanti alla porta: le due frange della passatoia, senza il mezzo
  const rug = SCENERY.get('prop_tappeto');
  if (rug) {
    const k = 64 / rug.width, sh = Math.round(17 / k);
    g.drawImage(rug, 0, 0, rug.width, sh, 288, 68, 64, 17);
    g.drawImage(rug, 0, rug.height - sh, rug.width, sh, 288, 85, 64, 17);
  }
  // luce calda su bancone, arsenale e pianoforte
  for (const [lx, ly, lr] of [[78, 130, 100], [536, 234, 96], [80, 222, 96]]) {
    const glow = g.createRadialGradient(lx, ly, 4, lx, ly, lr);
    glow.addColorStop(0, 'rgba(255,170,70,0.20)'); glow.addColorStop(1, 'rgba(255,170,70,0)');
    g.fillStyle = glow; g.fillRect(lx - lr, ly - lr, lr * 2, lr * 2);
  }
  // vignettatura agli angoli e in basso
  const vig = g.createRadialGradient(320, 170, 190, 320, 170, 410);
  vig.addColorStop(0, 'rgba(8,4,3,0)'); vig.addColorStop(1, 'rgba(8,4,3,0.55)');
  g.fillStyle = vig; g.fillRect(0, 0, W, H);
  g.fillStyle = 'rgba(14,8,5,0.14)'; g.fillRect(0, 0, W, H);
  // bacheca dei contratti (in alto al centro) e rastrelliera dei trofei (a destra)
  if (SCENERY.has('prop_bacheca')) {
    ART.ell(g, 404, 97, 22, 4, 'rgba(0,0,0,0.35)');
    SCENERY.stand(g, 'prop_bacheca', 404, 98);
    if (SAVE.contract) { ART.rect(g, 416, 80, 7, 6, '#120a0a'); ART.rect(g, 417, 81, 5, 4, '#9be08a'); }
  } else {
    ART.rect(g, 364, 70, 52, 34, '#1d110b');
    ART.rect(g, 366, 72, 48, 30, '#8a5a30');
    ART.rect(g, 366, 72, 48, 3, '#c98f4e');
    ART.rect(g, 370, 77, 14, 20, '#f2e2c0'); ART.rect(g, 388, 78, 22, 10, '#f2e2c0'); ART.rect(g, 388, 91, 22, 8, '#e8d2a8');
    ART.rect(g, 372, 80, 10, 1, '#8a6a4a'); ART.rect(g, 372, 83, 10, 1, '#8a6a4a'); ART.rect(g, 372, 86, 8, 1, '#8a6a4a');
    ART.rect(g, 390, 80, 18, 1, '#8a6a4a'); ART.rect(g, 390, 83, 15, 1, '#8a6a4a'); ART.rect(g, 390, 93, 18, 1, '#8a6a4a');
    ART.rect(g, 377, 74, 2, 2, '#c23a30'); ART.rect(g, 398, 76, 2, 2, '#c23a30');
    if (SAVE.contract) { ART.rect(g, 374, 91, 6, 5, '#9be08a'); ART.rect(g, 375, 93, 4, 1, '#1d110b'); }
  }
  const tro = [['jefe', '#ffd24a', 'sombrero'], ['toro', '#e0a040', 'corna'], ['reverendo', '#d9d0e8', 'libro'], ['verdugo', '#e04a3c', 'ascia'], ['cuervo', '#8fd0e0', 'piuma']];
  const won = (id) => (id === 'cuervo' ? SAVE.secretBoss : SAVE.bossKills.indexOf(id) >= 0);
  if (SCENERY.has('hub_rastrelliera')) {
    // ombra sul muro: la sagoma della mensola, scurita e spostata in basso
    g.save(); g.globalAlpha = 0.4; g.filter = 'brightness(0)';
    SCENERY.stand(g, 'hub_rastrelliera', 167, 95);
    g.restore();
    SCENERY.stand(g, 'hub_rastrelliera', 164, 90);
    tro.forEach((v, i) => {
      if (!SCENERY.has('trofeo_' + v[2])) return;
      g.save();
      // i trofei mancanti restano un'ombra sulla mensola
      if (!won(v[0])) g.globalAlpha = 0.22;
      ART.ell(g, 139 + i * 13, 65, 6, 1.6, 'rgba(0,0,0,0.45)');
      SCENERY.stand(g, 'trofeo_' + v[2], 138 + i * 13, 65);
      g.restore();
    });
  } else {
  g.save(); g.translate(136 - 578, 60 - 152);
  ART.rect(g, 578, 152, 56, 26, '#1d110b');
  ART.rect(g, 580, 154, 52, 22, '#3a2416');
  ART.rect(g, 580, 154, 52, 3, '#8a5a30');
  ART.rect(g, 580, 172, 52, 4, '#6b4222');
  {
    for (let i = 0; i < 5; i++) {
      const tx = 588 + i * 10, ty = 168;
      const got = won(tro[i][0]);
      if (got) {
        ART.rect(g, tx - 3, ty - 6, 6, 2, '#1d110b'); ART.rect(g, tx - 2, ty - 5, 4, 2, tro[i][1]);
        ART.rect(g, tx - 4, ty - 3, 8, 6, '#1d110b'); ART.rect(g, tx - 3, ty - 2, 6, 4, tro[i][1]);
        ART.rect(g, tx - 1, ty + 3, 2, 2, tro[i][1]); ART.rect(g, tx - 3, ty + 5, 6, 1, '#1d110b');
        ART.rect(g, tx - 2, ty - 2, 1, 2, '#fff6d0');
      } else {
        ART.rect(g, tx - 3, ty - 2, 6, 7, '#241a14'); ART.rect(g, tx - 1, ty - 5, 2, 3, '#241a14');
      }
    }
  }
  g.restore();
  }
  // abitanti, arredi ed eroe con la skin scelta, ordinati per profondita (y = base a terra)
  const people = [];
  const npc = (x, y, id, pal, aim, n, mirror) => people.push({ x: x, y: y, art: id, pal: pal, aim: aim, npc: n, mirror: mirror });
  npc(76, 104, 'npc_viejo', HUB_NPC_PALS.viejo, 0.15 + Math.sin(t * 0.8) * 0.05, 0);
  npc(508, 240, 'npc_arsenale', HUB_NPC_PALS.roco, -1.25, 1);
  npc(120, 216, 'npc_pianista', HUB_NPC_PALS.piano, 0.4, 3);
  const prop = (id, x, base, y) => { if (SCENERY.has(id)) people.push({ x: x, y: y, prop: id, base: base }); };
  prop('prop_bancone', 76, 150, 136);
  prop('prop_tavolino', 74, 287, 274);
  prop('prop_tavolino', 168, 311, 298);
  prop('prop_pianoforte', 66, 222, 214);
  prop('arr_rifugio_armeria', 568, 218, 210);
  prop('arr_rifugio_banco', 508, 268, 258);
  let heroAim = hub.aim;
  if (!hub.moving && hub.near >= 0) { const hp = HUB_POSTS[hub.near]; heroAim = Math.atan2(hp.ay - hub.py, hp.ax - hub.px); }
  people.push({ x: hub.px, y: hub.py, pal: heroSet().pal, arm: heroSet().arm, aim: heroAim, moving: hub.moving, walk: hub.walk, moveAng: hub.aim, hero: true });
  people.sort(function (a, b) { return a.y - b.y; });
  for (let i = 0; i < people.length; i++) {
    const q = people[i];
    if (q.prop) {
      // ombra sotto l'oggetto, sfumata in due passate; i tavoli poggiano sulle gambe, piu' in alto
      const table = q.prop === 'prop_tavolino';
      const sw = { prop_bancone: 50, prop_pianoforte: 27, arr_rifugio_armeria: 25, arr_rifugio_banco: 31 }[q.prop] || 18, sy = q.base - (table ? 5 : 2);
      ART.ell(g, q.x + 1, sy, sw + 3, table ? 8 : 6, 'rgba(0,0,0,0.20)');
      ART.ell(g, q.x + 1, sy, sw - 3, table ? 5 : 4, 'rgba(0,0,0,0.28)');
      SCENERY.stand(g, q.prop, q.x, q.base, /^arr_/.test(q.prop) ? SCENERY.get(q.prop).width * 2 / 3 : 0); continue;
    }
    if (q.art && SCENERY.has(q.art)) {
      ART.ell(g, q.x + 1, q.y + 7, 12, 4.5, 'rgba(0,0,0,0.35)');
      // respiro lento, sfasato da un abitante all'altro
      SCENERY.stand(g, q.art, q.x, q.y + 8 + (Math.sin(t * 2.1 + q.npc * 1.9) > 0.6 ? 2 / 3 : 0), 0, q.mirror);
      continue;
    }
    drawHubPerson(g, q.x, q.y, q.pal, q.aim, t + (q.npc || 0) * 0.8, q.arm, q.moving, q.walk, q.moveAng, q.hero);
  }
  // targhetta con tasto [e] sulla postazione piu vicina
  if (hub.mode === 'main' && hub.near >= 0) {
    const p = HUB_POSTS[hub.near];
    const bob = Math.round(Math.sin(t * 5) * 1.6);
    const label = sentence(p.label), w = keyPillWidth(label);
    const bx = clamp(Math.round(p.pmx - w / 2), 8, W - 8 - w), by = p.pmy + bob;
    drawKeyPill(g, label, bx, by);
  }
  // targhette delle postazioni: visibili solo a distanza ravvicinata per evitare sovrapposizioni sugli arredi
  if (hub.mode === 'main') {
    for (let i = 0; i < HUB_POSTS.length; i++) {
      if (i === hub.near) continue;
      const p = HUB_POSTS[i];
      const dx = hub.px - p.ax, dy = hub.py - p.ay;
      if (dx * dx + dy * dy > 115 * 115) continue;
      const label = sentence(p.label), lw = uiMeasure(label, 9, 600);
      const bx = clamp(Math.round(p.pmx - lw / 2 - 7), 8, W - 8 - lw - 14), by = p.pmy + 1;
      woodTag(g, bx, by, lw + 14, 14);
      ART.uiText(g, label, bx + 7, by + 3, '#f0d9a8', { size: 9, weight: 600 });
    }
  }
  // card in alto: nome del rifugio, crediti e progressi
  flatPanel(g, 8, 6, 204, 24, '#b58645');
  uiHeading(g, 'Il rifugio', 18, 10, 12, { col: UI_STYLE.brassBright, shadow: null });
  {
    const credText = String(SAVE.credits), cw = uiMeasure(credText, 11, 600), cx = 204 - 9 - cw;
    drawUpIcon(g, 'moneta', cx - 1, 18.5, 0.8);
    ART.uiText(g, credText, 203, 14, '#ffd76a', { align: 'right', size: 11, weight: 600 });
  }
  flatPanel(g, 428, 6, 204, 24, '#b58645');
  ART.uiText(g, T('Armi') + ' ' + weaponPool().length + '/' + DATA.SECONDARY_IDS.length, 438, 14, '#e0cfa8', { size: 10, weight: 600 });
  ART.uiText(g, T('Boss') + ' ' + SAVE.bossKills.length + '/' + DATA.FLOOR_COUNT, 622, 14, '#e0cfa8', { size: 10, weight: 600, align: 'right' });
  // barra in basso
  if (hub.mode === 'main') {
    flatPanel(g, 8, 330, 624, 24, '#b58645');
    const rightHint = hub.near >= 0 ? 'e: conferma · esc: menu' : 'e: interagisci · esc: menu';
    const rhw = uiMeasure(rightHint, 10, 600);
    ART.uiText(g, rightHint, 622, 338, '#b8a888', { align: 'right', size: 10, weight: 600 });
    if (hub.near >= 0) {
      const p = HUB_POSTS[hub.near];
      const label = sentence(p.label), desc = sentence(p.desc), lw = uiMeasure(label, 11, 700);
      ART.uiText(g, label, 18, 338, '#ffd76a', { size: 11, weight: 700 });
      const descMax = 622 - rhw - 14 - (18 + lw + 12);
      ART.uiText(g, uiTruncate(desc, descMax, 10), 18 + lw + 12, 339, '#e9d8b8', { size: 10 });
    } else {
      ART.uiText(g, 'wasd muovi · mouse mira · clic spara · destro oggetto · spazio capriola · e interagisci · tab mappa', 18, 339, '#e9d8b8', { size: 10 });
      if (!SAVE.runs) {
        const first = T('La strada in alto per partire'), fw = uiMeasure(first, 10) + 20;
        woodTag(g, 320 - fw / 2, 310, fw, 15);
        ART.uiText(g, first, 320, 314, '#ffe9c0', { align: 'center', size: 10 });
      }
    }
  }
  if (hub.mode === 'arsenal') drawHubArsenal(g, t);
  else if (hub.mode === 'contracts') drawHubContracts(g, t);
  else if (hub.mode === 'tailor') drawHubTailor(g, t);
  else if (hub.mode === 'dialog') drawHubDialog(g, t);
  if (hub.msgT > 0 && hub.msg) {
    const k = clamp(Math.min(hub.msgT / 0.3, 1), 0, 1);
    const label = sentence(hub.msg), tw = uiMeasure(label, 10, 600), w = tw + 20, x = Math.round(320 - w / 2), y = 304;
    g.save(); g.globalAlpha = k;
    woodTag(g, x, y, w, 17);
    ART.uiText(g, label, 320, y + 5, '#ffe9c0', { align: 'center', size: 10, weight: 600 });
    g.restore();
  }
}
function drawCredits(g, xr, y, col) {
  const s = String(SAVE.credits), w = uiMeasure(s, 12);
  drawUpIcon(g, 'moneta', xr - w - 9, y + 7, 1);
  ART.uiText(g, s, xr, y, col, { align: 'right', size: 12, outline: INK });
}
function drawHubArsenal(g, t) {
  g.fillStyle = 'rgba(12,6,4,0.78)'; g.fillRect(0, 0, W, H);
  mFerro(g, 96, 32, 448, 296);
  ART.uiText(g, 'Arsenale di Roco', 116, 44, '#e6edf2', { size: 12, weight: 700, shadow: '#0b0d10' });
  drawCredits(g, 524, 44, '#ffd76a');
  for (let i = 0; i < HUB_TABS.length; i++) {
    const tb = HUB_TABS[i], on = (hub.tab === 1 ? 1 : 0) === i;
    ART.rect(g, tb.x, 40, tb.w, 17, on ? '#ffd24a' : '#0b0d10'); ART.rect(g, tb.x + 1, 41, tb.w - 2, 15, on ? '#39434c' : '#20262b');
    ART.uiText(g, tb.label, tb.x + tb.w / 2, 44, on ? '#ffffff' : '#94a3ae', { align: 'center', size: 10 });
  }
  const prim = hub.tab !== 1;
  ART.uiText(g, prim ? 'Scegli con quale arma cominciare la corsa' : 'Le armi sbloccate entrano nel pool delle casse', 116, 66, '#b9c6d0', { size: 10 });
  const rows = hubShopRows();
  for (let i = 0; i < rows.length; i++) {
    const it = hubGuns()[i], def = DATA.WEAPONS[it.id], r = rows[i], sel = hub.sel2 === i;
    const owned = hubGunOwned(it.id), held = prim && SAVE.primary === it.id;
    const ch = Contracts.challenge(it.challenge, SAVE.counters);
    const free = !owned && ch && ch.done, poor = !owned && !free && SAVE.credits < it.cost;
    ART.rect(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, sel ? '#ffd24a' : '#0b0d10');
    ART.rect(g, r.x, r.y, r.w, r.h, sel ? '#39434c' : '#20262b');
    ART.rect(g, r.x + 4, r.y + 4, 92, r.h - 8, '#171b20');
    g.save(); if (poor) g.globalAlpha = 0.45; gunArt(g, it.id, r.x + 50, r.y + r.h / 2, 80, true); g.restore();
    const tx = r.x + 104;
    ART.uiText(g, sentence(def.name), tx, r.y + 6, owned ? '#9be08a' : '#ffffff', { size: 10 });
    ART.uiText(g, uiTruncate(sentence(it.note), 190, 10), tx, r.y + 19, '#b9c6d0', { size: 10 });
    if (ch) ART.uiText(g, uiTruncate(sentence(ch.label) + ' ' + ch.cur + '/' + ch.n, r.w - 114, 10), tx, r.y + 33, ch.done ? '#9be08a' : '#8fd0e0', { size: 10 });
    const rx = r.x + r.w - 10;
    if (owned) ART.uiText(g, held ? 'In mano' : prim ? 'Tua' : 'Sbloccata', rx, r.y + 6, held ? '#ffd24a' : '#9be08a', { align: 'right', size: 10 });
    else if (free) ART.uiText(g, 'Gratis', rx, r.y + 6, '#9be08a', { align: 'right', size: 10 });
    else {
      // troppo caro: prezzo spento e sbarrato dal lucchetto
      const price = it.cost + ' ' + T('crediti');
      ART.uiText(g, price, rx, r.y + 6, poor ? '#94706c' : '#ffd24a', { align: 'right', size: 10 });
      if (poor) drawUpIcon(g, 'lucchetto', rx - uiMeasure(price, 10) - 8, r.y + 10, 0.8);
    }
  }
  if (!prim) {
    ART.uiText(g, 'Nel tuo pool', 116, 241, '#ffd76a', { size: 10 });
    const plines = uiWrap(weaponPool().map((id) => sentence(DATA.WEAPONS[id].name)).join(' · '), 408, 10);
    for (let i = 0; i < plines.length && i < 2; i++) {
      ART.uiText(g, i === 1 && plines.length > 2 ? uiTruncate(plines.slice(1).join(' '), 408, 10) : plines[i], 116, 255 + i * 12, '#dfe7ec', { size: 10 });
    }
  }
  capRow(g, [['INVIO', prim ? 'compra o impugna' : 'sblocca'], ['A D', 'cambia scheda'], ['ESC', 'indietro']], 320, 300, '#dfe7ec');
}
function drawHubContracts(g, t) {
  g.fillStyle = 'rgba(12,6,4,0.78)'; g.fillRect(0, 0, W, H);
  mLegno(g, 80, 26, 480, 308);
  uiHeading(g, 'Bacheca dei contratti', 320, 37, 19, { align: 'center', col: UI_STYLE.brassBright });
  ART.uiText(g, 'Scegli un contratto: completa i 3 obiettivi in una sola corsa', 320, 59, '#c9b696', { align: 'center', size: 10 });
  const rows = hubShopRows();
  for (let i = 0; i < rows.length; i++) {
    const off = hub.offers && hub.offers[i], r = rows[i], sel = hub.sel2 === i;
    if (!off) continue;
    const signed = SAVE.contract && SAVE.contract.id === off.id;
    const other = SAVE.contract && SAVE.contract.id !== off.id;
    const x = r.x, y = r.y - (sel ? 2 : 0), cx = x + r.w / 2;
    if (sel) ART.rect(g, x - 4, y - 4, r.w + 8, r.h + 8, OTTH);
    mCarta(g, x, y, r.w, r.h, 11 + i * 9);
    chiodo(g, cx, y + 6);
    ART.uiText(g, 'WANTED', cx, y + 14, '#3a1a10', { align: 'center', size: 20 });
    ART.rect(g, x + 14, y + 39, r.w - 28, 1, '#8a5a34'); ART.rect(g, x + 14, y + 41, r.w - 28, 1, '#8a5a34');
    ART.uiText(g, uiTruncate(sentence(off.name), r.w - 16, 10), cx, y + 47, '#8e1f22', { align: 'center', size: 10 });
    let gy = y + 66;
    for (let k = 0; k < off.goals.length; k++) {
      ART.rect(g, x + 10, gy, 9, 9, '#6b4526'); ART.rect(g, x + 11, gy + 1, 7, 7, '#f6e6c4');
      const lines = uiWrap(sentence(off.goals[k].label), r.w - 34, 10).slice(0, 3);
      for (let j = 0; j < lines.length; j++) ART.uiText(g, lines[j], x + 24, gy + j * 11, '#45261a', { size: 10 });
      gy += lines.length * 11 + 8;
    }
    const by = y + r.h - 36;
    ART.rect(g, x + 14, by, r.w - 28, 22, signed ? '#2f6a2e' : other ? '#8a7a62' : '#7a1c20');
    ART.rect(g, x + 14, by, r.w - 28, 1, 'rgba(255,255,255,0.25)');
    const label = signed ? T('Firmato') : other ? T('Occupato') : '+' + off.reward + ' ' + T('crediti');
    ART.uiText(g, label, cx, by + 7, '#ffe9c0', { align: 'center', size: 10 });
  }
  capRow(g, [['INVIO', 'firma'], ['ESC', 'indietro']], 320, 309);
}
// l'eroe come si vede in gioco, ingrandito il doppio: lo sprite ha misura fissa, quindi passa da un foglio a parte
let previewSheet = null;
function drawHeroPreview(g, skinId, set, cx, feet, t) {
  if (typeof document === 'undefined' || !document.createElement) return;
  if (!previewSheet) { previewSheet = document.createElement('canvas'); previewSheet.width = previewSheet.height = 180; }
  const x = previewSheet.getContext('2d');
  x.setTransform(1, 0, 0, 1, 0, 0); x.clearRect(0, 0, 180, 180);
  x.setTransform(3, 0, 0, 3, 90, 132); x.imageSmoothingEnabled = false;
  // il disegno sceglie sprite o codice dalla skin indossata: per l'anteprima vale quella selezionata
  const worn = SAVE.skin;
  SAVE.skin = skinId;
  try { ART.drawGunslinger(x, { aim: Math.PI * 0.42, moving: false, moveAng: 0, walk: 0, recoil: 0, arm: set.arm, bowler: false, flaps: false, hero: true, t: t }, set.pal); }
  finally { SAVE.skin = worn; }
  g.save(); g.imageSmoothingEnabled = false; g.drawImage(previewSheet, cx - 60, feet - 100, 120, 120); g.restore();
}
function drawHubTailor(g, t) {
  g.fillStyle = 'rgba(12,6,4,0.78)'; g.fillRect(0, 0, W, H);
  mStoffa(g, 88, 28, 464, 304);
  ART.uiText(g, 'Sarto di Donna Rosa', 102, 42, '#ffe9c0', { size: 12, weight: 700, shadow: '#2a0c13' });
  drawCredits(g, 538, 42, '#ffd76a');
  // anteprima: il Forestiero con la skin selezionata
  const look = DATA.SKINS[hub.sel2] || DATA.SKINS[0], set = heroSet(look.id);
  ART.rect(g, 101, 75, 102, 204, INK); ART.rect(g, 102, 76, 100, 202, '#2a1016');
  ART.ell(g, 152, 244, 32, 8, '#4b1a25');
  drawHeroPreview(g, look.id, set, 152, 244, t);
  const rows = hubShopRows();
  for (let i = 0; i < rows.length; i++) {
    const sk = DATA.SKINS[i], r = rows[i], sel = hub.sel2 === i;
    const owned = SAVE.skins.indexOf(sk.id) >= 0, equipped = SAVE.skin === sk.id;
    ART.rect(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, sel ? OTTH : '#2a0c13');
    ART.rect(g, r.x, r.y, r.w, r.h, sel ? '#7d2f3c' : '#3f131d');
    const pal = hubPal(sk.over);
    // campioni di stoffa, col bordino chiaro per staccare anche quelli scuri
    [pal.base, pal.cloth, pal.hat].forEach((c, k) => {
      const sx = r.x + 6 + k * 19, sy = r.y + 6;
      ART.rect(g, sx - 1, sy - 1, 18, 20, INK); ART.rect(g, sx, sy, 16, 18, '#f2dcae'); ART.rect(g, sx + 1, sy + 1, 14, 16, c);
      for (let q = 1; q < 15; q += 4) ART.rect(g, sx + q, sy + 1, 2, 16, 'rgba(255,255,255,0.14)');
    });
    const tx = r.x + 66, rx = r.x + r.w - 8;
    const price = equipped ? T('In dosso') : owned ? T('Tua') : sk.cost + ' ' + T('crediti');
    const poor = !owned && SAVE.credits < sk.cost;
    ART.uiText(g, price, rx, r.y + 5, equipped ? '#a8e08a' : owned ? '#8fd0e0' : poor ? '#b08088' : '#ffd24a', { align: 'right', size: 10 });
    ART.uiText(g, sentence(sk.name), tx, r.y + 5, equipped ? '#a8e08a' : CREMA, { size: 10 });
    ART.uiText(g, uiTruncate(sentence(sk.desc), rx - tx, 10), tx, r.y + 17, '#d8b4ae', { size: 10 });
  }
  capRow(g, [['INVIO', 'compra o indossa'], ['ESC', 'indietro']], 320, 306);
}
// chi parla -> disegno da cui ricavare il ritratto (provvisorio: mezzo busto dello sprite)
const PORTRAITS = { Viejo: 'npc_viejo', Roco: 'npc_arsenale', 'Donna Rosa': 'npc_sarto', 'El Pianista': 'npc_pianista' };
function drawHubDialog(g, t) {
  g.fillStyle = 'rgba(12,6,4,0.30)'; g.fillRect(0, 0, W, H);
  const x = 44, y = 276, w = 552, h = 72;
  mLegno(g, x, y, w, h);
  const art = PORTRAITS[hub.npc];
  let tx = x + 16;
  if (art) {
    ART.rect(g, x + 9, y + 9, 54, 54, OTTD); ART.rect(g, x + 10, y + 10, 52, 52, '#120a06');
    const img = typeof SCENERY !== 'undefined' && SCENERY.get(art);
    if (img) {
      const side = Math.min(img.width, img.height) * 0.7;
      g.save(); g.imageSmoothingEnabled = false; g.drawImage(img, (img.width - side) / 2, 0, side, side, x + 10, y + 11, 52, 52); g.restore();
    }
    tx = x + 74;
  }
  const name = sentence(hub.npc || 'Npc'), nw = uiMeasure(name, 10) + 22;
  ART.rect(g, x + 11, y - 15, nw + 2, 17, INK); ART.rect(g, x + 12, y - 14, nw, 15, '#4a2e1a'); ART.rect(g, x + 12, y - 14, nw, 1, OTT);
  ART.uiText(g, name, x + 23, y - 10, '#ffd76a', { size: 10 });
  const lines = uiWrap(sentence((hub.lines && hub.lines[hub.line]) || ''), x + w - 16 - tx, 10).slice(0, 3);
  for (let i = 0; i < lines.length; i++) ART.uiText(g, lines[i], tx, y + 14 + i * 13, '#f2e2b8', { size: 10 });
  const total = hub.lines ? hub.lines.length : 1;
  for (let i = 0; i < total; i++) ART.rect(g, tx + i * 7, y + h - 14, 4, 3, i <= hub.line ? OTT : '#4a3828');
  // il tasto sta dentro la cornice, col suo margine
  const label = 'continua', lw = uiMeasure(label, 10), bx = x + w - 14 - lw - 5 - capW('INVIO');
  keyCap(g, 'INVIO', bx, y + h - 24);
  g.save(); g.globalAlpha = 0.7 + 0.3 * Math.sin(t * 5);
  ART.uiText(g, label, bx + capW('INVIO') + 5, y + h - 21, OTTH, { size: 10 });
  g.restore();
}

// ---------------- menu principale ----------------
// parallasse: il protagonista si muove piu della strada dietro di lui
const menuLook = { x: 0, y: 0 };
function drawMenuArt(g, t) {
  // segue il mouse con un filo di ritardo; a mouse fermo resta un dondolio lento
  const tx = clamp(mouse.x / W * 2 - 1, -1, 1) * 0.75 + Math.sin(t * 0.35) * 0.25;
  const ty = clamp(mouse.y / H * 2 - 1, -1, 1) * 0.75 + Math.sin(t * 0.27 + 1) * 0.25;
  menuLook.x += (tx - menuLook.x) * 0.05; menuLook.y += (ty - menuLook.y) * 0.05;
  const zoom = W * 1.035; // un po' piu grande dello schermo: i bordi non si scoprono mai
  SCENERY.centred(g, 'ui_bg', W / 2 - menuLook.x * 3, H / 2 - menuLook.y * 2, zoom);
  // il livello del personaggio e' ritagliato al suo contorno: x 1287, y 348, 330x664 sullo sfondo 1920x1080
  const k = zoom / 1920;
  SCENERY.centred(g, 'ui_bg_eroe', W / 2 + (1287 + 165 - 960) * k - menuLook.x * 7, H / 2 + (348 + 332 - 540) * k - menuLook.y * 3.5, 330 * k);
  // ombra a sinistra: i pulsanti si staccano dalla strada
  const shade = g.createLinearGradient(0, 0, 420, 0);
  shade.addColorStop(0, 'rgba(24,10,8,0.62)'); shade.addColorStop(1, 'rgba(24,10,8,0)');
  g.fillStyle = shade; g.fillRect(0, 0, 420, H);
  // polvere che attraversa la strada
  g.save();
  for (let i = 0; i < 14; i++) {
    const px = (i * 97 + t * (9 + (i % 3) * 4)) % (W + 20) - 10;
    g.globalAlpha = 0.25 + 0.15 * Math.sin(t * 1.3 + i * 2);
    ART.rect(g, px, 190 + ((i * 53) % 150) + Math.sin(t * 0.8 + i) * 5, 2, 1, '#fff0c8');
  }
  g.restore();
  if (SCENERY.has('ui_logo')) {
    SCENERY.centred(g, 'ui_logo', 170, 82 + Math.sin(t * 1.4) * 1.5, 270);
  }
}
function drawMenuCode(g, t) {
  if (!menu.bg) menu.bg = ART.buildMenuBackground();
  g.drawImage(menu.bg, 0, 0, W, H);
  // Pulviscolo discreto nella luce del tramonto.
  g.save();
  for (let i = 0; i < 8; i++) {
    const px = (i * 97 + t * (7 + (i % 3) * 2)) % (W + 20) - 10;
    const py = 126 + ((i * 53) % 130) + Math.sin(t * 0.8 + i) * 5;
    g.globalAlpha = 0.13 + 0.08 * Math.sin(t * 1.3 + i * 2);
    ART.rect(g, px, py, 2, 1, '#ffd9a0');
  }
  g.restore();
  // Avvoltoi in silhouette.
  for (let i = 0; i < 2; i++) {
    const bx = 250 + i * 96 + Math.sin(t * 0.25 + i * 2) * 30, by = 64 + i * 14 + Math.sin(t * 0.6 + i) * 5;
    const fl = Math.sin(t * 5 + i * 1.7) > 0 ? 2 : 0;
    ART.rect(g, bx - 6, by - fl, 5, 1, '#140b12'); ART.rect(g, bx + 1, by - fl, 5, 1, '#140b12'); ART.rect(g, bx - 1, by, 3, 1, '#140b12');
  }
  // Eroe in controluce davanti al sole.
  ART.ell(g, 122, 340, 44, 7, 'rgba(8,4,6,0.5)');
  ART.heroSil(g, 122, 338, 1.28);
  // Targhetta del personaggio, trattata come una piccola insegna smaltata.
  {
    const skinId = SAVE.skin || 'classico';
    let skin = DATA.SKINS[0];
    for (let i = 0; i < DATA.SKINS.length; i++) if (DATA.SKINS[i].id === skinId) skin = DATA.SKINS[i];
    const nm = skin.id === 'classico' ? 'Il Forestiero' : sentence(skin.name);
    flatPanel(g, 34, 157, 138, 32, UI_STYLE.brassBright);
    ART.displayText(g, nm, 45, 161, { size: 12, weight: 700, col: UI_STYLE.brassBright, shadow: '#0d0807' });
    ART.uiText(g, 'CACCIATORE DI TAGLIE', 45, 176, UI_STYLE.paper, { size: 8, weight: 600 });
  }
  // Wordmark in slab serif: una forma distintiva riservata al titolo.
  ART.displayText(g, 'NOONFIRE', 320, 30, {
    align: 'center', size: 31, weight: 900, col: '#f1d49a', hi: '#fff0cc', lo: '#b86835', gradient: true,
    outline: '#24110e', outlineWidth: 2, shadow: '#17090d', shadowY: 3,
  });
  ART.rect(g, 224, 82, 192, 1, 'rgba(241,212,154,0.70)');
  ART.diamond(g, 320, 82, 3, UI_STYLE.brassBright);
  ART.displayText(g, 'Un western di frontiera, una corsa alla volta', 320, 88, {
    align: 'center', size: 12, weight: 500, italic: true, family: 'Georgia, "Times New Roman", serif',
    col: '#f4dfbc', shadow: '#24110e', shadowY: 1,
  });
}
function menuItems() {
  return [SAVE.finished ? 'Entra nel rifugio' : 'Gioca', 'Comandi e regole', 'Audio', I18N.getLang() === 'it' ? 'Italiano' : 'English'];
}
// l'azione principale e' piu' grande; audio e lingua sono piccoli e affiancati
function menuBoxes() {
  return [
    { x: 44, y: 166, w: 250, h: 40 },
    { x: 44, y: 212, w: 250, h: 30 },
    { x: 44, y: 254, w: 150, h: 28 },
    { x: 200, y: 254, w: 94, h: 28 },
  ];
}
// tasti del volume, dentro il riquadro Audio
const volKeys = (vol) => [{ x: vol.x + 92, id: 'voldown', symbol: '−' }, { x: vol.x + 120, id: 'volup', symbol: '+' }];
function menuRects() {
  const b = menuBoxes(), vol = b[2];
  return [
    Object.assign({ id: 'start' }, b[0]),
    Object.assign({ id: 'help' }, b[1]),
  ].concat(volKeys(vol).map((k) => ({ x: k.x, y: vol.y + 2, w: 26, h: 24, id: k.id })), [
    Object.assign({ id: 'vol' }, vol),
    Object.assign({ id: 'lang' }, b[3]),
  ]);
}
const MENU_IDS = { start: 0, help: 1, vol: 2, lang: 3 };
function menuHover() {
  const rects = menuRects();
  menu.hover = null;
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
      if (r.id === 'voldown' || r.id === 'volup') { menu.sel = 2; menu.hover = r.id; }
      else if (MENU_IDS[r.id] !== undefined) menu.sel = MENU_IDS[r.id];
      return;
    }
  }
}
function menuKey(code, key) {
  if (code === 'ArrowUp' || code === 'KeyW') { menu.sel = (menu.sel + 3) % 4; Sfx.play('switchW'); }
  else if (code === 'ArrowDown' || code === 'KeyS') { menu.sel = (menu.sel + 1) % 4; Sfx.play('switchW'); }
  else if (code === 'ArrowLeft' || code === 'KeyA') { if (menu.sel === 2) adjustVolume(-0.1); else if (menu.sel === 3) toggleLanguage(); }
  else if (code === 'ArrowRight' || code === 'KeyD') { if (menu.sel === 2) adjustVolume(0.1); else if (menu.sel === 3) toggleLanguage(); }
  else if (code === 'KeyL') toggleLanguage();
  else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') menuActivate(menu.sel);
}
function menuActivate(i) {
  if (screenFade) return;
  // salvataggio nuovo: un clic e si gioca; il rifugio si apre alla prima corsa finita
  if (i === 0) { Sfx.play('doorOpen'); fadeTo(SAVE.finished ? toHub : startRun); }
  else if (i === 1) { G.state = 'help'; Sfx.play('switchW'); }
  else if (i === 2) toggleMute();
  else toggleLanguage();
}
function menuClick() {
  menuHover();
  const rects = menuRects();
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (!(mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h)) continue;
    if (r.id === 'voldown') { adjustVolume(-0.1); return; }
    if (r.id === 'volup') { adjustVolume(0.1); return; }
    if (MENU_IDS[r.id] !== undefined) menuActivate(MENU_IDS[r.id]);
    return;
  }
}
function drawMenu(g, t) {
  if (typeof SCENERY !== 'undefined' && SCENERY.has('ui_bg') && SCENERY.has('ui_bg_eroe')) drawMenuArt(g, t);
  // mentre le immagini si caricano resta solo il buio (niente pulsanti), poi il menu appare in dissolvenza
  else if (typeof SCENERY !== 'undefined' && t < 6) { g.fillStyle = '#1a0d0a'; g.fillRect(0, 0, W, H); menu.waited = true; return; }
  else drawMenuCode(g, t);
  const items = menuItems(), boxes = menuBoxes();
  for (let i = 0; i < items.length; i++) {
    const b = boxes[i], sel = menu.sel === i, main = i === 0;
    const col = sel ? UI_STYLE.paperBright : UI_STYLE.paper;
    ART.rect(g, b.x + 2, b.y + 3, b.w, b.h, 'rgba(0,0,0,0.30)');
    if (!woodButton(g, b.x, b.y, b.w, b.h, sel)) {
      ART.rect(g, b.x, b.y, b.w, b.h, sel ? UI_STYLE.panelLift : UI_STYLE.panel);
      ART.rect(g, b.x, b.y, b.w, 1, sel ? UI_STYLE.brassBright : '#675039');
    }
    // un solo segno per la voce scelta: la stella da sceriffo del logo
    if (sel) ART.star(g, b.x - 10, b.y + b.h / 2, main ? 7 : 6, UI_STYLE.brassBright);
    const tx = b.x + (i < 2 ? 18 : 12);
    ART.displayText(g, items[i], tx, b.y + (main ? 10 : i < 2 ? 7 : 6), { size: main ? 21 : 13, weight: main ? 700 : 500, col: col });
    if (i === 2) {
      ART.uiText(g, G.muted ? 'MUTO' : Math.round(G.volVal * 100) + '%', b.x + 84, b.y + 9, G.muted ? UI_STYLE.muted : UI_STYLE.brassBright, { size: 10, align: 'right' });
      for (const k of volKeys(b)) {
        if (!woodButton(g, k.x, b.y + 3, 26, 22, menu.hover === k.id)) ART.rect(g, k.x, b.y + 3, 26, 22, '#1a120e');
        ART.uiText(g, k.symbol, k.x + 13, b.y + 7, UI_STYLE.paperBright, { size: 12, align: 'center' });
      }
    }
  }
  ART.uiText(g, 'Invio: conferma · M: audio · L: lingua', 169, 338, UI_STYLE.paperBright, { align: 'center', size: 10, shadow: '#140804', outline: '#2a150a' });
  if (menu.waited) {
    if (menu.fadeAt === undefined) menu.fadeAt = t;
    const a = 1 - (t - menu.fadeAt) / 0.35;
    if (a > 0) { g.fillStyle = 'rgba(26,13,10,' + a.toFixed(3) + ')'; g.fillRect(0, 0, W, H); }
    else menu.waited = false;
  }
}
function drawHelp(g, t) {
  if (!menu.bg) menu.bg = ART.buildMenuBackground();
  g.drawImage(menu.bg, 0, 0, W, H);
  g.fillStyle = 'rgba(10,6,8,0.78)'; g.fillRect(0, 0, W, H);
  mLegno(g, 18, 24, 604, 312);
  uiHeading(g, 'Comandi e regole', 320, 31, 21, { align: 'center', col: UI_STYLE.brassBright, shadow: '#120c09' });
  ART.rect(g, 36, 62, 568, 1, '#4d3a28');
  ART.rect(g, 320, 76, 1, 216, '#3a2a1e');
  uiHeading(g, 'Comandi', 38, 73, 15, { col: UI_STYLE.brassBright, shadow: null });
  uiHeading(g, 'Durante la corsa', 336, 73, 15, { col: UI_STYLE.brassBright, shadow: null });

  const controls = [
    ['Muovi', keyLabel('up') + ' ' + keyLabel('left') + ' ' + keyLabel('down') + ' ' + keyLabel('right') + ' / FRECCE'],
    ['Mira', 'MOUSE'],
    ['Spara / oggetto', 'CLIC SINISTRO / DESTRO'],
    ['Capriola', keyLabel('roll') + ' / SHIFT'],
    ['Ricarica', keyLabel('reload')],
    ['Arma', '1 / 2 / Q / ROTELLA'],
    ['Interagisci', keyLabel('interact')],
    ['Mappa / pausa', 'TAB / ESC / P'],
    ['Audio', 'M / − / +'],
  ];
  for (let i = 0; i < controls.length; i++) {
    const y = 98 + i * 22;
    if (i % 2 === 0) ART.rect(g, 36, y, 276, 20, 'rgba(255,239,210,0.035)');
    ART.uiText(g, controls[i][0], 42, y + 3, '#eadbc0', { size: 11, weight: 600 });
    ART.rect(g, 176, y + 2, 130, 16, '#241a13');
    ART.uiText(g, controls[i][1], 300, y + 4, '#c9b18a', { size: 9, weight: 700, align: 'right' });
  }

  const rules = [
    ['Revolver', 'Munizioni infinite; ricarica da solo.'],
    ['Armi secondarie', 'Munizioni limitate; cercane altre nei forzieri.'],
    ['Piedistalli', 'Un oggetto: nei tesori, nelle segrete e dal boss.'],
    ['Copertura', 'E rovescia i tavoli e calcia casse e botti.'],
    ['Schivata perfetta', 'Sfiora un colpo per guadagnare un proiettile.'],
    ['Chiave del boss', 'La porta si apre battendo la stanza elite.'],
    ['Sconfitta', 'Tieni i crediti e riparti dal rifugio.'],
    ['Bottega', 'Una per piano: i dollari valgono solo nella corsa.'],
    ['Tasti rimappabili dalla pausa', 'Ogni comando si cambia dalla pausa.'],
  ];
  for (let i = 0; i < rules.length; i++) {
    const y = 92 + i * 23;
    ART.diamond(g, 339, y + 3, 2, '#c9913c');
    ART.uiText(g, rules[i][0], 346, y, '#f5e4c3', { size: 10, weight: 700 });
    ART.uiText(g, rules[i][1], 346, y + 11, '#b9a78b', { size: 9 });
  }
  ART.rect(g, 36, 298, 568, 1, '#3a2a1e');
  capRow(g, [['ESC', G.state === 'pausedHelp' ? 'torna alla pausa' : 'torna al menu']], 320, 308);
}

// ---------------- bottino a scelta: tre carte ----------------
function lootCardRects() {
  const n = G.loot ? G.loot.cards.length : 3;
  // senza sinergie da elencare le carte si accorciano
  const syn = !!(G.loot && G.loot.cards.some(function (c) { return c.syn && c.syn.length; }));
  const w = 168, h = syn ? 204 : 196, gap = 14, x0 = Math.round((W - (w * n + gap * (n - 1))) / 2), y = 72;
  const out = [];
  for (let i = 0; i < n; i++) out.push({ x: x0 + i * (w + gap), y: y, w: w, h: h, id: i });
  return out;
}
function lootHover() {
  const L = G.loot; if (!L) return;
  const rects = lootCardRects();
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
      if (L.sel !== i) { L.sel = i; Sfx.play('switchW'); }
      return;
    }
  }
}
function lootKey(code, key) {
  const L = G.loot; if (!L) return;
  if (code === 'ArrowLeft' || code === 'KeyA') { L.sel = (L.sel + L.cards.length - 1) % L.cards.length; Sfx.play('switchW'); }
  else if (code === 'ArrowRight' || code === 'KeyD') { L.sel = (L.sel + 1) % L.cards.length; Sfx.play('switchW'); }
  else if (code === 'Digit1' || code === 'Numpad1') pickLootCard(0);
  else if (code === 'Digit2' || code === 'Numpad2') pickLootCard(1);
  else if (code === 'Digit3' || code === 'Numpad3') pickLootCard(2);
  else if (code === 'KeyR') rerollLoot();
  else if (code === 'KeyS') skipLoot();
  else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') pickLootCard(L.sel);
}
function lootBtnRects(L) {
  const canReroll = !!(L && L.rerollsLeft > 0);
  const out = [];
  const w1 = 128, w2 = 132, gap = 12, total = w1 + w2 + gap, x0 = Math.round((W - total) / 2);
  out.push({ x: x0, y: 302, w: w1, h: 19, id: 'reroll', key: 'R', label: T('cambia carte') + (canReroll ? ' (' + L.rerollsLeft + ')' : '') });
  out.push({ x: x0 + w1 + gap, y: 302, w: w2, h: 19, id: 'skip', key: 'S', label: T('salta il bottino') });
  return out;
}
function lootClick() {
  const L = G.loot; if (!L) return;
  const btns = lootBtnRects(L);
  for (let i = 0; i < btns.length; i++) {
    const r = btns[i];
    if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
      if (r.id === 'reroll') rerollLoot(); else skipLoot();
      return;
    }
  }
  lootHover();
  if (G.loot) pickLootCard(G.loot.sel);
}
function drawLoot(g, t) {
  const L = G.loot; if (!L) return;
  g.fillStyle = 'rgba(8,5,8,0.82)'; g.fillRect(0, 0, W, H);
  ART.vignette(g, '#000000', 1.5);
  // testata
  flatPanel(g, 190, 10, 260, 27, '#b58645');
  uiHeading(g, L.title || 'Scegli il bottino', 320, 12, 19, { align: 'center', col: UI_STYLE.brassBright });
  ART.star(g, 206, 23, 4, '#d5a954'); ART.star(g, 434, 23, 4, '#d5a954');
  const sub = L.sub || (L.cards.length > 1 ? 'Prendine una' : 'Prendila o salta');
  ART.uiText(g, sub, 320, 47, '#f2dcae', { align: 'center', size: 10, weight: 600, shadow: '#140c09' });
  const rects = lootCardRects();
  for (let i = 0; i < L.cards.length && i < 3; i++) {
    const c = L.cards[i], r = rects[i], sel = L.sel === i;
    const x = r.x, y = r.y + (sel ? Math.round(Math.sin(Math.PI * 2 * (L.t || 0) * 1.6) * 2) - 3 : 0);
    const w = r.w, h = r.h, ix = x + w / 2;
    ART.rect(g, x + 3, y + 5, w, h, 'rgba(0,0,0,0.45)');
    if (sel) {
      ART.rect(g, x - 3, y - 3, w + 6, h + 6, '#0d0706');
      ART.rect(g, x - 2, y - 2, w + 4, h + 4, '#ffd24a');
      ART.rect(g, x - 1, y - 1, w + 2, h + 2, '#fff0b8');
    } else {
      ART.rect(g, x - 1, y - 1, w + 2, h + 2, '#0d0706');
    }
    if (typeof SCENERY !== 'undefined') SCENERY.nine(g, 'ui_panel', x - 7, y - 7, w + 14, h + 14, 16);
    // carta pergamena calda, armonizzata col tema legno/ottone
    ART.rect(g, x, y, w, h, '#ebd5ad');
    ART.rect(g, x, y, w, 2, '#fff0cb');
    ART.rect(g, x, y + h - 3, w, 3, '#c4a06c');
    ART.rect(g, x, y + h - 1, w, 1, '#9a7848');
    ART.rect(g, x + 2, y + 22, w - 4, h - 25, 'rgba(138,94,42,0.08)');
    ART.rect(g, x + 2, y + 22, 1, h - 25, '#c9a66b');
    ART.rect(g, x + w - 3, y + 22, 1, h - 25, '#c9a66b');
    // fascia di intestazione
    ART.rect(g, x, y, w, 20, '#7a1c20');
    ART.rect(g, x, y, w, 2, '#9e2b2c');
    ART.rect(g, x, y + 19, w, 1, '#4d0f12');
    ART.rect(g, x, y + 20, w, 1, '#c9913c');
    // numero e tipo
    ART.ell(g, x + 14, y + 10, 7.8, 7.8, '#0d0706');
    ART.ell(g, x + 14, y + 10, 6.4, 6.4, sel ? '#ffd24a' : '#f2dcae');
    ART.uiText(g, String(i + 1), x + 14, y + 7, '#2a120c', { align: 'center', size: 10, weight: 700 });
    const kind = sentence(c.title || (c.type === 'weapon' ? 'Arma secondaria' : 'Potenziamento'));
    ART.uiText(g, kind, x + 26, y + 7, '#ffe9c0', { size: 10, weight: 600 });
    // medaglione con l'icona, con l'alone del colore del potenziamento
    const iy = y + 63;
    ART.ell(g, ix, iy, 39, 39, '#0d0706');
    ART.ell(g, ix, iy, 37.5, 37.5, '#c9913c');
    ART.ell(g, ix, iy, 34, 34, '#2a1712');
    g.save(); g.globalAlpha = sel ? 0.34 : 0.2;
    ART.ell(g, ix, iy, 29, 29, c.col || '#ffd24a');
    g.restore();
    if (c.type === 'weapon') {
      gunArt(g, c.id, ix, iy, 58, true);
    } else if (!drawUpIcon(g, c.icon || c.id, ix, iy, 4.2)) {
      ART.diamond(g, ix, iy, 11, '#0d0706');
      ART.diamond(g, ix, iy, 9, c.col || '#ffd24a');
      ART.diamond(g, ix, iy - 1, 5, '#fff3c4');
      ART.rect(g, ix - 2, iy - 2, 4, 4, '#2a1712');
    }
    const hasSyn = !!(c.syn && c.syn.length);
    const readySyn = hasSyn && c.syn.some(function (h) { return h.ready; });
    // badge nell'angolo in alto a destra: sinergia pronta oppure livello gia posseduto
    let badge = null;
    if (readySyn) badge = { txt: T('Sinergia') + '!', bg: '#2f6a2e', fg: '#f2f7e4', edge: '#1f4a1e' };
    else if (c.type === 'upgrade' && (c.owned || 0) > 0) badge = { txt: T('Liv.') + ' ' + c.level, bg: '#e2cfa6', fg: '#5a3a1c', edge: '#b89a68' };
    if (badge) {
      const bw = uiMeasure(badge.txt, 9, 600) + 12;
      const bx = x + w - 7 - bw, by = y + 25;
      ART.rect(g, bx, by, bw, 13, badge.edge);
      ART.rect(g, bx + 1, by + 1, bw - 2, 11, badge.bg);
      ART.uiText(g, badge.txt, bx + bw / 2, by + 3, badge.fg, { align: 'center', size: 9, weight: 600 });
    }
    // nome (fino a due righe)
    const nlines = uiWrap(sentence(c.name), w - 16, 13, 700);
    const shownNames = nlines.slice(0, 2);
    if (nlines.length > 2) shownNames[1] = uiTruncate(shownNames[1] + ' ' + nlines.slice(2).join(' '), w - 16, 13, 700);
    const nameY = y + 108;
    for (let k = 0; k < shownNames.length; k++) {
      ART.uiText(g, shownNames[k], ix, nameY + k * 16, '#6d1a1c', { align: 'center', size: 13, weight: 700 });
    }
    const divY = nameY + (shownNames.length - 1) * 16 + 18;
    ART.rect(g, x + 14, divY, w - 28, 1, '#b89a68');
    ART.diamond(g, ix, divY, 2, '#8e1f22');
    let curY = divY + 10;
    // descrizione
    const maxDl = hasSyn ? 3 : 4;
    let dl = uiWrap(sentence(c.desc), w - 18, 10, 500);
    if (dl.length > maxDl) {
      const rest = dl.slice(maxDl - 1).join(' ');
      dl = dl.slice(0, maxDl - 1);
      dl.push(uiTruncate(rest, w - 18, 10, 500));
    }
    // tre righe di descrizione piu' le sinergie ci stanno solo con l'interlinea stretta
    const lh = hasSyn && dl.length > 2 ? 10 : 12;
    for (let k = 0; k < dl.length; k++) ART.uiText(g, dl[k], ix, curY + k * lh, '#3a2214', { align: 'center', size: 10 });
    curY += dl.length * lh;
    // sinergie
    if (hasSyn) {
      let sy = curY + 4;
      ART.rect(g, x + 14, sy - 3, w - 28, 1, '#c9b58e');
      sy += 2;
      for (let k = 0; k < c.syn.length && k < 2; k++) {
        const hint = c.syn[k];
        const hName = sentence(hint.name), other = sentence(hint.otherName);
        const txt = hint.ready ? T('Sinergia pronta:') + ' ' + hName : T('Con') + ' ' + other + ': ' + hName;
        const hlines = uiWrap(txt, w - 24, 10, 500).slice(0, 2);
        for (let j = 0; j < hlines.length; j++) {
          if (sy + 9 > y + h - 7) break;
          if (hint.ready && j === 0) ART.star(g, x + 13, sy + 3, 3, '#b07a20');
          ART.uiText(g, hlines[j], ix + (hint.ready ? 4 : 0), sy, hint.ready ? '#2f6a2e' : '#6a4a2a', { align: 'center', size: 10 });
          sy += 9;
        }
        sy += 2;
      }
    }
    if (!sel) { g.save(); g.globalAlpha = 0.13; ART.rect(g, x, y, w, h, '#140b08'); g.restore(); }
  }
  capRow(g, L.cards.length > 1 ? [['1-' + L.cards.length, 'scegli'], ['A D', 'seleziona'], ['INVIO', 'conferma']] : [['INVIO', 'conferma']], 320, 283);
  const btns = lootBtnRects(L);
  for (let i = 0; i < btns.length; i++) {
    const r = btns[i], hot = mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h;
    const off = (r.id === 'reroll' && !(L.rerollsLeft > 0));
    ART.rect(g, r.x, r.y, r.w, r.h, hot && !off ? '#3d3021' : '#211914');
    ART.rect(g, r.x, r.y, r.w, 1, hot && !off ? '#e2b85f' : '#56412c');
    ART.rect(g, r.x, r.y + r.h - 1, r.w, 1, '#30231a');
    const bx = Math.round(r.x + (r.w - uiMeasure(r.label, 10) - 20) / 2);
    g.save(); if (off) g.globalAlpha = 0.45;
    keyCap(g, r.key, bx, r.y + 2);
    ART.uiText(g, r.label, bx + 20, r.y + 5, hot && !off ? '#fff0cd' : '#d3c0a0', { size: 10 });
    g.restore();
  }
}
const PAUSE_ROWS = [
  { y: 84, id: 'resume', label: 'Riprendi' },
  { y: 113, id: 'help', label: 'Comandi e regole' },
  { y: 142, id: 'keys', label: 'Tasti' },
  { y: 171, id: 'shake', label: 'Scuotimento' },
  { y: 250, id: 'abandon', label: 'Abbandona la corsa', sel: 5 },
];
function pauseRects() {
  const out = [];
  for (let i = 0; i < PAUSE_ROWS.length; i++) out.push({ x: 72, y: PAUSE_ROWS[i].y, w: 200, h: 25, id: PAUSE_ROWS[i].id });
  out.push({ x: 72, y: 204, w: 28, h: 28, id: 'voldown' });
  out.push({ x: 100, y: 204, w: 144, h: 28, id: 'volume' });
  out.push({ x: 244, y: 204, w: 28, h: 28, id: 'volup' });
  return out;
}
function pauseHover() {
  const rects = pauseRects();
  pauseMenu.hover = null;
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
      const idx = { resume: 0, help: 1, keys: 2, shake: 3, abandon: 5 };
      pauseMenu.sel = idx[r.id] !== undefined ? idx[r.id] : 4;
      pauseMenu.hover = r.id;
      return;
    }
  }
}
function adjustShake(dir) {
  const vals = [0, 0.5, 1];
  let i = vals.indexOf(SAVE.shake);
  if (i < 0) i = 2;
  i = Math.max(0, Math.min(2, i + dir));
  SAVE.shake = vals[i]; saveGame(); Sfx.play('switchW');
}
// click e Invio sulla riga: ciclo completo con ritorno al massimo (le frecce A/D invece si fermano ai bordi)
function cycleShake() {
  const vals = [0, 0.5, 1];
  let i = vals.indexOf(SAVE.shake);
  if (i < 0) i = 2;
  SAVE.shake = vals[(i + 1) % vals.length]; saveGame(); Sfx.play('switchW');
}
function shakeLabel() {
  return SAVE.shake === 0 ? T('Spento') : SAVE.shake === 0.5 ? T('Metà') : T('Pieno');
}
// due pressioni: la prima chiede conferma
function abandonRun() {
  if (!pauseMenu.confirm) { pauseMenu.confirm = true; Sfx.play('switchW'); return; }
  pauseMenu.confirm = false;
  if (SAVE.finished) toHub(); else toMenu();
}
function pauseActivate(i) {
  if (i === 5) { abandonRun(); return; }
  pauseMenu.confirm = false;
  if (i === 0) resumeGame();
  else if (i === 1) { G.state = 'pausedHelp'; Sfx.play('switchW'); }
  else if (i === 2) { keyBind.sel = 0; keyBind.waiting = false; keyBind.hover = null; G.state = 'pausedKeys'; Sfx.play('switchW'); }
  else if (i === 3) cycleShake();
  else if (i === 4) toggleMute();
}
function pauseKey(code) {
  if (code === 'Escape' || code === 'KeyP') { resumeGame(); return; }
  if (code === 'ArrowUp' || code === 'KeyW') { pauseMenu.sel = (pauseMenu.sel + 5) % 6; pauseMenu.confirm = false; Sfx.play('switchW'); }
  else if (code === 'ArrowDown' || code === 'KeyS') { pauseMenu.sel = (pauseMenu.sel + 1) % 6; pauseMenu.confirm = false; Sfx.play('switchW'); }
  else if ((code === 'ArrowLeft' || code === 'KeyA') && pauseMenu.sel === 4) adjustVolume(-0.1);
  else if ((code === 'ArrowRight' || code === 'KeyD') && pauseMenu.sel === 4) adjustVolume(0.1);
  else if ((code === 'ArrowLeft' || code === 'KeyA') && pauseMenu.sel === 3) adjustShake(-1);
  else if ((code === 'ArrowRight' || code === 'KeyD') && pauseMenu.sel === 3) adjustShake(1);
  else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') pauseActivate(pauseMenu.sel);
}
function pauseClick() {
  pauseHover();
  const rects = pauseRects();
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (mouse.x < r.x || mouse.x > r.x + r.w || mouse.y < r.y || mouse.y > r.y + r.h) continue;
    if (r.id === 'voldown') adjustVolume(-0.1);
    else if (r.id === 'volup') adjustVolume(0.1);
    else if (r.id === 'volume') toggleMute();
    else if (r.id === 'shake') cycleShake();
    else if (r.id === 'keys') pauseActivate(2);
    else if (r.id === 'abandon') pauseActivate(5);
    else pauseActivate(r.id === 'resume' ? 0 : 1);
    return;
  }
}
function drawPause(g) {
  g.fillStyle = 'rgba(8,5,8,0.72)'; g.fillRect(0, 0, W, H);
  const x = 56, y = 18, w = 528, h = 324;
  mLegno(g, x, y, w, h);
  ART.rect(g, 292, y + 18, 1, h - 36, '#3a2a1e');
  const cx = 172;
  uiHeading(g, T('Pausa'), cx, 29, 22, { align: 'center', col: UI_STYLE.brassBright, shadow: '#120c09' });
  for (let i = 0; i < PAUSE_ROWS.length; i++) {
    const row = PAUSE_ROWS[i], selected = pauseMenu.sel === (row.sel || i) || pauseMenu.hover === row.id;
    // voce scelta: barra d'ottone piena
    ART.rect(g, 71, row.y - 1, 202, 27, selected ? INK : 'rgba(0,0,0,0)');
    ART.rect(g, 72, row.y, 200, 25, selected ? OTT : '#38220f');
    ART.rect(g, 72, row.y, 200, 1, selected ? OTTH : '#553619');
    if (selected) ART.rect(g, 72, row.y + 23, 200, 2, OTTD);
    const col = selected ? '#2a140c' : '#ecd5a6';
    ART.uiText(g, T(row.id === 'abandon' && pauseMenu.confirm ? 'Sicuro? Premi ancora' : row.label), 84, row.y + 8, col, { size: 10 });
    if (row.id === 'shake') ART.uiText(g, shakeLabel(), 262, row.y + 8, col, { size: 10, align: 'right' });
    else if (row.id === 'keys') ART.uiText(g, '›', 262, row.y + 8, col, { size: 10, align: 'right' });
  }
  const volSelected = pauseMenu.sel === 4 || pauseMenu.hover === 'voldown' || pauseMenu.hover === 'volume' || pauseMenu.hover === 'volup';
  const edge = volSelected ? '#e2b85f' : '#56412c';
  ART.rect(g, 71, 203, 202, 30, volSelected ? OTT : INK);
  ART.rect(g, 72, 204, 200, 28, '#38220f');
  ART.uiText(g, '−', 86, 208, pauseMenu.hover === 'voldown' ? '#fff0cd' : '#ead8b8', { align: 'center', size: 16, weight: 600 });
  ART.uiText(g, G.muted ? 'Audio disattivato' : T('Audio') + '  ' + Math.round(G.volVal * 100) + '%', cx, 207, '#e7d4b1', { align: 'center', size: 11, weight: 600 });
  ART.rect(g, 110, 223, 124, 3, '#493522');
  if (!G.muted) ART.rect(g, 110, 223, Math.round(124 * G.volVal), 3, '#d2a74e');
  ART.uiText(g, '+', 258, 208, pauseMenu.hover === 'volup' ? '#fff0cd' : '#ead8b8', { align: 'center', size: 15, weight: 600 });
  capRow(g, [['ESC', 'riprendi']], cx, 297);

  uiHeading(g, T('La tua corsa'), 316, 32, 16, { col: UI_STYLE.brassBright, shadow: null });
  ART.rect(g, 316, 56, 252, 1, '#3a2a1e');
  const p = G.player;
  const primary = DATA.WEAPONS[p.wep.primary.id];
  const secondary = p.wep.secondary ? DATA.WEAPONS[p.wep.secondary.id] : null;
  const rowsSummary = [
    ['Piano', G.floor + ' / ' + DATA.FLOOR_COUNT],
    ['Arma primaria', primary ? sentence(primary.name) : 'Revolver'],
    ['Secondaria', secondary ? sentence(secondary.name) : 'Nessuna'],
    ['Dollari', '$ ' + G.coins],
  ];
  for (let i = 0; i < rowsSummary.length; i++) {
    const ry = 62 + i * 17;
    ART.uiText(g, T(rowsSummary[i][0]), 316, ry, '#a99578', { size: 10 });
    ART.uiText(g, rowsSummary[i][1], 568, ry, '#efe0c4', { size: 11, weight: 600, align: 'right' });
  }
  ART.rect(g, 310, 134, 264, 94, 'rgba(20,13,10,0.55)');
  ART.rect(g, 310, 134, 264, 1, '#4a3624');
  ART.rect(g, 310, 227, 264, 1, '#30231a');
  // elenco potenziamenti posseduti
  const owned = [];
  for (let i = 0; i < DATA.UPGRADE_IDS.length; i++) {
    const n = p.ups[DATA.UPGRADE_IDS[i]] || 0;
    if (n > 0) owned.push({ name: sentence(DATA.UPGRADES[DATA.UPGRADE_IDS[i]].name), n: n });
  }
  ART.uiText(g, T('Poteri') + ' (' + owned.length + ')', 316, 140, '#d8b271', { size: 10, weight: 700 });
  if (!owned.length) ART.uiText(g, T('Nessuno'), 316, 156, '#8a7a62', { size: 10 });
  for (let i = 0; i < owned.length && i < 12; i++) {
    const col = i < 6 ? 0 : 1, row = i % 6;
    const txt = uiTruncate(owned[i].name + (owned[i].n > 1 ? ' ×' + owned[i].n : ''), 120, 10, 500);
    ART.uiText(g, txt, 316 + col * 128, 155 + row * 12, '#e7d8b8', { size: 10 });
  }
  if (owned.length > 12) ART.uiText(g, '+' + (owned.length - 12), 568, 210, '#a99578', { size: 9, align: 'right' });
  // elenco sinergie attive
  ART.rect(g, 310, 234, 264, 88, 'rgba(20,13,10,0.55)');
  ART.rect(g, 310, 234, 264, 1, '#4a3624');
  ART.rect(g, 310, 321, 264, 1, '#30231a');
  const syns = [];
  for (let i = 0; i < DATA.SYNERGIES.length; i++) {
    const sy = DATA.SYNERGIES[i];
    if ((p.ups[sy.need[0]] || 0) > 0 && (p.ups[sy.need[1]] || 0) > 0) syns.push(sentence(sy.name));
  }
  ART.uiText(g, T('Sinergie') + ' (' + syns.length + '/' + DATA.SYNERGIES.length + ')', 316, 240, '#d8b271', { size: 10, weight: 700 });
  if (!syns.length) ART.uiText(g, T('Nessuna'), 316, 255, '#8a7a62', { size: 10 });
  for (let i = 0; i < syns.length && i < 12; i++) {
    const col = i < 6 ? 0 : 1, row = i % 6;
    ART.uiText(g, uiTruncate(syns[i], 120, 9, 500), 316 + col * 128, 255 + row * 11, '#9be08a', { size: 9 });
  }
}

// ---------------- tasti: rimappatura comandi ----------------
const KEY_ACTIONS = [
  { act: 'up', label: 'Su' },
  { act: 'down', label: 'Giù' },
  { act: 'left', label: 'Sinistra' },
  { act: 'right', label: 'Destra' },
  { act: 'roll', label: 'Capriola' },
  { act: 'interact', label: 'Interagisci' },
  { act: 'reload', label: 'Ricarica' },
];
function keyLabel(action) {
  const m = SAVE.keys || KEY_DEFAULTS;
  const c = m[action] || KEY_DEFAULTS[action];
  if (c.indexOf('Key') === 0) return T(c.slice(3));
  if (c.indexOf('Digit') === 0) return c.slice(5);
  if (c.indexOf('Numpad') === 0) return 'NUM ' + c.slice(6);
  const names = {
    Space: 'SPAZIO', ShiftLeft: 'SHIFT', ShiftRight: 'SHIFT', ArrowUp: 'SU', ArrowDown: 'GIÙ', ArrowLeft: 'SINISTRA', ArrowRight: 'DESTRA',
    Enter: 'INVIO', Tab: 'TAB', Backspace: 'CANC', ControlLeft: 'CTRL', ControlRight: 'CTRL', AltLeft: 'ALT', AltRight: 'ALT',
    Semicolon: ';', Quote: '\'', Comma: ',', Period: '.', Slash: '/', Backslash: '\\', BracketLeft: '[', BracketRight: ']', Minus: '-', Equal: '=',
  };
  return T(names[c] || c);
}
function keysRects() {
  const out = [];
  for (let i = 0; i < KEY_ACTIONS.length; i++) out.push({ x: 70, y: 76 + i * 29, w: 500, h: 25, id: i });
  return out;
}
function keysHover() {
  keyBind.hover = null;
  const rects = keysRects();
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) { keyBind.hover = r.id; return; }
  }
}
function resetKeys() { SAVE.keys = freshKeys(); saveGame(); }
function assignKey(slot, code) {
  const act = KEY_ACTIONS[slot].act;
  const m = SAVE.keys;
  const old = m[act];
  for (const other in m) if (other !== act && m[other] === code) m[other] = old;
  m[act] = code;
  saveGame();
}
function keysKey(code) {
  const n = KEY_ACTIONS.length;
  if (keyBind.waiting) {
    if (code === 'Escape') { keyBind.waiting = false; Sfx.play('switchW'); return; }
    if (code === 'Backspace' || code === 'Delete') { keyBind.waiting = false; resetKeys(); Sfx.play('itemGet'); return; }
    assignKey(keyBind.sel, code);
    keyBind.waiting = false;
    Sfx.play('itemGet');
    return;
  }
  if (code === 'Escape' || code === 'Backspace') { G.state = 'paused'; Sfx.play('switchW'); return; }
  if (code === 'ArrowUp' || code === 'KeyW') { keyBind.sel = (keyBind.sel + n - 1) % n; Sfx.play('switchW'); }
  else if (code === 'ArrowDown' || code === 'KeyS') { keyBind.sel = (keyBind.sel + 1) % n; Sfx.play('switchW'); }
  else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') { keyBind.waiting = true; Sfx.play('switchW'); }
  else if (code === 'KeyR') { resetKeys(); Sfx.play('itemGet'); }
}
function keysActivate(i) {
  if (i < 0 || i >= KEY_ACTIONS.length) return;
  keyBind.sel = i; keyBind.waiting = true; Sfx.play('switchW');
}
function keysClick() {
  if (keyBind.waiting) { keyBind.waiting = false; return; }
  keysHover();
  if (keyBind.hover !== null) keysActivate(keyBind.hover);
  else { G.state = 'paused'; Sfx.play('switchW'); }
}
function drawPausedKeys(g) {
  g.fillStyle = 'rgba(8,5,8,0.86)'; g.fillRect(0, 0, W, H);
  mLegno(g, 18, 24, 604, 312);
  uiHeading(g, T('Tasti e comandi'), 320, 31, 21, { align: 'center', col: UI_STYLE.brassBright, shadow: '#120c09' });
  ART.rect(g, 36, 60, 568, 1, '#4d3a28');
  const rects = keysRects();
  for (let i = 0; i < KEY_ACTIONS.length; i++) {
    const r = rects[i], sel = keyBind.sel === i, hot = keyBind.hover === i;
    ART.rect(g, r.x, r.y, r.w, r.h, sel || hot ? '#3d3021' : 'rgba(255,239,210,0.035)');
    if (sel) ART.rect(g, r.x, r.y, 3, r.h, '#e2b85f');
    ART.uiText(g, T(KEY_ACTIONS[i].label), r.x + 14, r.y + 7, sel ? '#fff0cd' : '#eadbc0', { size: 12, weight: sel ? 700 : 600 });
    let keyTxt = keyLabel(KEY_ACTIONS[i].act);
    let waiting = sel && keyBind.waiting;
    if (waiting) keyTxt = T('Premi un tasto...');
    ART.rect(g, r.x + 280, r.y + 3, 206, 19, waiting ? '#5a3a1c' : '#241a13');
    ART.rect(g, r.x + 280, r.y + 3, 206, 1, waiting ? '#e2b85f' : '#4d3a28');
    ART.uiText(g, keyTxt, r.x + 383, r.y + 7, waiting ? '#ffe9c0' : (sel ? '#ffd76a' : '#c9b18a'), { size: 10, weight: 700, align: 'center' });
  }
  ART.rect(g, 36, 294, 568, 1, '#3a2a1e');
  capRow(g, keyBind.waiting ? [['CANC', 'predefiniti'], ['ESC', 'annulla']] : [['INVIO', 'cambia'], ['R', 'predefiniti'], ['ESC', 'indietro']], 320, 302);
}
