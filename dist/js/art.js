'use strict';
/* NOONFIRE - art.js
   base: costanti, primitive, scritte, riquadri e icone. */
const ART = (function () {
  const W = 640, H = 360;
  const RS = 3; // pixel del canvas per ogni unita logica (canvas 1920x1080)
  const A = { x0: 16, y0: 44, x1: 624, y1: 338 }; // area calpestabile
  const TAU = Math.PI * 2;
  const ARM_SIZE = 64, ARM_PIV = 32, ARM_PX = 4; // braccio: 4 pixel d'arte per unita
  let snapUnits = RS; // unita di disegno per pixel: le forme si agganciano al pixel del canvas
  function setSnap(u) { const prev = snapUnits; snapUnits = u; return prev; }

  // ---------------- RNG deterministico ----------------
  function rng(seed) {
    let a = seed >>> 0;
    return function () {
      a |= 0; a = (a + 0x6D2B79F5) | 0;
      let t = Math.imul(a ^ (a >>> 15), 1 | a);
      t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }

  // ---------------- primitive nette (agganciate al pixel del canvas corrente) ----------------
  // snapUnits dice quanti pixel del canvas ci sono per una unita di disegno:
  // 3 sul canvas principale, 4-4.6 nei canvas degli sprite, 4 nei bracci.
  function rect(g, x, y, w, h, col) {
    const u = snapUnits;
    const ix0 = Math.round(x * u), iy0 = Math.round(y * u);
    const ix1 = Math.round((x + w) * u), iy1 = Math.round((y + h) * u);
    const ww = ix1 - ix0, hh = iy1 - iy0;
    if (ww <= 0 || hh <= 0) return;
    g.fillStyle = col;
    g.fillRect(ix0 / u, iy0 / u, ww / u, hh / u);
  }

  // ellisse piena disegnata riga per riga, una riga per pixel: bordi netti
  // un'ombra sola per tutto: luce in alto a sinistra, l'ombra parte dalla base e scivola a destra
  const SHADOW = 'rgba(28,11,8,0.24)';
  // oltre i 10 di raggio l'ellisse cresce meno dell'oggetto, se no sotto i pezzi larghi fa da tappeto
  const shadow = (g, cx, base, rx, ry) => ell(g, cx + 2, base, rx > 10 ? 10 + (rx - 10) * 0.7 : rx, ry === undefined ? Math.min(5, Math.max(2, rx * 0.32)) : ry, SHADOW);
  const shadowBox = (g, x, y, w, h) => rect(g, x + 3, y + 4, w, h, SHADOW);
  function ell(g, cx, cy, rx, ry, col) {
    const u = snapUnits;
    const icx = Math.round(cx * u), icy = Math.round(cy * u);
    rx = Math.max(0, rx); ry = Math.max(0, ry);
    const urx = Math.round(rx * u), ury = Math.round(ry * u);
    g.fillStyle = col;
    if (ury === 0) { g.fillRect((icx - urx) / u, icy / u, (urx * 2 + 1) / u, 1 / u); return; }
    if (urx === 0) { g.fillRect(icx / u, (icy - ury) / u, 1 / u, (ury * 2 + 1) / u); return; }
    for (let d = -ury; d <= ury; d++) {
      const t = (d / u) / (ry + 0.35);
      const dx = Math.round(rx * Math.sqrt(Math.max(0, 1 - t * t)) * u);
      g.fillRect((icx - dx) / u, (icy + d) / u, (dx * 2 + 1) / u, 1 / u);
    }
  }

  function diamond(g, cx, cy, r, col) {
    const u = snapUnits;
    const icx = Math.round(cx * u), icy = Math.round(cy * u);
    const ur = Math.max(0, Math.round(r * u));
    g.fillStyle = col;
    for (let d = -ur; d <= ur; d++) {
      const dx = ur - Math.abs(d);
      g.fillRect((icx - dx) / u, (icy + d) / u, (dx * 2 + 1) / u, 1 / u);
    }
  }

  function line(g, x0, y0, x1, y1, col, t) {
    const u = snapUnits;
    let ax = Math.round(x0 * u), ay = Math.round(y0 * u), bx = Math.round(x1 * u), by = Math.round(y1 * u);
    const tt = Math.max(1, Math.round((t || 1) * u));
    g.fillStyle = col;
    const dx = Math.abs(bx - ax), sx = ax < bx ? 1 : -1;
    const dy = -Math.abs(by - ay), sy = ay < by ? 1 : -1;
    let err = dx + dy, guard = 0;
    while (guard++ < 20000) {
      g.fillRect(ax / u, ay / u, tt / u, tt / u);
      if (ax === bx && ay === by) break;
      const e2 = 2 * err;
      if (e2 >= dy) { err += dy; ax += sx; }
      if (e2 <= dx) { err += dx; ay += sy; }
    }
  }

  // ---------------- font pixel 5x7 proporzionale (stile western) ----------------
  // ogni glifo e una matrice di 7 righe; la larghezza e quella della riga
  const FONT = {
    A: ['01110', '10001', '10001', '11111', '10001', '10001', '10001'],
    B: ['11110', '10001', '10001', '11110', '10001', '10001', '11110'],
    C: ['01110', '10001', '10000', '10000', '10000', '10001', '01110'],
    D: ['1110', '1001', '1001', '1001', '1001', '1001', '1110'],
    E: ['1111', '1000', '1000', '1110', '1000', '1000', '1111'],
    F: ['1111', '1000', '1000', '1110', '1000', '1000', '1000'],
    G: ['01110', '10001', '10000', '10111', '10001', '10001', '01111'],
    H: ['1001', '1001', '1001', '1111', '1001', '1001', '1001'],
    I: ['111', '010', '010', '010', '010', '010', '111'],
    J: ['0011', '0001', '0001', '0001', '0001', '1001', '0110'],
    K: ['10001', '10010', '10100', '11000', '10100', '10010', '10001'],
    L: ['1000', '1000', '1000', '1000', '1000', '1000', '1111'],
    M: ['10001', '11011', '10101', '10101', '10001', '10001', '10001'],
    N: ['1001', '1101', '1101', '1011', '1011', '1001', '1001'],
    O: ['01110', '10001', '10001', '10001', '10001', '10001', '01110'],
    P: ['1110', '1001', '1001', '1110', '1000', '1000', '1000'],
    Q: ['01110', '10001', '10001', '10001', '10101', '10010', '01101'],
    R: ['1110', '1001', '1001', '1110', '1010', '1001', '1001'],
    S: ['01111', '10000', '10000', '01110', '00001', '00001', '11110'],
    T: ['11111', '00100', '00100', '00100', '00100', '00100', '01110'],
    U: ['10001', '10001', '10001', '10001', '10001', '10001', '01110'],
    V: ['10001', '10001', '10001', '10001', '10001', '01010', '00100'],
    W: ['10001', '10001', '10001', '10101', '10101', '11011', '10001'],
    X: ['10001', '10001', '01010', '00100', '01010', '10001', '10001'],
    Y: ['10001', '10001', '01010', '00100', '00100', '00100', '00100'],
    Z: ['1111', '0001', '0010', '0010', '0100', '1000', '1111'],
    '0': ['01110', '10001', '10011', '10101', '11001', '10001', '01110'],
    '1': ['0010', '0110', '0010', '0010', '0010', '0010', '0111'],
    '2': ['01110', '10001', '00001', '00010', '00100', '01000', '11111'],
    '3': ['11110', '00001', '00001', '01110', '00001', '00001', '11110'],
    '4': ['00010', '00110', '01010', '10010', '11111', '00010', '00010'],
    '5': ['11111', '10000', '11110', '00001', '00001', '10001', '01110'],
    '6': ['00110', '01000', '10000', '11110', '10001', '10001', '01110'],
    '7': ['11111', '00001', '00010', '00100', '01000', '01000', '01000'],
    '8': ['01110', '10001', '10001', '01110', '10001', '10001', '01110'],
    '9': ['01110', '10001', '10001', '01111', '00001', '00010', '01100'],
    ':': ['0', '1', '1', '0', '0', '1', '1'],
    '.': ['00', '00', '00', '00', '00', '11', '11'],
    ',': ['00', '00', '00', '00', '11', '11', '10'],
    ';': ['00', '11', '11', '00', '11', '11', '10'],
    '!': ['1', '1', '1', '1', '1', '0', '1'],
    '?': ['01110', '10001', '00001', '00010', '00100', '00000', '00100'],
    '-': ['000', '000', '000', '111', '000', '000', '000'],
    '+': ['000', '010', '010', '111', '010', '010', '000'],
    '/': ['0001', '0001', '0010', '0010', '0100', '0100', '1000'],
    '|': ['1', '1', '1', '1', '1', '1', '1'],
    "'": ['1', '1', '0', '0', '0', '0', '0'],
    '"': ['101', '101', '000', '000', '000', '000', '000'],
    '%': ['11001', '11010', '00010', '00100', '01000', '01011', '10011'],
    '(': ['01', '10', '10', '10', '10', '10', '01'],
    ')': ['10', '01', '01', '01', '01', '01', '10'],
    '[': ['11', '10', '10', '10', '10', '10', '11'],
    ']': ['11', '01', '01', '01', '01', '01', '11'],
    '>': ['1000', '0100', '0010', '0001', '0010', '0100', '1000'],
    '<': ['0001', '0010', '0100', '1000', '0100', '0010', '0001'],
    '^': ['00100', '01010', '10001', '00000', '00000', '00000', '00000'],
    '=': ['000', '000', '111', '000', '111', '000', '000'],
    '*': ['00000', '10101', '01110', '11111', '01110', '10101', '00000'],
    '#': ['01010', '01010', '11111', '01010', '11111', '01010', '01010'],
    '_': ['0000', '0000', '0000', '0000', '0000', '0000', '1111'],
    'Ù': ['01100', '10001', '10001', '10001', '10001', '10001', '01110'],
  };

  // Lowercase companions for interface copy. The bitmap stays crisp when the canvas scales.
  // g, j, p, q and y add an eighth row below the baseline so their tails never read as other letters.
  const LOWER_FONT = {
    a: ['00000', '00000', '01110', '00001', '01111', '10001', '01111'],
    b: ['10000', '10000', '10110', '11001', '10001', '11001', '10110'],
    c: ['00000', '00000', '01110', '10001', '10000', '10001', '01110'],
    d: ['00001', '00001', '01101', '10011', '10001', '10011', '01101'],
    e: ['00000', '00000', '01110', '10001', '11111', '10000', '01110'],
    f: ['00110', '01001', '11110', '01000', '01000', '01000', '01000'],
    g: ['00000', '00000', '01110', '10001', '10001', '01111', '00001', '01110'],
    h: ['10000', '10000', '10110', '11001', '10001', '10001', '10001'],
    i: ['010', '000', '110', '010', '010', '010', '111'],
    j: ['0001', '0000', '0001', '0001', '0001', '0001', '1001', '0110'],
    k: ['1000', '1000', '1001', '1010', '1100', '1010', '1001'],
    l: ['110', '010', '010', '010', '010', '010', '111'],
    m: ['00000', '00000', '11010', '10101', '10101', '10101', '10101'],
    n: ['00000', '00000', '10110', '11001', '10001', '10001', '10001'],
    o: ['00000', '00000', '01110', '10001', '10001', '10001', '01110'],
    p: ['00000', '00000', '11110', '10001', '10001', '11110', '10000', '10000'],
    q: ['00000', '00000', '01111', '10001', '10001', '01111', '00001', '00001'],
    r: ['00000', '00000', '10110', '11000', '10000', '10000', '10000'],
    s: ['00000', '00000', '01111', '10000', '01110', '00001', '11110'],
    t: ['01000', '01000', '11110', '01000', '01000', '01001', '00110'],
    u: ['00000', '00000', '10001', '10001', '10001', '10011', '01101'],
    'à': ['01100', '00000', '01110', '00001', '01111', '10001', '01111'],
    'è': ['01100', '00000', '01110', '10001', '11111', '10000', '01110'],
    'é': ['00110', '00000', '01110', '10001', '11111', '10000', '01110'],
    'ì': ['110', '000', '110', '010', '010', '010', '111'],
    'ò': ['01100', '00000', '01110', '10001', '10001', '10001', '01110'],
    'ù': ['01100', '00000', '10001', '10001', '10001', '10011', '01101'],
    v: ['00000', '00000', '10001', '10001', '10001', '01010', '00100'],
    w: ['00000', '00000', '10001', '10001', '10101', '10101', '01010'],
    x: ['00000', '00000', '10001', '01010', '00100', '01010', '10001'],
    y: ['00000', '00000', '10001', '10001', '10001', '01111', '00001', '01110'],
    z: ['00000', '00000', '11111', '00010', '00100', '01000', '11111'],
    '·': ['000', '000', '000', '010', '000', '000', '000'],
  };

  function textWidth(str, scale) {
    return uiTextWidth(String(str).toUpperCase(), scale || 1, false);
  }

  function glyphPass(g, str, ox, oy, s, col) {
    uiGlyphPass(g, str, ox, oy, facePx(s), col, false);
  }

  const DIR4 = [[-1, 0], [1, 0], [0, -1], [0, 1]];
  const DIR8 = [[-1, 0], [1, 0], [0, -1], [0, 1], [-1, -1], [1, -1], [-1, 1], [1, 1]];
  function text(g, str, x, y, col, opt) {
    opt = opt || {};
    const s = opt.scale || 1;
    str = String(str).toUpperCase();
    const tw = textWidth(str, s);
    let ox = Math.round(x);
    if (opt.align === 'center') ox = Math.round(x - tw / 2);
    else if (opt.align === 'right') ox = Math.round(x - tw);
    const oy = Math.round(y);
    if (opt.outline) {
      for (let i = 0; i < DIR8.length; i++) {
        const d = DIR8[i];
        glyphPass(g, str, ox + d[0], oy + d[1], s, opt.outline);
      }
    } else if (opt.shadow) {
      glyphPass(g, str, ox + s, oy + s, s, opt.shadow);
    }
    glyphPass(g, str, ox, oy, s, col);
    return tw;
  }

  // corpo del font per ogni "scala" usata dall'interfaccia
  const FACE = (px) => px + 'px "Jersey 15", "Courier New", monospace';
  const facePx = (scale) => (scale <= 1 ? 12 : scale * 9.5);
  const ruler = typeof document !== 'undefined' && document.createElement ? document.createElement('canvas').getContext('2d') : null;
  function uiTextWidth(str, scale, bold) {
    if (!ruler || !ruler.measureText) return String(str).length * 6 * scale;
    ruler.font = FACE(facePx(scale));
    return Math.ceil(ruler.measureText(str).width) + (bold ? 1 : 0);
  }

  function uiGlyphPass(g, str, ox, oy, px, col, bold) {
    g.font = FACE(px);
    g.textAlign = 'left';
    g.textBaseline = 'alphabetic';
    g.fillStyle = col;
    const by = oy + Math.round(px * 0.66);
    g.fillText(str, ox, by);
    if (bold) g.fillText(str, ox + 1, by);
  }

  // Interface lettering uses the same crisp pixel grid as the game art, with lowercase glyphs.
  function uiText(g, str, x, y, col, opt) {
    opt = opt || {};
    str = String(str);
    const scale = opt.scale || ((opt.size || 12) >= 12 ? 2 : 1);
    const bold = (opt.weight || 0) >= 650 && scale >= 2;
    // opt.px: corpo esplicito (15 = testo dei pannelli), sulla griglia del font
    const px = opt.px || facePx(scale);
    let width = uiTextWidth(str, scale, bold);
    if (opt.px && ruler && ruler.measureText) { ruler.font = FACE(px); width = Math.ceil(ruler.measureText(str).width); }
    let ox = Math.round(x);
    if (opt.align === 'center') ox = Math.round(x - width / 2);
    else if (opt.align === 'right') ox = Math.round(x - width);
    const oy = Math.round(y);
    g.save();
    if (opt.outline) {
      for (let i = 0; i < DIR4.length; i++) {
        const d = DIR4[i];
        uiGlyphPass(g, str, ox + d[0], oy + d[1], px, opt.outline, false);
      }
    }
    if (opt.shadow) uiGlyphPass(g, str, ox + scale, oy + scale, px, opt.shadow, false);
    // A 1x bold pass would close the gap between letters, so keep 1x text clean.
    uiGlyphPass(g, str, ox, oy, px, col, bold);
    g.restore();
    return width;
  }

  // ---------------- titoli pixel: ombra e bordo netti, senza effetto cromato ----------------
  function title(g, str, x, y, scale, opt) {
    opt = opt || {};
    const s = scale || 2;
    str = String(str).toUpperCase();
    const tw = textWidth(str, s);
    let ox = Math.round(x);
    if (opt.align === 'center') ox = Math.round(x - tw / 2);
    else if (opt.align === 'right') ox = Math.round(x - tw);
    const oy = Math.round(y);
    const out = opt.outline || '#170c09';
    if (opt.shadow !== false) {
      const depth = opt.depth === undefined ? 1 : Math.max(0, Math.round(opt.depth));
      if (depth > 0) glyphPass(g, str, ox + depth, oy + depth, s, opt.shadowCol || '#3a130e');
    }
    for (let i = 0; i < DIR8.length; i++) glyphPass(g, str, ox + DIR8[i][0], oy + DIR8[i][1], s, out);
    glyphPass(g, str, ox, oy, s, opt.col || '#ffd76a');
    if (opt.grad) {
      const hi = opt.hi || '#fff3c4', lo = opt.lo || '#e08a2a';
      g.save();
      g.beginPath(); g.rect(ox - 3, oy - 1, tw + 6, Math.max(2, Math.ceil(s * 2.2))); g.clip();
      glyphPass(g, str, ox, oy, s, hi);
      g.restore();
      g.save();
      g.beginPath(); g.rect(ox - 3, oy + s * 5, tw + 6, s * 3 + 2); g.clip();
      glyphPass(g, str, ox, oy, s, lo);
      g.restore();
    }
    return tw;
  }

  // Display lettering for interface headings. The logo and panel titles use a
  // slab-serif face; the small bitmap font remains reserved for in-world HUD text.
  function displayText(g, str, x, y, opt) {
    opt = opt || {};
    str = String(str == null ? '' : str);
    const size = opt.size || 18;
    const weight = opt.weight || 700;
    const family = opt.family || '"Rockwell", "Georgia", "Times New Roman", serif';
    const italic = opt.italic ? 'italic ' : '';
    const align = opt.align || 'left';
    g.save();
    g.font = italic + weight + ' ' + size + 'px ' + family;
    g.textAlign = align;
    g.textBaseline = 'top';
    g.lineJoin = 'miter';
    g.miterLimit = 2;
    if (opt.shadow) {
      g.shadowColor = opt.shadow;
      g.shadowBlur = 0;
      g.shadowOffsetX = opt.shadowX === undefined ? 1 : opt.shadowX;
      g.shadowOffsetY = opt.shadowY === undefined ? 2 : opt.shadowY;
    }
    if (opt.outline) {
      g.strokeStyle = opt.outline;
      g.lineWidth = opt.outlineWidth || Math.max(1, Math.round(size / 15));
      g.strokeText(str, x, y);
    }
    if (opt.gradient) {
      const gradient = g.createLinearGradient(0, y, 0, y + size * 1.15);
      gradient.addColorStop(0, opt.hi || '#fff1c8');
      gradient.addColorStop(0.52, opt.col || '#e7bf72');
      gradient.addColorStop(1, opt.lo || '#ad622f');
      g.fillStyle = gradient;
    } else g.fillStyle = opt.col || '#f0dfbd';
    g.fillText(str, x, y);
    const width = g.measureText(str).width;
    g.restore();
    return width;
  }

  function star(g, cx, cy, r, col) {
    const u = snapUnits;
    const icx = Math.round(cx * u), icy = Math.round(cy * u);
    const R = Math.max(1, r) + 0.4;
    const ur = Math.ceil(R * u);
    g.fillStyle = col;
    for (let dy = -ur; dy <= ur; dy++) {
      for (let dx = -ur; dx <= ur; dx++) {
        const lx = dx / u, ly = dy / u;
        const d = Math.hypot(lx, ly);
        if (d > R) continue;
        const a = Math.atan2(ly, lx) - Math.PI / 2;
        const rr2 = R * (0.42 + 0.58 * Math.abs(Math.cos(a * 2.5)));
        if (d <= rr2) g.fillRect((icx + dx) / u, (icy + dy) / u, 1 / u, 1 / u);
      }
    }
  }

  function ribbon(g, cx, y, w, h, pal) {
    pal = pal || {};
    const col = pal.col || '#8e1f22', hi = pal.hi || '#d0402e', dk = pal.dk || '#5a1218', edge = pal.edge || '#f2b134';
    const x = Math.round(cx - w / 2), yy = Math.round(y);
    const tail = Math.max(5, Math.round(h * 0.62));
    // code piegate
    rect(g, x - tail, yy + 3, tail, h - 3, dk);
    rect(g, x + w, yy + 3, tail, h - 3, dk);
    rect(g, x - tail, yy + 3, tail, 2, col);
    rect(g, x + w, yy + 3, tail, 2, col);
    // tacca a V
    const notch = Math.max(3, Math.round(tail * 0.55));
    for (let k = 0; k < notch; k++) {
      const ww = Math.max(1, Math.round((notch - k) * 0.5));
      rect(g, x - tail, yy + 3 + Math.round(h * 0.32) + k, ww, 1, pal.cut || '#140b09');
      rect(g, x + w + tail - ww, yy + 3 + Math.round(h * 0.32) + k, ww, 1, pal.cut || '#140b09');
    }
    // nastro
    rect(g, x - 2, yy + 1, w + 4, h + 1, '#120a08');
    rect(g, x, yy, w, h, col);
    rect(g, x, yy, w, 2, hi);
    rect(g, x, yy + h - 3, w, 3, dk);
    rect(g, x, yy, 1, h, edge);
    rect(g, x + w - 1, yy, 1, h, edge);
  }

  function frame(g, x, y, w, h, opt) {
    opt = opt || {};
    const alpha = opt.alpha === undefined ? 0.92 : opt.alpha;
    const edge = opt.edge || '#8a5e2e';
    const edgeHi = opt.edgeHi || '#c9913c';
    x = Math.round(x); y = Math.round(y); w = Math.round(w); h = Math.round(h);
    rect(g, x + 2, y + 3, w, h, 'rgba(0,0,0,0.45)');
    rect(g, x - 1, y - 1, w + 2, h + 2, '#0b0706');
    g.save(); g.globalAlpha = alpha;
    rect(g, x, y, w, h, opt.fill || '#17100d');
    g.restore();
    // trama appena percettibile
    g.save(); g.globalAlpha = 0.06;
    for (let yy = y + 4; yy < y + h - 3; yy += 8) rect(g, x + 2, yy, w - 4, 1, '#000000');
    g.restore();
    // bordo sottile ambra, luce in alto, ombra in basso
    g.save(); g.globalAlpha = 0.85;
    rect(g, x + 2, y + 2, w - 4, 1, edge);
    rect(g, x + 2, y + 2, 1, h - 4, edge);
    rect(g, x + w - 3, y + 2, 1, h - 4, edge);
    g.restore();
    g.save(); g.globalAlpha = 0.5;
    rect(g, x + 3, y + 3, w - 6, 1, edgeHi);
    rect(g, x + 2, y + h - 3, w - 4, 1, '#3a281c');
    g.restore();
    if (opt.rivets) {
      const pts = [[x + 6, y + 6], [x + w - 7, y + 6], [x + 6, y + h - 7], [x + w - 7, y + h - 7]];
      for (const c of pts) {
        rect(g, c[0] - 1, c[1] - 1, 3, 3, '#0b0706');
        rect(g, c[0], c[1], 1, 1, edgeHi);
      }
    }
  }

  function vignette(g, col, strength) {
    const k = strength === undefined ? 1 : strength;
    g.save();
    for (let i = 0; i < 12; i++) {
      g.globalAlpha = 0.06 * k;
      const m = i * 8, v = i * 5;
      rect(g, m, v, W - m * 2, 6, col);
      rect(g, m, H - v - 6, W - m * 2, 6, col);
      rect(g, m, v, 8, H - v * 2, col);
      rect(g, W - m - 8, v, 8, H - v * 2, col);
    }
    g.restore();
  }

  function drawMap(g, map, x, y, legend, scale) {
    scale = scale || 1;
    for (let r = 0; r < map.length; r++) {
      const row = map[r];
      for (let c = 0; c < row.length; c++) {
        const ch = row[c];
        if (ch === '.' || ch === ' ') continue;
        const col = legend[ch];
        if (!col) continue;
        g.fillStyle = col;
        g.fillRect(Math.round(x) + c * scale, Math.round(y) + r * scale, scale, scale);
      }
    }
  }
  // ---------------- icone HUD ----------------
  const HEART_MAP = ['.oo...oo.', 'oXXo.oXXo', 'oXggXoXXo', 'oXgXXXXXo', '.oXXXXXo.', '..oXddo..', '...odo...', '....o....'];
  const CH_FULL = ['.TT..', '.TTT.', 'CCCCC', 'CHHCC', 'CCCCC', 'CCCCC', 'CCCCC'];
  const CH_EMPTY = ['.DDD.', 'D...D', 'D...D', 'D...D', 'D...D', 'D...D', '.DDD.'];
  const RESERVE_MAP = ['.TT.', '.TT.', 'CCCC', 'CHCC', 'CCCC', 'CCCC'];
  const BANDIT_ICON = ['...ooo...', '..ooooo..', '.ooooooo.', 'ooooooooo', '..rrrrr..', '..ooooo..'];
  const INF_MAP = ['.XX...XX.', 'X..X.X..X', 'X...X...X', 'X..X.X..X', '.XX...XX.'];
  const WICONS = {
    revolver: ['...oooo......', '..ohhhhoo....', '.owwssssooooo', '.owwssoosssoo', '..oo..oo.....'],
    doppietta: ['.............', '.owwoooooooo.', 'owwssssssssso', '.owwoosssssso', '..oo.........'],
    carabina: ['..ooo........', '.owwwoooooooo', 'owwssssssssso', '.owwoooooo...', '..oo.........'],
    longcolt: ['...oooo......', '..ohhhhoo....', '.owwssssooooo', '.owwssoossso.', '..oo..oo.....'],
  };

  const icons = {
    heart(g, x, y, full) {
      drawMap(g, HEART_MAP, x, y, full ? { o: '#1a0c0a', X: '#e23a30', g: '#ff9a78', d: '#a8201f' } : { o: '#140b09', X: '#432a20', g: '#543528', d: '#33201a' });
    },
    chamber(g, x, y, full) {
      if (full) drawMap(g, CH_FULL, x, y, { T: '#fff0c8', C: '#e0a130', H: '#fff0a0' });
      else drawMap(g, CH_EMPTY, x, y, { D: '#4a3020' });
    },
    reserve(g, x, y) {
      drawMap(g, RESERVE_MAP, x, y, { T: '#fff0c8', C: '#e0a130', H: '#fff0a0' });
    },
    bandit(g, x, y) {
      drawMap(g, BANDIT_ICON, x, y, { o: '#d8b888', r: '#e0433f' });
    },
    infinity(g, x, y, col) {
      drawMap(g, INF_MAP, x, y, { X: col || '#f0dcb4' });
    },
    weapon(g, kind, x, y, active) {
      const leg = active
        ? { o: '#170c09', h: '#fff3c4', s: '#ffc24a', w: '#b06a34' }
        : { o: '#150c09', h: '#94836a', s: '#75654f', w: '#5a4030' };
      drawMap(g, WICONS[kind] || WICONS.revolver, x, y, leg);
    },
  };

  return {
    W,
    H,
    A,
    TAU,
    RS,
    setSnap,
    rng,
    rect,
    ell,
    SHADOW, shadow, shadowBox,
    diamond,
    line,
    text,
    uiText,
    textWidth,
    uiTextWidth,
    drawMap,
    title,
    displayText,
    star,
    ribbon,
    frame,
    vignette,
    icons,
    ARM_SIZE,
    ARM_PIV,
    ARM_PX,
  };
})();
