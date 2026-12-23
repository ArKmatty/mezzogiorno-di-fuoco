'use strict';
/* MEZZOGIORNO DI FUOCO - theme.js
   Interfaccia "manifesto western": carta, inchiostro e rosso da stampa.
   Ridefinisce i pannelli e, solo mentre si disegna l'interfaccia, traduce la vecchia
   tavolozza scura in quella su carta. */
(function () {
  const PAPER = '#e8d3a4', PAPER_LIGHT = '#f4e4bd', PAPER_DARK = '#c9ab74';
  const INK = '#2a160d', BROWN = '#6b3f1f', RED = '#9c2b1f', GREEN = '#2f6b2a';
  let depth = 0;

  function rgb(c) {
    if (typeof c !== 'string' || c[0] !== '#' || c.length !== 7) return null;
    return [1, 3, 5].map((i) => parseInt(c.slice(i, i + 2), 16));
  }
  const lum = (v) => (0.3 * v[0] + 0.59 * v[1] + 0.11 * v[2]) / 255;
  // fondi: scuro diventa carta; i rossi restano rossi
  function fillColor(c, thin) {
    // etichette quasi opache e scure: diventano carta come i pannelli (i veli trasparenti restano)
    const m = typeof c === 'string' && /^rgba\((\d+),\s*(\d+),\s*(\d+),\s*(0?\.[89]\d*|1)\)/.exec(c);
    if (m && lum([+m[1], +m[2], +m[3]]) < 0.2) return thin ? INK : PAPER;
    const v = rgb(c);
    if (!v) return c;
    if (v[0] > 90 && v[0] > v[1] * 2) return RED;
    const l = lum(v);
    if (l < 0.17) return thin ? INK : PAPER;
    if (l < 0.3) return PAPER_DARK;
    return c;
  }
  // testi: chiaro diventa inchiostro, mantenendo il significato di rosso e verde
  function textColor(c) {
    const v = rgb(c);
    if (!v) return c;
    if (v[1] > v[0] * 1.15 && v[1] > v[2]) return GREEN;
    if (v[0] > 180 && v[1] < 170) return RED;
    const l = lum(v);
    if (l > 0.75) return INK;
    if (l > 0.3) return BROWN;
    return c;
  }

  const rect = ART.rect, uiText = ART.uiText, displayText = ART.displayText;
  ART.rect = (g, x, y, w, h, c) => rect(g, x, y, w, h, depth ? fillColor(c, w <= 2 || h <= 2) : c);
  ART.uiText = (g, s, x, y, c, o) => {
    if (!depth) return uiText(g, s, x, y, c, o);
    return uiText(g, s, x, y, textColor(c), Object.assign({}, o, { shadow: null, outline: null }));
  };
  ART.displayText = (g, s, x, y, o) => {
    if (!depth) return displayText(g, s, x, y, o);
    const col = textColor((o && o.col) || PAPER_LIGHT);
    return displayText(g, s, x, y, Object.assign({}, o, { col: col, shadow: null, outline: null, gradient: false }));
  };
  function themed(fn) {
    return function () {
      depth++;
      try { return fn.apply(this, arguments); } finally { depth--; }
    };
  }

  // manifesto inchiodato: ombra, bordo d'inchiostro, doppio filetto e chiodi
  flatPanel = function (g, x, y, w, h, accent) {
    rect(g, x + 3, y + 3, w, h, 'rgba(0,0,0,0.40)');
    rect(g, x, y, w, h, INK);
    rect(g, x + 1, y + 1, w - 2, h - 2, PAPER);
    rect(g, x + 2, y + 2, w - 4, 2, PAPER_LIGHT);
    rect(g, x + 1, y + h - 4, w - 2, 3, PAPER_DARK);
    const edge = accent && rgb(accent) && rgb(accent)[0] > 190 && rgb(accent)[1] < 140 ? RED : BROWN;
    rect(g, x + 3, y + 3, w - 6, 1, edge);
    rect(g, x + 3, y + h - 3, w - 6, 1, edge);
    [[x + 2, y + 2], [x + w - 4, y + 2], [x + 2, y + h - 4], [x + w - 4, y + h - 4]].forEach((p) => rect(g, p[0], p[1], 2, 2, INK));
  };

  // la gente del rifugio e disarmata e riconoscibile
  Object.keys(HUB_NPC_PALS).forEach((id) => (HUB_NPC_PALS[id] = Object.assign({}, HUB_NPC_PALS[id], { kind: id })));

  drawHUD = themed(drawHUD);
  drawBossBar = themed(drawBossBar);
  drawHub = themed(drawHub);
  // nel bottino sottotitolo e comandi stanno sul velo scuro: restano chiari
  const loot = themed(drawLoot);
  drawLoot = function (g, t) {
    const text = ART.uiText;
    ART.uiText = (c, s, x, y, col, o) => (x === 320 && (y < 60 || y === 281) ? uiText(c, s, x, y, '#f4e4bd', o) : text(c, s, x, y, col, o));
    try { loot(g, t); } finally { ART.uiText = text; }
  };
  drawPause = themed(drawPause);
  drawHelp = themed(drawHelp);
  drawShop = themed(drawShop);
  drawKeyPill = themed(drawKeyPill);
  drawToast = themed(drawToast);
  const menu0 = themed(drawMenu);
  // nel menu il titolo sta su un manifesto, sopra il tramonto
  const title = ART.displayText;
  drawMenu = function (g, t) {
    ART.displayText = (c, s, x, y, o) => {
      if (s === 'MEZZOGIORNO') { depth++; flatPanel(c, 170, 6, 300, 100); depth--; }
      return title(c, s, x, y, o);
    };
    const text = ART.uiText;
    ART.uiText = (c, s, x, y, col, o) => {
      // i suggerimenti dei comandi stanno sul fondale: serve un cartiglio dietro
      if (y === 280) flatPanel(c, 140, 274, 360, 32);
      return text(c, s, x, y, col, o);
    };
    try { menu0(g, t); } finally { ART.displayText = title; ART.uiText = text; }
  };
})();
