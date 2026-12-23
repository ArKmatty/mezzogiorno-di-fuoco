'use strict';
/* Legge assets/sprites/*.png e scrive js/sprite-manifest.js con i riquadri di ritaglio.
   Uso: node scripts/sprites.js          (poi node scripts/build.js)
   I PNG devono essere RGBA a 8 bit, non interlacciati, con sfondo trasparente. */
const fs = require('fs');
const path = require('path');
const zlib = require('zlib');

const root = path.join(__dirname, '..');
const dir = path.join(root, 'assets', 'sprites');
const THREE = 'melee cecchino scudiero piromane dinamitardo bandolero tiratore jefe toro reverendo verdugo cuervo cane lupo'.split(' ');
const ONE = 'cavaliere arma_doppietta arma_longcolt arma_winchester arma_gemelli arma_cannotto'.split(' ');
// asset del rework: un riquadro per file (NPC del rifugio, arredi, props della strada, proiettili, effetti)
const EXTRA = 'npc_viejo npc_arsenale npc_pianista npc_sarto prop_pianoforte prop_tavolino prop_bacheca prop_bancone prop_tappeto prop_carro prop_staccionata prop_veranda proj_player proj_enemy proj_pellet proj_boss_bomb fx_dust_puff'.split(' ');
// fogli multi-frame aggiuntivi: file <id>_<anim>.png con N figure affiancate; i frame si aggiungono
// allo sprite base nel manifest (base.anims[anim] = [rect, ...]). Es. i 3 frame di carica di El Toro.
const MULTI = {
  toro_carica: { base: 'toro', anim: 'carica', frames: 3 },
};

function readAlpha(file) {
  const buf = fs.readFileSync(file);
  if (buf.length < 33 || buf.readUInt32BE(0) !== 0x89504e47) throw new Error('non è un PNG');
  const w = buf.readUInt32BE(16), h = buf.readUInt32BE(20);
  if (buf[24] !== 8 || buf[25] !== 6 || buf[28] !== 0) throw new Error('serve un PNG RGBA a 8 bit non interlacciato');
  const data = [];
  for (let p = 8; p < buf.length; p += 12 + buf.readUInt32BE(p)) {
    if (buf.toString('ascii', p + 4, p + 8) === 'IDAT') data.push(buf.slice(p + 8, p + 8 + buf.readUInt32BE(p)));
  }
  const raw = zlib.inflateSync(Buffer.concat(data)), stride = w * 4;
  const alpha = new Uint8Array(w * h);
  let prev = Buffer.alloc(stride);
  for (let y = 0; y < h; y++) {
    const type = raw[y * (stride + 1)];
    const line = Buffer.from(raw.slice(y * (stride + 1) + 1, (y + 1) * (stride + 1)));
    for (let i = 0; i < stride; i++) {
      const a = i >= 4 ? line[i - 4] : 0, b = prev[i], c = i >= 4 ? prev[i - 4] : 0;
      let add = 0;
      if (type === 1) add = a;
      else if (type === 2) add = b;
      else if (type === 3) add = (a + b) >> 1;
      else if (type === 4) {
        const q = a + b - c, da = Math.abs(q - a), db = Math.abs(q - b), dc = Math.abs(q - c);
        add = da <= db && da <= dc ? a : db <= dc ? b : c;
      }
      line[i] = (line[i] + add) & 255;
    }
    for (let x = 0; x < w; x++) alpha[y * w + x] = line[x * 4 + 3] >= 128 ? 1 : 0;
    prev = line;
  }
  return { w: w, h: h, alpha: alpha };
}

// gruppi di colonne occupate: una per vista, da sinistra a destra
function findViews(img, expected) {
  const used = [];
  for (let x = 0; x < img.w; x++) {
    let n = 0;
    for (let y = 0; y < img.h; y++) n += img.alpha[y * img.w + x];
    used.push(n > 0);
  }
  let runs = [];
  for (let x = 0; x < img.w; x++) {
    if (!used[x]) continue;
    const last = runs[runs.length - 1];
    if (last && x - last[1] <= img.w * 0.012) last[1] = x;
    else runs.push([x, x]);
  }
  runs = runs.filter(function (r) { return r[1] - r[0] > img.w * 0.03; });
  if (expected === 1 && runs.length) runs = [[runs[0][0], runs[runs.length - 1][1]]];
  if (runs.length !== expected) throw new Error('attese ' + expected + ' figure separate, trovate ' + runs.length);
  return runs.map(function (r) {
    let top = img.h, bottom = 0;
    for (let y = 0; y < img.h; y++) {
      for (let x = r[0]; x <= r[1]; x++) {
        if (img.alpha[y * img.w + x]) { top = Math.min(top, y); bottom = y; break; }
      }
    }
    return [r[0], top, r[1] - r[0] + 1, bottom - top + 1];
  });
}

const out = {};
let failed = false;
const files = fs.existsSync(dir) ? fs.readdirSync(dir).filter(function (f) { return /\.png$/.test(f); }).sort() : [];
files.forEach(function (f) {
  const id = f.slice(0, -4);
  const multi = MULTI[id] || null;
  const expected = multi ? multi.frames : EXTRA.indexOf(id) >= 0 ? 1 : THREE.indexOf(id) >= 0 ? 3 : ONE.indexOf(id) >= 0 ? 1 : 0;
  if (!expected) { console.warn('ignorato (nome non previsto): ' + f); return; }
  try {
    const rects = findViews(readAlpha(path.join(dir, f)), expected);
    out[id] = multi ? { file: 'assets/sprites/' + f, rects: rects, base: multi.base, anim: multi.anim } : { file: 'assets/sprites/' + f, rects: rects };
  } catch (e) { console.error(f + ': ' + e.message); failed = true; }
});
// unisce i fogli multi-frame allo sprite base
Object.keys(out).forEach(function (id) {
  const e = out[id];
  if (!e || !e.base) return;
  if (!out[e.base]) { console.warn('animazione senza sprite base: ' + id); delete out[id]; return; }
  (out[e.base].anims = out[e.base].anims || {})[e.anim] = e.rects;
  delete out[id];
});
const target = path.join(root, 'js', 'sprite-manifest.js');
const header = fs.readFileSync(target, 'utf8').split('var SPRITE_MANIFEST')[0];
fs.writeFileSync(target, header + 'var SPRITE_MANIFEST = ' + JSON.stringify(out, null, 1) + ';\n');
console.log('manifest: ' + Object.keys(out).length + ' sprite.');
const missing = THREE.concat('cavaliere').filter(function (id) { return !out[id]; });
if (missing.length) console.log('mancano (resta il disegno a codice): ' + missing.join(', '));
if (failed) process.exit(1);
