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
  const b = G.boss; if (!b || b.dead) return;
  const x = 215, y = 5, w = 210, h = 40;
  const phaseCol = b.phase === 3 ? '#e0433f' : (b.phase === 2 ? '#f07a24' : '#c9913c');
  flatPanel(g, x, y, w, h, phaseCol);
  ART.uiText(g, sentence(bossCfg(b).name || 'Boss'), x + 10, y + 8, b.phase === 3 ? '#ff9a7a' : '#ffd76a', { size: 11, weight: 700 });
  ART.uiText(g, T('Fase') + ' ' + b.phase + '/3', x + w - 10, y + 8, b.phase === 3 ? '#ff8a6a' : '#cdbb9a', { size: 10, weight: 600, align: 'right' });
  const bx = x + 10, by = y + 25, bw = w - 20, bh = 8;
  ART.rect(g, bx - 1, by - 1, bw + 2, bh + 2, '#0d0706');
  ART.rect(g, bx, by, bw, bh, '#3a1418');
  const frac = clamp(b.hp / b.maxHp, 0, 1);
  const col = b.phase === 1 ? '#f2b134' : b.phase === 2 ? '#f07a24' : '#e0433f';
  const colHi = b.phase === 1 ? '#ffe08a' : b.phase === 2 ? '#ffb45a' : '#ff8a6a';
  const fw = Math.round(bw * frac);
  ART.rect(g, bx, by, fw, bh, col);
  ART.rect(g, bx, by, fw, 2, colHi);
  ART.rect(g, bx, by + bh - 2, fw, 2, 'rgba(60,10,10,0.42)');
  for (let i = 1; i < 12; i++) ART.rect(g, bx + i * 16, by, 1, bh, 'rgba(0,0,0,0.22)');
  for (const fx of [1 / 3, 2 / 3]) {
    const sx = bx + Math.round(bw * fx);
    ART.rect(g, sx - 1, by - 2, 2, bh + 4, '#0d0706');
    ART.rect(g, sx - 1, by - 1, 1, bh + 2, '#ffe6b4');
  }
  if (b.bp === 'trans') {
    g.save(); g.globalAlpha = 0.6 + 0.4 * Math.sin(t * 22);
    ART.uiText(g, 'Cambio fase!', 320, by, '#fff6d0', { align: 'center', size: 10, weight: 700, outline: '#4a0e14' });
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
// oggetto attivabile: icona e tacche di ricarica, una per stanza
function drawActiveSlot(g, x, y, t) {
  const p = G.player, def = DATA.ACTIVES[p.act.id], ready = activeReady(p), s = 27;
  if (G.actShake > 0) x += Math.round(Math.sin(t * 60) * 2);
  ART.rect(g, x, y, s, s + 8, 'rgba(14,10,8,0.9)');
  const edge = ready ? (Math.sin(t * 5) > 0 ? '#ffe9a0' : '#ffd24a') : '#5a4330';
  ART.rect(g, x, y, s, 1, edge); ART.rect(g, x, y + s + 7, s, 1, edge); ART.rect(g, x, y, 1, s + 8, edge); ART.rect(g, x + s - 1, y, 1, s + 8, edge);
  g.save(); if (!ready) g.globalAlpha = 0.45;
  drawUpIcon(g, def.id, x + s / 2, y + s / 2, 1.7);
  g.restore();
  const n = def.rooms, w = Math.floor((s - 5 - (n - 1)) / n);
  for (let i = 0; i < n; i++) ART.rect(g, x + 3 + i * (w + 1), y + s + 1, w, 4, i < p.act.charge ? (ready ? '#ffd24a' : '#b98a3c') : '#33241a');
}
function drawHUD(g, t) {
  const p = G.player; if (!p) return;

  // ---- card sinistra: vita, capriola, armi ----
  const L = { x: 6, y: 5, w: 204, h: 40 };
  const covered = (r) => [p].concat(G.enemies, G.boss ? [G.boss] : []).some((e) => !e.dead && e.x - view.x > r.x - 8 && e.x - view.x < r.x + r.w + 8 && e.y - view.y < r.y + r.h + 30);
  g.save(); if (covered(L)) g.globalAlpha = 0.35;
  flatPanel(g, L.x, L.y, L.w, L.h, '#b58645');
  const nHearts = Math.min(p.maxHp, 12), hstep = nHearts > 10 ? 9 : 10;
  for (let i = 0; i < nHearts; i++) ART.icons.heart(g, L.x + 7 + i * hstep, L.y + 4, i < p.hp);
  {
    const rtot = CFG.player.rollTime + CFG.player.rollRecover + CFG.player.rollCooldown;
    const rk = clamp(1 - p.rollCD / rtot, 0, 1);
    const ready = p.rollCD <= 0 && p.rollT <= 0 && p.rollRecT <= 0;
    const lw = uiMeasure('capriola', 9), barW = 30, bx = L.x + L.w - 7 - lw - 6 - barW, by = L.y + 6;
    ART.uiText(g, 'capriola', L.x + L.w - 7, L.y + 4, ready ? '#9fe08a' : '#917f66', { size: 9, align: 'right' });
    ART.rect(g, bx - 1, by - 1, barW + 2, 7, '#0d0706');
    ART.rect(g, bx, by, barW, 5, '#33241a');
    ART.rect(g, bx, by, Math.round(barW * rk), 5, ready ? '#7fd06a' : (p.rollT > 0 ? '#ffd24a' : '#8a6a3a'));
    ART.rect(g, bx, by, Math.round(barW * rk), 1, ready ? '#c8f0a8' : '#ffe6a0');
  }
  const pri = p.wep.primary, rdef = DATA.WEAPONS.revolver, priActive = p.active === 'primary';
  const row1 = L.y + 13, row2 = L.y + 25;
  ART.rect(g, L.x + 3, row1, 2, 8, priActive ? '#ffd24a' : '#4a3826');
  ART.icons.weapon(g, 'revolver', L.x + 8, row1 + 1, priActive);
  for (let i = 0; i < rdef.mag; i++) ART.icons.chamber(g, L.x + 23 + i * 6, row1, i < pri.mag);
  ART.icons.infinity(g, L.x + 23 + rdef.mag * 6 + 6, row1 + 2, priActive ? '#ffe6b4' : '#9a8a70');
  // ultimo colpo pronto: l'ultimo bossolo pulsa e un'etichetta lo segnala
  if ((p.ups.ultimo || 0) > 0 && pri.mag === 1 && !pri.reloading) {
    const pul = 0.55 + 0.45 * Math.sin(t * 12);
    g.save(); g.globalAlpha = pul;
    const lc = L.x + 23 + (rdef.mag - 1) * 6;
    ART.rect(g, lc - 3, row1 - 3, 10, 12, '#ffd24a');
    ART.rect(g, lc - 2, row1 - 2, 8, 10, '#7a1c20');
    ART.rect(g, lc, row1 - 1, 4, 8, '#ffe36a');
    g.restore();
    ART.uiText(g, T('ULTIMO'), L.x + 23 + rdef.mag * 6 + 18, row1 + 1, '#ff7a5a', { size: 8, weight: 700 });
  }
  const priLabel = pri.reloading ? 'ricarica' : (pri.mag === 0 ? 'vuoto' : 'revolver');
  const priLabCol = pri.reloading ? '#ffd76a' : (pri.mag === 0 ? '#ff8a6a' : (priActive ? '#ffd76a' : '#a89878'));
  ART.uiText(g, priLabel, L.x + L.w - 7, row1, priLabCol, { align: 'right', size: 10, weight: 600 });
  if (pri.reloading) {
    const total = rdef.reloadTime * modReload(p);
    const k = clamp(1 - pri.reloadT / total, 0, 1);
    const lw = uiMeasure(priLabel, 10, 600), barW = 30, bx = L.x + L.w - 7 - lw - 5 - barW, by = row1 + 1;
    ART.rect(g, bx - 1, by - 1, barW + 2, 7, '#0d0706'); ART.rect(g, bx, by, barW, 5, '#33241a');
    ART.rect(g, bx, by, Math.round(barW * k), 5, '#ffd24a'); ART.rect(g, bx, by, Math.round(barW * k), 1, '#fff3c4');
  }
  const sec = p.wep.secondary;
  if (sec) {
    const sdef = DATA.WEAPONS[sec.id], secActive = p.active === 'secondary';
    ART.rect(g, L.x + 3, row2 - 1, 2, 9, secActive ? '#ffd24a' : '#4a3826');
    ART.icons.weapon(g, sec.id, L.x + 8, row2 + 2, secActive);
    const pipW = sdef.mag > 8 ? 3 : 4;
    for (let i = 0; i < sdef.mag; i++) ART.rect(g, L.x + 23 + i * (pipW + 1), row2 + 1, pipW, 6, i < sec.mag ? (secActive ? '#ffd24a' : '#c9a25a') : '#3a2c20');
    const px2 = L.x + 23 + sdef.mag * (pipW + 1) + 3;
    ART.icons.reserve(g, px2, row2 + 1);
    ART.uiText(g, sec.reserve + '/' + sdef.reserveMax, px2 + 7, row2, sec.reserve > 0 ? '#ffe6b4' : '#ff8a6a', { size: 10, weight: 600 });
    ART.uiText(g, sentence(sdef.name), L.x + L.w - 7, row2, secActive ? '#ffd76a' : '#a89878', { align: 'right', size: 10, weight: 600 });
    if (sec.reloading) {
      const total = sdef.reloadTime * modReload(p);
      const k = clamp(1 - sec.reloadT / total, 0, 1);
      ART.rect(g, L.x + 22, row2 + 8, 50, 4, '#0d0706'); ART.rect(g, L.x + 23, row2 + 9, 48, 2, '#33241a');
      ART.rect(g, L.x + 23, row2 + 9, Math.round(48 * k), 2, '#8fd0e0');
    }
  } else {
    ART.uiText(g, 'secondaria vuota [2]', L.x + 9, row2 + 1, '#9a8a70', { size: 10 });
  }
  // stato temporaneo: frenesia e combo, in pillole sotto la card
  let pillX = L.x + 1;
  if (p.act) { drawActiveSlot(g, L.x + 1, L.y + L.h + 4, t); pillX += 34; }
  const pillY = L.y + L.h + 4;
  if ((p.frenzyT || 0) > 0) pillX += hudStatusPill(g, pillX, pillY, 'frenesia', '#ff7a4a', '#ffb08a', clamp(p.frenzyT / 2.4, 0, 1));
  if ((p.combo || 0) >= 2) pillX += hudStatusPill(g, pillX, pillY, 'combo x' + p.combo, '#ffd24a', '#ffe9a0', null);

  g.restore();
  // ---- card destra: piano, luogo, credito, stato ----
  const R = { x: 430, y: 5, w: 204, h: 40 };
  g.save(); if (covered(R)) g.globalAlpha = 0.35;
  flatPanel(g, R.x, R.y, R.w, R.h, '#b58645');
  const rx = R.x + 8, rr = R.x + R.w - 8;
  ART.uiText(g, T('Piano') + ' ' + G.floor + '/' + DATA.FLOOR_COUNT + ' · ' + sentence(floorAreaName(G.floor)), rx, R.y + 5, '#ffd76a', { size: 10, weight: 600 });
  ART.uiText(g, T('Stanze') + ' ' + G.roomsCleared, rr, R.y + 5, '#b8a888', { size: 10, align: 'right' });
  const cflash = G.creditFlash > 0;
  const credText = String(SAVE.credits), cw = uiMeasure(credText, 11, 600);
  const coinX = rr - cw - 8, coinY = R.y + 18;
  ART.ell(g, coinX, coinY, 4.4, 4.4, '#0d0706'); ART.ell(g, coinX, coinY, 3.4, 3.4, cflash ? '#fff3c4' : '#ffd24a');
  ART.ell(g, coinX - 1, coinY - 1, 1.3, 1.3, '#fff8dc'); ART.rect(g, coinX - 1, coinY - 1, 2, 3, '#b07a20');
  ART.uiText(g, credText, rr, R.y + 15, cflash ? '#fff3c4' : '#ffd76a', { align: 'right', size: 11, weight: 600 });
  const roomName = G.inSecret ? T('Stanza segreta') : (G.room ? sentence(themeLabel(G.room.theme)) + ' / ' + sentence(G.room.shapeName) : '');
  ART.uiText(g, uiTruncate(roomName, coinX - 12 - rx, 11, 600), rx, R.y + 15, '#f0dfbe', { size: 11, weight: 600 });
  let alive = 0;
  for (let i = 0; i < G.enemies.length; i++) if (!G.enemies[i].dead) alive++;
  let pending = false;
  if (G.room && G.room.reinforce) for (let i = 0; i < G.room.reinforce.length; i++) if (!G.room.reinforce[i].done) pending = true;
  let status, scol;
  if (G.boss && !G.boss.dead) { status = sentence(bossCfg(G.boss).name); scol = '#ff9a7a'; }
  else if (alive > 0) { status = T('Banditi') + ': ' + alive + (pending ? '+' : ''); scol = '#f2d8a0'; }
  else if (pending) { status = 'In arrivo...'; scol = '#f2d8a0'; }
  else { status = 'Via libera!'; scol = '#ffe36a'; }
  let hz = (G.room && G.room.hazard && DATA.HAZARDS[G.room.hazard]) || null;
  const hzTxt = hz ? T('Pericolo') + ': ' + sentence(hz.short) : '';
  const hzW = hz ? uiMeasure(hzTxt, 10, 600) : 0;
  if (hz) ART.uiText(g, hzTxt, rr, R.y + 26, hz.color, { size: 10, weight: 600, align: 'right' });
  ART.uiText(g, uiTruncate(status, rr - rx - (hz ? hzW + 8 : 0), 10, 600), rx, R.y + 26, scol, { size: 10, weight: 600 });

  // contratto attivo: pillola sotto la card destra
  if (SAVE.contract && !G.contractDone) {
    const cdef = Contracts.contractById(SAVE.contract.id);
    if (cdef) {
      const pr = G.contractProg || Contracts.progress(cdef, G.runStats);
      let done = 0; for (let i = 0; i < pr.goals.length; i++) if (pr.goals[i].done) done++;
      const label = T('contratto') + ': ' + sentence(cdef.name) + ' ' + done + '/' + pr.goals.length;
      const lw = uiMeasure(label, 10, 600), w = lw + 16, x = R.x + R.w - w, y = R.y + R.h + 4;
      ART.rect(g, x, y, w, 13, 'rgba(18,13,10,0.92)');
      ART.rect(g, x, y, w, 1, '#5a4330'); ART.rect(g, x, y + 12, w, 1, '#2a1f17');
      ART.rect(g, x, y, 2, 13, '#8fc47c');
      ART.uiText(g, label, x + 8, y + 3, '#a8d898', { size: 10, weight: 600 });
    }
  }

  g.restore();
  // suggerimento nella stanza iniziale: una sola riga in basso
  const inStart = G.room && G.room.kind === 'start' && G.roomsVisited <= 1;
  if (inStart && !G.mapOpen) {
    const hint = 'wasd muovi · mouse mira · clic spara · destro oggetto · spazio capriola · e interagisci · tab mappa';
    const tw = uiMeasure(hint, 10, 600), hx = Math.round(320 - tw / 2), hy = 339;
    ART.rect(g, hx - 9, hy - 4, tw + 18, 15, 'rgba(14,10,8,0.82)');
    ART.rect(g, hx - 9, hy - 4, tw + 18, 1, 'rgba(138,94,46,0.55)');
    ART.uiText(g, hint, 320, hy, '#e2d0b0', { align: 'center', size: 10, weight: 600 });
  }
  drawBossBar(g, t);
  drawMinimap(g, t);
}

// ---------------- minimappa sempre visibile, centrata sulla stanza corrente ----------------
const MINI_ICONS = {
  treasure: ['..1..', '.111.', '11111', '.111.', '.1.1.'],
  boss: ['.111.', '10101', '11111', '.111.', '.1.1.'],
  elite: ['1...1', '.1.1.', '..1..', '.1.1.', '1...1'],
  event: ['..1..', '..1..', '..1..', '.....', '..1..'],
};
const MINI_COLORS = { treasure: '#ffd24a', boss: '#ff5a4a', elite: '#ff9a3a', event: '#6fc8ff' };
function minimapCells(plan, curId) {
  // note: visitate, corrente e stanze con una porta verso una visitata
  const known = {};
  plan.nodes.forEach((n) => {
    if (!n.visited && n.id !== curId) return;
    known[n.id] = true;
    FloorGen.DIR_LIST.forEach((d) => { if (n.doors[d] != null) known[n.doors[d]] = true; });
  });
  return plan.nodes.filter((n) => known[n.id]);
}
function drawMinimap(g, t) {
  const plan = G.floorPlan; if (!plan || G.mapOpen) return;
  const cur = planNode(); if (!cur) return;
  const CW = 15, CH = 11;
  const near = minimapCells(plan, cur.id).filter((n) => Math.abs(n.gx - cur.gx) <= 2 && Math.abs(n.gy - cur.gy) <= 2);
  const xs = near.map((n) => n.gx - cur.gx), ys = near.map((n) => n.gy - cur.gy);
  const x0 = Math.min(0, ...xs), y0 = Math.min(0, ...ys);
  const w = (Math.max(0, ...xs) - x0 + 1) * CW + 6, h = (Math.max(0, ...ys) - y0 + 1) * CH + 6, x = 634 - w, y = 64;
  g.save();
  // si fa trasparente quando qualcuno passa li sotto
  const under = [G.player].concat(G.enemies).some((e) => e && !e.dead && e.x - view.x > x - 12 && e.y - view.y < y + h + 16 && e.y - view.y > y - 12);
  g.globalAlpha = under ? 0.3 : 0.92;
  ART.rect(g, x - 1, y - 1, w + 2, h + 2, '#8a6a3a');
  ART.rect(g, x, y, w, h, 'rgba(16,9,6,0.8)');
  for (let i = 0; i < near.length; i++) {
    const n = near[i], dx = n.gx - cur.gx, dy = n.gy - cur.gy;
    const rx = x + 3 + (dx - x0) * CW, ry = y + 3 + (dy - y0) * CH, here = n.id === cur.id;
    ART.rect(g, rx, ry, CW - 1, CH - 1, '#080403');
    ART.rect(g, rx + 1, ry + 1, CW - 3, CH - 3, here ? '#fff0cc' : n.visited ? '#b08a58' : '#4d3a29');
    // passaggi tra stanze visitate
    if (n.visited) {
      if (n.doors.E != null) ART.rect(g, rx + CW - 2, ry + 4, 3, 2, '#b08a58');
      if (n.doors.S != null) ART.rect(g, rx + 5, ry + CH - 2, 3, 3, '#b08a58');
    }
    const icon = MINI_ICONS[n.type];
    if (icon && !(here && n.type !== 'boss')) {
      for (let r = 0; r < 5; r++) for (let c = 0; c < 5; c++) {
        if (icon[r][c] !== '1') continue;
        ART.rect(g, rx + 5 + c, ry + 3 + r, 1, 1, '#140a06');
        ART.rect(g, rx + 4 + c, ry + 2 + r, 1, 1, MINI_COLORS[n.type]);
      }
    }
  }
  if (plan.hasKey) drawUpIcon(g, 'chiave', x - 11, y + 9, 1.2);
  g.restore();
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
function drawToast(g, t) {
  const ts = G.toast; if (!ts) return;
  const k = clamp(Math.min(ts.t / 0.2, (ts.life - ts.t) / 0.3), 0, 1);
  if (k <= 0) return;
  const w = 312, x = 320 - w / 2, tx = x + 46, maxW = w - 46 - 12;
  const dlines = uiWrap(sentence(ts.desc || ''), maxW, 10, 500);
  const lines = dlines.slice(0, 2);
  const h = Math.max(50, 36 + lines.length * 10 + 4);
  const y = 268 - h - (1 - Math.min(1, ts.t / 0.2)) * 14;
  g.save(); g.globalAlpha = k;
  flatPanel(g, x, y, w, h, ts.col || '#b58645');
  ART.rect(g, x, y + 2, w - 2, 1, 'rgba(255,255,255,0.05)');
  const ix = x + 24, iy = Math.round(y + h / 2);
  if (ts.kind === 'weapon' && ts.icon) {
    g.save(); g.translate(ix - 13, iy - 5); g.scale(2, 2);
    ART.icons.weapon(g, ts.icon, 0, 0, true);
    g.restore();
  } else if (!drawUpIcon(g, ts.icon, ix, iy, 2)) {
    ART.diamond(g, ix, iy, 10, '#0d0706');
    ART.diamond(g, ix, iy, 8, ts.col || '#ffd24a');
    ART.diamond(g, ix, iy - 1, 4, '#fff3c4');
  }
  ART.uiText(g, sentence(ts.title), tx, y + 7, ts.col || '#ffd76a', { size: 10, weight: 600 });
  ART.uiText(g, sentence(ts.name), tx, y + 17, '#fff3d0', { size: 13, weight: 700 });
  for (let i = 0; i < lines.length; i++) ART.uiText(g, lines[i], tx, y + 36 + i * 10, '#e0cfae', { size: 10 });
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
function drawReticle(g) {
  const x = Math.round(mouse.x), y = Math.round(mouse.y);
  const col = '#fff0b8';
  ART.rect(g, x - 6, y, 4, 1, '#1d110b'); ART.rect(g, x + 3, y, 4, 1, '#1d110b');
  ART.rect(g, x, y - 6, 1, 4, '#1d110b'); ART.rect(g, x, y + 3, 1, 4, '#1d110b');
  ART.rect(g, x - 5, y, 3, 1, col); ART.rect(g, x + 3, y, 3, 1, col);
  ART.rect(g, x, y - 5, 1, 3, col); ART.rect(g, x, y + 3, 1, 3, col);
  const p = G.player;
  if (p && p.active === 'secondary') ART.rect(g, x, y, 1, 1, '#ffd24a');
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
function drawStats(g, y0, x, w, rowH) {
  const p = G.player;
  let ups = 0; for (const k in p.ups) ups += p.ups[k];
  const sec = p.wep.secondary ? sentence(DATA.WEAPONS[p.wep.secondary.id].name) : 'Nessuna';
  const unlocks = G.runUnlocks && G.runUnlocks.length
    ? G.runUnlocks.map(function (id) { return sentence(DATA.WEAPONS[id].name); }).join(', ')
    : '';
  const rows = [
    ['Piano raggiunto', G.floor + ' / ' + DATA.FLOOR_COUNT],
    ['Stanze superate', String(G.roomsCleared)],
    ['Banditi uccisi', String(G.kills)],
    ['Tempo di gioco', pad2(Math.floor(G.runTime / 60)) + ':' + pad2(Math.floor(G.runTime % 60))],
    ['Arma secondaria', sec],
    ['Potenziamenti', String(ups)],
    ['Crediti guadagnati', '+' + (G.runCredits || 0) + '  (' + T('totale') + ' ' + SAVE.credits + ')'],
  ];
  if (unlocks) rows.push(['Nuove armi', unlocks]);
  const tw = w - 20;
  for (let i = 0; i < rows.length; i++) {
    const y = y0 + i * rowH;
    if (i % 2 === 0) ART.rect(g, x + 4, y, w - 8, rowH - 2, 'rgba(255,220,150,0.045)');
    ART.rect(g, x + 8, y + rowH - 2, w - 16, 1, 'rgba(120,86,52,0.45)');
    ART.uiText(g, uiTruncate(rows[i][0], tw * 0.48, 10), x + 12, y + 6, '#cdbb9a', { size: 10 });
    ART.uiText(g, uiTruncate(rows[i][1], tw * 0.55, 11, 600), x + w - 12, y + 6, '#fff3d0', { size: 11, weight: 600, align: 'right' });
  }
  return y0 + rows.length * rowH;
}
function drawGameOver(g, t) {
  g.fillStyle = 'rgba(10,5,6,0.86)'; g.fillRect(0, 0, W, H);
  ART.vignette(g, '#000000', 1.4);
  const x = 84, y = 28, w = 472, h = 304;
  flatPanel(g, x, y, w, h, '#8a2226');
  uiHeading(g, 'Sei caduto', 320, 42, 22, { align: 'center', col: '#ffb0a0', gradient: true, hi: '#fff0d0', lo: '#b3242a', outline: '#2a0808', outlineWidth: 2, shadow: '#120708' });
  ART.rect(g, x + 18, 94, w - 36, 1, '#3a2a1e');
  drawStats(g, 102, 100, 440, 21);
  if (G.overlayT > 0.6) {
    ART.uiText(g, 'Invio, R o clic: torna al rifugio', 320, 300, '#ffe9c0', { align: 'center', size: 11, weight: 600 });
  }
}
function drawVictory(g, t) {
  g.fillStyle = 'rgba(14,8,6,0.82)'; g.fillRect(0, 0, W, H);
  ART.vignette(g, '#000000', 1.2);
  const x = 76, y = 22, w = 488, h = 316;
  flatPanel(g, x, y, w, h, '#d9a23a');
  uiHeading(g, 'Hai vinto', 320, 36, 24, { align: 'center', gradient: true, hi: '#fff2c9', lo: '#a66a2c', outline: '#24110e', outlineWidth: 2 });
  ART.star(g, 164, 54, 8, '#ffd76a'); ART.star(g, 476, 54, 8, '#ffd76a');
  const bossName = sentence((DATA.BOSSES[floorBossId(G.floor)] || {}).name || 'Il boss');
  ART.uiText(g, uiTruncate(T('Il confine è libero') + ' · ' + bossName + ' ' + T('è caduto'), w - 44, 11, 600), 320, 80, '#f2e2b8', { align: 'center', size: 11, weight: 600 });
  ART.rect(g, x + 18, 94, w - 36, 1, '#4d3a28');
  drawStats(g, 104, 96, 448, 21);
  if (G.overlayT > 0.8) {
    ART.uiText(g, 'Invio, R o clic: torna al rifugio', 320, 300, '#ffe9c0', { align: 'center', size: 11, weight: 600 });
  }
}

// ============================================================
//  RIFUGIO: il saloon tra una corsa e l'altra
// ============================================================
// postazioni del rifugio: il eroe ci cammina vicino e preme E (niente opzioni cliccabili)
const HUB_POSTS = [
  { id: 'road', label: 'La strada', desc: 'Parti per la spedizione', x: 320, y: 46, w: 92, h: 50, npc: null, ax: 320, ay: 68, reach: 36, pmx: 320, pmy: 78 },
  { id: 'bullets', label: 'Viejo', desc: 'Il bancone: storie e consigli', x: 76, y: 140, w: 96, h: 60, npc: 'Viejo', ax: 76, ay: 164, reach: 36, pmx: 76, pmy: 54 },
  { id: 'arsenal', label: 'Arsenale', desc: 'Armi da sbloccare per il pool', x: 500, y: 224, w: 62, h: 64, npc: 'Roco', ax: 498, ay: 228, reach: 34, pmx: 500, pmy: 166 },
  { id: 'tailor', label: 'Sarto', desc: 'Skin per il Forestiero', x: 560, y: 294, w: 76, h: 80, npc: 'Donna Rosa', ax: 558, ay: 292, reach: 34, pmx: 560, pmy: 236 },
  { id: 'piano', label: 'El pianista', desc: 'Due parole e un motivetto', x: 540, y: 90, w: 66, h: 50, npc: 'El Pianista', ax: 510, ay: 114, reach: 34, pmx: 510, pmy: 46 },
  { id: 'contracts', label: 'Contratti', desc: 'Firma un contratto: tre obiettivi, una ricompensa', x: 404, y: 80, w: 52, h: 36, npc: null, ax: 404, ay: 108, reach: 34, pmx: 404, pmy: 32 },
  { id: 'trophies', label: 'Trofei', desc: 'La bacheca dei boss sconfitti', x: 164, y: 73, w: 56, h: 28, npc: null, ax: 164, ay: 96, reach: 32, pmx: 164, pmy: 40 },
];
// arredi solidi del saloon del rifugio (stessi del fondale)
const HUB_COLLIDERS = [
  { type: 'rect', x: 28, y: 100, w: 96, h: 50 },   // bancone e Viejo
  { type: 'circle', x: 66, y: 206, r: 17 },
  { type: 'circle', x: 134, y: 234, r: 17 },
  { type: 'circle', x: 34, y: 172, r: 10 },
  { type: 'rect', x: 136, y: 60, w: 56, h: 26 },   // trofei
  { type: 'rect', x: 382, y: 66, w: 44, h: 30 },   // bacheca
  { type: 'rect', x: 535, y: 70, w: 50, h: 26 },   // pianoforte
  { type: 'circle', x: 510, y: 102, r: 7 },
  { type: 'circle', x: 500, y: 222, r: 7 },
  { type: 'rect', x: 528, y: 218, w: 24, h: 24 },
  { type: 'circle', x: 586, y: 216, r: 10 },
  { type: 'circle', x: 592, y: 246, r: 10 },
  { type: 'circle', x: 560, y: 292, r: 7 },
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
function hubShopRows() {
  const out = [];
  if (hub.mode === 'arsenal') { for (let i = 0; i < DATA.LOCKED_WEAPONS.length; i++) out.push({ x: 116, y: 80 + i * 52, w: 408, h: 48, i: i }); }
  else if (hub.mode === 'tailor') { for (let i = 0; i < DATA.SKINS.length; i++) out.push({ x: 104, y: 78 + i * 33, w: 432, h: 29, i: i }); }
  else if (hub.mode === 'contracts') { const offs = hub.offers || []; for (let i = 0; i < offs.length; i++) out.push({ x: 92, y: 76 + i * 70, w: 456, h: 64, i: i }); }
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
    const n = hub.mode === 'arsenal' ? DATA.LOCKED_WEAPONS.length : hub.mode === 'tailor' ? DATA.SKINS.length : (hub.offers ? hub.offers.length : 1);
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
  if (p.id === 'arsenal') { hub.mode = 'arsenal'; hub.sel2 = 0; Sfx.play('switchW'); return; }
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
    const it = DATA.LOCKED_WEAPONS[hub.sel2]; if (!it) return;
    const def = DATA.WEAPONS[it.id], wname = sentence(def.name);
    if (SAVE.unlocked.indexOf(it.id) >= 0) { hubMsg(wname + T(' è già nel tuo pool')); return; }
    const ch = Contracts.challenge(it.challenge, SAVE.counters);
    if (ch && ch.done) {
      SAVE.unlocked.push(it.id); saveGame(); Sfx.play('itemGet');
      hubMsg(wname + T(' sbloccata con la sfida!'));
      return;
    }
    if (SAVE.credits < it.cost) { hubMsg(T('Crediti insufficienti: servono ') + it.cost); Sfx.play('empty'); return; }
    SAVE.credits -= it.cost; SAVE.unlocked.push(it.id); saveGame();
    Sfx.play('itemGet'); hubMsg(wname + T(' sbloccata: ora si trova nelle casse'));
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
  if (SCENERY.has('prop_tappeto')) SCENERY.stand(g, 'prop_tappeto', 320, 336);
  // luce calda su bancone, arsenale e pianoforte
  for (const [lx, ly, lr] of [[78, 130, 100], [528, 224, 92], [540, 90, 96]]) {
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
  npc(500, 222, 'npc_arsenale', HUB_NPC_PALS.roco, -1.25, 1);
  npc(560, 292, 'npc_sarto', HUB_NPC_PALS.rosa, Math.PI - 0.2, 2, true);
  npc(510, 102, 'npc_pianista', HUB_NPC_PALS.piano, 0.4, 3);
  const prop = (id, x, base, y) => { if (SCENERY.has(id)) people.push({ x: x, y: y, prop: id, base: base }); };
  prop('prop_bancone', 76, 150, 136);
  prop('prop_tavolino', 66, 225, 212);
  prop('prop_tavolino', 134, 253, 240);
  prop('prop_pianoforte', 560, 98, 90);
  let heroAim = hub.aim;
  if (!hub.moving && hub.near >= 0) { const hp = HUB_POSTS[hub.near]; heroAim = Math.atan2(hp.ay - hub.py, hp.ax - hub.px); }
  people.push({ x: hub.px, y: hub.py, pal: heroSet().pal, arm: heroSet().arm, aim: heroAim, moving: hub.moving, walk: hub.walk, moveAng: hub.aim, hero: true });
  people.sort(function (a, b) { return a.y - b.y; });
  for (let i = 0; i < people.length; i++) {
    const q = people[i];
    if (q.prop) {
      // ombra sotto l'oggetto, sfumata in due passate; i tavoli poggiano sulle gambe, piu' in alto
      const table = q.prop === 'prop_tavolino';
      const sw = q.prop === 'prop_bancone' ? 50 : q.prop === 'prop_pianoforte' ? 27 : 18, sy = q.base - (table ? 5 : 2);
      ART.ell(g, q.x + 1, sy, sw + 3, table ? 8 : 6, 'rgba(0,0,0,0.20)');
      ART.ell(g, q.x + 1, sy, sw - 3, table ? 5 : 4, 'rgba(0,0,0,0.28)');
      SCENERY.stand(g, q.prop, q.x, q.base); continue;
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
    ART.ell(g, cx, 18.5, 4.2, 4.2, '#0d0706'); ART.ell(g, cx, 18.5, 3.2, 3.2, '#ffd24a'); ART.ell(g, cx - 1, 17.5, 1.2, 1.2, '#fff8dc'); ART.rect(g, cx - 1, 17, 2, 3, '#b07a20');
    ART.uiText(g, credText, 203, 14, '#ffd76a', { align: 'right', size: 11, weight: 600 });
  }
  flatPanel(g, 428, 6, 204, 24, '#b58645');
  ART.uiText(g, T('Armi') + ' ' + weaponPool().length + '/' + DATA.SECONDARY_IDS.length, 438, 14, '#e0cfa8', { size: 10, weight: 600 });
  ART.uiText(g, T('Skin') + ' ' + SAVE.skins.length + '/' + DATA.SKINS.length, 510, 14, '#e0cfa8', { size: 10, weight: 600 });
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
      const leftHint = SAVE.runs ? 'wasd o frecce: cammina' : 'wasd o frecce: cammina · la strada in alto per partire';
      ART.uiText(g, leftHint, 18, 339, '#e9d8b8', { size: 10 });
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
function drawHubArsenal(g, t) {
  g.fillStyle = 'rgba(12,6,4,0.78)'; g.fillRect(0, 0, W, H);
  flatPanel(g, 96, 40, 448, 280, '#b58645');
  uiHeading(g, 'Arsenale di Roco', 320, 43, 19, { align: 'center', col: UI_STYLE.brassBright });
  ART.uiText(g, 'Le armi sbloccate entrano nel pool delle casse', 320, 67, '#c9b696', { align: 'center', size: 10 });
  {
    const credText = String(SAVE.credits), cw = uiMeasure(credText, 11, 600);
    const cx = 532 - cw - 7, cy = 53.5;
    ART.ell(g, cx, cy, 4.2, 4.2, '#0d0706'); ART.ell(g, cx, cy, 3.2, 3.2, '#ffd24a'); ART.ell(g, cx - 1, cy - 1, 1.2, 1.2, '#fff8dc'); ART.rect(g, cx - 1, cy - 1, 2, 3, '#b07a20');
    ART.uiText(g, credText, 532, 50, '#ffd76a', { align: 'right', size: 11, weight: 600 });
  }
  const rows = hubShopRows();
  for (let i = 0; i < rows.length; i++) {
    const it = DATA.LOCKED_WEAPONS[i], def = DATA.WEAPONS[it.id], r = rows[i], sel = hub.sel2 === i;
    const owned = SAVE.unlocked.indexOf(it.id) >= 0;
    const ch = Contracts.challenge(it.challenge, SAVE.counters);
    ART.rect(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, sel ? '#ffd24a' : 'rgba(0,0,0,0.55)');
    ART.rect(g, r.x, r.y, r.w, r.h, sel ? '#2c1d14' : '#1c1410');
    ART.rect(g, r.x, r.y, 2, r.h, sel ? '#ffe08a' : '#5a4028');
    ART.rect(g, r.x, r.y, r.w, 1, 'rgba(255,255,255,0.05)');
    g.save();
    g.imageSmoothingEnabled = false;
    g.translate(r.x + 11, r.y + 20);
    g.scale(1.5, 1.5);
    ART.icons.weapon(g, it.id, 0, 0, sel || owned);
    g.restore();
    ART.uiText(g, sentence(def.name), r.x + 42, r.y + 6, owned ? '#9be08a' : '#fff0c8', { size: 13, weight: 700 });
    ART.uiText(g, sentence(it.note), r.x + 42, r.y + 23, '#d2c0a0', { size: 10 });
    if (ch) ART.uiText(g, T('Sfida') + ': ' + sentence(ch.label) + ' (' + ch.cur + '/' + ch.n + ')', r.x + 42, r.y + 35, ch.done ? '#9be08a' : '#8fd0e0', { size: 9 });
    const rx = r.x + r.w - 10;
    if (owned) {
      ART.uiText(g, 'Sbloccata', rx, r.y + 11, '#9be08a', { align: 'right', size: 11, weight: 600 });
      ART.uiText(g, 'nel tuo pool', rx, r.y + 25, '#9a8a70', { align: 'right', size: 9 });
    } else if (ch && ch.done) {
      ART.uiText(g, 'Sfida completata', rx, r.y + 11, '#9be08a', { align: 'right', size: 11, weight: 600 });
      ART.uiText(g, 'Invio: sblocca gratis', rx, r.y + 25, '#8fd0e0', { align: 'right', size: 9 });
    } else {
      ART.uiText(g, it.cost + ' ' + T('crediti'), rx, r.y + 11, SAVE.credits >= it.cost ? '#ffd24a' : '#e07058', { align: 'right', size: 11, weight: 600 });
      ART.uiText(g, 'o completa la sfida', rx, r.y + 25, '#9a8a70', { align: 'right', size: 9 });
    }
  }
  ART.rect(g, 116, 238, 408, 1, '#3a2a1e');
  ART.uiText(g, 'Nel tuo pool', 116, 244, '#ffd76a', { size: 10, weight: 600 });
  const poolText = weaponPool().map(function (id) { return sentence(DATA.WEAPONS[id].name); }).join(' · ');
  const plines = uiWrap(poolText, 408, 10);
  for (let i = 0; i < plines.length && i < 2; i++) {
    let line = plines[i];
    if (i === 1 && plines.length > 2) line = uiTruncate(plines.slice(1).join(' '), 408, 10);
    ART.uiText(g, line, 116, 256 + i * 10, '#d2c0a0', { size: 10 });
  }
  ART.uiText(g, 'A/D o su/giù: scegli · Invio/clic: sblocca · Esc: indietro', 320, 300, '#b8a888', { align: 'center', size: 10 });
}
function drawHubContracts(g, t) {
  g.fillStyle = 'rgba(12,6,4,0.78)'; g.fillRect(0, 0, W, H);
  flatPanel(g, 88, 36, 464, 288, '#b58645');
  uiHeading(g, 'Bacheca dei contratti', 320, 41, 19, { align: 'center', col: UI_STYLE.brassBright });
  ART.uiText(g, 'Scegli un contratto: completa i 3 obiettivi in una sola corsa', 320, 65, '#c9b696', { align: 'center', size: 10 });
  const rows = hubShopRows();
  for (let i = 0; i < rows.length; i++) {
    const off = hub.offers && hub.offers[i], r = rows[i], sel = hub.sel2 === i;
    if (!off) continue;
    const signed = SAVE.contract && SAVE.contract.id === off.id;
    const other = SAVE.contract && SAVE.contract.id !== off.id;
    ART.rect(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, sel ? '#ffd24a' : 'rgba(0,0,0,0.55)');
    ART.rect(g, r.x, r.y, r.w, r.h, sel ? '#2c1d14' : '#1c1410');
    ART.rect(g, r.x, r.y, 2, r.h, sel ? '#ffe08a' : '#5a4028');
    ART.rect(g, r.x, r.y, r.w, 1, 'rgba(255,255,255,0.05)');
    // foglio del contratto con sigillo
    ART.rect(g, r.x + 10, r.y + 12, 30, 40, '#0d0706');
    ART.rect(g, r.x + 11, r.y + 13, 28, 38, signed ? '#cfe3b8' : '#efe0c0');
    ART.rect(g, r.x + 15, r.y + 19, 20, 2, '#8a6e4c'); ART.rect(g, r.x + 15, r.y + 24, 16, 1, '#8a6e4c');
    ART.rect(g, r.x + 15, r.y + 28, 18, 1, '#8a6e4c'); ART.rect(g, r.x + 15, r.y + 32, 14, 1, '#8a6e4c');
    ART.rect(g, r.x + 15, r.y + 37, 18, 1, '#8a6e4c');
    ART.rect(g, r.x + 31, r.y + 9, 8, 8, '#0d0706'); ART.rect(g, r.x + 32, r.y + 10, 6, 6, '#a82a24');
    ART.uiText(g, sentence(off.name), r.x + 50, r.y + 6, signed ? '#9be08a' : '#fff0c8', { size: 13, weight: 700 });
    for (let k = 0; k < off.goals.length; k++) {
      ART.uiText(g, '· ' + sentence(off.goals[k].label), r.x + 50 + (k % 2) * 200, r.y + 28 + Math.floor(k / 2) * 12, '#c9b79a', { size: 10 });
    }
    const rx = r.x + r.w - 10;
    if (signed) ART.uiText(g, 'Firmato', rx, r.y + 9, '#9be08a', { align: 'right', size: 11, weight: 600 });
    else if (other) ART.uiText(g, 'Hai già un contratto', rx, r.y + 9, '#9a8a70', { align: 'right', size: 10 });
    else ART.uiText(g, '+ ' + off.reward + ' ' + T('crediti'), rx, r.y + 9, '#ffd24a', { align: 'right', size: 11, weight: 600 });
  }
  ART.uiText(g, 'A/D o su/giù: scegli · Invio/clic: firma · Esc: indietro', 320, 300, '#b8a888', { align: 'center', size: 10 });
}
function drawHubTailor(g, t) {
  g.fillStyle = 'rgba(12,6,4,0.78)'; g.fillRect(0, 0, W, H);
  flatPanel(g, 88, 36, 464, 288, '#b58645');
  uiHeading(g, 'Sarto di Donna Rosa', 320, 41, 19, { align: 'center', col: UI_STYLE.brassBright });
  ART.uiText(g, 'Cambia la pelle al Forestiero', 320, 65, '#c9b696', { align: 'center', size: 10 });
  {
    const credText = String(SAVE.credits), cw = uiMeasure(credText, 11, 600);
    const cx = 540 - cw - 7, cy = 52;
    ART.ell(g, cx, cy, 4.2, 4.2, '#0d0706'); ART.ell(g, cx, cy, 3.2, 3.2, '#ffd24a'); ART.ell(g, cx - 1, cy - 1, 1.2, 1.2, '#fff8dc'); ART.rect(g, cx - 1, cy - 1, 2, 3, '#b07a20');
    ART.uiText(g, credText, 540, 48.5, '#ffd76a', { align: 'right', size: 11, weight: 600 });
  }
  const rows = hubShopRows();
  for (let i = 0; i < rows.length; i++) {
    const sk = DATA.SKINS[i], r = rows[i], sel = hub.sel2 === i;
    const owned = SAVE.skins.indexOf(sk.id) >= 0, equipped = SAVE.skin === sk.id;
    ART.rect(g, r.x - 1, r.y - 1, r.w + 2, r.h + 2, sel ? '#ffd24a' : 'rgba(0,0,0,0.55)');
    ART.rect(g, r.x, r.y, r.w, r.h, sel ? '#2c1d14' : '#1c1410');
    ART.rect(g, r.x, r.y, 2, r.h, sel ? '#ffe08a' : '#5a4028');
    ART.rect(g, r.x, r.y, r.w, 1, 'rgba(255,255,255,0.05)');
    const pal = hubPal(sk.over);
    ART.rect(g, r.x + 7, r.y + 9, 11, 11, '#0d0706'); ART.rect(g, r.x + 8, r.y + 10, 9, 9, pal.base);
    ART.rect(g, r.x + 18, r.y + 9, 11, 11, '#0d0706'); ART.rect(g, r.x + 19, r.y + 10, 9, 9, pal.cloth);
    ART.rect(g, r.x + 29, r.y + 9, 11, 11, '#0d0706'); ART.rect(g, r.x + 30, r.y + 10, 9, 9, pal.hat);
    ART.uiText(g, sentence(sk.name), r.x + 48, r.y + 4, equipped ? '#9be08a' : '#fff0c8', { size: 11, weight: 700 });
    ART.uiText(g, sentence(sk.desc), r.x + 48, r.y + 16, '#ad9a7e', { size: 10 });
    const rx = r.x + r.w - 10;
    if (equipped) ART.uiText(g, 'In dosso', rx, r.y + 11, '#9be08a', { align: 'right', size: 10, weight: 600 });
    else if (owned) ART.uiText(g, 'Tua · Invio per indossarla', rx, r.y + 11, '#8fd0e0', { align: 'right', size: 10, weight: 600 });
    else ART.uiText(g, sk.cost + ' ' + T('crediti'), rx, r.y + 11, SAVE.credits >= sk.cost ? '#ffd24a' : '#e07058', { align: 'right', size: 10, weight: 600 });
  }
  ART.uiText(g, 'A/D o su/giù: scegli · Invio/clic: compra o indossa · Esc: indietro', 320, 296, '#b8a888', { align: 'center', size: 10 });
}
function drawHubDialog(g, t) {
  g.fillStyle = 'rgba(12,6,4,0.30)'; g.fillRect(0, 0, W, H);
  const x = 44, y = 236, w = 552, h = 92;
  flatPanel(g, x, y, w, h, '#b58645');
  const name = sentence(hub.npc || 'Npc');
  const nw = uiMeasure(name, 11, 700) + 24;
  flatPanel(g, x + 12, y - 22, nw, 22, '#e2b85f');
  ART.uiText(g, name, x + 24, y - 15, '#ffd76a', { size: 11, weight: 700 });
  const line = sentence((hub.lines && hub.lines[hub.line]) || '');
  const lines = uiWrap(line, w - 32, 11, 500).slice(0, 3);
  for (let i = 0; i < lines.length; i++) ART.uiText(g, lines[i], x + 16, y + 16 + i * 11, '#f2e2b8', { size: 11 });
  ART.uiText(g, (hub.line + 1) + '/' + (hub.lines ? hub.lines.length : 1), x + w - 14, y + 12, '#9a8a70', { align: 'right', size: 9 });
  {
    const total = hub.lines ? hub.lines.length : 1, dw = total * 7 - 3;
    for (let i = 0; i < total; i++) ART.rect(g, x + w - 46 - dw + i * 7, y + 15, 4, 3, i <= hub.line ? '#e2b85f' : '#4a3828');
  }
  const bl = 0.55 + 0.45 * Math.sin(t * 5);
  g.save(); g.globalAlpha = bl;
  ART.uiText(g, 'Invio o clic: continua', x + w - 14, y + h - 16, '#ffe9a0', { align: 'right', size: 10, weight: 600 });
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
  return ['Entra nel rifugio', 'Sfida del giorno', 'Comandi e regole', 'Audio', I18N.getLang() === 'it' ? 'Italiano' : 'English'];
}
// l'azione principale e' piu' grande; audio e lingua sono piccoli e affiancati
function menuBoxes() {
  return [
    { x: 44, y: 166, w: 250, h: 40 },
    { x: 44, y: 212, w: 250, h: 30 },
    { x: 44, y: 248, w: 250, h: 30 },
    { x: 44, y: 290, w: 150, h: 28 },
    { x: 200, y: 290, w: 94, h: 28 },
  ];
}
// tasti del volume, dentro il riquadro Audio
const volKeys = (vol) => [{ x: vol.x + 92, id: 'voldown', symbol: '−' }, { x: vol.x + 120, id: 'volup', symbol: '+' }];
function menuRects() {
  const b = menuBoxes(), vol = b[3];
  return [
    Object.assign({ id: 'start' }, b[0]),
    Object.assign({ id: 'daily' }, b[1]),
    Object.assign({ id: 'help' }, b[2]),
  ].concat(volKeys(vol).map((k) => ({ x: k.x, y: vol.y + 2, w: 26, h: 24, id: k.id })), [
    Object.assign({ id: 'vol' }, vol),
    Object.assign({ id: 'lang' }, b[4]),
  ]);
}
const MENU_IDS = { start: 0, daily: 1, help: 2, vol: 3, lang: 4 };
function menuHover() {
  const rects = menuRects();
  menu.hover = null;
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) {
      if (r.id === 'voldown' || r.id === 'volup') { menu.sel = 3; menu.hover = r.id; }
      else if (MENU_IDS[r.id] !== undefined) menu.sel = MENU_IDS[r.id];
      return;
    }
  }
}
function menuKey(code, key) {
  if (code === 'ArrowUp' || code === 'KeyW') { menu.sel = (menu.sel + 4) % 5; Sfx.play('switchW'); }
  else if (code === 'ArrowDown' || code === 'KeyS') { menu.sel = (menu.sel + 1) % 5; Sfx.play('switchW'); }
  else if (code === 'ArrowLeft' || code === 'KeyA') { if (menu.sel === 3) adjustVolume(-0.1); else if (menu.sel === 4) toggleLanguage(); }
  else if (code === 'ArrowRight' || code === 'KeyD') { if (menu.sel === 3) adjustVolume(0.1); else if (menu.sel === 4) toggleLanguage(); }
  else if (code === 'KeyL') toggleLanguage();
  else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') menuActivate(menu.sel);
}
function menuActivate(i) {
  if (screenFade) return;
  if (i === 0) { Sfx.play('doorOpen'); fadeTo(toHub); }
  else if (i === 1) { Sfx.play('doorOpen'); startRun({ daily: true }); }
  else if (i === 2) { G.state = 'help'; Sfx.play('switchW'); }
  else if (i === 3) toggleMute();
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
    const tx = b.x + (i < 3 ? 18 : 12);
    ART.displayText(g, items[i], tx, b.y + (main ? 10 : i < 3 ? 7 : 6), { size: main ? 21 : 13, weight: main ? 700 : 500, col: col });
    if (i === 1) {
      const doneToday = SAVE.daily && SAVE.daily.dateKey === dailyKey() && SAVE.daily.won;
      ART.uiText(g, doneToday ? T('FATTA') : menuDate(), b.x + b.w - 16, b.y + 9, doneToday ? '#9be08a' : UI_STYLE.muted, { size: 10, align: 'right' });
    } else if (i === 3) {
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
// data di oggi come si legge: "24 dic"
function menuDate() {
  const parts = dailyKey().split('-');
  const months = I18N.getLang() === 'it'
    ? ['gen', 'feb', 'mar', 'apr', 'mag', 'giu', 'lug', 'ago', 'set', 'ott', 'nov', 'dic']
    : ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec'];
  return Number(parts[2]) + ' ' + months[Number(parts[1]) - 1];
}
function drawHelp(g, t) {
  if (!menu.bg) menu.bg = ART.buildMenuBackground();
  g.drawImage(menu.bg, 0, 0, W, H);
  g.fillStyle = 'rgba(10,6,8,0.78)'; g.fillRect(0, 0, W, H);
  flatPanel(g, 18, 24, 604, 312, '#b58645');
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
    ['Bottega', 'Tra un piano e l\'altro spendi i crediti.'],
    ['Tasti rimappabili dalla pausa', 'Ogni comando si cambia dalla pausa.'],
  ];
  for (let i = 0; i < rules.length; i++) {
    const y = 92 + i * 23;
    ART.diamond(g, 339, y + 3, 2, '#c9913c');
    ART.uiText(g, rules[i][0], 346, y, '#f5e4c3', { size: 10, weight: 700 });
    ART.uiText(g, rules[i][1], 346, y + 11, '#b9a78b', { size: 9 });
  }
  ART.rect(g, 36, 298, 568, 1, '#3a2a1e');
  ART.uiText(g, G.state === 'pausedHelp' ? 'Invio, Esc o clic: torna alla pausa' : 'Invio, Esc o clic: torna al menu', 320, 308, '#d7c5a5', { align: 'center', size: 11 });
}

// ---------------- bottino a scelta: tre carte ----------------
function lootCardRects() {
  const n = G.loot ? G.loot.cards.length : 3;
  const w = 168, h = 204, gap = 14, x0 = Math.round((W - (w * n + gap * (n - 1))) / 2), y = 72;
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
  out.push({ x: x0, y: 293, w: w1, h: 19, id: 'reroll', label: T('R: cambia carte') + (canReroll ? ' (' + L.rerollsLeft + ')' : '') });
  out.push({ x: x0 + w1 + gap, y: 293, w: w2, h: 19, id: 'skip', label: T('S: salta il bottino') });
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
    if (c.type === 'weapon' && typeof SCENERY !== 'undefined' && SCENERY.has('arma_' + c.id)) {
      SCENERY.centred(g, 'arma_' + c.id, ix, iy, 58);
    } else if (c.type === 'weapon') {
      g.save(); g.translate(ix - 28, iy - 10); g.scale(4.5, 4.5);
      ART.icons.weapon(g, c.id, 0, 0, true);
      g.restore();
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
    let curY;
    let statRows = 0;
    // arma: targhette con i dati (danno, colpi, traforo o riserva), su una o due righe
    if (c.type === 'weapon' && DATA.WEAPONS[c.id]) {
      const wd = DATA.WEAPONS[c.id];
      const chips = [];
      chips.push(T('Danno') + ' ' + (wd.dmg || 1) + ((wd.pellets || 1) > 1 ? '×' + wd.pellets : ''));
      chips.push(T('Colpi') + ' ' + (wd.mag || 1));
      if (wd.pierce > 0) chips.push(T('Traforo') + ' ' + wd.pierce);
      else chips.push(T('Riserva') + ' ' + (wd.reserveMax || 0));
      const gap = 4, chH = 14, maxW = w - 10;
      const rows = [];
      let row = [], rw = 0;
      for (let k = 0; k < chips.length; k++) {
        const cwid = uiMeasure(chips[k], 9, 600) + 8;
        if (row.length && rw + gap + cwid > maxW) { rows.push({ items: row, w: rw }); row = []; rw = 0; }
        rw += (row.length ? gap : 0) + cwid;
        row.push({ txt: chips[k], w: cwid });
      }
      if (row.length) rows.push({ items: row, w: rw });
      statRows = rows.length;
      let cy0 = divY + 7;
      for (let ri = 0; ri < rows.length; ri++) {
        let cx0 = Math.round(ix - rows[ri].w / 2);
        for (let k = 0; k < rows[ri].items.length; k++) {
          const ch = rows[ri].items[k];
          ART.rect(g, cx0, cy0, ch.w, chH, '#d9c296');
          ART.rect(g, cx0, cy0, ch.w, 1, '#f7ead0');
          ART.rect(g, cx0, cy0 + chH - 1, ch.w, 1, '#b89a68');
          ART.uiText(g, ch.txt, cx0 + ch.w / 2, cy0 + 3, '#4a2e1a', { align: 'center', size: 9, weight: 600 });
          cx0 += ch.w + gap;
        }
        cy0 += chH + 3;
      }
      curY = cy0 + 2;
    } else {
      curY = divY + 7;
    }
    // descrizione
    const maxDl = hasSyn ? 3 : (c.type === 'weapon' ? (statRows > 1 ? 1 : 2) : 4);
    let dl = uiWrap(sentence(c.desc), w - 18, 10, 500);
    if (dl.length > maxDl) {
      const rest = dl.slice(maxDl - 1).join(' ');
      dl = dl.slice(0, maxDl - 1);
      dl.push(uiTruncate(rest, w - 18, 10, 500));
    }
    for (let k = 0; k < dl.length; k++) ART.uiText(g, dl[k], ix, curY + k * 10, '#3a2214', { align: 'center', size: 10 });
    curY += dl.length * 10;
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
  ART.uiText(g, '1 / 2 / 3 o clic: scegli · A/D: seleziona · Invio: conferma', 320, 281, '#ffe9c0', { align: 'center', size: 10, weight: 600, shadow: '#140c09' });
  const btns = lootBtnRects(L);
  for (let i = 0; i < btns.length; i++) {
    const r = btns[i], hot = mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h;
    const off = (r.id === 'reroll' && !(L.rerollsLeft > 0));
    ART.rect(g, r.x, r.y, r.w, r.h, hot && !off ? '#3d3021' : '#211914');
    ART.rect(g, r.x, r.y, r.w, 1, hot && !off ? '#e2b85f' : '#56412c');
    ART.rect(g, r.x, r.y + r.h - 1, r.w, 1, '#30231a');
    ART.uiText(g, r.label, r.x + r.w / 2, r.y + 5, off ? '#7d6d58' : (hot ? '#fff0cd' : '#d3c0a0'), { align: 'center', size: 9, weight: 600 });
  }
}
const PAUSE_ROWS = [
  { y: 84, id: 'resume', label: 'Riprendi' },
  { y: 113, id: 'help', label: 'Comandi e regole' },
  { y: 142, id: 'keys', label: 'Tasti' },
  { y: 171, id: 'shake', label: 'Scuotimento' },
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
      const idx = { resume: 0, help: 1, keys: 2, shake: 3 };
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
function pauseActivate(i) {
  if (i === 0) resumeGame();
  else if (i === 1) { G.state = 'pausedHelp'; Sfx.play('switchW'); }
  else if (i === 2) { keyBind.sel = 0; keyBind.waiting = false; keyBind.hover = null; G.state = 'pausedKeys'; Sfx.play('switchW'); }
  else if (i === 3) cycleShake();
  else if (i === 4) toggleMute();
}
function pauseKey(code) {
  if (code === 'Escape' || code === 'KeyP') { resumeGame(); return; }
  if (code === 'ArrowUp' || code === 'KeyW') { pauseMenu.sel = (pauseMenu.sel + 4) % 5; Sfx.play('switchW'); }
  else if (code === 'ArrowDown' || code === 'KeyS') { pauseMenu.sel = (pauseMenu.sel + 1) % 5; Sfx.play('switchW'); }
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
    else pauseActivate(r.id === 'resume' ? 0 : 1);
    return;
  }
}
function drawPause(g) {
  g.fillStyle = 'rgba(8,5,8,0.72)'; g.fillRect(0, 0, W, H);
  const x = 56, y = 18, w = 528, h = 324;
  flatPanel(g, x, y, w, h, '#b58645');
  ART.rect(g, 292, y + 18, 1, h - 36, '#3a2a1e');
  const cx = 172;
  uiHeading(g, T('Pausa'), cx, 29, 22, { align: 'center', col: UI_STYLE.brassBright, shadow: '#120c09' });
  for (let i = 0; i < PAUSE_ROWS.length; i++) {
    const row = PAUSE_ROWS[i], selected = pauseMenu.sel === i || pauseMenu.hover === row.id;
    if (!woodButton(g, 72, row.y, 200, 25, selected)) {
    ART.rect(g, 72, row.y, 200, 25, selected ? '#3d3021' : '#211914');
    ART.rect(g, 72, row.y, selected ? 3 : 1, 25, selected ? '#e2b85f' : '#56412c');
    ART.rect(g, 72, row.y + 24, 200, 1, '#30231a');
    }
    const label = T(row.label);
    if (selected) ART.star(g, 63, row.y + 12, 5, UI_STYLE.brassBright);
    ART.uiText(g, label, 86, row.y + 6, selected ? '#fff0cd' : '#d3c0a0', { size: 12, weight: selected ? 700 : 500 });
    if (row.id === 'shake') ART.uiText(g, shakeLabel(), 258, row.y + 6, selected ? '#ffe0a0' : '#bca887', { size: 10, weight: 600, align: 'right' });
    else if (row.id === 'keys') ART.uiText(g, '›', 254, row.y + 2, selected ? '#e2b85f' : '#7d6d58', { size: 17, weight: 600, align: 'right' });
  }
  const volSelected = pauseMenu.sel === 4 || pauseMenu.hover === 'voldown' || pauseMenu.hover === 'volume' || pauseMenu.hover === 'volup';
  const edge = volSelected ? '#e2b85f' : '#56412c';
  if (!woodButton(g, 72, 204, 200, 28, volSelected)) ART.rect(g, 72, 204, 200, 28, '#211914');
  if (volSelected) ART.star(g, 63, 218, 5, UI_STYLE.brassBright);
  ART.uiText(g, '−', 86, 208, pauseMenu.hover === 'voldown' ? '#fff0cd' : '#ead8b8', { align: 'center', size: 16, weight: 600 });
  ART.uiText(g, G.muted ? 'Audio disattivato' : T('Audio') + '  ' + Math.round(G.volVal * 100) + '%', cx, 207, '#e7d4b1', { align: 'center', size: 11, weight: 600 });
  ART.rect(g, 110, 223, 124, 3, '#493522');
  if (!G.muted) ART.rect(g, 110, 223, Math.round(124 * G.volVal), 3, '#d2a74e');
  ART.uiText(g, '+', 258, 208, pauseMenu.hover === 'volup' ? '#fff0cd' : '#ead8b8', { align: 'center', size: 15, weight: 600 });
  ART.uiText(g, 'Esc / P: riprendi', cx, 300, '#c6b28f', { align: 'center', size: 10 });

  uiHeading(g, T('La tua corsa'), 316, 32, 16, { col: UI_STYLE.brassBright, shadow: null });
  ART.rect(g, 316, 56, 252, 1, '#3a2a1e');
  const p = G.player;
  const primary = DATA.WEAPONS[p.wep.primary.id];
  const secondary = p.wep.secondary ? DATA.WEAPONS[p.wep.secondary.id] : null;
  const rowsSummary = [
    ['Piano', G.floor + ' / ' + DATA.FLOOR_COUNT],
    ['Arma primaria', primary ? sentence(primary.name) : 'Revolver'],
    ['Secondaria', secondary ? sentence(secondary.name) : 'Nessuna'],
    ['Crediti', String(SAVE.credits)],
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
  flatPanel(g, 18, 24, 604, 312, '#b58645');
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
  ART.uiText(g, T('Invio: cambia') + '   ·   ' + T('Backspace: tasti predefiniti') + '   ·   ' + T('Esc: annulla'), 320, 305, '#d7c5a5', { align: 'center', size: 10 });
}

// ---------------- bottega tra i piani ----------------
function shopRects() {
  const n = G.shop ? G.shop.items.length : 3;
  const out = [];
  for (let i = 0; i < n; i++) out.push({ x: 64, y: 70 + i * 47, w: 512, h: 43, id: i });
  out.push({ x: 200, y: 261, w: 240, h: 32, id: n });
  return out;
}
function shopHover() {
  const S = G.shop; if (!S) return;
  const rects = shopRects();
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) { S.sel = r.id; return; }
  }
}
function shopActivate(i) {
  const S = G.shop; if (!S) return;
  if (i >= S.items.length) { leaveShop(); return; }
  buyShopItem(i);
}
function shopKey(code, key) {
  const S = G.shop; if (!S) return;
  const n = S.items.length + 1;
  if (code === 'Escape' || code === 'KeyP') { leaveShop(); return; }
  if (code === 'ArrowUp' || code === 'KeyW') { S.sel = (S.sel + n - 1) % n; Sfx.play('switchW'); }
  else if (code === 'ArrowDown' || code === 'KeyS') { S.sel = (S.sel + 1) % n; Sfx.play('switchW'); }
  else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') shopActivate(S.sel);
  else if (code === 'Digit1' || code === 'Numpad1') shopActivate(0);
  else if (code === 'Digit2' || code === 'Numpad2') shopActivate(1);
  else if (code === 'Digit3' || code === 'Numpad3') shopActivate(2);
  else if (code === 'Digit4' || code === 'Numpad4') shopActivate(3);
}
function shopClick() {
  shopHover();
  const S = G.shop; if (!S) return;
  const rects = shopRects();
  for (let i = 0; i < rects.length; i++) {
    const r = rects[i];
    if (mouse.x >= r.x && mouse.x <= r.x + r.w && mouse.y >= r.y && mouse.y <= r.y + r.h) { S.sel = r.id; shopActivate(r.id); return; }
  }
}
function shopItemDesc(it) {
  if (it.id === 'upgrade' && DATA.UPGRADES[it.upgradeId]) return T('Ottieni:') + ' ' + sentence(DATA.UPGRADES[it.upgradeId].name);
  if (it.id === 'ammo') {
    const sec = G.player.wep.secondary;
    return sec ? T('Ricarica piena') + ': ' + sentence(DATA.WEAPONS[sec.id].name) : T("Serve un'arma secondaria");
  }
  return T(it.desc);
}
function drawShop(g, t) {
  const S = G.shop; if (!S) return;
  g.fillStyle = 'rgba(8,5,8,0.82)'; g.fillRect(0, 0, W, H);
  ART.vignette(g, '#000000', 1.5);
  const x = 40, y = 24, w = 560, h = 312;
  flatPanel(g, x, y, w, h, '#b58645');
  uiHeading(g, T('Bottega del viaggio'), 320, 30, 21, { align: 'center', col: UI_STYLE.brassBright, shadow: '#120c09' });
  ART.uiText(g, T('Spendi i crediti tra un piano e l\'altro'), 320, 54, '#f2dcae', { align: 'center', size: 10, weight: 600 });
  const rects = shopRects();
  for (let i = 0; i < S.items.length; i++) {
    const it = S.items[i], r = rects[i], sel = S.sel === r.id;
    const can = it.avail && !it.sold && SAVE.credits >= it.cost;
    if (!woodButton(g, r.x, r.y, r.w, r.h, sel)) ART.rect(g, r.x, r.y, r.w, r.h, sel ? '#3d3021' : '#241a13');
    if (sel) ART.star(g, r.x - 10, r.y + r.h / 2, 6, UI_STYLE.brassBright);
    ART.uiText(g, String(i + 1), r.x + 16, r.y + 15, '#bca887', { size: 10 });
    if (!can) ART.rect(g, r.x + 3, r.y + 3, r.w - 6, r.h - 6, 'rgba(14,10,9,0.58)');
    g.save(); if (!can) g.globalAlpha = 0.35;
    drawUpIcon(g, it.id === 'heal' ? 'cuore' : it.id === 'ammo' ? 'ricarica' : it.upgradeId, r.x + 46, r.y + r.h / 2, 2.4);
    g.restore();
    ART.uiText(g, T(it.name), r.x + 72, r.y + 6, can ? '#fff0cd' : '#8a7a62', { size: 13, weight: 700 });
    ART.uiText(g, uiTruncate(shopItemDesc(it), 300, 10, 500), r.x + 72, r.y + 25, can ? '#e0cca4' : '#8a7a62', { size: 10 });
    const right = r.x + r.w - 20;
    if (it.sold || !it.avail) {
      const why = it.sold ? T('Venduto') : it.id === 'heal' ? T('Vita piena') : it.id === 'ammo' && G.player.wep.secondary ? T('Al completo') : T('Non disponibile');
      ART.uiText(g, why, right, r.y + 16, '#a8947a', { align: 'right', size: 10 });
    } else {
      drawUpIcon(g, 'moneta', right - 8, r.y + r.h / 2, 1.3);
      ART.uiText(g, String(it.cost), right - 22, r.y + 14, can ? '#ffd76a' : '#d0845a', { align: 'right', size: 13, weight: 700 });
    }
  }
  const br = rects[S.items.length], bsel = S.sel === br.id;
  if (!woodButton(g, br.x, br.y, br.w, br.h, bsel)) ART.rect(g, br.x, br.y, br.w, br.h, bsel ? '#7a1c20' : '#3d2a1c');
  if (bsel) ART.star(g, br.x - 10, br.y + br.h / 2, 6, UI_STYLE.brassBright);
  ART.uiText(g, T('Continua'), br.x + br.w / 2, br.y + 9, bsel ? '#fff0cd' : '#d3c0a0', { align: 'center', size: 13, weight: 700 });
  const have = String(SAVE.credits), hw = uiMeasure(have, 13, 700);
  drawUpIcon(g, 'moneta', 320 - hw / 2 - 6, 308, 1.4);
  ART.uiText(g, have, 320 + 8, 302, '#ffd76a', { align: 'center', size: 13, weight: 700, shadow: '#140c09' });
}
