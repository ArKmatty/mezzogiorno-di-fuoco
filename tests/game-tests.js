'use strict';
/* Test sulla logica di gioco: carica i file in un contesto Node con browser e audio finti.
   node tests/game-tests.js */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const vm = require('vm');

// oggetto che accetta qualsiasi proprietà o chiamata: sostituisce canvas, grafica e audio
function dummy() {
  const cache = {};
  return new Proxy(function () {}, {
    get: function (_, k) {
      if (k === Symbol.toPrimitive) return function () { return 0; };
      if (!(k in cache)) cache[k] = dummy();
      return cache[k];
    },
    apply: function () { return dummy(); },
  });
}
function loadGame(storage) {
  const store = Object.assign({}, storage);
  const art = dummy();
  const ART = new Proxy({ W: 640, H: 360, RS: 3, A: { x0: 16, y0: 44, x1: 624, y1: 338 }, TAU: Math.PI * 2, rng: function (seed) {
    let a = seed >>> 0;
    return function () { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; };
  } }, {
    get: function (t, k) { return k in t ? t[k] : art[k]; },
  });
  const window = {
    addEventListener: function () {},
    localStorage: {
      getItem: function (k) { return k in store ? store[k] : null; },
      setItem: function (k, v) { store[k] = String(v); },
    },
  };
  // nel browser "window" è l'oggetto globale: DATA, FloorGen e Contracts ci si appendono
  const ctx = vm.createContext(Object.assign(window, { document: { getElementById: dummy }, ART: ART, Sfx: dummy(), console: { warn: function () {} } }));
  vm.runInContext('var window = this;', ctx);
  ['i18n', 'data', 'floorgen', 'contracts', 'core', 'world', 'engine', 'enemies', 'bosses', 'combat'].forEach(function (n) {
    const file = path.join(__dirname, '..', 'js', n + '.js');
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
  });
  return { run: function (code) { return vm.runInContext(code, ctx); }, store: store };
}

// porta il gioco in una stanza di combattimento del piano 1
const HELPERS = `
  function settle() {
    for (let i = 0; i < 60; i++) {
      G.player.iframe = 9;
      G.enemies.forEach(function (e) { e.dead = true; });
      G.room.reinforce.forEach(function (r) { r.done = true; });
      update(0.05);
    }
  }
  function goCombat(opts) {
    toMenu(); startRun();
    const n = G.floorPlan.nodes.find(function (n) { return n.type === 'combat'; });
    warp(1, n.id, opts);
  }`;

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok  ' + name); }
  catch (e) { console.error('FAIL  ' + name + '\n      ' + (e && e.message)); process.exitCode = 1; }
}

console.log('GIOCO');
test('imboscata: la stanza paga la pulizia una volta sola', function () {
  const g = loadGame();
  g.run(HELPERS);
  g.run('goCombat({ chest: true }); G.room.chestSpec.kind = "gold"; settle();');
  const before = g.run('({ flawless: G.runStats.flawless, rooms: G.roomsCleared })');
  g.run('const rnd = Math.random; Math.random = function () { return 0.01; }; openChest(G.chests[0]); Math.random = rnd;');
  assert.strictEqual(g.run('G.door.state'), 'closed', 'l\'imboscata non è scattata');
  g.run('pickLootCard(0); pickLootCard(0);');
  const credits = g.run('G.runCredits');
  g.run('G.room.reinforce.forEach(function (r) { r.done = true; }); G.enemies = [];');
  g.run('for (let i = 0; i < 60; i++) update(0.05);');
  assert.strictEqual(g.run('G.door.state'), 'open');
  assert.strictEqual(g.run('G.runCredits'), credits, 'crediti pagati due volte');
  assert.strictEqual(g.run('G.runStats.flawless'), before.flawless, 'stanza senza danni contata due volte');
  assert.strictEqual(g.run('G.roomsCleared'), before.rooms, 'stanza contata due volte');
});
test('stanza segreta: si rientra finché il forziere è chiuso', function () {
  const g = loadGame();
  g.run(HELPERS);
  g.run('goCombat({ secret: true }); settle();');
  assert.ok(g.run('!!G.room.crack'), 'nessuna crepa nella stanza');
  g.run('breakCrack(); settle();');
  assert.strictEqual(g.run('G.inSecret'), true);
  const leave = 'G.trans = { kind: "door", dir: "S", target: "back" }; finishTransitionOut(); settle();';
  const nearCrack = 'G.player.x = G.room.crack.px; G.player.y = G.room.crack.py; updateInteract();';
  g.run(leave); g.run(nearCrack);
  assert.strictEqual(g.run('G.interact && G.interact.type'), 'crack', 'non si può rientrare');
  g.run('doInteract(); settle();');
  assert.strictEqual(g.run('G.inSecret'), true);
  assert.strictEqual(g.run('G.chests.length'), 1, 'forziere sparito');
  g.run('openChest(G.chests[0]); pickLootCard(0);');
  g.run(leave); g.run(nearCrack);
  assert.ok(g.run('!G.interact || G.interact.type !== "crack"'), 'la crepa resta attiva a forziere aperto');
});
test('salvataggio illeggibile: viene conservata una copia', function () {
  const g = loadGame({ mdf_save_v3: '{"credits":500' });
  g.run('saveGame();');
  assert.strictEqual(g.store.mdf_save_v3_corrotto, '{"credits":500');
});
test('salvataggio valido: viene riletto senza copie', function () {
  const g = loadGame({ mdf_save_v3: '{"credits":500}' });
  assert.strictEqual(g.run('SAVE.credits'), 500);
  assert.ok(!('mdf_save_v3_corrotto' in g.store));
});

test('nuovi potenziamenti: Rimbalzo, Ultimo colpo, Tuffo', function () {
  const g = loadGame();
  g.run(HELPERS);
  g.run('goCombat(); settle();');
  // Rimbalzo: il colpo parte con un rimbalzo e si riflette sul muro
  g.run('G.player.ups.rimbalzo = 1; G.player.wep.primary.mag = 6; G.player.wep.primary.reloading = false; G.player.fireCD = 0; G.pb.length = 0; tryFire(G.player);');
  assert.strictEqual(g.run('G.pb[G.pb.length - 1].bounce'), 1, 'il colpo non ha il rimbalzo');
  assert.strictEqual(g.run('(function () { const b = { x: A.x0 + 1, y: 200, px: A.x0 + 1, py: 200, vx: -300, vy: 0, r: 3, bounce: 1, life: 1, ang: Math.PI, hit: [], hitProps: [] }; const hit = bounceWall(b); return hit && b.vx > 0 && b.bounce === 0; })()'), true, 'il proiettile non si riflette sul muro');
  // Rimbalzo: dopo il muro il proiettile punta a un bandita vicino, fa +1 danno e vive di piu
  const ric = g.run('(function () { const b = { x: A.x0 + 1, y: 200, px: A.x0 + 1, py: 200, vx: -300, vy: 0, r: 3, dmg: 1, bounce: 1, life: 0.2, ang: Math.PI, hit: [], hitProps: [] }; const foe = { x: A.x0 + 120, y: 120, vx: 0, vy: 0, dead: false, state: "chase", r: 8, hp: 3, type: "bandito" }; G.enemies.push(foe); bounceWall(b); const ang = Math.atan2(b.vy, b.vx), toFoe = Math.atan2((foe.y - 2) - b.y, foe.x - b.x); const out = { aim: Math.abs(angDiff(ang, toFoe)), dmg: b.dmg, life: b.life, r: b.r }; G.enemies.pop(); return out; })()');
  assert.ok(ric.aim < 0.01, 'Rimbalzo: il proiettile rimbalzato non punta al bandita');
  assert.strictEqual(ric.dmg, 2, 'Rimbalzo: +1 danno dopo il rimbalzo errato');
  assert.strictEqual(ric.life, 0.55, 'Rimbalzo: durata dopo il rimbalzo errata');
  // Tuffo: senza il potenziamento non si spara in capriola, con Tuffo sì
  g.run('G.player.rollT = 0.2; G.player.fireCD = 0; G.pb.length = 0; G.player.wep.primary.mag = 6; G.player.wep.primary.reloading = false; tryFire(G.player);');
  assert.strictEqual(g.run('G.pb.length'), 0, 'senza Tuffo non si spara in capriola');
  g.run('G.player.ups.tuffo = 1; G.player.fireCD = 0; G.pb.length = 0; tryFire(G.player);');
  assert.strictEqual(g.run('G.pb.length'), 1, 'Tuffo permette il colpo in capriola');
  // Ultimo colpo: ultimo proiettile del tamburo con danno e traforo in più
  const base = g.run('({ dmg: DATA.WEAPONS.revolver.dmg, pierce: DATA.WEAPONS.revolver.pierce || 0 })');
  const res = g.run('(function () { const p = G.player; p.rollT = 0; p.ups.ultimo = 1; p.wep.primary.mag = 1; p.wep.primary.reloading = false; p.fireCD = 0; G.pb.length = 0; tryFire(p); const b = G.pb[G.pb.length - 1]; return { dmg: b.dmg, pierce: b.pierce, kind: b.kind }; })()');
  assert.strictEqual(res.dmg, base.dmg + 2, 'Ultimo colpo: danno errato');
  assert.strictEqual(res.pierce, base.pierce + 3, 'Ultimo colpo: traforo errato');
  assert.strictEqual(res.kind, 'heavy', 'Ultimo colpo: proiettile non pesante');
});

if (process.exitCode) console.error('\nAlcuni test sono falliti.');
else console.log('\nTutti i test passano (' + passed + ').');
