'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - art.js
   Pixel art originale: forme pixellose (scanline intere), mappe
   di pixel, armi pre-ruotate e stanze dipinte su canvas offscreen.
   Unita logiche: 640x360. Canvas: 1920x1080 (RS = 3 pixel per unita).
   ============================================================ */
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

  function charAdv(ch) {
    if (ch === ' ') return 4;
    const gl = FONT[ch];
    return gl ? gl[0].length + 1 : 6;
  }

  function textWidth(str, scale) {
    return uiTextWidth(String(str).toUpperCase(), scale || 1, false);
  }

  function glyphPass(g, str, ox, oy, s, col) {
    uiGlyphPass(g, str, ox, oy, s, col, false);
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

  function uiGlyph(ch) {
    if (LOWER_FONT[ch]) return LOWER_FONT[ch];
    if (ch === '−') return FONT['-'];
    if (ch === '›') return FONT['>'];
    return FONT[ch] || FONT[ch.toUpperCase()] || null;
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

  function uiGlyphPass(g, str, ox, oy, scale, col, bold) {
    const px = facePx(scale);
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
    const width = uiTextWidth(str, scale, bold);
    let ox = Math.round(x);
    if (opt.align === 'center') ox = Math.round(x - width / 2);
    else if (opt.align === 'right') ox = Math.round(x - width);
    const oy = Math.round(y);
    g.save();
    if (opt.outline) {
      for (let i = 0; i < DIR4.length; i++) {
        const d = DIR4[i];
        uiGlyphPass(g, str, ox + d[0], oy + d[1], scale, opt.outline, false);
      }
    }
    if (opt.shadow) uiGlyphPass(g, str, ox + scale, oy + scale, scale, opt.shadow, false);
    // A 1x bold pass would close the gap between letters, so keep 1x text clean.
    uiGlyphPass(g, str, ox, oy, scale, col, bold);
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

  // ---------------- palette personaggi ----------------
  // Il Forestiero: poncho blu notte, sciarpa cremisi, cappello scuro a tesa larga
  // con fascia d'oro, piuma rossa e stella d'argento. Palette lontana dai banditi.
  const HERO_PAL = {
    out: '#130c10', boot: '#33221a', bootHi: '#6a4528',
    cloth: '#b6262c', clothHi: '#e84c3e', clothDk: '#70151c',
    base: '#225a7a', baseHi: '#4690b6', baseDk: '#123448',
    gold: '#ffd05a', skin: '#eab38a', skinDk: '#b57a58',
    hatOut: '#130c10', hat: '#2e3d50', hatHi: '#58708e', hatDk: '#18222f',
    band: '#d9a02e', bandHi: '#ffe08a', hatGold: '#ffd76a',
  };

  const PISTOLERO_BASE = {
    out: '#0f0b10', boot: '#1c1826', bootHi: '#3a3450',
    cloth: '#cc2a2e', clothHi: '#f04e3c', clothDk: '#7c1a20',
    base: '#2e2c4a', baseHi: '#4c4a72', baseDk: '#1a1830',
    gold: '#ffd05a', skin: '#d09a70', skinDk: '#9a6a48',
    hatOut: '#0f0b10', hat: '#4a3e66', hatHi: '#7a6c9e', hatDk: '#2a2238',
    band: '#e0a030', bandHi: '#ffd05a', hatGold: '#ffd76a',
  };

  const MELEE_BASE = {
    out: '#100c0a', boot: '#261a12', bootHi: '#4a3420',
    cloth: '#2b7aa8', clothHi: '#4aa6d0', clothDk: '#184e6e',
    base: '#b8863a', baseHi: '#e0b060', baseDk: '#6e4a1e',
    gold: '#ffd05a', skin: '#d6a074', skinDk: '#a87550',
    hatOut: '#100c0a', hat: '#8a5a30', hatHi: '#b8844e', hatDk: '#4e3018',
    band: '#e0a030', bandHi: '#ffd05a', hatGold: '#ffd76a',
  };

  function variantPal(base, over) {
    const p = {};
    for (const k in base) p[k] = base[k];
    for (const k in over) p[k] = over[k];
    return p;
  }

  function monoPal(col) {
    const p = {};
    for (const k in HERO_PAL) p[k] = col;
    return p;
  }

  const WHITE_PAL = monoPal('#ffffff');
  const GHOST_PAL = monoPal('#ffe4a8');

  const BANDIT_DEFS = {
    pistolero: {
      name: 'Pistolero', hp: 3, r: 8, armKind: 'revolver',
      style: { flaps: true, bowler: false },
      variants: [
        { cloth: '#b3272c', clothHi: '#dd4d3e', clothDk: '#7a1a20' },
        { cloth: '#b3521f', clothHi: '#dd7c3e', clothDk: '#7a3412' },
        { cloth: '#7a3a8c', clothHi: '#a55eb8', clothDk: '#4e2260' },
      ],
    },
    melee: {
      name: 'Tagliagole', hp: 3, r: 8, armKind: 'machete',
      style: { flaps: true, bowler: true },
      variants: [
        { cloth: '#2f6a8c', clothHi: '#4a97b8', clothDk: '#1e4863' },
        { cloth: '#3f7a3a', clothHi: '#63a85a', clothDk: '#28522a' },
        { cloth: '#8a3a55', clothHi: '#b85a78', clothDk: '#5c2238' },
      ],
    },
    cecchino: {
      name: 'Cecchino', hp: 3, r: 8, armKind: 'rifle',
      style: { flaps: false, bowler: false },
      variants: [
        { cloth: '#6b6a3a', clothHi: '#8f8e50', clothDk: '#494826' },
        { cloth: '#8a6a3a', clothHi: '#b39055', clothDk: '#5e4524' },
        { cloth: '#4f6a5a', clothHi: '#729180', clothDk: '#33463c' },
      ],
    },
    scudiero: {
      name: 'Scudiero', hp: 6, r: 9.5, armKind: 'shield',
      style: { flaps: false, bowler: true },
      variants: [
        { cloth: '#3a4a5e', clothHi: '#5c7288', clothDk: '#222e3c' },
        { cloth: '#5a4a32', clothHi: '#84704e', clothDk: '#3a2e1e' },
        { cloth: '#4a3a5e', clothHi: '#6e5888', clothDk: '#2c2238' },
      ],
    },
    piromane: {
      name: 'Piromane', hp: 4, r: 8.5, armKind: 'molotov',
      style: { flaps: true, bowler: false },
      variants: [
        { cloth: '#a0401e', clothHi: '#d06a34', clothDk: '#6a2810' },
        { cloth: '#8a5a1e', clothHi: '#b88434', clothDk: '#5a3810' },
        { cloth: '#8a2a3a', clothHi: '#b8505e', clothDk: '#5a1824' },
      ],
    },
    cavaliere: {
      name: 'Cavaliere', hp: 6, r: 11.5, armKind: 'revolver',
      style: { flaps: true, bowler: false },
      variants: [
        { cloth: '#5e3a22', clothHi: '#8a5a36', clothDk: '#3a2212' },
        { cloth: '#3a4a2e', clothHi: '#5e7448', clothDk: '#222e1a' },
        { cloth: '#4a2e4a', clothHi: '#704a70', clothDk: '#2c1a2c' },
      ],
    },
    dinamitardo: {
      name: 'Dinamitardo', hp: 4, r: 8.5, armKind: 'bomb',
      style: { flaps: true, bowler: true },
      variants: [
        { cloth: '#5c3a80', clothHi: '#8055aa', clothDk: '#3c2456' },
        { cloth: '#4a4a5e', clothHi: '#6e6e88', clothDk: '#303040' },
        { cloth: '#7a3a2c', clothHi: '#a05a42', clothDk: '#52241a' },
      ],
    },
    bandolero: {
      name: 'Bandolero', hp: 4, r: 8.5, armKind: 'revolver',
      style: { flaps: true, bowler: false },
      variants: [
        { cloth: '#1f6a6a', clothHi: '#3a9a92', clothDk: '#124242' },
        { cloth: '#5a3a72', clothHi: '#8256a0', clothDk: '#38224a' },
        { cloth: '#7a4a1e', clothHi: '#a87038', clothDk: '#4e2c10' },
      ],
    },
    tiratore: {
      name: 'Tiratore', hp: 4, r: 8.5, armKind: 'rifle',
      style: { flaps: false, bowler: true },
      variants: [
        { cloth: '#2e3a5e', clothHi: '#4c5e8c', clothDk: '#1c2440' },
        { cloth: '#3a5a4e', clothHi: '#588a76', clothDk: '#22382f' },
        { cloth: '#6a2a3e', clothHi: '#964058', clothDk: '#421826' },
      ],
    },
  };

  // ---------------- armi pre-ruotate ----------------
  function buildArmSet(kind, pal) {
    // un solo canvas ad alta risoluzione: la rotazione avviene quando si disegna
    const base = document.createElement('canvas');
    base.width = ARM_SIZE * ARM_PX; base.height = ARM_SIZE * ARM_PX;
    const b = base.getContext('2d');
    b.imageSmoothingEnabled = false;
    b.setTransform(ARM_PX, 0, 0, ARM_PX, ARM_PIV * ARM_PX, ARM_PIV * ARM_PX);
    const prevSnap = setSnap(ARM_PX);
    const o = pal.out;
    // manica
    rect(b, 0, -4, 9, 9, o);
    rect(b, 1, -3, 7, 7, pal.sleeve);
    rect(b, 1, -3, 7, 2, pal.sleeveHi);
    rect(b, 1, 2, 7, 2, pal.sleeveDk);
    if (kind === 'revolver') {
      // impugnatura in legno
      rect(b, 6, 1, 5, 4, o);
      rect(b, 7, 2, 3, 2, pal.wood);
      // tamburo
      ell(b, 12, -1, 3.6, 3.3, o);
      ell(b, 12, -1, 2.6, 2.3, pal.steel);
      ell(b, 11.2, -1.8, 1.3, 0.9, pal.steelHi);
      // canna
      rect(b, 14, -3, 8, 5, o);
      rect(b, 14, -2, 7, 3, pal.steel);
      rect(b, 14, -2, 7, 1, pal.steelHi);
      // volata
      rect(b, 20, -2, 2, 3, o);
      rect(b, 20, -2, 1, 3, pal.steelHi);
      // mano
      ell(b, 9, 0, 3.1, 3.0, o);
      ell(b, 9, 0, 2.2, 2.1, pal.skin);
      ell(b, 8.3, 0.7, 1.1, 1.0, pal.skinDk);
    } else if (kind === 'rifle') {
      // fucile a canna lunga: calcio, canna, mirino
      rect(b, 4, -3, 7, 7, o);
      rect(b, 5, -2, 5, 5, pal.wood);
      rect(b, 5, -2, 5, 1, '#8a5a34');
      rect(b, 10, -3, 20, 6, o);
      rect(b, 10, -2, 19, 3, pal.steel);
      rect(b, 10, -2, 19, 1, pal.steelHi);
      rect(b, 12, -5, 2, 2, o); rect(b, 12, -5, 2, 1, pal.steelHi);
      rect(b, 24, -4, 3, 2, o); rect(b, 24, -4, 3, 1, pal.steel);
      rect(b, 29, -2, 2, 3, o); rect(b, 29, -2, 1, 3, pal.steelHi);
      ell(b, 10, 3, 3.0, 2.8, o);
      ell(b, 10, 3, 2.1, 1.9, pal.skin);
      ell(b, 9.3, 3.7, 1.0, 0.9, pal.skinDk);
    } else if (kind === 'bomb') {
      // braccio con bomba tonda e miccia accesa
      ell(b, 15, 0, 5.6, 5.6, o);
      ell(b, 15, 0, 4.6, 4.6, '#2c2a30');
      ell(b, 15, 0, 3.4, 3.4, '#3f3d46');
      ell(b, 13.8, -1.2, 1.6, 1.4, '#7a7884');
      rect(b, 14, -9, 2, 4, '#6b4a2a');
      rect(b, 15, -12, 2, 2, '#ffd24a');
      rect(b, 17, -13, 1, 1, '#fff6d0');
      ell(b, 7, 0, 3.1, 3.0, o);
      ell(b, 7, 0, 2.2, 2.1, pal.skin);
      ell(b, 6.3, 0.7, 1.1, 1.0, pal.skinDk);
    } else if (kind === 'molotov') {
      // braccio con bottiglia e straccio infuocato
      rect(b, 9, -3, 9, 6, o);
      rect(b, 10, -2, 7, 4, '#5a7a3a');
      rect(b, 10, -2, 7, 1, '#8fb06a');
      rect(b, 17, -2, 4, 3, o);
      rect(b, 18, -1, 2, 1, '#c9d8a8');
      rect(b, 20, -5, 2, 4, '#6b4a2a');
      rect(b, 21, -8, 2, 3, '#ff8a2a');
      rect(b, 21, -9, 2, 1, '#ffe36a');
      ell(b, 8, 0, 3.1, 3.0, o);
      ell(b, 8, 0, 2.2, 2.1, pal.skin);
      ell(b, 7.3, 0.7, 1.1, 1.0, pal.skinDk);
    } else if (kind === 'shield') {
      // scudo a kite di legno con rinforzi di ferro, puntato in avanti
      rect(b, 8, -5.6, 12.5, 11.2, o);
      rect(b, 10, -6.6, 9, 13.2, o);
      rect(b, 19, -4.4, 2.8, 8.8, o);
      rect(b, 21, -2.2, 2.2, 4.4, o);
      // faccia di legno
      rect(b, 9.2, -4.8, 11, 9.6, '#6e4c2a');
      rect(b, 11, -5.8, 8, 11.6, '#6e4c2a');
      rect(b, 10.2, -4.0, 9.4, 8.0, '#a07442');
      rect(b, 12, -5.0, 6.4, 10.0, '#a07442');
      rect(b, 13.6, -4.8, 1.2, 9.6, '#6e4c2a');
      rect(b, 16.8, -4.2, 1.2, 8.4, '#6e4c2a');
      // bordo di ferro
      rect(b, 8.8, -5.4, 12, 1.4, '#3a3e4a');
      rect(b, 8.8, 4.0, 12, 1.4, '#3a3e4a');
      rect(b, 9.4, -5.0, 11, 0.9, '#c2ccda');
      rect(b, 9.4, 3.7, 11, 0.9, '#7f8898');
      rect(b, 20.2, -3.8, 1.4, 7.6, '#3a3e4a');
      rect(b, 20.6, -3.2, 0.9, 6.4, '#c2ccda');
      // punta frontale
      rect(b, 21.8, -1.8, 2.2, 3.6, '#3a3e4a');
      rect(b, 22.2, -1.0, 1.8, 2.0, '#e6eef8');
      // borchie
      rect(b, 11.6, -4.8, 1.6, 1.6, '#d8e0ec');
      rect(b, 11.6, 3.2, 1.6, 1.6, '#d8e0ec');
      rect(b, 18.4, -3.8, 1.6, 1.6, '#d8e0ec');
      rect(b, 18.4, 2.2, 1.6, 1.6, '#d8e0ec');
      // umbone centrale a losanga
      diamond(b, 15.4, 0, 3.2, o);
      diamond(b, 15.4, 0, 2.1, '#c9a23a');
      diamond(b, 15.4, 0, 1.0, '#fff0b0');
      // mano che impugna
      ell(b, 6, 0, 3.1, 3.0, o);
      ell(b, 6, 0, 2.2, 2.1, pal.skin);
      ell(b, 5.3, 0.7, 1.1, 1.0, pal.skinDk);
    } else {
      // guardia
      rect(b, 8, -5, 2, 10, o);
      rect(b, 8, -4, 1, 8, pal.wood);
      // lama machete
      rect(b, 9, -4, 15, 8, o);
      rect(b, 10, -3, 13, 6, pal.blade);
      rect(b, 10, -3, 13, 2, pal.bladeHi);
      rect(b, 10, 1, 13, 2, pal.bladeDk);
      rect(b, 22, -2, 2, 4, pal.bladeHi);
      // mano
      ell(b, 6, 0, 3.1, 3.0, o);
      ell(b, 6, 0, 2.2, 2.1, pal.skin);
      ell(b, 5.3, 0.7, 1.1, 1.0, pal.skinDk);
    }
    setSnap(prevSnap);
    return base;
  }

  function armPalette(P, sleeveFrom) {
    const isMachete = sleeveFrom === 'melee';
    return {
      out: P.out,
      sleeve: isMachete ? P.base : P.cloth,
      sleeveHi: isMachete ? P.baseHi : P.clothHi,
      sleeveDk: isMachete ? P.baseDk : P.clothDk,
      skin: P.skin, skinDk: P.skinDk,
      wood: '#6b3d20',
      steel: '#39404e', steelHi: '#8a96ac',
      blade: '#c8cfd8', bladeHi: '#f4f7fb', bladeDk: '#8a94a2',
    };
  }

  const CECCHINO_BASE = {
    out: '#100d0a', boot: '#241a12', bootHi: '#3e2f20',
    cloth: '#5c6a3a', clothHi: '#8a9a50', clothDk: '#3e4826',
    base: '#3a4a30', baseHi: '#5c7448', baseDk: '#222e1c',
    gold: '#c9a23a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#13100c', hat: '#8a7040', hatHi: '#b89a5c', hatDk: '#5a4526',
    band: '#8a2a22', bandHi: '#b8403a', hatGold: '#d49a2a',
  };
  const DINAMITARDO_BASE = {
    out: '#100c12', boot: '#221a24', bootHi: '#3a2e3e',
    cloth: '#5c3a80', clothHi: '#8055aa', clothDk: '#3c2456',
    base: '#3a3440', baseHi: '#575062', baseDk: '#241f2a',
    gold: '#e08a2a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#100c12', hat: '#4a3e5e', hatHi: '#6e5e88', hatDk: '#2a2238',
    band: '#c06a1e', bandHi: '#e08a2a', hatGold: '#ffb04a',
  };
  const BANDOLERO_BASE = {
    out: '#0f0d12', boot: '#201a1e', bootHi: '#3a2e32',
    cloth: '#1f6a6a', clothHi: '#3a9a92', clothDk: '#124242',
    base: '#4a3a2c', baseHi: '#6e5842', baseDk: '#2c2218',
    gold: '#e8b03a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#0f0d12', hat: '#3a4a44', hatHi: '#5e7468', hatDk: '#1e2a26',
    band: '#c9862e', bandHi: '#e8b03a', hatGold: '#ffe08a',
  };
  const TIRATORE_BASE = {
    out: '#0d0e14', boot: '#1c1c24', bootHi: '#30303c',
    cloth: '#2e3a5e', clothHi: '#4c5e8c', clothDk: '#1c2440',
    base: '#3a352c', baseHi: '#5a5342', baseDk: '#221e18',
    gold: '#c9a23a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#0d0e14', hat: '#3a4a6e', hatHi: '#5e729c', hatDk: '#222c44',
    band: '#8a2a22', bandHi: '#b8403a', hatGold: '#e6c25a',
  };
  const SCUDIERO_BASE = {
    out: '#0f1116', boot: '#1e2228', bootHi: '#343a44',
    cloth: '#3a4a5e', clothHi: '#5c7288', clothDk: '#222e3c',
    base: '#3a3630', baseHi: '#5c564c', baseDk: '#221f1a',
    gold: '#c9a23a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#0f1116', hat: '#3e4a58', hatHi: '#62748a', hatDk: '#242c36',
    band: '#8a2a22', bandHi: '#b8403a', hatGold: '#d49a2a',
  };
  const PIROMANE_BASE = {
    out: '#140d0c', boot: '#261814', bootHi: '#422a22',
    cloth: '#a0401e', clothHi: '#d06a34', clothDk: '#6a2810',
    base: '#3a2e28', baseHi: '#5a4a40', baseDk: '#241c18',
    gold: '#e08a2a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#140d0c', hat: '#6e3e22', hatHi: '#a05e34', hatDk: '#3e2212',
    band: '#e08a2a', bandHi: '#ffb04a', hatGold: '#ffd24a',
  };
  const CAVALIERE_BASE = {
    out: '#120e0c', boot: '#261c14', bootHi: '#402e20',
    cloth: '#5e3a22', clothHi: '#8a5a36', clothDk: '#3a2212',
    base: '#3e3a4a', baseHi: '#5e5a70', baseDk: '#262232',
    gold: '#d49a2a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#120e0c', hat: '#5a3e24', hatHi: '#8a6238', hatDk: '#32200f',
    band: '#8a2a22', bandHi: '#b8403a', hatGold: '#e0b04a',
  };
  const BOSS_PAL = {
    out: '#120c0e', boot: '#221a1e', bootHi: '#3e3038',
    cloth: '#8a1f24', clothHi: '#c23a34', clothDk: '#5a1218',
    base: '#2c1e22', baseHi: '#4e3a40', baseDk: '#181014',
    gold: '#f2c14e', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#120c0e', hat: '#3e2a30', hatHi: '#6a4e58', hatDk: '#24161a',
    band: '#c99a2a', bandHi: '#f2c14e', hatGold: '#ffe08a',
  };
  const DOG_PAL = {
    out: '#1a120d', fur: '#8a6a4a', furHi: '#b89368', furDk: '#5e4530', belly: '#c9ac84',
    nose: '#1a120d', eye: '#ffd24a', eyeMad: '#ff5a3c',
  };
  const WOLF_PAL = {
    out: '#101116', fur: '#6a6e7c', furHi: '#9aa0b0', furDk: '#414552', belly: '#c2c6d0',
    nose: '#14151a', eye: '#ffd24a', eyeMad: '#ff3c2a',
  };
  const BRUTE_PAL = {
    out: '#150d09', hide: '#6b3a24', hideHi: '#96573a', hideDk: '#452416',
    cloth: '#8a1f24', clothHi: '#c23a34', clothDk: '#5a1218',
    horn: '#e8dcc0', hornDk: '#b8a888', eye: '#ff5a3c', hoof: '#2a1a10',
  };
  // palette dei boss speciali
  const TORO_PAL = {
    out: '#100c0e', hide: '#2c262c', hideHi: '#4c424c', hideDk: '#181418',
    cloth: '#b3272c', clothHi: '#e04a3c', clothDk: '#7a1a20',
    horn: '#f2e6c8', hornDk: '#c0b090', eye: '#ffd24a', hoof: '#1a1418',
  };
  const REVERENDO_PAL = {
    out: '#0e0b14', boot: '#1c1626', bootHi: '#322a40',
    cloth: '#2a1a3a', clothHi: '#46305e', clothDk: '#180e24',
    base: '#1e1a24', baseHi: '#38323e', baseDk: '#100d14',
    gold: '#d9a52a', skin: '#c9b8a0', skinDk: '#9a8a76',
    hatOut: '#0e0b14', hat: '#1c1426', hatHi: '#3a2c4c', hatDk: '#0f0a16',
    band: '#d9a52a', bandHi: '#ffe08a', hatGold: '#ffe08a',
  };
  const CUERVO_PAL = {
    out: '#0a1014', boot: '#141e24', bootHi: '#263640',
    cloth: '#1c2a32', clothHi: '#34505c', clothDk: '#101a20',
    base: '#2a2622', baseHi: '#48423c', baseDk: '#181512',
    gold: '#9fd0e0', skin: '#9ab0b0', skinDk: '#6e8484',
    hatOut: '#0a1014', hat: '#22303a', hatHi: '#3e5664', hatDk: '#141e24',
    band: '#7a8a92', bandHi: '#b0c4cc', hatGold: '#c8e4ec',
  };
  const VERDUGO_PAL = {
    out: '#0f0b0b', boot: '#1e1515', bootHi: '#362626',
    cloth: '#4a3a2a', clothHi: '#6e5840', clothDk: '#2a2018',
    base: '#26201c', baseHi: '#443a32', baseDk: '#14100e',
    gold: '#c9c0a8', skin: '#b89a78', skinDk: '#8a7056',
    hatOut: '#0f0b0b', hat: '#1a1412', hatHi: '#342a26', hatDk: '#0c0808',
    band: '#8a2a24', bandHi: '#c8403a', hatGold: '#e8d8b0',
  };
  // set completi: eroe + varianti banditi
  const HERO_SET = { pal: HERO_PAL, arm: buildArmSet('revolver', armPalette(HERO_PAL, 'hero')) };
  const BANDIT_BASES = {
    pistolero: PISTOLERO_BASE, melee: MELEE_BASE, cecchino: CECCHINO_BASE, dinamitardo: DINAMITARDO_BASE,
    bandolero: BANDOLERO_BASE, tiratore: TIRATORE_BASE,
    scudiero: SCUDIERO_BASE, piromane: PIROMANE_BASE, cavaliere: CAVALIERE_BASE,
  };
  const BANDIT_SETS = {};
  for (const type of Object.keys(BANDIT_DEFS)) {
    BANDIT_SETS[type] = [];
    const def = BANDIT_DEFS[type];
    for (const v of def.variants) {
      const P = variantPal(BANDIT_BASES[type], v);
      BANDIT_SETS[type].push({ pal: P, arm: buildArmSet(def.armKind, armPalette(P, type === 'melee' ? 'melee' : 'hero')) });
    }
  }
  const BOSS_SET = { pal: BOSS_PAL, arm: buildArmSet('revolver', armPalette(BOSS_PAL, 'hero')) };
  const BOSS_SETS = {
    jefe: BOSS_SET,
    reverendo: { pal: REVERENDO_PAL, arm: buildArmSet('revolver', armPalette(REVERENDO_PAL, 'hero')) },
    verdugo: { pal: VERDUGO_PAL, arm: buildArmSet('revolver', armPalette(VERDUGO_PAL, 'hero')) },
    cuervo: { pal: CUERVO_PAL, arm: buildArmSet('revolver', armPalette(CUERVO_PAL, 'hero')) },
  };

  // ---------------- disegno personaggi (vista dall'alto) ----------------
  function drawBoot(g, P, x, y) {
    ell(g, x, y, 2.7, 2.1, P.out);
    ell(g, x, y, 1.8, 1.3, P.boot);
    ell(g, x - 0.4, y - 0.4, 0.9, 0.7, P.bootHi);
  }

  function drawHat(g, P, hx, hy, bowler) {
    if (!bowler) {
      ell(g, hx, hy, 9.0, 8.1, P.hatOut);
      ell(g, hx, hy, 8.2, 7.3, P.hat);
      ell(g, hx + 1.0, hy + 0.9, 7.1, 6.2, P.hatDk);
      ell(g, hx - 0.5, hy - 0.6, 7.1, 6.2, P.hat);
      ell(g, hx - 2.4, hy - 2.2, 4.1, 3.0, P.hatHi);
      // nastro
      ell(g, hx, hy, 5.6, 5.0, P.hatOut);
      ell(g, hx, hy, 4.8, 4.2, P.band);
      ell(g, hx - 0.8, hy - 0.8, 3.8, 3.2, P.bandHi);
      // cupola
      ell(g, hx, hy, 4.2, 3.7, P.hatOut);
      ell(g, hx, hy, 3.5, 3.0, P.hat);
      ell(g, hx - 1.0, hy - 1.0, 2.3, 1.7, P.hatHi);
      ell(g, hx + 0.3, hy + 0.3, 1.3, 0.9, P.hatDk);
      rect(g, hx - 4.2, hy - 3.8, 2, 1, P.hatGold);
    } else {
      // bombetta
      ell(g, hx, hy, 8.4, 7.6, P.hatOut);
      ell(g, hx, hy, 7.6, 6.8, P.hat);
      ell(g, hx + 1.0, hy + 0.9, 6.6, 5.8, P.hatDk);
      ell(g, hx - 0.5, hy - 0.6, 6.6, 5.8, P.hat);
      ell(g, hx - 2.2, hy - 2.0, 3.9, 2.9, P.hatHi);
      ell(g, hx, hy, 6.3, 5.8, P.hatOut);
      ell(g, hx, hy, 5.5, 5.0, P.band);
      ell(g, hx - 0.6, hy - 0.6, 4.3, 3.9, P.bandHi);
      ell(g, hx, hy, 5.3, 4.9, P.hatOut);
      ell(g, hx, hy, 4.6, 4.2, P.hat);
      ell(g, hx - 1.1, hy - 1.1, 2.8, 2.3, P.hatHi);
      ell(g, hx + 0.2, hy + 0.2, 1.5, 1.1, P.hatDk);
    }
  }

  /* s: { aim, moving, moveAng, walk, recoil, arm, bowler, flaps, hero, tuck, t } */
  function drawGunslinger(g, s, P) {
    const aim = s.aim, ax = Math.cos(aim), ay = Math.sin(aim);
    const moving = !!s.moving;
    const mx = moving ? Math.cos(s.moveAng) : 0, my = moving ? Math.sin(s.moveAng) : 0;
    const pxx = -my, pyy = mx;
    const stride = moving ? Math.sin(s.walk) * 3.4 : 0;
    // 0 = eretto, 1 = accucciato nella capriola: gambe e mano rientrano nel corpo
    const tuck = s.tuck ? Math.max(0, Math.min(1, s.tuck)) : 0;
    const r = s.recoil || 0;
    const bx = -ax * r - mx * 0.6, by = -ay * r - my * 0.6;
    const bob = moving ? (Math.sin(s.walk * 2) > 0.2 ? 1 : 0) : 0;
    const hero = !!s.hero;
    const qx = -ay, qy = ax; // perpendicolare al mirino (lato destro)
    const anim = moving ? s.walk : (s.t || 0) * 2.2;

    // stivali (passo alternato; durante la capriola si stringono sotto il corpo)
    const bootSpread = 1 - 0.72 * tuck, bootY = 3.2 - 2.0 * tuck;
    drawBoot(g, P, (pxx * 3.1 - mx * stride) * bootSpread, bootY + (pyy * 3.1 - my * stride) * bootSpread);
    drawBoot(g, P, (-pxx * 3.1 + mx * stride) * bootSpread, bootY + (-pyy * 3.1 + my * stride) * bootSpread);

    // fazzoletti svolazzanti dietro la schiena
    if (s.flaps) {
      const fl = moving ? Math.sin(s.walk * 2) * 1.2 : Math.sin((s.t || 0) * 3) * 0.6;
      for (let i = 0; i < 2; i++) {
        const k = 8.2 + i * 2.6;
        const side = i === 0 ? 1 : -1;
        const fx = bx - ax * k + (ay * side * 2.2) + (-mx) * fl * side;
        const fy = by - ay * k + (-ax * side * 2.2) + (-my) * fl * side;
        rect(g, fx - 1, fy - 1, 3, 3, P.clothDk);
        rect(g, fx - 1.5, fy - 1.5, 2.5, 2.5, P.cloth);
        rect(g, fx - 1, fy - 1, 1, 1, P.clothHi);
      }
    }

    // sciarpa cremisi: due code sottili che svolazzano dietro l'eroe
    if (hero) {
      const n = 12;
      // in capriola la sciarpa si avvolge piu' stretta attorno al corpo
      const scarfK = 1 - 0.42 * tuck;
      for (let pass = 0; pass < 2; pass++) {
        for (let side = 0; side < 2; side++) {
          const sgn = side === 0 ? 1 : -1;
          for (let k = 0; k < n; k++) {
            const t = k / (n - 1);
            const d = (4.2 + t * 12.2) * scarfK;
            const off = (sgn * (1.2 + t * 1.9) + Math.sin(anim * 2.4 - t * 2.8 + side * 1.3) * (0.1 + t * 0.85)) * scarfK;
            const sx = bx - ax * d + qx * off, sy = by - ay * d + qy * off;
            const rr = 1.55 - t * 0.75;
            if (pass === 0) ell(g, sx, sy, rr + 0.7, rr + 0.7, P.out);
            else ell(g, sx, sy, rr, rr, t > 0.6 ? P.clothHi : P.cloth);
          }
        }
      }
    }

    if (hero) {
      // corpo / poncho: spalle larghe di traverso alla mira, coda dietro
      const bodyKx = 1 - 0.05 * tuck, bodyKy = 1 - 0.17 * tuck;
      g.save();
      g.translate(bx, by);
      g.rotate(aim);
      if (tuck > 0) g.scale(bodyKx, bodyKy);
      ell(g, -1.8, 0, 5.8, 7.4, P.out);
      ell(g, 1.8, 0, 4.2, 6.6, P.out);
      ell(g, -1.6, 0, 5.1, 6.6, P.cloth);
      ell(g, 1.7, 0, 3.6, 5.8, P.cloth);
      ell(g, -1.3, 0, 4.5, 5.9, P.gold);
      ell(g, 1.7, 0, 3.1, 5.2, P.gold);
      ell(g, -1.3, 0, 4.1, 5.4, P.base);
      ell(g, 1.7, 0, 2.8, 4.7, P.base);
      ell(g, -2.8, 1.6, 2.8, 3.2, P.baseDk);
      ell(g, 0.8, -2.3, 2.6, 2.4, P.baseHi);
      rect(g, -7.0, -4.0, 1.2, 8.0, P.gold);
      rect(g, -7.8, -2.8, 0.8, 5.6, P.clothDk);
      g.restore();
      // tracolla di cuoio con cartucce incrociata sul petto
      const b0x = bx + qx * 6.9 * bodyKy - ax * 0.8 * bodyKx, b0y = by + qy * 6.9 * bodyKy - ay * 0.8 * bodyKx;
      const b1x = bx - qx * 6.9 * bodyKy - ax * 0.8 * bodyKx, b1y = by - qy * 6.9 * bodyKy - ay * 0.8 * bodyKx;
      line(g, b0x, b0y, b1x, b1y, P.out, 2.4);
      line(g, b0x, b0y, b1x, b1y, '#6b4224', 1.1);
      for (let k = 0; k < 2; k++) {
        const u = k === 0 ? 0.13 : 0.87;
        const sx = Math.round(b0x + (b1x - b0x) * u), sy = Math.round(b0y + (b1y - b0y) * u);
        rect(g, sx - 1, sy - 1, 3, 3, P.out); rect(g, sx, sy, 1, 2, P.gold);
      }
      // fermaglio d'oro sul bordo del poncho, davanti
      const kx = Math.round(bx + ax * 6.6 * bodyKx), ky = Math.round(by + ay * 6.6 * bodyKx);
      diamond(g, kx, ky, 2, P.out);
      diamond(g, kx, ky, 1, '#fff3c4');
      rect(g, kx, ky, 1, 1, P.gold);
      // speroni: punte d'oro ai lati degli stivali (seguono gli stivali anche nella capriola)
      const extK = 0.45 + 0.55 * bootSpread;
      const r1Bx = (pxx * 3.1 - mx * stride) * bootSpread, r1By = bootY + (pyy * 3.1 - my * stride) * bootSpread;
      const r2Bx = (-pxx * 3.1 + mx * stride) * bootSpread, r2By = bootY + (-pyy * 3.1 + my * stride) * bootSpread;
      const r1x = Math.round(r1Bx + (pxx * 1.9 - mx * 1.0) * extK), r1y = Math.round(r1By + (5.2 + pyy * 1.5 - my * 1.0) * extK);
      const r2x = Math.round(r2Bx + (-pxx * 1.9 + mx * 1.0) * extK), r2y = Math.round(r2By + (5.2 - pyy * 1.5 + my * 1.0) * extK);
      rect(g, r1x - 1, r1y - 1, 3, 3, P.out); rect(g, r1x, r1y, 1, 1, P.gold);
      rect(g, r2x - 1, r2y - 1, 3, 3, P.out); rect(g, r2x, r2y, 1, 1, P.gold);
    } else {
      // corpo / poncho
      ell(g, bx, by, 9.6, 8.2, P.out);
      ell(g, bx, by, 8.6, 7.2, P.cloth);
      ell(g, bx, by, 7.5, 6.1, P.base);
      ell(g, bx + 1.1, by + 1.1, 5.8, 4.5, P.baseDk);
      ell(g, bx - 1.5, by - 1.5, 4.2, 3.0, P.baseHi);
      // ricami serape
      rect(g, Math.round(bx - 8), Math.round(by - 3), 1, 2, P.gold);
      rect(g, Math.round(bx - 8), Math.round(by + 1), 1, 2, P.gold);
      rect(g, Math.round(bx + 8), Math.round(by - 3), 1, 2, P.gold);
      rect(g, Math.round(bx + 8), Math.round(by + 1), 1, 2, P.gold);
    }

    // mano sinistra
    const sway = moving ? Math.sin(s.walk) * 1.0 : 0;
    const handR = (hero ? 6.9 : 6.0) * (1 - 0.45 * tuck);
    const hx = bx + ay * handR - ax * 0.9 - ax * sway;
    const hy = by - ax * handR - ay * 0.9 - ay * sway;
    ell(g, hx, hy, 2.5, 2.3, P.out);
    ell(g, hx, hy, 1.7, 1.5, P.skin);
    ell(g, hx + 0.4, hy + 0.4, 0.8, 0.7, P.skinDk);

    // braccio armato (canvas dedicato, ruotato al volo)
    if (s.arm) {
      const armX = bx + ax * 1.0 - ax * r * 0.55;
      const armY = by + ay * 1.0 - ay * r * 0.55;
      g.save();
      g.translate(armX, armY);
      g.rotate(aim);
      g.drawImage(s.arm, -ARM_PIV, -ARM_PIV, ARM_SIZE, ARM_SIZE);
      g.restore();
    }

    // cappello
    const htx = bx - mx * 0.7, hty = by - 0.8 - my * 0.7 - bob * 0.5 + 1.6 * tuck;
    if (hero) {
      const hxr = Math.round(htx), hyr = Math.round(hty);
      const lx = ay, ly = -ax; // lato sinistro del cappello
      // piuma cremisi: nastro sottile e appuntito, piegato all'indietro
      {
        const n = 16;
        const featherK = 1 - 0.42 * tuck; // in capriola la piuma si accorcia contro il cappello
        for (let k = 0; k < n; k++) {
          const t = k / (n - 1);
          const along = t * 11.5 * featherK;
          const bend = (t * t * 4.8 + Math.sin(anim * 2.6 - t * 2.2) * t * 0.9) * featherK;
          const fx = htx + lx * (5.4 + bend) - ax * (0.2 + along);
          const fy = hty + ly * (5.4 + bend) - ay * (0.2 + along);
          const er = 1.75 - t * 1.05;
          ell(g, fx, fy, er + 0.8, er + 0.8, P.hatOut);
        }
        for (let k = 0; k < n; k++) {
          const t = k / (n - 1);
          const along = t * 11.5 * featherK;
          const bend = (t * t * 4.8 + Math.sin(anim * 2.6 - t * 2.2) * t * 0.9) * featherK;
          const fx = htx + lx * (5.4 + bend) - ax * (0.2 + along);
          const fy = hty + ly * (5.4 + bend) - ay * (0.2 + along);
          const er = 1.75 - t * 1.05;
          ell(g, fx, fy, er, er, t > 0.86 ? P.gold : (t > 0.58 ? P.clothHi : P.cloth));
          if (t > 0.15 && t < 0.55) rect(g, Math.round(fx - ax * 0.4), Math.round(fy - ay * 0.4), 1, 1, P.clothHi);
        }
      }
      // cappello: tesa ovale di traverso alle spalle, cupola piatta
      g.save();
      g.translate(htx, hty);
      g.rotate(aim);
      ell(g, 0, 0, 4.7, 6.7, P.hatOut);
      ell(g, -0.2, 0, 4.1, 6.1, P.hat);
      ell(g, 0.5, 0.7, 3.7, 5.7, P.hatDk);
      ell(g, -0.4, -0.6, 3.7, 5.7, P.hat);
      ell(g, -1.1, -1.8, 1.9, 2.4, P.hatHi);
      // fascia d'oro
      ell(g, 0, 0, 2.8, 3.8, P.hatOut);
      ell(g, 0, 0, 2.4, 3.4, P.band);
      ell(g, -0.4, -0.5, 1.9, 2.8, P.bandHi);
      // cupola piatta e schiacciata
      ell(g, 0, 0, 2.0, 2.8, P.hatOut);
      ell(g, 0, 0, 1.6, 2.3, P.hat);
      ell(g, -0.4, -0.6, 1.0, 1.4, P.hatHi);
      ell(g, 0.4, 0.6, 0.7, 0.8, P.hatDk);
      g.restore();
      // stella d'argento sulla fascia, davanti a sinistra
      const stx = Math.round(htx + (ax * 0.72 + lx * 0.69) * 3.2);
      const sty = Math.round(hty + (ay * 0.72 + ly * 0.69) * 3.2);
      diamond(g, stx, sty, 2, P.hatOut);
      diamond(g, stx, sty, 1, '#fff3c4');
      rect(g, stx, sty, 1, 1, P.gold);
      // fermaglio d'oro della piuma
      const fx0 = Math.round(htx + lx * 5.0 - ax * 0.2), fy0 = Math.round(hty + ly * 5.0 - ay * 0.2);
      diamond(g, fx0, fy0, 2, P.hatOut);
      diamond(g, fx0, fy0, 1, P.gold);
    } else {
      drawHat(g, P, htx, hty, s.bowler);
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

  // ============================================================
  //  AMBIENTI
  // ============================================================
  function paintPlankFloor(g, x0, y0, w, h, pal, seam, rand, opt) {
    opt = opt || {};
    const rowH = opt.rowH || 14;
    let y = y0, n = 0;
    while (y < y0 + h) {
      const hh = Math.min(rowH, y0 + h - y);
      rect(g, x0, y, w, hh, pal[Math.floor(rand() * pal.length)]);
      rect(g, x0, y, w, 1, seam);
      const grains = Math.floor(w / 40);
      for (let i = 0; i < grains; i++) {
        const gx = x0 + 2 + Math.floor(rand() * (w - 12));
        const gy = y + 2 + Math.floor(rand() * Math.max(1, hh - 3));
        const gl = 3 + Math.floor(rand() * 7);
        rect(g, gx, gy, Math.min(gl, x0 + w - gx), 1, rand() < 0.5 ? 'rgba(0,0,0,0.14)' : 'rgba(255,220,170,0.10)');
      }
      let jx = x0 + Math.floor(rand() * 80);
      while (jx < x0 + w) {
        rect(g, jx, y + 1, 1, hh - 1, seam);
        rect(g, jx - 3, y + 3, 1, 1, seam); rect(g, jx + 2, y + 3, 1, 1, seam);
        if (hh > 9) { rect(g, jx - 3, y + hh - 4, 1, 1, seam); rect(g, jx + 2, y + hh - 4, 1, 1, seam); }
        jx += 58 + Math.floor(rand() * 52);
      }
      y += rowH; n++;
    }
  }

  // pavimenti dai PNG (js/scenery.js); false = non ancora pronti, si disegna a codice
  function floorArt(kind, g, rand, x, y, w, h) {
    return typeof SCENERY !== 'undefined' && SCENERY[kind](g, rand, x, y, w, h);
  }

  function paintSaloonBoards(g, rand, spanW, spanH) {
    rect(g, A.x0, A.y0, spanW, spanH, '#3d2416');
    paintPlankFloor(g, A.x0, A.y0, spanW, spanH,
      ['#4a2c1b', '#452919', '#4f3020', '#422718', '#4c2d1c', '#472a1a'], '#23130b', rand, { rowH: 12 });
    // venature del tempo: poche, larghe, appena percettibili
    for (let i = 0; i < 26; i++) {
      const px = A.x0 + 8 + Math.floor(rand() * (spanW - 60)), py = A.y0 + 6 + Math.floor(rand() * (spanH - 12));
      const pw = 18 + Math.floor(rand() * 34);
      rect(g, px, py, pw, 2, 'rgba(18,9,5,0.20)');
      rect(g, px + 2, py + 2, pw - 6, 1, 'rgba(255,200,140,0.06)');
    }
    // poche borchie d'ottone, consumate
    for (let i = 0; i < 12; i++) {
      const px = A.x0 + 12 + Math.floor(rand() * (spanW - 24)), py = A.y0 + 8 + Math.floor(rand() * (spanH - 16));
      rect(g, px, py, 1, 1, 'rgba(201,145,60,0.55)');
      rect(g, px, py + 1, 1, 1, 'rgba(10,6,4,0.4)');
    }
  }

  function paintSaloonFloor(g, rand, rw, rh, noRug) {
    rw = rw || W; rh = rh || H;
    const spanW = A.x1 - A.x0, spanH = A.y1 - A.y0;
    if (!floorArt('planks', g, rand, A.x0, A.y0, spanW, spanH)) paintSaloonBoards(g, rand, spanW, spanH);
    // ombreggiatura dei bordi (bande nette)
    rect(g, A.x0, A.y0, spanW, 6, 'rgba(10,5,4,0.40)');
    rect(g, A.x0, A.y1 - 14, spanW, 14, 'rgba(10,5,4,0.34)');
    rect(g, A.x0, A.y0, 8, spanH, 'rgba(10,5,4,0.34)');
    rect(g, A.x1 - 8, A.y0, 8, spanH, 'rgba(10,5,4,0.34)');
    rect(g, A.x0 + 8, A.y0, 1, spanH, 'rgba(255,200,120,0.08)');
    rect(g, A.x1 - 9, A.y0, 1, spanH, 'rgba(255,200,120,0.08)');

    if (noRug) return;
    if (typeof SCENERY !== 'undefined' && SCENERY.runner(g, 'prop_tappeto', Math.round(rw / 2), 66, A.y1 - 72, 60)) return;
    // tappeto centrale: bordeaux profondo, bordo discreto, pochi medaglioni
    const cx = Math.round(rw / 2);
    const rx = cx - 30, ry = 66, cw = 60, ch = A.y1 - ry - 6;
    rect(g, rx - 2, ry + 1, cw + 4, ch + 2, 'rgba(8,4,4,0.5)');
    rect(g, rx, ry, cw, ch, '#1a0c0b');
    rect(g, rx + 1, ry + 1, cw - 2, ch - 2, '#8a6530');
    rect(g, rx + 2, ry + 2, cw - 4, ch - 4, '#4e1418');
    rect(g, rx + 4, ry + 4, cw - 8, ch - 8, '#5e1b1f');
    rect(g, rx + 4, ry + 4, cw - 8, 2, '#74272a');
    rect(g, rx + 4, ry + 4, 2, ch - 8, '#6c2225');
    rect(g, rx + 4, ry + ch - 6, cw - 8, 2, '#481216');
    // fila di punti oro lungo i lati
    for (let yy = ry + 12; yy < ry + ch - 10; yy += 12) {
      rect(g, rx + 7, yy, 1, 2, 'rgba(190,148,74,0.7)');
      rect(g, rx + cw - 8, yy, 1, 2, 'rgba(190,148,74,0.7)');
    }
    // medaglioni: losanghe sobrie, distanziate
    for (let yy = ry + 44; yy < ry + ch - 26; yy += 56) {
      diamond(g, cx, yy, 11, '#42101a');
      diamond(g, cx, yy, 9, '#7a5630');
      diamond(g, cx, yy, 7, '#54171c');
      diamond(g, cx, yy, 3, '#b08a48');
      rect(g, cx - 1, yy - 1, 2, 2, '#2f5a5c');
    }
    // frangia discreta
    for (let fx = rx + 1; fx < rx + cw - 1; fx += 4) rect(g, fx, ry + ch, 2, 3, '#8a7550');
    // usura
    rect(g, rx + 10, ry + 150, 8, 2, 'rgba(10,5,4,0.25)');
    rect(g, rx + 40, ry + 250, 10, 2, 'rgba(10,5,4,0.22)');
    rect(g, rx + 24, ry + 96, 6, 2, 'rgba(255,210,160,0.07)');
  }

  function paintStreetGround(g, rand, spanW, spanH) {
    rect(g, A.x0, A.y0, spanW, spanH, '#7a5734');
    // fasce orizzontali di terra con dithering (niente macchie morbide)
    const tones = ['#785531', '#7e5a36', '#74512f', '#7c5834', '#765331'];
    const bandH = 26;
    let bi = 0;
    for (let y = A.y0 + 8; y < A.y1 - 6; y += bandH, bi++) {
      const col = tones[bi % tones.length];
      const t = 8 + (bi * 5) % 9;
      for (let x = A.x0 + ((bi % 2) * 4); x < A.x1; x += 8) {
        const wv = Math.round(Math.sin(x * 0.011 + bi * 1.7) * 1);
        rect(g, x, y + wv, 4, t, col);
      }
      for (let x = A.x0 + (((bi + 1) % 2) * 4); x < A.x1; x += 8) {
        const wv = Math.round(Math.sin(x * 0.011 + bi * 1.7) * 1);
        rect(g, x, y + wv + t, 4, 2, col);
      }
    }
    // solchi delle ruote: due coppie di binari, puliti
    for (const f of [0.58, 0.78]) {
      const baseY = A.y0 + spanH * f, ph = (f * 10) % 5;
      for (let dx = 0; dx < 17; dx += 16) {
        for (let x = A.x0 + 2; x < A.x1 - 2; x += 2) {
          const yy = baseY + dx + Math.sin(x * 0.013 + ph + dx * 0.2) * 4;
          rect(g, x, yy, 2, 2, 'rgba(58,38,22,0.55)');
          rect(g, x, yy, 2, 1, 'rgba(40,24,14,0.5)');
          if ((x >> 1) % 5 === 0) rect(g, x, yy + 2, 2, 1, 'rgba(255,214,150,0.16)');
        }
      }
    }
    // righe di terra: poche, sottili
    for (let i = 0; i < 14; i++) {
      const px = A.x0 + 20 + rand() * (spanW - 140), py = A.y0 + 30 + rand() * (spanH - 60);
      rect(g, px, py, 40 + rand() * 60, 1, 'rgba(50,32,18,0.25)');
      rect(g, px + 6, py + 2, 24 + rand() * 30, 1, 'rgba(255,220,160,0.08)');
    }
    // sassolini: pochi, vicino ai bordi
    for (let i = 0; i < 16; i++) {
      const px = A.x0 + 6 + rand() * (spanW - 12);
      const py = rand() < 0.5 ? (rand() < 0.5 ? A.y0 + 8 + rand() * 24 : A.y1 - 10 - rand() * 22) : A.y0 + 20 + rand() * (spanH - 40);
      const r = 1 + rand() * 1.2;
      ell(g, px + 1, py + 1, r + 0.6, r * 0.7, 'rgba(40,24,12,0.45)');
      ell(g, px, py, r + 0.2, r * 0.7, '#8a6540');
      ell(g, px - 0.5, py - 0.5, r * 0.6, r * 0.45, '#d0ac78');
    }
    // crepe: tre, lunghe e leggere
    for (let i = 0; i < 3; i++) {
      let cx = A.x0 + 40 + rand() * (spanW - 120), cy = A.y0 + 50 + rand() * (spanH - 100);
      const steps = 6 + Math.floor(rand() * 5);
      for (let k = 0; k < steps; k++) {
        const nx = cx + 8 + rand() * 10, ny = cy + (rand() - 0.5) * 10;
        line(g, cx, cy, nx, ny, 'rgba(70,44,24,0.5)', 1);
        cx = nx; cy = ny;
      }
    }
  }

  function paintStreetFloor(g, rand, rw, rh) {
    rw = rw || W; rh = rh || H;
    const spanW = A.x1 - A.x0, spanH = A.y1 - A.y0;
    if (!floorArt('sand', g, rand, A.x0, A.y0, spanW, spanH)) paintStreetGround(g, rand, spanW, spanH);
    // ciuffi d'erba secca: pochi, sui margini
    for (let i = 0; i < 12; i++) {
      const tx = A.x0 + 14 + rand() * (spanW - 40);
      const ty = rand() < 0.6 ? (rand() < 0.5 ? A.y0 + 14 + rand() * 22 : A.y1 - 14 - rand() * 20) : A.y0 + 30 + rand() * (spanH - 60);
      const n = 3 + Math.floor(rand() * 2);
      for (let k = 0; k < n; k++) {
        const dx = (k - (n - 1) / 2) * 3;
        rect(g, tx + dx * 0.5, ty, 3, 1, 'rgba(26,16,8,0.35)');
        line(g, tx + dx * 0.5, ty, tx + dx * 1.5, ty - 4 - rand() * 3, k % 2 ? '#9a8c40' : '#b8a44a', 1);
      }
    }
    // marciapiede di assi davanti alla facciata
    rect(g, A.x0, 44, spanW, 20, '#6e4a2a');
    paintPlankFloor(g, A.x0, 44, spanW, 20, ['#7c5430', '#744d2a', '#845a34', '#704a28', '#78502c'], '#3a2414', rand, { rowH: 10 });
    for (let x = A.x0 + 12; x < A.x1 - 6; x += 34) { rect(g, x, 49, 1, 1, 'rgba(230,180,110,0.8)'); rect(g, x + 15, 58, 1, 1, 'rgba(230,180,110,0.8)'); }
    rect(g, A.x0, 44, spanW, 1, 'rgba(255,210,150,0.25)');
    rect(g, A.x0, 63, spanW, 1, '#a87c48');
    rect(g, A.x0, 64, spanW, 2, 'rgba(14,8,4,0.6)');
    rect(g, A.x0, 66, spanW, 4, 'rgba(14,8,4,0.28)');
    rect(g, A.x0, 70, spanW, 3, 'rgba(14,8,4,0.14)');
    // ombreggiatura bordi
    rect(g, A.x0, A.y0, spanW, 4, 'rgba(14,8,4,0.30)');
    rect(g, A.x0, A.y1 - 16, spanW, 16, 'rgba(14,8,4,0.32)');
    rect(g, A.x0, A.y0, 8, spanH, 'rgba(14,8,4,0.30)');
    rect(g, A.x1 - 8, A.y0, 8, spanH, 'rgba(14,8,4,0.30)');
  }

  // ---------------- arredi ----------------
  function propCenter(p) {
    if (p.col && p.col.type === 'rect') return { x: p.col.x + p.col.w / 2, y: p.col.y + p.col.h / 2 };
    if (p.col && p.col.type === 'circle') return { x: p.col.x, y: p.col.y };
    return { x: p.x || 0, y: p.y || 0 };
  }

  function drawBottle(g, x, y, col, hi) {
    rect(g, x - 2, y - 4, 5, 9, '#1d110b');
    rect(g, x - 1, y - 2, 3, 6, col);
    rect(g, x, y - 4, 1, 2, col);
    rect(g, x - 1, y - 1, 1, 3, hi);
    rect(g, x - 1, y - 4, 3, 1, '#d9b06a');
  }
  function drawMug(g, x, y) {
    rect(g, x - 2, y - 3, 5, 6, '#1d110b');
    rect(g, x - 1, y - 2, 3, 4, '#d49a2a');
    rect(g, x - 1, y - 3, 3, 2, '#fff0c8');
    rect(g, x + 2, y - 1, 1, 2, '#d49a2a');
  }
  function drawGlass(g, x, y) {
    rect(g, x - 1, y - 2, 3, 5, '#1d110b');
    rect(g, x - 1, y - 1, 1, 3, '#bfe0e8');
    rect(g, x + 1, y - 1, 1, 3, '#7fa8b8');
  }

  const PROP_PAINTERS = {
    counter(g, p, rand) {
      const x = p.x, y = p.y, w = p.w, h = p.h, side = p.side || 'right';
      // sgabelli sul lato cliente
      for (let sy = y + 16; sy < y + h - 8; sy += 28) {
        const cx = side === 'right' ? x + w + 7 : x - 7;
        ell(g, cx + 1, sy + 1.5, 6, 5.5, 'rgba(0,0,0,0.25)');
        ell(g, cx, sy, 6.2, 6.0, '#1d110b');
        ell(g, cx, sy, 5.2, 5.0, '#8a5530');
        ell(g, cx - 0.6, sy - 0.6, 3.6, 3.2, '#b0743c');
        ell(g, cx - 1.2, sy - 1.2, 1.6, 1.3, '#d09a5c');
      }
      // mobile
      rect(g, x - 2, y - 2, w + 4, h + 4, '#1d110b');
      rect(g, x, y, w, h, '#8a5530');
      rect(g, x + 2, y + 2, w - 4, h - 4, '#9c6238');
      rect(g, x + 1, y + 1, w - 2, 2, '#c98f4e');
      rect(g, x + 1, y + 1, 2, h - 2, '#b87a46');
      rect(g, x + 1, y + h - 4, w - 2, 3, '#6b3f22');
      // assi
      for (let yy = y + 16; yy < y + h - 8; yy += 18) {
        rect(g, x + 4, yy, w - 8, 1, '#6f4424');
        rect(g, x + 4, yy + 1, w - 8, 1, 'rgba(255,220,170,0.10)');
        rect(g, x + 4 + Math.floor(rand() * (w - 12)), yy - 6, 1, 6, 'rgba(60,34,16,0.25)');
      }
      // bordo ottone sul lato cliente
      const bx = side === 'right' ? x + w - 4 : x + 1;
      rect(g, bx, y + 6, 3, h - 12, '#1d110b');
      rect(g, bx + 0.5, y + 8, 2, h - 16, '#d49a2a');
      rect(g, bx + 0.5, y + 8, 1, h - 16, '#ffe08a');
      // bottiglie, boccali, bicchieri
      const items = 4 + Math.floor(rand() * 3);
      for (let i = 0; i < items; i++) {
        const ix = x + 9 + rand() * (w - 18), iy = y + 16 + rand() * (h - 34);
        const kind = rand();
        if (kind < 0.42) drawBottle(g, ix, iy, rand() < 0.5 ? '#3f7a4a' : '#9a5a24', rand() < 0.5 ? '#9fdc9a' : '#f0c070');
        else if (kind < 0.75) drawMug(g, ix, iy);
        else drawGlass(g, ix, iy);
      }
    },

    table(g, p, rand) {
      const cx = p.x, cy = p.y, r = p.r;
      ell(g, cx + 2, cy + 2.5, r + 1, r, 'rgba(0,0,0,0.24)');
      ell(g, cx, cy, r + 2, r + 2, '#1d110b');
      ell(g, cx, cy, r, r, '#7a4a28');
      ell(g, cx, cy, r - 1, r - 1, '#9c6238');
      ell(g, cx - 1.5, cy - 1.5, r - 5, r - 5, '#b0743c');
      // assi
      const half = Math.sqrt(Math.max(0, (r - 3) * (r - 3) - 16));
      line(g, cx - half, cy - 4, cx + half, cy - 4, '#84512c');
      line(g, cx - half + 1, cy + 4, cx + half - 1, cy + 4, '#84512c');
      line(g, cx - half, cy - 3, cx + half, cy - 3, 'rgba(255,225,180,0.14)');
      // oggetti sul tavolo
      const kind = rand();
      if (kind < 0.45) {
        drawBottle(g, cx - 4, cy + 1, rand() < 0.5 ? '#9a5a24' : '#3f7a4a', '#f0c070');
        drawMug(g, cx + 5, cy - 3);
        drawGlass(g, cx + 4, cy + 5);
      } else if (kind < 0.8) {
        // carte da gioco
        rect(g, cx - 6, cy - 3, 5, 7, '#1d110b'); rect(g, cx - 5, cy - 2, 3, 5, '#f0e6c8'); rect(g, cx - 4, cy - 1, 1, 1, '#c93b32');
        rect(g, cx + 1, cy - 1, 5, 7, '#1d110b'); rect(g, cx + 2, cy, 3, 5, '#f0e6c8'); rect(g, cx + 3, cy + 1, 1, 1, '#c93b32');
        drawBottle(g, cx + 8, cy - 5, '#9a5a24', '#f0c070');
      } else {
        ell(g, cx, cy + 1, 5.5, 4.5, '#1d110b');
        ell(g, cx, cy, 4.5, 3.6, '#d9c9a2');
        ell(g, cx, cy, 2.8, 2.1, '#a8743c');
        drawGlass(g, cx - 7, cy - 2);
        drawMug(g, cx + 7, cy + 2);
      }
    },

    barrel(g, p) {
      const cx = p.x, cy = p.y, r = p.r || 10;
      ell(g, cx + 1.5, cy + 2, r + 0.5, r * 0.85, 'rgba(0,0,0,0.26)');
      ell(g, cx, cy, r + 1.6, r + 1.6, '#1d110b');
      ell(g, cx, cy, r, r, '#8a5530');
      ell(g, cx, cy, r - 2, r - 2, '#3b414d');
      ell(g, cx, cy, r - 3.4, r - 3.4, '#9c6238');
      ell(g, cx - 1.6, cy - 1.6, r - 5, r - 5, '#b87a46');
      rect(g, cx - 1, cy - r + 4, 2, r * 2 - 8, '#7a4a28');
      rect(g, cx - 1, cy - r + 6, 1, r * 2 - 12, '#c08a52');
      ell(g, cx + 2, cy + 2, 1.5, 1.5, '#4a2a16');
      rect(g, cx - r + 3, cy - r + 3, 1, 1, '#e0b070');
    },

    powder(g, p) {
      // botte di polvere da sparo: rossa, con teschio e simbolo di pericolo
      const cx = p.x, cy = p.y, r = p.r || 10;
      ell(g, cx + 1.5, cy + 2, r + 0.5, r * 0.85, 'rgba(0,0,0,0.28)');
      ell(g, cx, cy, r + 1.6, r + 1.6, '#1d110b');
      ell(g, cx, cy, r, r, '#a82a24');
      ell(g, cx, cy, r - 1.8, r - 1.8, '#c23a30');
      ell(g, cx, cy, r - 3.2, r - 3.2, '#d24a3a');
      ell(g, cx - 1.8, cy - 1.8, r - 5.2, r - 5.2, '#e86a52');
      rect(g, cx - r + 2, cy - 1, r * 2 - 4, 2, '#3a1410');
      rect(g, cx - r + 2, cy - 1, r * 2 - 4, 1, '#6a2a20');
      // teschio stilizzato
      rect(g, cx - 2, cy - 3, 4, 3, '#fff0d0');
      rect(g, cx - 2, cy, 1, 2, '#fff0d0'); rect(g, cx + 1, cy, 1, 2, '#fff0d0');
      rect(g, cx - 1, cy - 2, 1, 1, '#1d110b'); rect(g, cx + 1, cy - 2, 1, 1, '#1d110b');
      // scintilla della miccia
      rect(g, cx - 1, cy - r - 1, 2, 3, '#4a2a16');
      rect(g, cx + (Math.floor(p.seed || 0) % 2 ? 1 : -1), cy - r - 3, 1, 1, '#ffe36a');
    },

    crate(g, p) {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      rect(g, x + 2, y + h - 1, w, 3, 'rgba(0,0,0,0.25)');
      rect(g, x - 2, y - 2, w + 4, h + 4, '#1d110b');
      rect(g, x, y, w, h, '#9c6a3c');
      rect(g, x, y, w, 3, '#c98f4e');
      rect(g, x, y, 3, h, '#b07a46');
      rect(g, x + w - 3, y, 3, h, '#7a4e28');
      rect(g, x, y + h - 3, w, 3, '#6b4222');
      rect(g, x + 4, y + 4, w - 8, h - 8, '#8f5f34');
      line(g, x + 5, y + 5, x + w - 6, y + h - 6, '#6b4222', 2);
      line(g, x + w - 6, y + 5, x + 5, y + h - 6, '#a9743f', 2);
      rect(g, x + 2, y + 2, 2, 2, '#3a2214'); rect(g, x + w - 4, y + 2, 2, 2, '#3a2214');
      rect(g, x + 2, y + h - 4, 2, 2, '#3a2214'); rect(g, x + w - 4, y + h - 4, 2, 2, '#3a2214');
    },

    piano(g, p) {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      rect(g, x - 2, y - 2, w + 4, h + 4, '#1d110b');
      rect(g, x, y, w, h, '#4a2a1c');
      rect(g, x, y, w, 2, '#8a5530');
      rect(g, x + 3, y + 4, w - 6, h - 14, '#5e3624');
      rect(g, x + 5, y + 6, w - 10, 2, '#3a2014');
      // feltro rosso e tastiera
      rect(g, x, y + h - 10, w, 2, '#a52a2c');
      rect(g, x, y + h - 8, w, 8, '#efe6cf');
      for (let k = 0; k < w; k += 4) rect(g, x + k, y + h - 8, 1, 8, '#b8ad94');
      for (let k = 2; k < w - 3; k += 8) { rect(g, x + k, y + h - 8, 2, 5, '#1d110b'); }
      rect(g, x + w - 9, y + 7, 5, 3, '#1d110b');
      rect(g, x + 3, y + 1, 6, 1, '#d49a2a');
    },

    cactus(g, p, rand) {
      const cx = p.x, cy = p.y, r = p.r;
      ell(g, cx + 1.5, cy + 2, r + 1, r * 0.85, 'rgba(0,0,0,0.24)');
      // spine sul bordo
      for (let k = 0; k < 12; k++) {
        const a = k / 12 * TAU + 0.3;
        rect(g, cx + Math.cos(a) * (r + 1.2), cy + Math.sin(a) * (r + 1.2), 1, 1, '#f0e0a0');
      }
      ell(g, cx, cy, r + 1.6, r + 1.6, '#14240f');
      ell(g, cx, cy, r, r, '#3f7a42');
      // coste radiali
      for (let k = 0; k < 8; k++) {
        const a = k / 8 * TAU + 0.2;
        line(g, cx + Math.cos(a) * 2, cy + Math.sin(a) * 2, cx + Math.cos(a) * (r - 1), cy + Math.sin(a) * (r - 1),
          k % 2 ? '#2e5c34' : '#5ea054', 1);
      }
      ell(g, cx - r * 0.2, cy - r * 0.2, r * 0.36, r * 0.32, '#7cba64');
      ell(g, cx, cy, 1.6, 1.6, '#2e5c34');
      // fiori
      const nf = 1 + Math.floor(rand() * 2);
      for (let i = 0; i < nf; i++) {
        const a = rand() * TAU, rr = r * 0.55;
        const fx = cx + Math.cos(a) * rr, fy = cy + Math.sin(a) * rr;
        ell(g, fx, fy, 1.8, 1.8, '#e0607a');
        rect(g, fx, fy, 1, 1, '#ffe08a');
      }
    },

    rock(g, p, rand) {
      const cx = p.x, cy = p.y, r = p.r;
      const ox = rand() < 0.5 ? 1 : -1;
      ell(g, cx + 2, cy + 2.5, r + 1, r * 0.82, 'rgba(0,0,0,0.25)');
      ell(g, cx, cy, r + 1.4, r * 0.86 + 1.4, '#241d18');
      ell(g, cx, cy, r, r * 0.86, '#6e6255');
      ell(g, cx - 1.2, cy - 1.2, r * 0.86, r * 0.7, '#8d8072');
      ell(g, cx - 2.2 * ox, cy - 2.4, r * 0.52, r * 0.36, '#b3a591');
      ell(g, cx + r * 0.3, cy + r * 0.3, r * 0.3, r * 0.22, '#5c5045');
      // crepe
      line(g, cx - r * 0.3, cy + 1, cx + 1, cy + r * 0.35, '#4e4339', 1);
      line(g, cx + 1, cy + r * 0.35, cx + r * 0.4, cy + r * 0.3, '#4e4339', 1);
      // sassolini attorno
      ell(g, cx + r + 3, cy + 2, 2.2, 1.6, '#241d18');
      ell(g, cx + r + 3, cy + 2, 1.4, 1.0, '#8d8072');
      ell(g, cx - r - 3, cy - 2, 1.8, 1.3, '#241d18');
      ell(g, cx - r - 3, cy - 2, 1.1, 0.8, '#a39684');
    },

    trough(g, p, rand) {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      rect(g, x + 2, y + h, w, 3, 'rgba(0,0,0,0.25)');
      rect(g, x - 2, y - 2, w + 4, h + 4, '#1d110b');
      rect(g, x, y, w, h, '#7a4e2c');
      rect(g, x, y, w, 2, '#c98f4e');
      rect(g, x, y, 2, h, '#9c6a3c');
      rect(g, x, y + h - 2, w, 2, '#57351d');
      rect(g, x + 3, y + 3, w - 6, h - 6, '#244c5e');
      rect(g, x + 4, y + 4, w - 8, h - 9, '#3a7c96');
      rect(g, x + 5, y + 4, w - 10, 2, '#6fb0c4');
      for (let i = 0; i < 4; i++) {
        const wx = x + 8 + rand() * (w - 22), wy = y + 7 + rand() * (h - 13);
        rect(g, wx, wy, 5, 1, '#a8dcea');
      }
      rect(g, x + w - 14, y + 6, 2, 1, '#eaf8fc');
      rect(g, x + 3, y + 2, 2, 2, '#3a2214'); rect(g, x + w - 5, y + 2, 2, 2, '#3a2214');
    },

    hay(g, p, rand) {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      rect(g, x + 2, y + h - 1, w, 3, 'rgba(0,0,0,0.24)');
      rect(g, x - 2, y - 2, w + 4, h + 4, '#1d110b');
      rect(g, x, y, w, h, '#d4a23c');
      rect(g, x, y, w, 2, '#f0c65a');
      rect(g, x, y + h - 3, w, 3, '#a87a24');
      for (let i = 0; i < 6; i++) rect(g, x + 1, y + 3 + i * 2, w - 2, 1, i % 2 ? '#b98a2c' : '#e3b74c');
      rect(g, x + w / 3, y, 2, h, '#7a4e28');
      rect(g, x + w * 2 / 3 - 1, y, 2, h, '#7a4e28');
      for (let i = 0; i < 4; i++) rect(g, x - 2 - rand() * 3, y + 3 + rand() * (h - 6), 3, 1, '#e3b74c');
      for (let i = 0; i < 3; i++) rect(g, x + w + rand() * 2, y + 3 + rand() * (h - 6), 3, 1, '#c99a34');
    },

    chair(g, p) {
      const cx = p.x, cy = p.y, r = p.r || 6;
      ell(g, cx + 1, cy + 1.5, r + 0.6, r * 0.8 + 0.4, 'rgba(0,0,0,0.22)');
      ell(g, cx, cy, r + 1.4, r + 1.4, '#1d110b');
      ell(g, cx, cy, r, r, '#9c6238');
      ell(g, cx - 0.8, cy - 0.8, r - 2.2, r - 2.2, '#c98f4e');
      ell(g, cx + 0.8, cy + 0.8, r - 3.6, r - 3.6, '#84512c');
      rect(g, cx - r - 1, cy - r - 4, r * 2 + 2, 5, '#1d110b');
      rect(g, cx - r, cy - r - 3, r * 2, 3, '#8a5530');
      rect(g, cx - r, cy - r - 3, r * 2, 1, '#c98f4e');
      rect(g, cx - r + 2, cy - r - 1, 2, 3, '#1d110b'); rect(g, cx + r - 4, cy - r - 1, 2, 3, '#1d110b');
    },

    stool(g, p) {
      const cx = p.x, cy = p.y, r = p.r || 5.5;
      ell(g, cx + 1, cy + 1.5, r + 0.5, r * 0.8 + 0.3, 'rgba(0,0,0,0.24)');
      ell(g, cx, cy, r + 1.3, r + 1.3, '#1d110b');
      ell(g, cx, cy, r, r, '#8a5530');
      ell(g, cx - 0.6, cy - 0.6, r - 1.8, r - 1.8, '#b0743c');
      ell(g, cx - 1.2, cy - 1.2, r - 3.4, r - 3.4, '#d09a5c');
      ell(g, cx + 0.6, cy + 0.6, 1.0, 1.0, '#6b3d20');
    },

    fence(g, p) {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      for (const ry of [y - 4, y + h - 6]) { rect(g, x, ry - 1, w, 5, '#120a08'); rect(g, x, ry, w, 3, '#7a4e28'); }
      for (let k = 2; k < w; k += (w - 8) / 2) { rect(g, x + k - 1, y - 9, 6, h + 10, '#120a08'); rect(g, x + k, y - 8, 4, h + 8, '#9c6a3c'); }
    },

    wagon(g, p, rand) {
      const x = p.x, y = p.y, w = p.w, h = p.h;
      ell(g, x + w / 2 + 2, y + h + 1, w / 2 + 1, 6, 'rgba(0,0,0,0.24)');
      for (const wy of [y + 9, y + h - 9]) {
        ell(g, x - 1, wy, 6.5, 6.5, '#1d110b');
        ell(g, x - 1, wy, 5.2, 5.2, '#3a2a1e');
        ell(g, x - 1, wy, 3.6, 3.6, '#7a5a3a');
        ell(g, x - 1, wy, 1.2, 1.2, '#1d110b');
        rect(g, x - 6, wy, 10, 1, '#2a1d14'); rect(g, x - 1, wy - 5, 1, 10, '#2a1d14');
      }
      rect(g, x - 2, y - 2, w + 4, h + 4, '#1d110b');
      rect(g, x, y, w, h, '#9c6a3c');
      for (let i = 0; i < 4; i++) {
        rect(g, x, y + 2 + i * ((h - 5) / 3), w, 1, '#5a3a20');
        rect(g, x, y + 3 + i * ((h - 5) / 3), w, 1, 'rgba(255,220,170,0.13)');
      }
      rect(g, x, y, w, 3, '#c98f4e');
      rect(g, x, y + h - 4, w, 4, '#6b4222');
      rect(g, x, y, 3, h, '#b07a46');
      rect(g, x + w - 3, y, 3, h, '#7a4e28');
      ell(g, x + w * 0.32, y + h * 0.42, 7, 5.5, '#1d110b'); ell(g, x + w * 0.32, y + h * 0.42, 6, 4.5, '#c9b27c'); ell(g, x + w * 0.3, y + h * 0.36, 3, 2, '#e6d5a3');
      ell(g, x + w * 0.58, y + h * 0.62, 6, 5, '#1d110b'); ell(g, x + w * 0.58, y + h * 0.62, 5, 4, '#b39a66'); ell(g, x + w * 0.56, y + h * 0.56, 2.4, 1.6, '#d9c490');
      rect(g, x + w * 0.72, y + h * 0.25, 10, 9, '#1d110b'); rect(g, x + w * 0.72 + 1, y + h * 0.25 + 1, 8, 7, '#8f5f34'); rect(g, x + w * 0.72 + 1, y + h * 0.25 + 1, 8, 1, '#c98f4e');
      rect(g, x + w, y + h / 2 - 1, 12, 3, '#1d110b'); rect(g, x + w, y + h / 2, 11, 1, '#8a5530');
    },

    bottle(g, p) {
      drawBottle(g, p.x, p.y, p.col || '#3f7a4a', p.hi || '#9fdc9a');
    },
  };

  function paintProps(g, props) {
    const sorted = props.slice().sort((a, b) => propCenter(a).y - propCenter(b).y);
    for (const p of sorted) {
      const fn = PROP_PAINTERS[p.kind];
      if (fn) fn(g, p, rng(p.seed || 1));
    }
  }

  // tende e panni stesi: bloccano la vista ma si attraversano
  function drapePost(g, x, y) {
    ell(g, x, y + 1, 5, 2, 'rgba(14,8,5,0.35)');
    rect(g, x - 3, y - 13, 6, 14, '#1d110b');
    rect(g, x - 2, y - 12, 4, 12, '#6b4526');
    rect(g, x - 2, y - 12, 1, 12, '#94663a');
    rect(g, x - 2, y - 12, 4, 2, '#a8774a');
  }
  // stoffa tesa lungo il lato lungo: pieghe morbide e orlo irregolare
  function cloth(g, x, y, len, thick, vert, pal, rand) {
    const put = (u, v, lu, lv, col) => vert ? rect(g, x + v, y + u, lv, lu, col) : rect(g, x + u, y + v, lu, lv, col);
    for (let u = 0; u < len; u++) {
      const wave = Math.sin(u * 0.29) + Math.sin(u * 0.11 + 1.7) * 0.6;
      const drop = thick + Math.round(wave);
      put(u, -1, 1, drop + 2, '#24130d');
      put(u, 0, 1, drop, wave > 0.55 ? pal[2] : wave < -0.55 ? pal[0] : pal[1]);
      put(u, drop - 2, 1, 1, pal[0]);
    }
    put(-1, -1, 1, thick + 2, '#24130d'); put(len, -1, 1, thick + 2, '#24130d');
    for (let i = 0; i < 2; i++) { // rammendi
      const u = 6 + Math.floor(rand() * Math.max(1, len - 16));
      put(u, 2 + Math.floor(rand() * Math.max(1, thick - 7)), 4, 3, pal[0]);
    }
  }
  function paintLaundry(g, x, y, w, h, rand) {
    const rope = (px) => y - 4 + Math.round(Math.sin((px - x) / w * Math.PI) * 3);
    drapePost(g, x - 2, y + h - 2); drapePost(g, x + w + 2, y + h - 2);
    for (const px of [x - 2, x + w + 1]) rect(g, px, y - 6, 2, h - 8, '#4a2f1a');
    for (let px = x; px < x + w; px++) rect(g, px, rope(px), 1, 1, '#2a1a10');
    const pals = [['#a99a7c', '#cfc0a0', '#e4d8bc'], ['#3d5368', '#56738c', '#7b97ab'], ['#6e2a26', '#94403a', '#b4605a'], ['#8a6a30', '#ab8a46', '#c9aa66']];
    let px = x + 4;
    while (px < x + w - 14) {
      const pal = pals[Math.floor(rand() * pals.length)], kind = Math.floor(rand() * 3);
      const cw = kind === 2 ? 18 : 12, top = rope(px + cw / 2) + 1, ch = h + 1;
      if (kind === 0) { // camicia
        rect(g, px - 3, top, cw + 6, 6, '#24130d'); rect(g, px - 2, top + 1, cw + 4, 4, pal[1]);
        rect(g, px, top + 1, cw, ch, '#24130d'); rect(g, px + 1, top + 1, cw - 2, ch - 1, pal[1]);
        rect(g, px + 1, top + 1, 2, ch - 1, pal[2]); rect(g, px + cw / 2, top + 3, 1, ch - 4, pal[0]);
        rect(g, px + cw / 2 - 2, top + 1, 4, 2, '#24130d');
      } else if (kind === 1) { // calzoni
        rect(g, px, top, cw, ch + 2, '#24130d'); rect(g, px + 1, top + 1, cw - 2, ch, pal[0]);
        rect(g, px + 1, top + 1, cw - 2, 3, pal[1]); rect(g, px + cw / 2 - 1, top + 5, 2, ch - 3, '#24130d');
      } else { // lenzuolo
        cloth(g, px, top + 1, cw, ch - 2, false, pal, rand);
      }
      rect(g, px + 1, top - 2, 2, 4, '#c98f4e'); rect(g, px + cw - 3, top - 2, 2, 4, '#c98f4e');
      px += cw + 8;
    }
  }
  // tre fette: i pali restano interi, la stoffa in mezzo si allunga
  function stretch(g, img, x, y, len, thick, cap, vert) {
    const k = thick / (vert ? img.width : img.height), c = cap, src = vert ? img.height : img.width;
    const parts = [[0, c, 0, c * k], [c, src - 2 * c, c * k, len - 2 * c * k], [src - c, c, len - c * k, c * k]];
    for (const [sa, sw, da, dw] of parts) {
      if (vert) g.drawImage(img, 0, sa, img.width, sw, x, y + da, thick, dw + 0.3);
      else g.drawImage(img, sa, 0, sw, img.height, x + da, y, dw + 0.3, thick);
    }
  }
  function paintDrapeSprite(g, d, theme, rand) {
    if (typeof SCENERY === 'undefined') return false;
    const x = Math.round(d.x), y = Math.round(d.y), w = Math.round(d.w), h = Math.round(d.h);
    if (d.kind === 'laundry') {
      const names = ['camicia', 'calzoni', 'mutandoni', 'lenzuolo', 'tovaglia'], post = SCENERY.get('panni_palo');
      const imgs = names.map((n) => SCENERY.get('panni_' + n));
      if (!post || imgs.some((i) => !i)) return false;
      const K = 0.27; // unita' di gioco per pixel del file
      rect(g, x - 4, y - 8, w + 8, 1, '#2a1a10');
      for (const px of [x - 8, x + w + 1]) g.drawImage(post, px, y + h + 6 - 32, 8.4, 32);
      let px = x + 3, i = Math.floor(rand() * imgs.length);
      while (px < x + w - 9) {
        const img = imgs[i++ % imgs.length], cw = img.width * K, ch = img.height * K;
        if (px + cw > x + w) break;
        g.drawImage(img, px, y - 10, cw, ch);
        px += cw + 3;
      }
      return true;
    }
    const vert = h > w, st = theme === 'street';
    const img = SCENERY.get((st ? 'telo' : 'tenda') + (vert ? '_stretta' : ''));
    const narrow = SCENERY.get(st ? 'telo_stretto' : 'tenda_stretta');
    g.save(); g.globalAlpha = 0.25; rect(g, x + 2, y + 4, w, h, '#140b07'); g.restore();
    if (vert) {
      if (!narrow) return false;
      stretch(g, narrow, x + Math.round(w / 2) - 10, y - 16, h + 22, 20, 30, true);
    } else {
      if (!img) return false;
      stretch(g, img, x - 8, y + h + 5 - 36, w + 16, 36, 22, false);
    }
    return true;
  }

  function paintDrapes(g, drapes, theme, rand) {
    if (!drapes || !drapes.length) return;
    const st = theme === 'street';
    for (const d of drapes) {
      if (paintDrapeSprite(g, d, theme, rand)) continue;
      const x = Math.round(d.x), y = Math.round(d.y), w = Math.round(d.w), h = Math.round(d.h);
      if (d.kind === 'laundry') { paintLaundry(g, x, y, w, h, rand); continue; }
      const vert = h > w, len = vert ? h : w, thick = vert ? w : h;
      // tela grezza in strada, velluto scuro nel saloon
      const pal = st ? ['#8f7650', '#ab9268', '#c4ac80'] : ['#46121a', '#601b22', '#7a2a2e'];
      g.save(); g.globalAlpha = 0.25; rect(g, x + 3, y + 5, w, h, '#140b07'); g.restore();
      cloth(g, x, y, len, thick, vert, pal, rand);
      if (!st) { // filo d'oro lungo l'orlo
        if (vert) rect(g, x + w - 4, y + 2, 1, h - 4, '#a8803a'); else rect(g, x + 2, y + h - 4, w - 4, 1, '#a8803a');
      }
      if (vert) {
        drapePost(g, x + Math.round(w / 2), y + 3); drapePost(g, x + Math.round(w / 2), y + h + 6);
      } else {
        rect(g, x - 4, y - 2, w + 8, 2, '#3a2414'); rect(g, x - 4, y - 2, w + 8, 1, '#8a6238');
        drapePost(g, x - 5, y + h + 3); drapePost(g, x + w + 5, y + h + 3);
        for (let px = x + 4; px < x + w - 2; px += 12) rect(g, px, y - 3, 2, 4, '#c9a05a');
      }
    }
  }

  function paintProp(g, p) {
    const fn = PROP_PAINTERS[p.kind];
    if (fn) fn(g, p, rng((p.seed || 1) + (p.paintSeed || 0)));
  }

  // ---------------- facciata, muri, finestre ----------------
  function drawWindow(g, cx, y, trim, trimHi, trimDk, street) {
    const shCol = street ? '#2e5a58' : '#2f5e52';
    const shHi = street ? '#4e9088' : '#549a86';
    const shDk = street ? '#183634' : '#1a3a32';
    g.save(); g.globalAlpha = 0.14; ell(g, cx, y + 14, 35, 23, '#ffd27a'); g.restore();
    if (facade(g, 'fac_finestra', cx, y + 29)) return;
    for (const sx of [cx - 28, cx + 21]) {
      rect(g, sx, y + 1, 7, 23, '#120a08');
      rect(g, sx + 1, y + 2, 5, 21, shCol);
      rect(g, sx + 1, y + 2, 5, 2, shHi);
      rect(g, sx + 1, y + 21, 5, 2, shDk);
      for (let i = 0; i < 4; i++) rect(g, sx + 1, y + 6 + i * 4, 5, 1, 'rgba(8,4,4,0.45)');
    }
    rect(g, cx - 21, y - 1, 42, 27, '#120a08');
    rect(g, cx - 20, y, 40, 25, trim);
    rect(g, cx - 20, y, 40, 1, trimHi);
    rect(g, cx - 20, y + 23, 40, 2, trimDk);
    rect(g, cx - 16, y + 4, 32, 17, '#5a2c14');
    rect(g, cx - 15, y + 4, 30, 17, '#ffc85c');
    rect(g, cx - 15, y + 4, 30, 5, '#ffe9a0');
    rect(g, cx - 15, y + 15, 30, 6, '#f09a34');
    rect(g, cx - 15, y + 4, 30, 2, '#fff3c8');
    rect(g, cx - 13, y + 6, 4, 11, 'rgba(255,248,214,0.7)');
    rect(g, cx - 1, y + 4, 2, 17, trimDk);
    rect(g, cx - 15, y + 12, 30, 2, trimDk);
    rect(g, cx - 23, y + 24, 46, 4, '#120a08');
    rect(g, cx - 22, y + 25, 44, 2, trimHi);
    rect(g, cx - 22, y + 27, 44, 1, trimDk);
  }

  function facade(g, id, cx, by) {
    if (typeof SCENERY === 'undefined' || !SCENERY.has(id)) return false;
    SCENERY.stand(g, id, cx, by);
    return true;
  }

  function drawPoster(g, x, y, rand) {
    // lo sprite e' piu' largo del disegno: si scosta dalla lanterna
    if (facade(g, 'fac_manifesto', x + 7 + (x < 320 ? -6 : 6), y + 19)) return;
    rect(g, x - 1, y - 1, 16, 19, '#120a08');
    rect(g, x, y, 14, 17, '#f2e2bc');
    rect(g, x, y, 14, 4, '#9a2226');
    rect(g, x + 1, y + 1, 12, 1, '#d0402e');
    rect(g, x + 3, y + 2, 8, 1, '#ffe6b4');
    rect(g, x + 4, y + 5, 5, 5, '#caa46e');
    rect(g, x + 3, y + 4, 7, 1, '#3a2214');
    rect(g, x + 5, y + 7, 1, 1, '#2a1810'); rect(g, x + 7, y + 7, 1, 1, '#2a1810');
    rect(g, x + 5, y + 9, 3, 1, '#7a5a34');
    rect(g, x + 6, y + 11, 2, 2, '#c9913c');
    rect(g, x + 2, y + 13, 4, 1, '#6b4a2a'); rect(g, x + 9, y + 13, 3, 1, '#6b4a2a');
    rect(g, x + 2, y + 15, 10, 1, '#6b4a2a');
    rect(g, x + 2, y + 11, 3, 1, '#6b4a2a');
    // angolo strappato
    rect(g, x + 12, y, 2, 2, '#4a3226');
  }

  function drawLantern(g, x, y) {
    g.save(); g.globalAlpha = 0.16; ell(g, x, y + 12, 16, 14, '#ffd27a'); g.restore();
    g.save(); g.globalAlpha = 0.11; ell(g, x, y + 12, 25, 20, '#ffb84a'); g.restore();
    if (facade(g, 'fac_lanterna', x - 2, y + 23)) return;
    rect(g, x - 12, y, 12, 2, '#120a08');
    rect(g, x - 12, y, 11, 1, '#c9913c');
    rect(g, x - 2, y + 2, 2, 4, '#120a08');
    rect(g, x - 2, y + 2, 1, 3, '#c9913c');
    rect(g, x - 7, y + 5, 14, 15, '#120a08');
    rect(g, x - 6, y + 6, 12, 13, '#8a5a2a');
    rect(g, x - 5, y + 7, 10, 11, '#ffdc84');
    rect(g, x - 5, y + 7, 10, 2, '#fff3c0');
    rect(g, x - 3, y + 9, 4, 5, '#fff8dc');
    rect(g, x - 5, y + 16, 10, 2, '#c9913c');
    rect(g, x - 3, y + 19, 6, 1, '#120a08');
    rect(g, x - 1, y + 8, 1, 9, '#8a5a2a');
  }

  function paintFacade(g, theme, rand, rw) {
    rw = rw || W;
    const st = theme === 'street';
    const planks = st ? ['#5c3d28', '#573824', '#61412c', '#523424', '#5a3b26'] : ['#6e2f24', '#672b21', '#753327', '#60281f', '#6b2d23'];
    const seam = st ? '#2a1a10' : '#34120c';
    const beam = st ? '#3e281a' : '#47201a';
    const beamHi = st ? '#a87c44' : '#c06a3c';
    const trim = st ? '#c2924e' : '#d9a04a';
    const trimHi = st ? '#f0cf92' : '#ffe2a0';
    const trimDk = '#24120c';
    // assi verticali
    for (let x = 0; !wallTex(g, theme, 0, 0, rw, 40) && x < rw; x += 16) {
      rect(g, x, 0, 16, 40, planks[Math.floor(rand() * planks.length)]);
      rect(g, x + 15, 0, 1, 40, seam);
      rect(g, x, 0, 1, 40, 'rgba(255,220,170,0.07)');
      for (let i = 0; i < 2; i++) {
        rect(g, x + 3 + Math.floor(rand() * 10), 4 + Math.floor(rand() * 24), 1, 3 + Math.floor(rand() * 6), 'rgba(0,0,0,0.16)');
      }
    }
    // trave orizzontale
    rect(g, 0, 33, rw, 11, beam);
    rect(g, 0, 33, rw, 2, beamHi);
    rect(g, 0, 35, rw, 1, 'rgba(20,10,6,0.45)');
    rect(g, 0, 43, rw, 1, '#0d0706');
    for (let x = 8; x < rw; x += 22) { rect(g, x, 38, 2, 2, '#120a08'); rect(g, x, 38, 1, 1, trimHi); }
    const dx = Math.round(rw / 2) - 320;
    if (dx) { g.save(); g.translate(dx, 0); }

    // finestre
    drawWindow(g, 218, 10, trim, trimHi, trimDk, st);
    drawWindow(g, 422, 10, trim, trimHi, trimDk, st);

    // manifesti
    drawPoster(g, 252, 15, rand);
    drawPoster(g, 375, 15, rand);

    // lanterne
    drawLantern(g, 272, 17);
    drawLantern(g, 368, 17);

    // stipiti e architrave della porta
    rect(g, 278, 13, 84, 6, '#120a08');
    rect(g, 279, 14, 82, 4, trim);
    rect(g, 279, 14, 82, 1, trimHi);
    rect(g, 279, 17, 82, 1, trimDk);
    rect(g, 282, 19, 10, 25, '#120a08');
    rect(g, 284, 19, 6, 25, trim);
    rect(g, 284, 19, 1, 25, trimHi);
    rect(g, 288, 19, 2, 25, trimDk);
    rect(g, 348, 19, 10, 25, '#120a08');
    rect(g, 350, 19, 6, 25, trim);
    rect(g, 350, 19, 1, 25, trimHi);
    rect(g, 354, 19, 2, 25, trimDk);
    // vano porta (fondo scuro, le ante sono disegnate a parte)
    rect(g, 292, 19, 56, 25, '#140c08');

    // insegna appesa (finisce sopra l'architrave, a y 13)
    rect(g, 282, 0, 76, 13, '#120a08');
    rect(g, 284, 1, 72, 11, '#2a140e');
    rect(g, 284, 1, 72, 1, '#d9a04a'); rect(g, 284, 11, 72, 1, '#d9a04a');
    rect(g, 286, 5, 2, 2, '#ffe2a0'); rect(g, 352, 5, 2, 2, '#ffe2a0');
    text(g, st ? 'TIENDA' : 'SALOON', 320, 2, '#ffe08a', { align: 'center', scale: 1, shadow: '#7a3a10' });
    if (dx) g.restore();
  }

  function wallTex(g, theme, x, y, w, h) {
    return typeof SCENERY !== 'undefined' && SCENERY.wall(g, theme, x, y, w, h);
  }

  function paintWalls(g, theme, rand, rw, rh, hints) {
    rw = rw || W; rh = rh || H;
    const st = theme === 'street';
    const y0 = A.y0, y1 = A.y1, spanH = y1 - y0, rx = rw - 16;
    // muri laterali
    const wall = st ? '#3e3526' : '#3a2018';
    const wallSeam = st ? '#282116' : '#24120c';
    const trim = st ? '#94794a' : '#9a6234';
    const trimHi = st ? '#d4b074' : '#e6aa5c';
    rect(g, 0, y0, 16, spanH, wall);
    rect(g, rx, y0, 16, spanH, wall);
    const texL = wallTex(g, theme, 0, y0, 16, spanH), texR = wallTex(g, theme, rx, y0, 16, spanH);
    if (texL && texR) { rect(g, 0, y0, 16, spanH, 'rgba(12,6,4,0.3)'); rect(g, rx, y0, 16, spanH, 'rgba(12,6,4,0.3)'); }
    for (let y = y0; !(texL && texR) && y < y1; y += 9) {
      rect(g, 0, y, 16, 1, wallSeam); rect(g, rx, y, 16, 1, wallSeam);
      rect(g, 1, y + 1, 10, 1, 'rgba(255,220,170,0.08)');
      rect(g, rx + 1, y + 1, 10, 1, 'rgba(255,220,170,0.08)');
      if (st) {
        rect(g, 2 + rand() * 9, y + 3 + rand() * 4, 3, 1, 'rgba(255,220,160,0.16)');
        rect(g, rx + 2 + rand() * 9, y + 3 + rand() * 4, 3, 1, 'rgba(255,220,160,0.16)');
      }
    }
    rect(g, 11, y0, 1, spanH, '#120a08');
    rect(g, 12, y0, 4, spanH, trim);
    rect(g, 13, y0, 1, spanH, trimHi);
    rect(g, 16, y0, 1, spanH, '#120a08');
    rect(g, rx - 1, y0, 1, spanH, '#120a08');
    rect(g, rx, y0, 4, spanH, trim);
    rect(g, rx + 2, y0, 1, spanH, trimHi);
    rect(g, rx + 4, y0, 1, spanH, '#120a08');
    // muro in basso
    const bot = st ? '#1e1712' : '#1b0e0a';
    const by = rh - 22;
    rect(g, 0, by, rw, 22, bot);
    if (wallTex(g, theme, 0, by, rw, 22)) rect(g, 0, by, rw, 22, 'rgba(12,6,4,0.62)');
    rect(g, 0, by, rw, 1, '#8a5e2e');
    rect(g, 0, by + 1, rw, 1, '#5a3a20');
    rect(g, 0, by + 2, rw, 4, 'rgba(0,0,0,0.25)');
    for (let x = 14; x < rw; x += 40) { rect(g, x, by + 3, 2, 2, '#0b0706'); rect(g, x, by + 3, 1, 1, '#b8843e'); }
  }

  // muro chiuso al posto della porta nord, quando la stanza non ha uscite a nord
  function paintNorthWall(g, theme, rand, rw) {
    const dx = Math.round(rw / 2) - 320;
    if (dx) { g.save(); g.translate(dx, 0); }
    const st = theme === 'street';
    const planks = st ? ['#6e4a32', '#684430', '#76503a', '#62402c'] : ['#8c3c2c', '#843528', '#944230', '#7e3328'];
    rect(g, 282, 19, 76, 25, '#120a08');
    if (!wallTex(g, theme, 282, 19, 76, 25)) {
      for (let i = 0; i < 5; i++) rect(g, 285 + i * 14, 19, 14, 25, planks[Math.floor(rand() * planks.length)]);
      for (let i = 1; i < 5; i++) rect(g, 285 + i * 14, 19, 1, 25, '#2a140e');
    }
    rect(g, 282, 14, 76, 5, '#120a08');
    rect(g, 284, 15, 72, 3, st ? '#c2924e' : '#d9a04a');
    rect(g, 284, 15, 72, 1, st ? '#f0cf92' : '#ffe2a0');
    rect(g, 0, 33, 640, 11, st ? '#4a3020' : '#54231a');
    rect(g, 0, 33, 640, 2, st ? '#b88a4e' : '#d0743f');
    rect(g, 0, 43, 640, 1, '#0d0706');
    if (dx) g.restore();
  }

  // muri e strutture interne delle forme stanza (pilastri, palco, soppalco, ali)
  function paintSolidBlock(g, s, theme, rand) {
    const x = s.x, y = s.y, w = s.w, h = s.h, st = theme === 'street';
    if (s.kind === 'stage') {
      rect(g, x - 2, y - 2, w + 4, h + 4, '#150b07');
      rect(g, x, y, w, h, '#6e4526');
      for (let yy = y + 2; yy < y + h - 2; yy += 9) {
        rect(g, x + 2, yy, w - 4, 8, yy % 18 === 0 ? '#7f5230' : '#75492a');
        rect(g, x + 2, yy, w - 4, 1, '#4a2c19');
      }
      rect(g, x, y, w, 10, '#8a1f22'); rect(g, x, y, w, 2, '#c94a3c'); rect(g, x, y + 8, w, 2, '#5e1418');
      for (let fx = x + 2; fx < x + w - 2; fx += 6) rect(g, fx, y - 3, 3, 4, '#e6ac3e');
      rect(g, x, y + 10, w, 3, '#d49a2a');
      rect(g, x + 4, y + 15, w - 8, 2, '#4a2c19');
      return;
    }
    if (s.kind === 'porch') {
      if (typeof SCENERY !== 'undefined' && SCENERY.porch(g, s)) return;
      rect(g, x - 2, y - 2, w + 4, h + 4, '#150b07');
      rect(g, x, y, w, h, '#9c6c3a');
      for (let yy = y + 2; yy < y + h - 2; yy += 10) {
        rect(g, x + 2, yy, w - 4, 9, yy % 20 === 0 ? '#a7743f' : '#96683a');
        rect(g, x + 2, yy, w - 4, 1, '#5a3a20');
      }
      rect(g, x, y, w, 8, '#b8342c'); rect(g, x, y, w, 2, '#e06a54'); rect(g, x, y + 6, w, 2, '#7a1c18');
      for (let sx = x + 3; sx < x + w - 4; sx += 14) rect(g, sx, y, 6, 8, '#e6d5a3');
      for (let px = x + 8; px < x + w - 4; px += 40) {
        rect(g, px, y - 8, 6, 9, '#150b07'); rect(g, px + 1, y - 7, 4, 8, '#a7743f'); rect(g, px + 1, y - 7, 1, 8, '#d9a55c');
      }
      return;
    }
    if (s.kind === 'balcony') {
      rect(g, x - 2, y - 2, w + 4, h + 4, '#150b07');
      rect(g, x, y, w, h, '#5e3a22');
      for (let yy = y + 2; yy < y + h - 2; yy += 8) {
        rect(g, x + 2, yy, w - 4, 7, yy % 16 === 0 ? '#7a4e2c' : '#6c4325');
        rect(g, x + 2, yy, w - 4, 1, '#3f2515');
      }
      const fromLeft = x < 300;
      const px0 = fromLeft ? x + w - 8 : x + 2;
      rect(g, px0, y, 6, h, '#1d110b'); rect(g, px0 + 1, y, 4, h, '#8a5530'); rect(g, px0 + 1, y, 1, h, '#d49a2a');
      const ry0 = y + h - 8;
      rect(g, x, ry0, w, 6, '#1d110b'); rect(g, x, ry0 + 1, w, 4, '#8a5530'); rect(g, x, ry0 + 1, w, 1, '#d49a2a');
      for (let kx = x + 6; kx < x + w - 4; kx += 14) {
        rect(g, kx, ry0 - 3, 4, 6, '#150b07'); rect(g, kx + 1, ry0 - 2, 2, 4, '#e6ac3e');
      }
      for (let ky = y + 10; ky < y + h - 10; ky += 14) {
        rect(g, fromLeft ? px0 - 3 : px0 + 4, ky, 4, 4, '#150b07');
      }
      return;
    }
    if (s.kind === 'pillar') {
      rect(g, x + 3, y + h, w, 4, 'rgba(0,0,0,0.22)');
      rect(g, x + 1, y + 1, w, h, '#150b07');
      rect(g, x + 3, y + 3, w - 4, h - 4, st ? '#a37a4c' : '#8a5530');
      rect(g, x + 5, y + 5, w - 8, h - 8, st ? '#b8905e' : '#9c6238');
      rect(g, x + 5, y + 5, 2, h - 8, st ? '#d0a878' : '#c98f4e');
      rect(g, x + 3, y + 3, w - 4, 3, st ? '#d0a878' : '#c98f4e');
      rect(g, x + 3, y + h - 6, w - 4, 3, '#5a3a20');
      rect(g, x + w / 2 - 1, y + h / 2 - 1, 3, 3, '#3a2214');
      return;
    }
    // muro interno (ala, corridoio, angolo cieco)
    rect(g, x + 4, y + h, w, 5, 'rgba(0,0,0,0.22)');
    rect(g, x - 2, y - 2, w + 4, h + 4, '#150b07');
    if (wallTex(g, theme, x, y, w, h)) {
      rect(g, x, y + h - 6, w, 6, 'rgba(12,6,4,0.45)');
      rect(g, x + w - 6, y, 6, h, 'rgba(12,6,4,0.3)');
      rect(g, x, y, w, 3, st ? '#8a6a44' : '#6e4024');
    } else if (st) {
      rect(g, x, y, w, h, '#5c422c');
      rect(g, x, y + h - 6, w, 6, '#3e2c1c');
      rect(g, x + w - 6, y, 6, h, '#4c3622');
      for (let yy = y + 6; yy < y + h - 4; yy += 10) {
        rect(g, x, yy, w, 1, '#463220');
        for (let xx = x + ((yy / 10) % 2 ? 0 : 8); xx < x + w - 2; xx += 16) rect(g, xx, yy, 1, Math.min(9, y + h - 6 - yy), '#463220');
      }
      rect(g, x, y, w, 3, '#8a6a44');
    } else {
      rect(g, x, y, w, h, '#3e2416');
      rect(g, x, y + h - 6, w, 6, '#26140e');
      rect(g, x + w - 6, y, 6, h, '#2e1a10');
      for (let xx = x + 10; xx < x + w - 4; xx += 16) {
        rect(g, xx, y + 2, 1, h - 8, '#22120c');
        rect(g, xx + 1, y + 2, 1, h - 8, 'rgba(255,220,170,0.08)');
      }
      rect(g, x, y, w, 3, '#6e4024');
    }
    rect(g, x + 3, y + 4, 2, 2, '#d49a2a'); rect(g, x + w - 5, y + 4, 2, 2, '#d49a2a');
  }

  // muro interno dagli sprite: la cima si ripete sopra, la facciata sta in basso
  function paintWallSprite(g, s, theme) {
    if (typeof SCENERY === 'undefined') return false;
    const t = theme === 'street' ? 'strada' : 'saloon';
    const top = SCENERY.get('muro_cima_' + t), face = SCENERY.get('muro_fronte_' + t);
    if (!top || !face) return false;
    const x = Math.round(s.x), y = Math.round(s.y), w = Math.round(s.w), h = Math.round(s.h);
    const fh = Math.min(h, 24), tile = (img, dx, dy, dw, dh, th, srcH = img.height) => {
      const tw = img.width * th / srcH;
      g.save(); g.beginPath(); g.rect(dx, dy, dw, dh); g.clip();
      for (let yy = dy; yy < dy + dh; yy += th) for (let xx = dx; xx < dx + dw; xx += tw) g.drawImage(img, 0, 0, img.width, srcH, xx, yy, tw + 0.3, th + 0.3);
      g.restore();
    };
    g.save(); g.globalAlpha = 0.3; rect(g, x + 3, y + 5, w, h, '#140b07'); g.restore();
    rect(g, x - 1, y - 1, w + 2, h + 2, '#1d110b');
    // della cima solo le assi (senza il bordo), altrimenti ripetendola vengono righe
    if (h > fh) { tile(top, x, y, w, h - fh, 14, 42); rect(g, x, y + h - fh - 2, w, 2, 'rgba(255,220,170,0.22)'); }
    tile(face, x, y + h - fh, w, fh, fh);
    rect(g, x, y, 1, h - fh, 'rgba(255,220,170,0.14)');
    return true;
  }

  // blocchi piccoli o bassi: coperture vere invece di un pezzo di muro
  function paintCoverSprite(g, s, theme) {
    const small = s.w <= 80 && s.h <= 80, low = s.h <= 40 && s.w > 80;
    if ((!small && !low) || s.h > s.w * 1.8 || typeof SCENERY === 'undefined') return false;
    const st = theme === 'street';
    // saloon: le file diventano barricate intere, in proporzione (mai tirate)
    // le file lunghe nella meta bassa sono panca e casse, per non ripetere lo stesso bancone
    if (low && !st && s.w > 120 && s.y > (A.y0 + A.y1) / 2) {
      const bench = Math.round(s.w * 2 / 3);
      return paintCoverSprite(g, { x: s.x, y: s.y, w: bench, h: s.h }, theme) && paintCoverSprite(g, { x: s.x + bench, y: s.y, w: s.w - bench, h: s.h }, theme);
    }
    if (low && !st) {
      const bar = SCENERY.get(s.w > 120 ? 'cop_banco_lungo' : ['cop_banco_corto', 'cop_panca', 'cop_catasta'][Math.floor((s.y - A.y0) / 42) % 3]);
      if (bar) {
        const bh = s.w * bar.height / bar.width;
        g.save(); g.globalAlpha = 0.28; rect(g, s.x + 3, s.y + 5, s.w, s.h, '#140b07'); g.restore();
        g.drawImage(bar, s.x, s.y + s.h - bh, s.w, bh);
        return true;
      }
    }
    const id = small ? (st ? 'cop_pietra' : 'cop_casse') : (st && Math.round(s.x + s.y) % 2 ? 'cop_sacchi' : 'cop_assi');
    const img = SCENERY.get(id);
    if (!img) return false;
    const h = s.h + 12, n = Math.max(1, Math.round(s.w / (h * img.width / img.height))), w = s.w / n;
    g.save(); g.globalAlpha = 0.28; rect(g, s.x + 3, s.y + 5, s.w, s.h, '#140b07'); g.restore();
    for (let i = 0; i < n; i++) g.drawImage(img, s.x + i * w, s.y + s.h - h, w, h);
    return true;
  }

  function paintSolids(g, solids, theme, rand) {
    if (!solids || !solids.length) return;
    const sorted = solids.slice().sort(function (a, b) { return a.y - b.y; });
    for (const s of sorted) if (s.kind !== 'void' && !paintCoverSprite(g, s, theme) && !paintWallSprite(g, s, theme)) paintSolidBlock(g, s, theme, rand);
  }

  // angolo mancante delle stanze a L: fuori dalla stanza, stesso buio e stessa cornice dei muri
  function paintVoid(g, solids, theme, rw, rh) {
    const st = theme === 'street';
    const trim = st ? '#94794a' : '#9a6234', trimHi = st ? '#d4b074' : '#e6aa5c';
    for (const s of solids) {
      if (s.kind !== 'void') continue;
      const left = s.x <= A.x0;
      const x = left ? 0 : s.x, w = left ? s.x + s.w : rw - s.x, h = rh - s.y;
      rect(g, x, s.y, w, h, st ? '#1e1712' : '#1b0e0a');
      if (wallTex(g, theme, x, s.y, w, h)) rect(g, x, s.y, w, h, 'rgba(12,6,4,0.62)');
      const side = left ? x + w - 5 : x;
      rect(g, side, s.y, 5, s.h, '#120a08');
      rect(g, side + (left ? 0 : 1), s.y, 4, s.h, trim);
      rect(g, side + 2, s.y, 1, s.h, trimHi);
      rect(g, x, s.y, w, 5, '#120a08');
      rect(g, x, s.y + 1, w, 3, trim);
      rect(g, x, s.y + 2, w, 1, trimHi);
    }
  }

  // segni a terra: pochi, sparsi, sotto a tutto
  const DECALS = {
    saloon: ['dec_macchia', 'dec_carte', 'dec_assi', 'dec_bossoli', 'dec_segatura', 'dec_orme'],
    street: ['dec_orme', 'dec_solchi', 'dec_crepe', 'dec_sassi', 'dec_ciuffo', 'dec_bossoli'],
  };
  function paintDecals(g, room) {
    if (typeof SCENERY === 'undefined') return;
    const rand = rng(((room.seed ^ 0x2f6b) >>> 0) || 1);
    const ids = DECALS[room.theme] || DECALS.street;
    const want = 3 * (room.sx || 1) * (room.sy || 1) + Math.floor(rand() * 3);
    const placed = [];
    for (let t = 0; t < 90 && placed.length < want; t++) {
      const id = ids[Math.floor(rand() * ids.length)];
      const x = A.x0 + 40 + rand() * (A.x1 - A.x0 - 80), y = A.y0 + 30 + rand() * (A.y1 - A.y0 - 56);
      const mirror = rand() < 0.5;
      if (placed.some(function (p) { return Math.hypot(p.x - x, p.y - y) < 90; })) continue;
      if (room.solids.some(function (s) { return x > s.x - 26 && x < s.x + s.w + 26 && y > s.y - 16 && y < s.y + s.h + 16; })) continue;
      placed.push({ x: x, y: y });
      const img = SCENERY.get(id);
      if (!img) continue;
      const w = img.width / 3, h = img.height / 3;
      g.save();
      g.globalAlpha = 0.9;
      g.translate(Math.round(x), Math.round(y));
      if (mirror) g.scale(-1, 1);
      g.drawImage(img, -w / 2, -h / 2, w, h);
      if (id === 'dec_orme') g.drawImage(img, -w / 2, -h / 2, w, h); // le orme sono tenui: due passate
      g.restore();
    }
  }

  // tappeto del saloon: passatoia, tondo al centro o niente, cosi le stanze non sembrano tutte uguali
  function rugOf(room) {
    if (room.arena) return 'runner';
    const r = rng(((room.seed ^ 0x77) >>> 0) || 1);
    r();
    const v = r();
    if (v < 0.3 && (room.sx || 1) === 1 && (room.sy || 1) === 1) return 'runner';
    return v < 0.65 ? 'round' : 'none';
  }
  function paintRoundRug(g) {
    const img = typeof SCENERY !== 'undefined' && SCENERY.get('dec_tappeto');
    if (!img) return;
    const w = img.width / 3, h = img.height / 3;
    g.drawImage(img, Math.round((A.x0 + A.x1 - w) / 2), Math.round((A.y0 + A.y1 - h) / 2), w, h);
  }

  function paintArenaMark(g, room, rand) {
    // emblema a terra delle arene dei boss, sotto arredi e muri
    const cx = room.w / 2, cy = 44 + 294 / 2;
    const pal = room.arena === 'gola' ? ['#7a5a32', '#c98f4e'] : room.arena === 'confine' ? ['#3a2a4a', '#8a6a9a'] : room.arena === 'tesoro' ? ['#1e3a44', '#5a9aaa'] : ['#5a3a22', '#c99a4e'];
    g.save();
    g.globalAlpha = 0.55;
    // anello esterno tratteggiato
    for (let i = 0; i < 28; i++) {
      const a = i / 28 * TAU;
      rect(g, Math.round(cx + Math.cos(a) * 120) - 2, Math.round(cy + Math.sin(a) * 86) - 1, 4, 2, pal[1]);
    }
    // anello interno
    g.globalAlpha = 0.38;
    g.strokeStyle = pal[1]; g.lineWidth = 2;
    g.beginPath(); g.ellipse(cx, cy, 92, 64, 0, 0, TAU); g.stroke();
    g.globalAlpha = 0.3;
    g.beginPath(); g.ellipse(cx, cy, 64, 44, 0, 0, TAU); g.stroke();
    // simbolo al centro
    if (room.arena === 'gola') {
      g.strokeStyle = pal[1]; g.lineWidth = 3; g.globalAlpha = 0.4;
      for (let k = 0; k < 2; k++) { g.beginPath(); g.arc(cx, cy, 26 + k * 14, k * 0.9, k * 0.9 + 2.4); g.stroke(); }
    } else if (room.arena === 'confine') {
      g.strokeStyle = pal[1]; g.lineWidth = 2; g.globalAlpha = 0.45;
      g.beginPath(); g.moveTo(cx, cy - 30); g.lineTo(cx + 12, cy + 20); g.lineTo(cx - 12, cy + 20); g.closePath(); g.stroke();
      g.beginPath(); g.moveTo(cx - 4, cy - 8); g.lineTo(cx + 4, cy - 8); g.moveTo(cx, cy - 14); g.lineTo(cx, cy + 6); g.stroke();
    } else if (room.arena === 'tesoro') {
      g.fillStyle = pal[1]; g.globalAlpha = 0.4;
      g.beginPath(); g.moveTo(cx, cy - 26); g.lineTo(cx + 22, cy + 16); g.lineTo(cx, cy + 4); g.lineTo(cx - 22, cy + 16); g.closePath(); g.fill();
    } else {
      g.fillStyle = pal[1]; g.globalAlpha = 0.45;
      for (let k = 0; k < 4; k++) {
        const a = k * Math.PI / 2 + Math.PI / 4;
        rect(g, Math.round(cx + Math.cos(a) * 34) - 2, Math.round(cy + Math.sin(a) * 24) - 2, 4, 4, pal[1]);
      }
      rect(g, Math.round(cx) - 2, Math.round(cy) - 2, 4, 4, pal[1]);
    }
    g.restore();
  }

  function buildBackground(room) {
    const rw = room.w || W, rh = room.h || H;
    const c = document.createElement('canvas');
    c.width = rw * RS; c.height = rh * RS;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.scale(RS, RS);
    const rand = rng(room.seed);
    if (room.theme === 'saloon') {
      const rug = rugOf(room);
      paintSaloonFloor(g, rand, rw, rh, rug !== 'runner');
      if (rug === 'round') paintRoundRug(g);
      paintDecals(g, room);
      if (room.arena) paintArenaMark(g, room, rand);
      paintSolids(g, room.solids, 'saloon', rand);
      paintDrapes(g, room.drapes, 'saloon', rand);
      paintProps(g, room.props || []);
      paintFacade(g, 'saloon', rand, rw);
      if (room.north === false) paintNorthWall(g, 'saloon', rand, rw);
      paintWalls(g, 'saloon', rand, rw, rh);
    } else {
      paintStreetFloor(g, rand, rw, rh);
      paintDecals(g, room);
      if (room.arena) paintArenaMark(g, room, rand);
      paintSolids(g, room.solids, 'street', rand);
      paintDrapes(g, room.drapes, 'street', rand);
      paintProps(g, room.props || []);
      paintFacade(g, 'street', rand, rw);
      if (room.north === false) paintNorthWall(g, 'street', rand, rw);
      paintWalls(g, 'street', rand, rw, rh);
    }
    paintVoid(g, room.solids, room.theme, rw, rh);
    return c;
  }

  // ---------------- sfondo del titolo: tramonto nel deserto ----------------
  function buildTitleBackground() {
    const c = document.createElement('canvas');
    c.width = W * RS; c.height = H * RS;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.scale(RS, RS);
    const rand = rng(20261220);
    // cielo a fasce con dithering
    const bands = ['#120e26', '#1b1436', '#2a1844', '#401c4a', '#5e2248', '#822844', '#a8323a', '#cc442e', '#e8662a', '#f68c30', '#ffb040', '#ffd060'];
    const bot = 214, bh = bot / bands.length;
    for (let i = 0; i < bands.length; i++) {
      const y0 = Math.round(i * bh), y1 = Math.round((i + 1) * bh);
      rect(g, 0, y0, W, y1 - y0, bands[i]);
      if (i > 0) {
        const prev = bands[i - 1];
        for (let x = (i % 2) * 2; x < W; x += 4) rect(g, x, y0, 2, 1, prev);
        for (let x = ((i + 1) % 2) * 2; x < W; x += 4) rect(g, x, y0 + 1, 2, 1, prev);
      }
    }
    // stelle in alto
    for (let i = 0; i < 46; i++) {
      const sx = Math.floor(rand() * W), sy = Math.floor(rand() * 70);
      rect(g, sx, sy, 1, 1, rand() < 0.3 ? '#fff3c4' : 'rgba(255,240,200,0.55)');
    }
    // sole basso a sinistra
    const sunX = 132, sunY = 156, sunR = 60;
    g.save(); g.globalAlpha = 0.14; ell(g, sunX, sunY, sunR + 36, sunR + 36, '#ffd76a'); g.restore();
    g.save(); g.globalAlpha = 0.20; ell(g, sunX, sunY, sunR + 18, sunR + 18, '#ffc24a'); g.restore();
    ell(g, sunX, sunY, sunR + 2, sunR + 2, '#ffb63c');
    ell(g, sunX, sunY, sunR, sunR, '#ffd05a');
    ell(g, sunX, sunY, sunR - 8, sunR - 8, '#ffe07a');
    ell(g, sunX, sunY, sunR - 22, sunR - 22, '#fff0a8');
    ell(g, sunX, sunY, sunR - 38, sunR - 38, '#fff8d4');
    // nuvole a strisce che tagliano il sole
    const clouds = [[36, 132, 150, 5, '#7a2844'], [70, 148, 190, 4, '#8e2c42'], [20, 170, 120, 4, '#a8323a'], [150, 186, 170, 3, '#c23a32'], [300, 118, 140, 4, '#5e2248'], [420, 96, 170, 4, '#401c4a'], [470, 140, 130, 3, '#822844'], [360, 160, 110, 3, '#a8323a']];
    for (const cl of clouds) {
      rect(g, cl[0], cl[1], cl[2], cl[3], cl[4]);
      rect(g, cl[0] + 14, cl[1] - 2, cl[2] - 40, 2, cl[4]);
      rect(g, cl[0] + 30, cl[1] + cl[3], cl[2] - 70, 1, cl[4]);
    }
    // avvoltoi lontani
    for (const b of [[250, 74, 5], [286, 62, 4], [520, 70, 4]]) {
      rect(g, b[0] - b[2], b[1] - 1, b[2], 1, '#1a1020'); rect(g, b[0] + 1, b[1] - 1, b[2], 1, '#1a1020');
      rect(g, b[0] - 1, b[1], 3, 1, '#1a1020');
    }
    // mesa lontane
    const far = '#4a1c40', farHi = '#6e2a48';
    for (const m of [[-10, 196, 120, 22], [96, 188, 70, 30], [150, 200, 90, 18], [250, 194, 110, 24], [340, 202, 80, 16], [430, 190, 120, 28], [540, 198, 120, 22]]) {
      rect(g, m[0], m[1], m[2], m[3], far);
      rect(g, m[0] + 6, m[1] - 2, m[2] - 16, 2, far);
      rect(g, m[0] + 2, m[1], m[2] - 6, 2, farHi);
    }
    // mesa vicine
    const near = '#2e1228', nearHi = '#4a1a34';
    for (const m of [[-20, 204, 150, 20], [180, 208, 120, 16], [520, 204, 150, 20]]) {
      rect(g, m[0], m[1], m[2], m[3], near);
      rect(g, m[0] + 8, m[1] - 3, m[2] - 24, 3, near);
      rect(g, m[0] + 4, m[1], m[2] - 10, 2, nearHi);
    }
    // terra
    rect(g, 0, 212, W, H - 212, '#5a2a22');
    for (let i = 0; i < 12; i++) {
      const y = 214 + i * 12;
      rect(g, 0, y, W, 12, i % 2 ? 'rgba(30,12,14,0.10)' : 'rgba(255,150,70,0.05)');
    }
    // sentiero di luce del sole
    for (let i = 0; i < 26; i++) {
      const k = i / 25;
      const half = Math.round(26 + k * 120);
      const cx = Math.round(132 + k * 90);
      g.save(); g.globalAlpha = 0.16 * (1 - k * 0.75);
      rect(g, cx - half, 214 + i * 5, half * 2, 5, '#ffb050');
      g.restore();
    }
    // ciuffi e sassi sul terreno
    for (let i = 0; i < 90; i++) {
      const px = Math.floor(rand() * W), py = 218 + Math.floor(rand() * 138);
      if (rand() < 0.5) rect(g, px, py, 2 + Math.floor(rand() * 4), 1, 'rgba(255,170,90,0.16)');
      else rect(g, px, py, 1 + Math.floor(rand() * 3), 1, 'rgba(24,10,12,0.35)');
    }
    // citta' in silhouette sull'orizzonte (a destra)
    const sil = '#1e0d18', silHi = '#3a1828';
    // saloon
    rect(g, 432, 176, 112, 40, sil);
    rect(g, 426, 170, 124, 8, sil);
    rect(g, 438, 164, 100, 8, sil);
    rect(g, 444, 158, 88, 8, sil);
    rect(g, 426, 170, 124, 2, silHi);
    rect(g, 438, 164, 100, 2, silHi);
    rect(g, 444, 158, 88, 2, silHi);
    // finestre accese
    for (const wx of [450, 514]) {
      rect(g, wx, 182, 14, 14, '#ffb63c'); rect(g, wx + 1, 183, 12, 5, '#ffe07a'); rect(g, wx + 6, 182, 2, 14, sil);
      g.save(); g.globalAlpha = 0.18; ell(g, wx + 7, 189, 16, 14, '#ffc24a'); g.restore();
    }
    // porta con luce
    rect(g, 484, 186, 16, 30, '#12080e'); rect(g, 486, 188, 12, 28, '#ffb63c'); rect(g, 488, 190, 8, 26, '#ffe07a');
    // veranda
    rect(g, 432, 204, 112, 3, sil); rect(g, 440, 204, 3, 14, sil); rect(g, 532, 204, 3, 14, sil);
    // insegna
    rect(g, 464, 168, 48, 9, '#12080e'); rect(g, 466, 170, 44, 5, '#ffd76a');
    // case vicine
    rect(g, 560, 192, 70, 24, sil); rect(g, 564, 186, 62, 6, sil); rect(g, 570, 182, 50, 4, sil);
    rect(g, 576, 198, 10, 10, '#ffb63c'); rect(g, 600, 198, 10, 10, '#ffb63c');
    rect(g, 616, 200, 44, 16, sil); rect(g, 620, 196, 36, 4, sil);
    // torre dell'acqua
    rect(g, 396, 172, 26, 20, sil); rect(g, 392, 168, 34, 5, sil); rect(g, 400, 192, 3, 26, sil); rect(g, 415, 192, 3, 26, sil);
    rect(g, 400, 198, 18, 2, sil); rect(g, 404, 206, 10, 2, sil);
    // pali del telegrafo a sinistra
    for (const px of [236, 292, 348]) {
      rect(g, px, 172, 3, 46, sil);
      rect(g, px - 7, 178, 17, 2, sil); rect(g, px - 5, 183, 13, 2, sil);
    }
    for (let i = 0; i < 2; i++) {
      const y0 = 179 + i * 5;
      for (let x = 239; x < 348; x += 2) {
        const yy = y0 + Math.round(Math.sin((x - 239) / 109 * Math.PI) * 5);
        rect(g, x, yy, 2, 1, 'rgba(20,10,18,0.8)');
      }
    }
    // cactus a sinistra
    const cac = '#1a0c14', cacHi = '#3a1a26';
    rect(g, 60, 216, 10, 54, cac); rect(g, 62, 216, 3, 54, cacHi);
    rect(g, 46, 232, 16, 8, cac); rect(g, 46, 222, 8, 18, cac);
    rect(g, 68, 244, 16, 8, cac); rect(g, 78, 232, 8, 20, cac);
    rect(g, 46, 222, 3, 16, cacHi); rect(g, 78, 232, 3, 18, cacHi);
    // erba e cespugli in primo piano
    for (let i = 0; i < 26; i++) {
      const bx = Math.floor(rand() * W), by = 300 + Math.floor(rand() * 56);
      for (let k = 0; k < 5; k++) {
        const dx = (k - 2) * 3;
        line(g, bx + dx * 0.4, by, bx + dx * 1.6, by - 6 - rand() * 6, '#1a0c14', 1);
      }
    }
    // collina in primo piano
    for (let x = 0; x < W; x++) {
      const h = 18 + Math.round(Math.sin(x * 0.012 + 1.2) * 6 + Math.sin(x * 0.031) * 3);
      rect(g, x, H - h, 1, h, '#1c0c14');
    }
    for (let x = 0; x < W; x += 3) {
      const h = 18 + Math.round(Math.sin(x * 0.012 + 1.2) * 6 + Math.sin(x * 0.031) * 3);
      if ((x / 3) % 4 === 0) rect(g, x, H - h, 2, 2, '#3a1a26');
    }
    vignette(g, '#0a0508', 1.2);
    return c;
  }

  function buildMenuBackground(hints) {
    if (hints !== false) return buildTitleBackground();
    const c = document.createElement('canvas');
    c.width = W * RS; c.height = H * RS;
    const g = c.getContext('2d');
    g.imageSmoothingEnabled = false;
    g.scale(RS, RS);
    const rand = rng(20261218);
    const ready = (id) => typeof SCENERY !== 'undefined' && SCENERY.has(id);
    paintSaloonFloor(g, rand, W, H, ready('prop_tappeto'));
    // velo sul pavimento: assi meno contrastate, cosi' staccano personaggi e arredi
    rect(g, A.x0, A.y0, A.x1 - A.x0, A.y1 - A.y0, 'rgba(70,40,25,0.34)');
    paintProps(g, [
      { kind: 'piano', x: 535, y: 70, w: 50, h: 26, seed: 11, art: 'prop_pianoforte' },
      { kind: 'counter', x: 28, y: 120, w: 96, h: 30, side: 'right', seed: 22, art: 'prop_bancone' },
      { kind: 'table', x: 66, y: 206, r: 17, seed: 33, art: 'prop_tavolino' },
      { kind: 'table', x: 134, y: 234, r: 17, seed: 44, art: 'prop_tavolino' },
      { kind: 'barrel', x: 586, y: 216, r: 10, seed: 55 },
      { kind: 'barrel', x: 592, y: 246, r: 10, seed: 66 },
      { kind: 'barrel', x: 34, y: 172, r: 10, seed: 88 },
      { kind: 'crate', x: 528, y: 218, w: 24, h: 24, seed: 77 },
    ].filter((p) => !p.art || !ready(p.art)));
    paintFacade(g, 'saloon', rand);
    paintWalls(g, 'saloon', rand, W, H, false);
    return c;
  }

  // ---------------- porta dinamica (ante a saloon) ----------------
  function drawLeaf(g, x, y, w, h, leftSide, o) {
    rect(g, x, y, w, h, '#1d110b');
    if (w <= 4) return;
    const open = o > 0.5;
    if (typeof SCENERY !== 'undefined' && SCENERY.leaf(g, x, y, w, h, !leftSide)) {
      if (open) rect(g, x, y, w, h, 'rgba(40,18,8,0.28)');
      return;
    }
    const base = open ? '#a06e3c' : '#cf9450';
    const hi = open ? '#bd8a54' : '#eab870';
    rect(g, x + 1, y + 1, w - 2, h - 2, base);
    rect(g, x + 1, y + 1, 2, h - 2, hi);
    rect(g, x + 1, y + 1, w - 2, 1, hi);
    for (let yy = y + 4; yy < y + h - 3; yy += 4) {
      rect(g, x + 3, yy, Math.max(1, w - 5), 1, '#8a5a30');
      rect(g, x + 3, yy + 1, Math.max(1, w - 5), 1, 'rgba(255,236,190,0.28)');
    }
    if (o < 0.2) {
      const ex = leftSide ? x + w - 2 : x + 1;
      rect(g, ex, y + 2, 1, h - 4, '#5a3a20');
    }
  }

  /* door: { openT: 0..1 }  theme non necessario per la geometria */
  function drawDoor(g, door, t) {
    const o = door.openT;
    const spr = typeof SCENERY !== 'undefined' && SCENERY.get(o < 0.5 ? 'porta_chiusa' : 'porta_aperta');
    if (spr) {
      g.drawImage(spr, 280, 12, 80, 32);
      // luce che esce dalla porta aperta
      for (let i = 0; i < 24 && o > 0.01; i++) {
        const k = i / 23, half = Math.round(28 + i * 2.1);
        rect(g, 320 - half, 44 + i * 2, half * 2, 2, 'rgba(255,196,96,' + (0.30 * o * (1 - k * 0.92)).toFixed(3) + ')');
      }
      return;
    }
    // stipiti e architrave in legno dorato (vale per porte su ogni lato)
    rect(g, 280, 13, 80, 7, '#120a08');
    rect(g, 282, 14, 76, 4, '#d9a04a');
    rect(g, 282, 14, 76, 1, '#ffe2a0');
    rect(g, 282, 17, 76, 1, '#24120c');
    rect(g, 282, 19, 10, 25, '#120a08');
    rect(g, 284, 19, 6, 25, '#d9a04a');
    rect(g, 284, 19, 1, 25, '#ffe2a0');
    rect(g, 288, 19, 2, 25, '#24120c');
    rect(g, 348, 19, 10, 25, '#120a08');
    rect(g, 350, 19, 6, 25, '#d9a04a');
    rect(g, 350, 19, 1, 25, '#ffe2a0');
    rect(g, 354, 19, 2, 25, '#24120c');
    // vano
    rect(g, 292, 19, 56, 25, '#140c08');
    if (o > 0.01) {
      // interno illuminato
      g.save();
      g.globalAlpha = Math.min(1, o);
      rect(g, 293, 20, 54, 24, '#3a1f10');
      rect(g, 294, 20, 52, 7, '#ffe9a8');
      rect(g, 294, 27, 52, 9, '#f4b452');
      rect(g, 294, 36, 52, 8, '#b8732e');
      rect(g, 294, 20, 4, 24, '#fff4cc');
      rect(g, 342, 20, 4, 24, '#ffe9a8');
      g.restore();
      // luce che si allarga sul pavimento
      for (let i = 0; i < 24; i++) {
        const k = i / 23;
        const half = Math.round(28 + i * 2.1);
        const a = 0.30 * o * (1 - k * 0.92);
        rect(g, 320 - half, 44 + i * 2, half * 2, 2, 'rgba(255,196,96,' + a.toFixed(3) + ')');
      }
      rect(g, 296, 44, 48, 2, 'rgba(255,236,170,' + (0.5 * o).toFixed(3) + ')');
      // scintille che salgono nella luce
      for (let i = 0; i < 6; i++) {
        const sx = 300 + i * 8 + Math.round(Math.sin(t * 1.7 + i * 2.1) * 3);
        const sy = 25 + Math.round((Math.sin(t * 2.3 + i * 1.3) + 1) * 6);
        const a = 0.35 + 0.35 * Math.sin(t * 5 + i * 2);
        g.save(); g.globalAlpha = Math.max(0, a) * o;
        rect(g, sx, sy, 1, 2, '#fff6d0');
        g.restore();
      }
    }
    // ante che si aprono verso l'interno
    const lw = Math.round(28 - o * 22);
    const ly = 20, lh = 24;
    drawLeaf(g, 292, ly, lw, lh, true, o);
    drawLeaf(g, 348 - lw, ly, lw, lh, false, o);
    // asse inchiodata (si stacca quando la stanza è libera)
    if (o < 0.55) {
      g.save();
      g.globalAlpha = Math.max(0, 1 - o / 0.55);
      const ox = Math.round(o * 130), oy = Math.round(o * 95);
      for (let i = 0; i < 5; i++) {
        const px = 283 + i * 15 + ox, py = 25 + i * 2 + oy;
        rect(g, px, py, 16, 7, '#1d110b');
        rect(g, px + 1, py + 1, 14, 5, '#b07c3c');
        rect(g, px + 1, py + 1, 14, 1, '#d9a55c');
        rect(g, px + 2, py + 3, 2, 2, '#3a2214');
        if (i % 2 === 1) rect(g, px + 11, py + 3, 2, 2, '#3a2214');
      }
      g.restore();
    }
  }

  /* porta sui lati: x e' il filo del muro, out = -1 a sinistra, +1 a destra */
  // porta nel muro sottile (in basso e ai lati): nel disegno il "fuori" sta in basso, ang la gira sul suo muro
  function drawThinDoor(g, x, y, ang, openT) {
    const spr = typeof SCENERY !== 'undefined' && SCENERY.get(openT < 0.5 ? 'porta_sottile_chiusa' : 'porta_sottile_aperta');
    if (!spr) return false;
    const h = 80 * spr.height / spr.width;
    g.save();
    g.translate(x, y);
    g.rotate(ang);
    if (openT >= 0.5) {
      rect(g, -27, -2, 54, h, '#3a1f10');
      rect(g, -27, h * 0.3, 54, h * 0.35, '#b8732e');
      rect(g, -27, h * 0.62, 54, h * 0.3, '#f4b452');
    }
    g.drawImage(spr, -40, -3, 80, h);
    // luce che entra nella stanza
    for (let i = 0; i < 12 && openT > 0.01; i++) {
      rect(g, -27 - i, -5 - i * 2, (27 + i) * 2, 2, 'rgba(255,196,96,' + (0.26 * openT * (1 - i / 12)).toFixed(3) + ')');
    }
    g.restore();
    return true;
  }

  function drawSideDoor(g, x, y, out, openT, t) {
    g.save();
    g.translate(x, y); g.rotate(out < 0 ? -Math.PI / 2 : Math.PI / 2); g.scale(1, 0.5); g.translate(-320, -44);
    drawDoor(g, { openT: openT }, t);
    g.restore();
  }

  // ---------------- effetti pre-renderizzati ----------------
  function makeFlashFrames() {
    const frames = [];
    const specs = [
      { fx: 11, fy: 5, vx: 3.2, vy: 11, wx: 4.6, wy: 2.3 },
      { fx: 9, fy: 4, vx: 2.6, vy: 9, wx: 3.6, wy: 1.9 },
      { fx: 7, fy: 3, vx: 2.0, vy: 6.5, wx: 2.8, wy: 1.5 },
    ];
    for (const s of specs) {
      const c = document.createElement('canvas'); c.width = 36 * RS; c.height = 30 * RS;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false; g.scale(RS, RS);
      // alone arancione
      diamond(g, 13, 15, s.fx + 1, '#e8761e');
      diamond(g, s.fx - 1, 15, s.fy, '#e8761e');
      diamond(g, 11, 15, 3, 13, '#f08a2a');
      // nucleo giallo
      diamond(g, 12, 15, s.fx - 2, '#ffd24a');
      diamond(g, s.fx - 2, 15, s.fy - 1, '#ffd24a');
      diamond(g, 11, 15, 1.5, 9, '#ffe36a');
      // bianco
      diamond(g, 11, 15, s.wx, '#fff6d0');
      diamond(g, 10, 15, s.wy, '#fff6d0');
      rect(g, 9, 14, 4, 3, '#ffffff');
      frames.push(c);
    }
    return frames;
  }

  function makeTumbleFrames() {
    const frames = [];
    for (let f = 0; f < 4; f++) {
      const c = document.createElement('canvas'); c.width = 22 * RS; c.height = 22 * RS;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false; g.scale(RS, RS);
      const pts = [];
      const N = 20;
      for (let k = 0; k < N; k++) {
        const a = k / N * TAU + f * 0.5;
        const rad = 5.2 + 1.6 * Math.sin(k * 2.3 + f * 1.7);
        const px = 11 + Math.cos(a) * rad, py = 11 + Math.sin(a) * rad;
        pts.push([px, py]);
        rect(g, px, py, 2, 2, k % 3 === 0 ? '#e0bb7a' : (k % 3 === 1 ? '#b8863f' : '#8a6234'));
      }
      for (let k = 0; k < 7; k++) {
        const a = pts[k * 3 % N], b = pts[(k * 5 + 3 + f) % N];
        line(g, a[0], a[1], b[0], b[1], k % 2 ? '#a87a40' : '#8a6234', 1);
      }
      // centro intrecciato
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * TAU + f * 0.8;
        rect(g, 11 + Math.cos(a) * 2.2, 11 + Math.sin(a) * 2.2, 1, 1, '#c79a56');
      }
      frames.push(c);
    }
    return frames;
  }

  const flashes = makeFlashFrames();
  const tumble = makeTumbleFrames();

  // cappello in volo (particella) disegnato con primitive
  function drawLooseHat(g, x, y, spin, flip, pal) {
    // flip: 0..1 schiacciamento per simulare la rotazione
    const rx = Math.round(8.5 * (1 - Math.abs(flip) * 0.55));
    const ry = 7;
    ell(g, x, y, rx + 1.2, ry + 1.2, pal.hatOut);
    ell(g, x, y, rx, ry - 0.8, pal.hat);
    ell(g, x - 1, y - 1, Math.max(1, rx - 3), ry - 3, pal.hatHi);
    ell(g, x, y, Math.max(1, rx * 0.55), Math.max(1, ry * 0.5), pal.hatOut);
    ell(g, x, y, Math.max(1, rx * 0.42), Math.max(1, ry * 0.4), pal.band);
    rect(g, x + Math.round(Math.sin(spin) * 2), y - 1, 2, 1, pal.hatGold);
  }

  // ---------------- coyote (vista dall'alto) ----------------
  function drawDog(g, s, P) {
    const aim = s.aim, ax = Math.cos(aim), ay = Math.sin(aim);
    const px = -ay, py = ax;
    const moving = !!s.moving;
    const stride = moving ? Math.sin(s.walk * 1.6) * 2.6 : 0;
    const bob = moving ? (Math.sin(s.walk * 3.2) > 0.2 ? 1 : 0) : 0;
    const tw = Math.sin((s.t || 0) * 9) * 1.5;
    ell(g, -ax * 12 + px * tw, -ay * 12 + py * tw, 2.4, 2.0, P.out);
    ell(g, -ax * 12 + px * tw, -ay * 12 + py * tw, 1.6, 1.3, P.fur);
    for (let i = 0; i < 4; i++) {
      const front = i < 2 ? 1 : -1, side = i % 2 ? 1 : -1;
      const off = stride * front * side;
      const lx = ax * (front * 3.4 + off) + px * side * 4.2;
      const ly = ay * (front * 3.4 + off) + py * side * 4.2;
      ell(g, lx, ly + 1.6, 2.2, 1.8, P.out);
      ell(g, lx, ly + 1.6, 1.5, 1.2, P.furDk);
    }
    ell(g, -ax * 2, -ay * 2 - bob * 0.5, 7.6, 6.0, P.out);
    ell(g, ax * 2.6, ay * 2.6 - bob * 0.5, 7.0, 5.6, P.out);
    ell(g, -ax * 2, -ay * 2, 6.6, 5.0, P.fur);
    ell(g, ax * 2.6, ay * 2.6, 6.0, 4.6, P.fur);
    ell(g, -ax * 1, -ay * 1 + 1, 4.6, 3.2, P.furDk);
    ell(g, ax * 3.4, ay * 3.4 - 0.6, 4.0, 3.0, P.furHi);
    const hx = ax * 8.4, hy = ay * 8.4 - bob * 0.5;
    ell(g, hx, hy, 5.2, 4.6, P.out);
    ell(g, hx, hy, 4.2, 3.6, P.fur);
    ell(g, hx + ax * 3.4, hy + ay * 3.4, 3.0, 2.6, P.out);
    ell(g, hx + ax * 3.4, hy + ay * 3.4, 2.2, 1.8, P.belly);
    ell(g, hx + ax * 5.2, hy + ay * 5.2, 1.2, 1.1, P.nose);
    for (const sd of [-1, 1]) {
      const ex = hx - ax * 1.2 + px * sd * 3.8, ey = hy - ay * 1.2 + py * sd * 3.8;
      ell(g, ex, ey, 2.2, 1.8, P.out);
      ell(g, ex, ey, 1.5, 1.2, P.furDk);
    }
    const mad = s.mad || s.state === 'windup' || s.state === 'pounce';
    const ec = mad ? P.eyeMad : P.eye;
    rect(g, hx + ax * 2.6 + px * 1.6 - 0.5, hy + ay * 2.6 + py * 1.6 - 0.5, 2, 2, ec);
    rect(g, hx + ax * 2.6 - px * 1.6 - 0.5, hy + ay * 2.6 - py * 1.6 - 0.5, 2, 2, ec);
  }

  // ---------------- bruto con corna (vista dall'alto) ----------------
  function drawBrute(g, s, P) {
    const aim = s.aim, ax = Math.cos(aim), ay = Math.sin(aim);
    const px = -ay, py = ax;
    const moving = !!s.moving;
    const stride = moving ? Math.sin(s.walk) * 3.4 : 0;
    const bob = moving ? (Math.sin(s.walk * 2) > 0.2 ? 1 : 0) : 0;
    ell(g, px * 4.6 + ax * stride, py * 4.6 + ay * stride + 2.6, 3.4, 2.6, P.out);
    ell(g, px * 4.6 + ax * stride, py * 4.6 + ay * stride + 2.6, 2.4, 1.8, P.hoof);
    ell(g, -px * 4.6 - ax * stride, -py * 4.6 - ay * stride + 2.6, 3.4, 2.6, P.out);
    ell(g, -px * 4.6 - ax * stride, -py * 4.6 - ay * stride + 2.6, 2.4, 1.8, P.hoof);
    const bx = -ax * 1.2, by = -ay * 1.2 - bob * 0.5;
    ell(g, bx, by, 11.6, 10.4, P.out);
    ell(g, bx, by, 10.4, 9.2, P.hide);
    ell(g, bx + 1.6, by + 1.6, 8.0, 6.8, P.hideDk);
    ell(g, bx - 1.8, by - 1.8, 6.6, 5.4, P.hideHi);
    ell(g, bx + ax * 2.2, by + ay * 2.2, 8.6, 7.2, P.out);
    ell(g, bx + ax * 2.2, by + ay * 2.2, 7.6, 6.2, P.cloth);
    ell(g, bx + ax * 2.2 - ax * 1.4, by + ay * 2.2 - ay * 1.4, 5.4, 4.2, P.clothHi);
    ell(g, bx + ax * 3.0, by + ay * 3.0 + 1.2, 4.4, 3.4, P.clothDk);
    const hx = bx + ax * 5.4, hy = by + ay * 5.4;
    ell(g, hx, hy, 6.2, 5.4, P.out);
    ell(g, hx, hy, 5.2, 4.4, P.hide);
    ell(g, hx - ax * 0.8 - px * 0.8, hy - ay * 0.8 - py * 0.8, 3.0, 2.4, P.hideHi);
    for (const sd of [-1, 1]) {
      const c1x = hx + ax * 0.6 + px * sd * 5.6, c1y = hy + ay * 0.6 + py * sd * 5.6;
      const c2x = hx + ax * 4.4 + px * sd * 8.4, c2y = hy + ay * 4.4 + py * sd * 8.4;
      ell(g, c1x, c1y, 3.2, 2.8, P.out);
      ell(g, c2x, c2y, 2.8, 2.4, P.out);
      ell(g, c1x, c1y, 2.3, 1.9, P.hornDk);
      ell(g, c2x, c2y, 1.9, 1.5, P.horn);
      rect(g, c2x - 0.5, c2y - 0.5, 1.5, 1.5, '#fff6e0');
    }
    const eye = s.windup ? '#fff0a8' : P.eye;
    rect(g, hx + ax * 3.6 + px * 1.8 - 0.5, hy + ay * 3.6 + py * 1.8 - 0.5, 2, 2, eye);
    rect(g, hx + ax * 3.6 - px * 1.8 - 0.5, hy + ay * 3.6 - py * 1.8 - 0.5, 2, 2, eye);
    ell(g, hx + ax * 5.2, hy + ay * 5.2, 1.6, 1.4, P.out);
    ell(g, hx + ax * 5.2, hy + ay * 5.2, 0.9, 0.8, P.clothHi);
  }

  // ---------------- cavaliere a cavallo (vista dall'alto) ----------------
  function drawRider(g, s, P, HP) {
    const aim = s.aim, ax = Math.cos(aim), ay = Math.sin(aim);
    const px = -ay, py = ax;
    const moving = !!s.moving;
    const stride = moving ? Math.sin(s.walk) * 4.6 : 0;
    const bob = moving ? (Math.sin(s.walk * 2) > 0.2 ? 1 : 0) : 0;
    // zampe del cavallo
    for (let i = 0; i < 4; i++) {
      const front = i < 2 ? 1 : -1, side = i % 2 ? 1 : -1;
      const off = stride * front * side;
      const lx = ax * (front * 7.4 + off) + px * side * 5.2;
      const ly = ay * (front * 7.4 + off) + py * side * 5.2 + 2.2;
      ell(g, lx, ly, 2.8, 2.2, HP.out);
      ell(g, lx, ly, 2.0, 1.5, HP.hoof);
    }
    // coda
    const tw = Math.sin((s.t || 0) * 8) * 2.2;
    ell(g, -ax * 15 + px * tw, -ay * 15 + py * tw, 3.2, 2.6, HP.out);
    ell(g, -ax * 15 + px * tw, -ay * 15 + py * tw, 2.2, 1.7, HP.mane);
    // corpo del cavallo
    const bx = 0, by = -bob * 0.5;
    ell(g, bx, by, 15.6, 12.4, HP.out);
    ell(g, bx, by, 14.4, 11.2, HP.hide);
    ell(g, bx + 2.0, by + 2.0, 11.2, 8.4, HP.hideDk);
    ell(g, bx - 1.8, by - 1.8, 10.0, 7.4, HP.hideHi);
    // zampe anteriori e collo
    const nx = ax * 8.4, ny = ay * 8.4 - bob * 0.5;
    ell(g, nx, ny, 8.0, 6.4, HP.out);
    ell(g, nx, ny, 6.8, 5.2, HP.hide);
    // testa del cavallo
    const hx = ax * 15.6, hy = ay * 15.6 - bob * 0.5;
    ell(g, hx, hy, 6.0, 5.0, HP.out);
    ell(g, hx, hy, 5.0, 4.0, HP.hide);
    ell(g, hx + ax * 3.8, hy + ay * 3.8, 3.6, 3.0, HP.out);
    ell(g, hx + ax * 4.2, hy + ay * 4.2, 2.8, 2.2, HP.hideHi);
    ell(g, hx + ax * 5.8, hy + ay * 5.8, 1.4, 1.2, HP.out);
    // criniera e orecchie
    for (let k = 1; k <= 3; k++) {
      const mx2 = nx - ax * (k * 3.4), my2 = ny - ay * (k * 3.4);
      ell(g, mx2, my2, 3.0, 2.4, HP.out);
      ell(g, mx2, my2, 2.2, 1.7, HP.mane);
    }
    for (const sd of [-1, 1]) {
      ell(g, hx - ax * 1.4 + px * sd * 3.4, hy - ay * 1.4 + py * sd * 3.4, 2.0, 1.6, HP.out);
      ell(g, hx - ax * 1.4 + px * sd * 3.4, hy - ay * 1.4 + py * sd * 3.4, 1.3, 1.0, HP.ear);
    }
    // occhi
    const eyeCol = s.windup ? '#ff5a3c' : HP.eye;
    rect(g, hx + ax * 2.2 + px * 2.2 - 0.5, hy + ay * 2.2 + py * 2.2 - 0.5, 2, 2, eyeCol);
    rect(g, hx + ax * 2.2 - px * 2.2 - 0.5, hy + ay * 2.2 - py * 2.2 - 0.5, 2, 2, eyeCol);
    // sella e redini
    ell(g, -ax * 1.2, -ay * 1.2 - bob * 0.5, 7.6, 6.2, P.out);
    ell(g, -ax * 1.2, -ay * 1.2 - bob * 0.5, 6.4, 5.0, P.clothDk);
    // fantino (busto, testa, cappello)
    const rx = -ax * 1.6, ry = -ay * 1.6 - 1.6 - bob * 0.5;
    ell(g, rx, ry, 7.4, 6.6, P.out);
    ell(g, rx, ry, 6.4, 5.6, P.cloth);
    ell(g, rx + 1.2, ry + 1.2, 5.0, 4.2, P.clothDk);
    ell(g, rx - 1.4, ry - 1.4, 3.8, 3.0, P.clothHi);
    const fx = rx + ax * 3.6, fy = ry + ay * 3.6;
    ell(g, fx, fy, 4.8, 4.2, P.out);
    ell(g, fx, fy, 3.8, 3.2, P.skin);
    // braccio armato di pistola
    const gx = fx + ax * 9.5, gy = fy + ay * 9.5;
    rect(g, Math.min(gx, fx) - 1, Math.min(gy, fy) - 1, Math.abs(gx - fx) + 2, Math.abs(gy - fy) + 2, P.out);
    ell(g, gx, gy, 2.4, 2.2, P.out);
    ell(g, gx, gy, 1.6, 1.4, '#6a707e');
    // cappello
    drawHat(g, P, fx - ax * 0.8, fy - ay * 0.8, false);
    // lancia in resta durante la carica
    if (s.windup || s.charge) {
      const lx0 = ax * 10, ly0 = ay * 10, lx1 = ax * 34, ly1 = ay * 34;
      line(g, lx0, ly0, lx1, ly1, P.out, 3);
      line(g, lx0, ly0, lx1, ly1, '#c9b48a', 1.5);
      line(g, lx1 - ax * 5, ly1 - ay * 5, lx1, ly1, '#e8e0d0', 3);
    }
  }

  // ---------------- sagoma dell'eroe per il menu ----------------
  let _heroSil = null;
  function buildHeroSil() {
    const c = document.createElement('canvas'); c.width = 120 * RS; c.height = 128 * RS;
    const g = c.getContext('2d'); g.imageSmoothingEnabled = false; g.scale(RS, RS);
    const CX = 56, BY = 118;
    const ink = '#150b12', ink2 = '#23121c', ink3 = '#0d0810', rim = '#d95a2c', rimHi = '#ffb04a';
    const red = '#9c252c', redHi = '#d84634', blue = '#204a66', blueHi = '#3a7a9e';
    const gold = '#d9a02e', goldHi = '#ffd76a', goldDk = '#8a5c1c';
    const P = function (x, y, w, h, col) { rect(g, CX + x, BY + y, w, h, col || ink); };
    // sciarpa cremisi: due code al vento dietro la spalla destra
    for (let side = 0; side < 2; side++) {
      for (let k = 0; k < 10; k++) {
        const t = k / 9;
        const fx = CX + 10 + t * 24, fy = BY - 75 + side * 5 + t * (side ? 4 : -3) + Math.sin(t * 4 + side * 1.6) * 2.5;
        const rr = 3.6 - t * 1.6;
        ell(g, fx, fy, rr + 1.4, rr + 1.4, ink);
        ell(g, fx, fy, rr, rr, t > 0.6 ? redHi : red);
        ell(g, fx - 0.5, fy - 1, rr * 0.55, rr * 0.45, redHi);
      }
    }
    // stivali e speroni
    P(-17, -6, 14, 7); P(4, -6, 14, 7);
    P(-18, -3, 3, 4); P(16, -3, 3, 4);
    P(-21, -4, 3, 2, gold); P(18, -4, 3, 2, gold);
    P(-20, -5, 3, 1, rimHi); P(18, -6, 3, 1, rimHi);
    // gambe
    P(-13, -40, 11, 35); P(2, -40, 11, 35);
    P(-13, -40, 1, 34, ink2); P(2, -40, 1, 34, ink2);
    // poncho: si allarga dalle spalle al fondo
    for (let k = 0; k < 33; k++) {
      const y = -74 + k, t = k / 32;
      const half = Math.round(12 + 13 * Math.sqrt(t));
      P(-half, y, half * 2, 1, ink);
    }
    // spalla blu petrolio e luce di bordo
    for (let k = 2; k < 20; k++) {
      const y = -74 + k, t = k / 32;
      const half = Math.round(12 + 13 * Math.sqrt(t));
      P(-half + 1, y, 2, 1, k < 8 ? blueHi : blue);
      P(half - 3, y, 2, 1, ink2);
    }
    // fascia del serape: oro e cremisi sul bordo del poncho
    for (let k = 21; k < 27; k++) {
      const y = -74 + k, t = k / 32;
      const half = Math.round(12 + 13 * Math.sqrt(t)) - 1;
      const col = k === 21 || k === 25 ? gold : (k === 22 || k === 26 ? goldDk : red);
      P(-half, y, half * 2, 1, col);
      if (k === 21) P(-half, y, 3, 1, goldHi);
    }
    // frangia
    for (let x = -25; x <= 23; x += 4) { P(x, -41, 2, 4, ink); if (x % 8 !== 3) P(x, -40, 1, 2, goldDk); }
    // tracolla con cartucce
    line(g, CX - 11, BY - 70, CX + 13, BY - 50, ink3, 5);
    line(g, CX - 11, BY - 70, CX + 13, BY - 50, '#5a3a22', 3);
    for (let k = 0; k < 3; k++) { const u = 0.28 + k * 0.22; P(Math.round(-11 + 24 * u), Math.round(-70 + 20 * u), 2, 3, goldHi); }
    // stella d'oro sul petto
    star(g, CX - 2, BY - 62, 4, goldHi); P(-4, -63, 2, 2, gold);
    // collo
    P(-4, -86, 8, 12);
    // piuma cremisi: piega continua dalla fascia verso l'alto a sinistra
    for (let k = 0; k < 22; k++) {
      const t = k / 21;
      const fx = CX - 8 - t * 22 - Math.sin(t * 2.4) * 3, fy = BY - 97 - t * 16 - Math.sin(t * 3.1) * 1.5;
      const rr = 3.8 - t * 2.2;
      ell(g, fx, fy, rr + 1.6, rr + 1.6, ink);
    }
    for (let k = 0; k < 22; k++) {
      const t = k / 21;
      const fx = CX - 8 - t * 22 - Math.sin(t * 2.4) * 3, fy = BY - 97 - t * 16 - Math.sin(t * 3.1) * 1.5;
      const rr = 3.8 - t * 2.2;
      ell(g, fx, fy, rr, rr, t > 0.82 ? goldHi : (t > 0.42 ? redHi : red));
      if (t < 0.75) ell(g, fx + 0.8, fy - 1.2, rr * 0.5, rr * 0.4, rimHi);
    }
    // cappello a tesa larga e cupola piatta
    ell(g, CX, BY - 87, 32, 6.5, ink);
    ell(g, CX, BY - 84, 24, 4.5, ink);
    for (let k = 0; k < 20; k++) {
      const y = -112 + k, half = Math.round(10 + k * 0.14);
      P(-half, y, half * 2, 1, ink);
    }
    ell(g, CX, BY - 112, 10, 3, ink);
    // fascia d'oro con stella
    P(-12, -98, 24, 4, goldDk);
    P(-12, -98, 24, 1, gold);
    P(-6, -98, 3, 1, goldHi);
    diamond(g, CX - 2, BY - 95, 3, ink3);
    diamond(g, CX - 2, BY - 95, 2, goldHi);
    // braccio sinistro lungo il fianco
    for (let k = 0; k < 25; k++) P(-25 - Math.round(k * 0.16), -66 + k, 8, 1, ink);
    ell(g, CX - 29, BY - 40, 5, 5, ink);
    // braccio destro piegato con il revolver
    for (let k = 0; k < 15; k++) P(16 + Math.round(k * 0.3), -67 + k, 8, 1, ink);
    P(22, -56, 15, 8, ink);
    ell(g, CX + 38, BY - 49, 5, 4, ink);
    // revolver
    P(37, -52, 6, 10, ink);
    ell(g, CX + 42, BY - 46, 4, 4, ink);
    line(g, CX + 42, BY - 46, CX + 60, BY - 43, ink, 3);
    // luci di bordo (controluce del tramonto, a sinistra)
    P(-14, -108, 1, 10, rim);
    P(-14, -94, 1, 4, rim);
    P(-31, -89, 10, 2, rim);
    P(-29, -88, 7, 1, rimHi);
    P(-12, -98, 4, 1, rimHi);
    for (let k = 0; k < 33; k++) {
      const y = -74 + k, t = k / 32;
      const half = Math.round(12 + 13 * Math.sqrt(t));
      P(-half, y, 1, 1, k < 6 || (k > 11 && k < 20) ? rimHi : rim);
    }
    P(-13, -40, 1, 32, rim);
    P(-17, -6, 1, 6, rimHi);
    P(-19, -5, 3, 1, rimHi);
    line(g, CX + 44, BY - 48, CX + 59, BY - 45, rimHi, 1);
    return c;
  }
  function heroSil(g, cx, by, s) {
    if (!_heroSil) _heroSil = buildHeroSil();
    g.imageSmoothingEnabled = false;
    g.drawImage(_heroSil, 0, 0, 120 * RS, 128 * RS, Math.round(cx - 56 * s), Math.round(by - 118 * s), Math.round(120 * s), Math.round(128 * s));
  }

  return {
    W, H, A, TAU, RS, setSnap,
    rng, rect, ell, diamond, line, text, uiText, textWidth, uiTextWidth, drawMap,
    title, displayText, star, ribbon, frame, vignette, heroSil,
    icons, flashes, tumble,
    drawGunslinger, drawLooseHat, drawDog, drawBrute, drawRider, drawSideDoor: drawSideDoor, drawDoor, drawThinDoor,
    buildBackground, buildMenuBackground, propCenter, paintProp, PROP_PAINTERS,
    HERO_SET, BANDIT_SETS, BANDIT_DEFS, BOSS_SET, BOSS_SETS, HERO_PAL, BOSS_PAL, REVERENDO_PAL, CUERVO_PAL, TORO_PAL, BRUTE_PAL, DOG_PAL, WOLF_PAL, WHITE_PAL, GHOST_PAL,
    makeHeroSet: function (pal) { return { pal: pal, arm: buildArmSet('revolver', armPalette(pal, 'hero')) }; },
  };
})();
