'use strict';
/* Rigenera dist/ dai sorgenti:      node scripts/build.js
   Controlla che dist/ sia allineata: node scripts/build.js --check */
const fs = require('fs');
const path = require('path');

const root = path.join(__dirname, '..');
const dist = path.join(root, 'dist');
const files = ['index.html', 'style.css'].concat(fs.readdirSync(path.join(root, 'js')).map(function (f) { return 'js/' + f; }));
const spriteDir = path.join(root, 'assets', 'sprites');
if (fs.existsSync(spriteDir)) fs.readdirSync(spriteDir).filter(function (f) { return /\.png$/.test(f); }).forEach(function (f) { files.push('assets/sprites/' + f); });

if (fs.existsSync(path.join(root, 'assets', 'audio', 'menu-theme.mp3'))) files.push('assets/audio/menu-theme.mp3');

function listDir(dir, prefix) {
  if (!fs.existsSync(dir)) return [];
  return fs.readdirSync(dir, { withFileTypes: true }).reduce(function (out, e) {
    const rel = prefix + e.name;
    return out.concat(e.isDirectory() ? listDir(path.join(dir, e.name), rel + '/') : [rel]);
  }, []);
}

// il gancio ?debug serve solo in locale: non va pubblicato
function content(f) {
  const buf = fs.readFileSync(path.join(root, f));
  if (f !== 'js/game.js') return buf;
  const out = buf.toString('utf8').replace(/^[ \t]*\/\/ debug:inizio[\s\S]*?\/\/ debug:fine\r?\n/m, '');
  if (out.indexOf('__mdf') >= 0) throw new Error('il gancio di debug è ancora in js/game.js');
  return Buffer.from(out);
}

if (process.argv.indexOf('--check') >= 0) {
  const bad = files.filter(function (f) {
    const out = path.join(dist, f);
    return !fs.existsSync(out) || !fs.readFileSync(out).equals(content(f));
  }).concat(listDir(dist, '').filter(function (f) { return files.indexOf(f) < 0; }));
  if (bad.length) {
    console.error('dist/ non è allineata (lancia: node scripts/build.js):\n  ' + bad.join('\n  '));
    process.exit(1);
  }
  console.log('dist/ è allineata.');
} else {
  fs.rmSync(dist, { recursive: true, force: true });
  files.forEach(function (f) {
    const out = path.join(dist, f);
    fs.mkdirSync(path.dirname(out), { recursive: true });
    fs.writeFileSync(out, content(f));
  });
  console.log('dist/ rigenerata: ' + files.length + ' file.');
}
