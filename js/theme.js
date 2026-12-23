'use strict';
/* MEZZOGIORNO DI FUOCO - theme.js
   Interfaccia "saloon di notte": assi di legno scuro, cornici e borchie d'ottone.
   Il gioco disegna menu e HUD sul canvas, quindi il tema ridefinisce i pannelli qui. */
const WOOD = { edge: '#120a0a', base: '#2b180d', plank: '#33200f', seam: '#1b0f08', grain: '#452a15', light: '#5a381c' };
const BRASS = { dark: '#6e4a1c', mid: '#b8862f', light: '#f0cc72' };

Object.assign(UI_STYLE, {
  ink: WOOD.edge, panel: WOOD.base, panelLift: '#43291a', paper: '#ecd5a6', paperBright: '#fff0cc',
  brass: BRASS.mid, brassBright: BRASS.light, muted: '#b89a70', rule: '#6a4522',
});

function woodFill(g, x, y, w, h) {
  ART.rect(g, x, y, w, h, WOOD.base);
  for (let py = 0, i = 0; py < h; py += 12, i++) {
    const ph = Math.min(12, h - py);
    if (i % 2) ART.rect(g, x, y + py, w, ph, WOOD.plank);
    if (py) ART.rect(g, x, y + py, w, 1, WOOD.seam);
    // venature: posizione fissa, cosi' non tremolano da un fotogramma all'altro
    for (let k = (i * 37) % 53; k < w - 14; k += 71) if (ph > 6) ART.rect(g, x + k, y + py + 5, 12, 1, WOOD.grain);
  }
}
function rivet(g, x, y) {
  ART.rect(g, x, y, 3, 3, BRASS.dark);
  ART.rect(g, x, y, 2, 2, BRASS.mid);
  ART.rect(g, x, y, 1, 1, BRASS.light);
}
// targhetta piccola: etichette degli abitanti del rifugio e messaggi
function woodTag(g, x, y, w, h) {
  ART.rect(g, x + 1, y + 2, w, h, 'rgba(0,0,0,0.35)');
  ART.rect(g, x - 1, y - 1, w + 2, h + 2, WOOD.edge);
  ART.rect(g, x, y, w, h, BRASS.dark);
  ART.rect(g, x, y, w, 1, BRASS.light);
  ART.rect(g, x + 1, y + 1, w - 2, h - 2, WOOD.base);
  ART.rect(g, x + 2, y + 2, w - 4, 1, WOOD.light);
}
flatPanel = function (g, x, y, w, h, accent) {
  ART.rect(g, x + 3, y + 4, w, h, 'rgba(0,0,0,0.40)');
  ART.rect(g, x, y, w, h, WOOD.edge);
  woodFill(g, x + 1, y + 1, w - 2, h - 2);
  ART.rect(g, x + 1, y + 1, w - 2, 1, BRASS.light);
  ART.rect(g, x + 1, y + h - 2, w - 2, 1, BRASS.dark);
  ART.rect(g, x + 1, y + 2, 1, h - 4, BRASS.mid);
  ART.rect(g, x + w - 2, y + 2, 1, h - 4, BRASS.dark);
  if (accent && accent !== BRASS.mid && accent !== '#b58645') ART.rect(g, x + 3, y + 3, 2, h - 6, accent);
  if (w > 24 && h > 14) [[x + 3, y + 3], [x + w - 6, y + 3], [x + 3, y + h - 6], [x + w - 6, y + h - 6]].forEach((p) => rivet(g, p[0], p[1]));
};
drawKeyPill = function (g, label, x, y, opt) {
  opt = opt || {};
  const w = keyPillWidth(label), h = 17;
  woodTag(g, x, y, w, h);
  ART.rect(g, x + 5, y + 2, 13, 13, opt.key || BRASS.mid);
  ART.rect(g, x + 5, y + 2, 13, 1, BRASS.light);
  ART.rect(g, x + 5, y + 14, 13, 1, BRASS.dark);
  ART.uiText(g, 'e', x + 12, y + 5, WOOD.edge, { align: 'center', size: 10, weight: 700 });
  ART.uiText(g, label, x + 23, y + 5, opt.col || '#ffe9c0', { size: 11, weight: 600 });
  return w;
};

// la gente del rifugio e' disarmata e riconoscibile
Object.keys(HUB_NPC_PALS).forEach((id) => (HUB_NPC_PALS[id] = Object.assign({}, HUB_NPC_PALS[id], { kind: id })));

// menu: insegna di legno dietro il titolo e listello dietro i comandi
(function () {
  const menu = drawMenu;
  drawMenu = function (g, t) {
    const title = ART.displayText, text = ART.uiText;
    ART.displayText = (c, s, x, y, o) => {
      if (s === 'MEZZOGIORNO') flatPanel(c, 170, 6, 300, 100);
      return title(c, s, x, y, o);
    };
    ART.uiText = (c, s, x, y, col, o) => {
      if (y === 280) flatPanel(c, 140, 274, 360, 30);
      return text(c, s, x, y, col, o);
    };
    try { menu(g, t); } finally { ART.displayText = title; ART.uiText = text; }
  };
})();
