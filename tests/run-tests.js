'use strict';
/* Test automatici leggeri, senza dipendenze: node tests/run-tests.js
   Coprono i moduli puri: data.js, floorgen.js, contracts.js, i18n.js. */
const assert = require('assert');
const fs = require('fs');
const path = require('path');
const DATA = require('../js/data.js');
const FloorGen = require('../js/floorgen.js');
const Contracts = require('../js/contracts.js');
const I18N = require('../js/i18n.js');

let passed = 0;
function test(name, fn) {
  try { fn(); passed++; console.log('  ok  ' + name); }
  catch (e) { console.error('FAIL  ' + name + '\n      ' + (e && e.message)); process.exitCode = 1; }
}
function prng(seed) {
  let a = (seed >>> 0) || 1;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}

console.log('DATA');
test('quattro piani con nomi', function () {
  assert.strictEqual(DATA.FLOORS.length, 4);
  assert.strictEqual(DATA.FLOOR_COUNT, 4);
  DATA.FLOORS.forEach(function (f) { assert.ok(typeof f.name === 'string' && f.name.length > 2); });
  assert.ok(DATA.FLOORS.some(function (f) { return f.name === 'LA FRONTIERA'; }), 'quarto piano mancante');
});
test('armi secondarie e bloccate coerenti', function () {
  assert.ok(DATA.SECONDARY_IDS.length >= 6);
  DATA.SECONDARY_IDS.forEach(function (id) { assert.ok(DATA.WEAPONS[id], 'arma mancante: ' + id); });
  DATA.LOCKED_WEAPONS.forEach(function (it) {
    assert.ok(DATA.WEAPONS[it.id]);
    assert.ok(Contracts.CHALLENGES[it.challenge], 'sfida mancante: ' + it.challenge);
  });
  Object.keys(DATA.BOSS_REWARDS).forEach(function (k) { assert.ok(DATA.WEAPONS[DATA.BOSS_REWARDS[k]]); });
});
test('sinergie: coppie di potenziamenti validi ed effetti noti', function () {
  assert.ok(Array.isArray(DATA.SYNERGIES) && DATA.SYNERGIES.length >= 5);
  const seen = {};
  const effects = ['flambe', 'rogo', 'gas', 'corto', 'linea', 'flipper', 'ritorno', 'avvoltoi', 'pacco', 'cannone', 'finale', 'girandola', 'mittente', 'scia', 'raffica', 'respiro'];
  DATA.SYNERGIES.forEach(function (sy) {
    assert.ok(sy.id && sy.name && sy.desc, 'sinergia incompleta');
    assert.ok(!seen[sy.id], 'sinergia duplicata ' + sy.id); seen[sy.id] = true;
    assert.ok(Array.isArray(sy.need) && sy.need.length === 2, sy.id + ': servono due pezzi');
    assert.notStrictEqual(sy.need[0], sy.need[1], sy.id + ': pezzi distinti');
    sy.need.forEach(function (u) { assert.ok(DATA.UPGRADES[u], sy.id + ': potenziamento ignoto ' + u); });
    assert.ok(effects.indexOf(sy.id) >= 0, 'effetto mancante nel motore per ' + sy.id);
  });
  // ogni oggetto che cambia i colpi compare in almeno una sinergia (quelli di soli numeri possono farne a meno)
  DATA.UPGRADE_IDS.forEach(function (u) {
    assert.ok(DATA.UPGRADES[u].plain || DATA.SYNERGIES.some(function (sy) { return sy.need.indexOf(u) >= 0; }), 'potenziamento senza sinergia: ' + u);
  });
});
test('varianti della corsa definite', function () {
  assert.ok(DATA.RUN_MODS.length >= 3);
  const seen = {};
  DATA.RUN_MODS.forEach(function (m) {
    assert.ok(m.id && m.name && m.desc);
    assert.ok(!seen[m.id], 'variante duplicata ' + m.id); seen[m.id] = true;
  });
});
test('pericoli ambientali definiti', function () {
  ['polvere', 'sabbia', 'dinamite'].forEach(function (id) {
    assert.ok(DATA.HAZARDS[id] && DATA.HAZARDS[id].short && DATA.HAZARDS[id].name);
    assert.ok(DATA.HAZARD_IDS.indexOf(id) >= 0);
  });
});
test('ricompense boss: una per i primi tre boss, tutte distinte', function () {
  const rewards = [];
  [1, 2, 3].forEach(function (fl) {
    const id = DATA.BOSS_BY_FLOOR[fl];
    assert.ok(DATA.BOSSES[id], 'boss ' + id);
    const rw = DATA.BOSS_REWARDS[id];
    assert.ok(rw && DATA.WEAPONS[rw], 'ricompensa per ' + id);
    rewards.push(rw);
  });
  assert.strictEqual(new Set(rewards).size, rewards.length, 'ricompense distinte');
  const last = DATA.BOSS_BY_FLOOR[4];
  assert.ok(DATA.BOSSES[last], 'boss del quarto piano');
  assert.strictEqual(last, 'verdugo');
});
test('boss per piano e boss segreto validi', function () {
  assert.strictEqual(DATA.FLOOR_COUNT, 4);
  const moves = ['fan', 'ring', 'bombs', 'move', 'spiral', 'charge', 'blink', 'summon'];
  [1, 2, 3, 4].forEach(function (fl) {
    const b = DATA.BOSSES[DATA.BOSS_BY_FLOOR[fl]];
    assert.ok(b && b.id, 'boss piano ' + fl);
    assert.ok(b.hp > 0 && b.r > 0 && b.name && b.title && b.arena);
  });
  Object.keys(DATA.BOSSES).forEach(function (id) {
    const b = DATA.BOSSES[id];
    [1, 2, 3].forEach(function (ph) {
      const cyc = b.cyc[ph];
      assert.ok(Array.isArray(cyc) && cyc.length > 0, id + ' fase ' + ph);
      cyc.forEach(function (m) { assert.ok(moves.indexOf(m) >= 0, id + ' mossa ignota: ' + m); });
    });
    if (b.summon) {
      assert.ok(b.summon.ph >= 1 && b.summon.ph <= 3);
      assert.ok(b.cyc[b.summon.ph].indexOf('summon') >= 0, id + ': summon non presente nella sua fase');
      assert.strictEqual(b.cyc[1].indexOf('summon'), -1);
    }
    assert.ok(b.fanCount.length === 3 && b.ringCount.length === 3);
  });
  assert.ok(DATA.BOSSES.cuervo && DATA.BOSSES.cuervo.secret === true);
  [1, 2, 3, 4].forEach(function (fl) { assert.notStrictEqual(DATA.BOSS_BY_FLOOR[fl], 'cuervo'); });
});

console.log('FLOORGEN');
test('generate: mappa a griglia stabile su molti semi', function () {
  for (let fl = 1; fl <= 4; fl++) {
    const rg = FloorGen.FLOOR_ROOMS[fl];
    let bigs = 0, ells = 0, irregular = 0, branches = 0, loopPlans = 0;
    for (let s = 1; s <= 120; s++) {
      const rng = prng(s * 7919 + fl);
      const plan = FloorGen.generate(fl, rng);
      assert.strictEqual(plan.floor, fl);
      assert.ok(plan.nodes.length >= rg[0] && plan.nodes.length <= rg[1], 'numero stanze piano ' + fl + ': ' + plan.nodes.length);
      const start = FloorGen.nodeOf(plan, plan.startId);
      const boss = FloorGen.nodeOf(plan, plan.bossId);
      assert.strictEqual(start.type, 'start');
      assert.strictEqual(start.layer, 0);
      assert.strictEqual(boss.type, 'boss');
      assert.strictEqual(boss.doors.N, null, 'il boss non ha porte a nord');
      const cells = {};
      plan.nodes.forEach(function (n) {
        FloorGen.cellsOf(n).forEach(function (c) {
          const k = c.x + ',' + c.y;
          assert.ok(!cells[k], 'cella doppia ' + k); cells[k] = n;
        });
        if (n.cut) { ells++; assert.strictEqual(FloorGen.cellsOf(n).length, 3); }
        if (FloorGen.isBig(n)) {
          bigs++;
          assert.ok(['combat', 'elite', 'treasure'].indexOf(n.type) >= 0, 'stanza grande di tipo ' + n.type);
        }
      });
      plan.nodes.forEach(function (n) {
        assert.ok(n.doors, 'porte mancanti');
        // ogni casella che confina con un'altra stanza ha la sua porta, e solo quella
        assert.deepStrictEqual(Object.keys(n.doors).sort(), FloorGen.slotsOf(n).sort());
        FloorGen.slotsOf(n).forEach(function (k) {
          const c = FloorGen.doorCells(n, k), nb = cells[c.nx + ',' + c.ny];
          assert.strictEqual(n.doors[k], nb ? nb.id : null, 'porta e vicino non tornano');
          if (!nb) return;
          const back = FloorGen.entryKey(plan, n.id, k), b = FloorGen.doorCells(nb, back);
          assert.strictEqual(nb.doors[back], n.id, 'porta non simmetrica');
          assert.deepStrictEqual([b.x, b.y, b.nx, b.ny], [c.nx, c.ny, c.x, c.y], 'si rientra da un altro punto');
          assert.strictEqual(FloorGen.entryKey(plan, nb.id, back), k);
        });
        if (n.id !== plan.bossId) assert.ok(FloorGen.neighborsOf(plan, n.id).length >= 1, 'stanza senza porte: ' + n.id);
        if (n.type === 'treasure' || n.type === 'elite') assert.notStrictEqual(n.id, plan.startId);
        if (n.secret) {
          assert.ok(n.type === 'combat' || n.type === 'elite', 'crepa solo su combat/elite');
          assert.ok(FloorGen.wallFree(n, n.secretSide === 'L' ? 'W' : 'E'), 'crepa su un muro con porta');
        }
        if (FloorGen.neighborsOf(plan, n.id).length >= 3) branches++;
      });
      let treasures = 0, elites = 0, secrets = 0;
      plan.nodes.forEach(function (n) {
        if (n.type === 'treasure') treasures++;
        if (n.type === 'elite') elites++;
        if (n.secret) secrets++;
      });
      assert.ok(treasures >= 1 && treasures <= 2, 'tesori per piano: ' + treasures);
      assert.ok(elites >= 1 && elites <= 2, 'elite per piano: ' + elites);
      assert.ok(secrets <= 2, 'al massimo due crepe');
      let edges = 0;
      plan.nodes.forEach(function (n) { edges += FloorGen.neighborsOf(plan, n.id).length; });
      edges /= 2;
      if (edges - plan.nodes.length + 1 >= 1) loopPlans++;
      const reach = FloorGen.reachableFrom(plan, plan.startId);
      plan.nodes.forEach(function (n) { assert.ok(reach[n.id], 'stanza non raggiungibile'); });
      assert.ok(reach[plan.bossId], 'boss raggiungibile');
      // non sempre un rettangolo pieno: la sagoma lascia dei buchi
      const gw = plan.maxX - plan.minX + 1, gh = plan.maxY - plan.minY + 1;
      if (gw * gh > plan.nodes.length) irregular++;
      // layout per la mappa: una posizione per nodo, dentro i limiti e distinta
      const pos = FloorGen.layout(plan, 100, 50, 400, 200);
      assert.strictEqual(pos.length, plan.nodes.length);
      const seen = {};
      pos.forEach(function (p, i) {
        assert.strictEqual(p.id, plan.nodes[i].id);
        assert.ok(p.x >= 100 && p.x <= 500 && p.y >= 50 && p.y <= 250);
        const k = p.x + ',' + p.y; assert.ok(!seen[k], 'posizioni sovrapposte'); seen[k] = true;
      });
    }
    assert.ok(bigs >= 120 && bigs <= 240, 'una o due stanze grandi per piano (piano ' + fl + '): ' + bigs);
    assert.ok(ells >= 10, 'poche stanze a L (piano ' + fl + '): ' + ells);
    assert.ok(irregular > 90, 'piani sempre rettangolari (piano ' + fl + ')');
    assert.ok(branches > 10, 'piani sempre a corridoio (piano ' + fl + ')');
    assert.ok(loopPlans > 10, 'piani senza anelli (piano ' + fl + ')');
  }
});
test('generate: seme deterministico', function () {
  const a = FloorGen.generate(2, prng(42)), b = FloorGen.generate(2, prng(42));
  assert.deepStrictEqual(JSON.parse(JSON.stringify(a)), JSON.parse(JSON.stringify(b)));
});
test('isPreBoss, parentsOf e boss in fondo', function () {
  const plan = FloorGen.generate(1, prng(7));
  assert.strictEqual(FloorGen.parentsOf(plan, plan.startId).length, 0);
  plan.nodes.forEach(function (n) {
    const nb = FloorGen.neighborsOf(plan, n.id);
    let pre = false;
    nb.forEach(function (e) { if (e.id === plan.bossId) pre = true; });
    assert.strictEqual(FloorGen.isPreBoss(plan, n.id), pre);
    if (n.id !== plan.startId) assert.ok(n.layer >= 1, 'livello calcolato');
  });
  const boss = FloorGen.nodeOf(plan, plan.bossId);
  let maxLayer = 0; plan.nodes.forEach(function (n) { if (n.layer > maxLayer) maxLayer = n.layer; });
  assert.ok(boss.layer >= maxLayer - 1, 'boss in fondo al piano');
});

console.log('CONTRACTS');
test('contratti: 3 obiettivi ciascuno e ricompensa', function () {
  assert.ok(Contracts.CONTRACTS.length >= 3);
  const seen = {};
  Contracts.CONTRACTS.forEach(function (c) {
    assert.ok(!seen[c.id], 'id duplicato ' + c.id); seen[c.id] = true;
    assert.strictEqual(c.goals.length, 3, c.id + ': obiettivi');
    assert.ok(c.reward > 0);
    c.goals.forEach(function (g) {
      assert.ok(Contracts.STAT_KEYS.indexOf(g.k) >= 0, 'chiave statistica ignota: ' + g.k);
      assert.ok(g.n > 0 && g.label);
    });
  });
});
test('offerte: 3 diverse, stabili con lo stesso seme', function () {
  for (let s = 1; s <= 40; s++) {
    const a = Contracts.offers(s, 3), b = Contracts.offers(s, 3);
    assert.strictEqual(a.length, 3);
    assert.deepStrictEqual(a.map(function (c) { return c.id; }), b.map(function (c) { return c.id; }));
    const ids = a.map(function (c) { return c.id; });
    assert.strictEqual(new Set(ids).size, 3, 'offerte distinte');
  }
});
test('progress: obiettivi, completamento parziale e totale', function () {
  const c = Contracts.contractById('taglia');
  const empty = Contracts.emptyStats();
  const p0 = Contracts.progress(c, empty);
  assert.strictEqual(p0.done, false);
  assert.strictEqual(p0.goals.length, 3);
  p0.goals.forEach(function (g) { assert.strictEqual(g.cur, 0); assert.strictEqual(g.done, false); });
  const st = Contracts.emptyStats();
  st.kills = c.goals[0].n; st.eliteKills = c.goals[1].n; st.chests = c.goals[2].n;
  const p1 = Contracts.progress(c, st);
  assert.strictEqual(p1.done, true);
  p1.goals.forEach(function (g) { assert.strictEqual(g.done, true); assert.ok(g.cur <= g.n); });
  st.kills = 9999;
  assert.strictEqual(Contracts.progress(c, st).goals[0].cur, c.goals[0].n, 'progresso limitato al target');
  assert.strictEqual(Contracts.progress(c, st).goals[0].done, true);
});
test('sfide armi: soglie e stato', function () {
  Object.keys(Contracts.CHALLENGES).forEach(function (id) {
    const ch = Contracts.CHALLENGES[id];
    assert.ok(ch.n > 0 && ch.label);
    const before = {}; before[ch.k] = ch.n - 1;
    assert.strictEqual(Contracts.challenge(id, before).done, false);
    const after = {}; after[ch.k] = ch.n;
    assert.strictEqual(Contracts.challenge(id, after).done, true);
    assert.strictEqual(Contracts.challenge(id, emptyCounters()).done, false);
  });
  assert.strictEqual(Contracts.challenge('inesistente', {}), null);
  function emptyCounters() { return { kills: 0, eliteKills: 0, chests: 0, dodges: 0, dodgeKills: 0, bossKills: 0 }; }
});

console.log('I18N');
test('dizionario EN: nessuna chiave duplicata', function () {
  const src = fs.readFileSync(path.join(__dirname, '..', 'js', 'i18n.js'), 'utf8');
  const body = src.slice(src.indexOf('const EN = {'), src.indexOf('const HTML_IT ='));
  const re = /^[ \t]*(['"])((?:\\.|(?!\1)[^\n])*)\1[ \t]*:/gm;
  const seen = {};
  let m;
  const dups = [];
  while ((m = re.exec(body))) {
    const k = m[2].replace(/\\(['"])/g, '$1');
    if (seen[k]) dups.push(k + ' (righe ' + seen[k] + ' e ' + (body.slice(0, m.index).split('\n').length) + ')');
    else seen[k] = body.slice(0, m.index).split('\n').length;
  }
  assert.deepStrictEqual(dups, [], 'chiavi doppie nel dizionario EN');
});
test('dizionario EN: testi corretti dopo le correzioni', function () {
  const EN = I18N.EN;
  assert.strictEqual(EN['ORA È NEL TUO POOL PER SEMPRE'], 'NOW IN YOUR POOL FOREVER');
  assert.strictEqual(EN["SERVE UN'ARMA SECONDARIA"], 'NEEDS A SECONDARY WEAPON');
  assert.strictEqual(EN['CANC'], 'DEL');
  assert.strictEqual(EN['Su / giù: scegli   ·   A / D: modifica'], 'Up / down: choose   ·   A / D: change');
  assert.strictEqual(EN['Il Reverendo'], 'The Reverend');
  assert.strictEqual(EN['Traforo'], 'Piercing');
  assert.strictEqual(EN["Sconfiggi un boss per ogni coppa. Le coppe dei primi tre boss valgono un'arma nuova."], 'Defeat a boss for each cup. The cups of the first three bosses are worth a new weapon.');
  assert.strictEqual(EN['vive nelle stanze segrete dei piani 2 e 3.'], 'lives in the secret rooms of floors 2 and 3.');
});
test('tr e fmt: l\'inglese traduce, l\'italiano resta tale', function () {
  I18N.setLang('en');
  assert.strictEqual(I18N.tr('Pausa'), 'Pause');
  assert.strictEqual(I18N.tr('Testo fuori dal dizionario'), 'Testo fuori dal dizionario');
  assert.strictEqual(I18N.fmt('Hai messo a terra {n} boss. Gli altri ti aspettano con un\'arma in più.', { n: 3 }), 'Bosses defeated: 3. The others wait with a new weapon.');
  I18N.setLang('it');
  assert.strictEqual(I18N.tr('Pausa'), 'Pausa');
  assert.strictEqual(I18N.fmt('Hai messo a terra {n} boss. Gli altri ti aspettano con un\'arma in più.', { n: 2 }), 'Hai messo a terra 2 boss. Gli altri ti aspettano con un\'arma in più.');
});

if (process.exitCode) console.error('\nAlcuni test sono falliti.');
else console.log('\nTutti i test passano (' + passed + ').');
