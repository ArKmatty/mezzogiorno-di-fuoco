'use strict';
/* Play-test bot: gioca da solo una corsa completa (piani, boss, forzieri, bottega).
   Uso: node scripts/playtest.js [--seeds N] [--suite upgrades|natural|weapons|all] [--only a,b] [--json file]
   Anche modulo: require('./scripts/playtest.js') espone runBot, runSuite, loadGame, mulberry32. */
const fs = require('fs');
const path = require('path');
const vm = require('vm');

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
function mulberry32(a) {
  a = (a >>> 0) || 1;
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
function loadGame() {
  const store = {};
  const art = dummy();
  const ART = new Proxy({ W: 640, H: 360, RS: 3, A: { x0: 16, y0: 44, x1: 624, y1: 338 }, TAU: Math.PI * 2, rng: mulberry32 }, {
    get: function (t, k) { return k in t ? t[k] : art[k]; },
  });
  const window = {
    addEventListener: function () {},
    localStorage: {
      getItem: function (k) { return k in store ? store[k] : null; },
      setItem: function (k, v) { store[k] = String(v); },
    },
  };
  const ctx = vm.createContext(Object.assign(window, { document: { getElementById: dummy }, ART: ART, SCENERY: { get: function () { return null; }, has: function () { return false; } }, Sfx: dummy(), console: { warn: function () {} } }));
  vm.runInContext('var window = this;', ctx);
  ['i18n', 'data', 'floorgen', 'contracts', 'core', 'world', 'engine', 'enemies', 'bosses', 'combat', 'items', 'melee', 'actives', 'gimmicks', 'events'].forEach(function (n) {
    const file = path.join(__dirname, '..', 'js', n + '.js');
    vm.runInContext(fs.readFileSync(file, 'utf8'), ctx, { filename: file });
  });
  return ctx;
}

// codice del bot eseguito dentro il contesto del gioco (accesso diretto a G, update, keys, mouse)
const BOT_SRC = `
var __BOT = {
  keyFor: function (dx, dy) {
    keys.KeyA = dx < -0.25; keys.KeyD = dx > 0.25; keys.KeyW = dy < -0.25; keys.KeyS = dy > 0.25;
  },
  pathNext: function (plan, from, to, avoid) {
    if (from === to) return null;
    const prev = {}; prev[from] = -1; const q = [from];
    while (q.length) {
      const cur = q.shift();
      if (cur === to) break;
      const nd = plan.nodes[cur];
      if (!nd || !nd.doors) continue;
      for (const dir in nd.doors) {
        const nx = nd.doors[dir];
        if (nx == null || nx === avoid || prev[nx] !== undefined) continue;
        prev[nx] = cur; q.push(nx);
      }
    }
    if (prev[to] === undefined) return null;
    let cur = to;
    while (prev[cur] !== from) { cur = prev[cur]; if (cur === -1) return null; }
    return cur;
  },
  dirTo: function (plan, a, b) {
    const nd = plan.nodes[a];
    if (!nd || !nd.doors) return null;
    for (const dir in nd.doors) if (nd.doors[dir] === b) return dir;
    return null;
  },
  cardScore: function (c, p) {
    if (c.type === 'weapon') return p.wep.secondary ? 20 : 95;
    if (c.type === 'upgrade') {
      if (c.syn && c.syn.some(function (h) { return h.ready; })) return 110;
      const owned = p.ups[c.id] || 0;
      return owned > 0 ? 34 + owned * 4 : 46;
    }
    return 10;
  },
  handleLoot: function () {
    const L = G.loot; if (!L) return;
    if (__BOT.isolate) { skipLoot(); return; }
    const p = G.player;
    let best = 0, bestS = -1;
    for (let i = 0; i < L.cards.length; i++) {
      const s = __BOT.cardScore(L.cards[i], p);
      if (s > bestS) { bestS = s; best = i; }
    }
    if (bestS < 38 && L.rerollsLeft > 0) {
      rerollLoot();
      if (G.state !== 'loot') return;
      const L2 = G.loot; best = 0; bestS = -1;
      for (let i = 0; i < L2.cards.length; i++) { const s = __BOT.cardScore(L2.cards[i], p); if (s > bestS) { bestS = s; best = i; } }
    }
    pickLootCard(best);
  },
  play: function (opts) {
    opts = opts || {};
    const dt = opts.dt || 1 / 30;
    const maxT = opts.maxT || 420;
    __BOT.isolate = !!opts.isolate;
    let t = 0, frame = 0, rolls = 0, shots = 0, chestChase = 0;
    const m = { win: false, floor: 1, time: 0, kills: 0, eliteKills: 0, chests: 0, bosses: 0, secondary: null, rolls: 0, stuck: 0 };
    try {
      while (t < maxT) {
        const st = G.state;
        if (st === 'gameover' || st === 'victory' || st === 'menu' || st === 'help') break;
        if (st === 'loot') { __BOT.handleLoot(); if (G.state === 'loot') break; continue; }
        if (st !== 'playing' && st !== 'transitionIn' && st !== 'transitionOut') break;
        const p = G.player;
        if (st === 'playing' && p && !p.dead) {
          keys.KeyA = keys.KeyD = keys.KeyW = keys.KeyS = false;
          mouse.down = false;
          // forzieri chiusi nella stanza
          let chest = null, cd = 1e9;
          for (let i = 0; i < G.chests.length; i++) {
            const c = G.chests[i];
            if (c.taken || c.open || (c.kind === 'item' && __BOT.isolate)) continue;
            if (c.spec && c.spec.price && whyNotBuy(c.spec)) continue;
            const d = Math.hypot(c.x - p.x, c.y - p.y);
            if (d < cd) { cd = d; chest = c; }
          }
          const foes = [];
          for (let i = 0; i < G.enemies.length; i++) { const e = G.enemies[i]; if (!e.dead && e.state !== 'spawn' && e.hp > 0) foes.push(e); }
          if (chest && (foes.length === 0 || cd < 40)) {
            chestChase++;
            if (chestChase > 170 && foes.length === 0) { chest.taken = true; chestChase = 0; }
            else {
              const dx = chest.x - p.x, dy = chest.y - p.y;
              __BOT.keyFor(dx, dy);
              if (cd < 26) { openChest(chest); chest.taken = true; chestChase = 0; }
            }
          } else if (foes.length > 0) {
            chestChase = 0;
            // bersaglio piu vicino
            let tgt = foes[0], td = 1e9;
            for (let i = 0; i < foes.length; i++) {
              const e = foes[i], d = Math.hypot(e.x - p.x, e.y - p.y);
              // prima chi si vede: dietro un muro conta molto piu lontano
              const w = d + (losClear(G.room, p.x, p.y - 3, e.x, e.y - 2) ? 0 : 1000);
              if (w < td) { td = w; tgt = e; }
            }
            const blind = td >= 1000;
            if (blind) td -= 1000;
            const sec = p.wep.secondary;
            // arma: secondaria quando il revolver ricarica e c'e riserva
            if (sec && sec.reserve > 0 && p.wep.primary.reloading && p.active === 'primary') { wantWeapon = 2; m.secondary = sec.id; }
            else if (p.active === 'secondary' && (!sec || (sec.mag <= 0 && sec.reserve <= 0) || (!p.wep.primary.reloading && !sec.reloading && sec.mag > 0 && td < 90))) wantWeapon = 1;
            const def = curDef(p);
            const sp = (def.bulletSpeed || 520);
            const dist = Math.hypot(tgt.x - p.x, tgt.y - p.y);
            const lead = Math.min(0.35, dist / sp);
            const ax = tgt.x + (tgt.vx || 0) * lead, ay = (tgt.y - 2) + (tgt.vy || 0) * lead;
            mouse.x = ax - view.x; mouse.y = ay - view.y;
            mouse.down = !blind;
            if (!blind && frame % 40 === 0 && p.act && activeReady(p)) wantActive = true;
            // movimento: orbita a distanza ~150, schiva i proiettili in arrivo
            let dx = p.x - tgt.x, dy = p.y - tgt.y, dl = Math.hypot(dx, dy) || 1;
            dx /= dl; dy /= dl;
            const want = def.melee ? 24 : 150;
            let mx = dx * ((want - dist) / 70), my = dy * ((want - dist) / 70);
            // strafe
            const sgn = (frame % 180 < 90) ? 1 : -1;
            mx += -dy * 0.85 * sgn; my += dx * 0.85 * sgn;
            // nessuno in vista: aggira gli ostacoli come fanno i banditi
            if (blind) { const nd = navDir(__BOT.me || (__BOT.me = {}), tgt.x, tgt.y, dt, G.room, Object.assign(__BOT.me, { x: p.x, y: p.y })); mx = nd.x * 2; my = nd.y * 2; }
            // via dalle pareti
            if (p.x < A.x0 + 34) mx += 1.2; if (p.x > A.x1 - 34) mx -= 1.2;
            if (p.y < A.y0 + 34) my += 1.2; if (p.y > A.y1 - 34) my -= 1.2;
            // schivata: proiettile nemico in rotta di collisione
            let danger = false, bestDot = 0;
            for (let i = 0; i < G.eb.length; i++) {
              const b = G.eb[i];
              const rx = p.x - b.x, ry = p.y - 2 - b.y;
              const d = Math.hypot(rx, ry);
              if (d > 120) continue;
              const bs = Math.hypot(b.vx, b.vy) || 1;
              const dot = (rx * b.vx + ry * b.vy) / (d * bs || 1);
              if (dot > 0.94 && d < 95) { danger = true; if (dot > bestDot) bestDot = dot; }
            }
            const meleeThreat = !def.melee && td < 62 && (tgt.ai === 'cane' || tgt.type === 'melee' || tgt.type === 'caricatore' || tgt.type === 'cavaliere');
            if ((danger || meleeThreat) && p.rollT <= 0 && p.rollRecT <= 0 && p.rollCD <= 0) {
              const pv = meleeThreat ? { x: dx, y: dy } : { x: -b_perp(dx, dy).x, y: -b_perp(dx, dy).y };
              const px = pv.x, py = pv.y;
              keys.KeyA = px < -0.25; keys.KeyD = px > 0.25; keys.KeyW = py < -0.25; keys.KeyS = py > 0.25;
              wantDash = true; rolls++; m.rolls++;
            } else if (p.rollT <= 0 && p.rollRecT <= 0 && p.rollCD <= 0 && (p.ups.tuffo || 0) > 0 && td < 150 && frame % 9 === 0) {
              keys.KeyA = sgn > 0; keys.KeyD = sgn < 0; wantDash = true; rolls++;
            } else {
              __BOT.keyFor(mx, my);
              // se bloccato contro un muro, cambia lato dello strafe
              if (Math.hypot(p.vx, p.vy) < 12) m.stuck++;
              if (m.stuck > 20) { frame += 95; m.stuck = 0; }
            }
            if (p.rollT > 0) {
              keys.KeyA = p.rollDX < -0.25; keys.KeyD = p.rollDX > 0.25; keys.KeyW = p.rollDY < -0.25; keys.KeyS = p.rollDY > 0.25;
            }
          } else {
            // stanza pulita: vai verso la porta o il prossimo nodo
            const cleared = G.door && (G.door.state === 'open');
            if (cleared) {
              const plan = G.floorPlan, cur = G.node;
              if (cur === plan.bossId) {
                const nd = plan.nodes[cur];
                if (nd && nd.doors && nd.doors.N != null) exitRoom('N');
                else exitRoom('N');
              } else {
                let nxt;
              // presa la chiave, passa dalla bottega prima del boss
              const shop = __BOT.isolate ? null : plan.nodes.find(function (n) { return n.type === 'shop'; });
              if (shop && cur === shop.id) m.shopFloor = G.floor;
              const hopShop = shop && !floorNeedsKey() && m.shopFloor !== G.floor ? __BOT.pathNext(plan, cur, shop.id, plan.bossId) : null;
              if (hopShop != null) nxt = hopShop;
              else if (floorNeedsKey()) {
                let best = null;
                for (let i = 0; i < plan.nodes.length; i++) {
                  const n = plan.nodes[i];
                  if (n.type !== 'elite') continue;
                  const hop = __BOT.pathNext(plan, cur, n.id, plan.bossId);
                  if (hop != null) { best = hop; break; }
                }
                nxt = best;
              } else nxt = __BOT.pathNext(plan, cur, plan.bossId);
                const dir = nxt != null ? __BOT.dirTo(plan, cur, nxt) : null;
                if (dir) exitRoom(dir);
              }
            } else {
              // aspetta la fine della pulizia restando al centro
              __BOT.keyFor((A.x0 + A.x1) / 2 - p.x, (A.y0 + A.y1) / 2 - p.y);
            }
          }
        }
        update(dt);
        t += dt; frame++;
      }
    } catch (err) { m.error = String(err && err.message || err); }
    const p = G.player;
    m.win = G.state === 'victory';
    m.floor = G.floor;
    m.time = Math.round(G.runTime || t);
    m.kills = G.runStats.kills || 0;
    m.eliteKills = G.runStats.eliteKills || 0;
    m.chests = G.runStats.chests || 0;
    m.bosses = G.runStats.bosses || 0;
    m.coins = G.coinsGot; m.spent = G.coinsGot - G.coins; m.credits = G.runCredits;
    if (p && p.wep && p.wep.secondary) m.secondary = p.wep.secondary.id;
    m.hp = p ? p.hp : 0;
    m.state = G.state;
    return m;
  }
};
function b_perp(x, y) { return { x: -y, y: x }; }
`;

function makeRunner() {
  const ctx = loadGame();
  vm.runInContext(BOT_SRC, ctx);
  return ctx;
}

const PROFILES = {
  upgrades: [
    { name: 'base', ups: [] },
    { name: 'calibro1', ups: [['calibro', 1]] },
    { name: 'calibro2', ups: [['calibro', 2]] },
    { name: 'calibro3', ups: [['calibro', 3]] },
    { name: 'ultimo1', ups: [['ultimo', 1]] },
    { name: 'ultimo2', ups: [['ultimo', 2]] },
    { name: 'tuffo1', ups: [['tuffo', 1]] },
    { name: 'tuffo2', ups: [['tuffo', 2]] },
    { name: 'tuffo1+caduta', ups: [['tuffo', 1], ['schivata', 1]] },
    { name: 'mira1', ups: [['mira', 1]] },
    { name: 'mira2', ups: [['mira', 2]] },
    { name: 'perforante1', ups: [['perforante', 1]] },
    { name: 'perforante2', ups: [['perforante', 2]] },
    { name: 'grilletto1', ups: [['grilletto', 1]] },
    { name: 'ricarica1', ups: [['ricarica', 1]] },
    { name: 'schivata1', ups: [['schivata', 1]] },
    { name: 'stivali1', ups: [['stivali', 1]] },
    { name: 'rimbalzo1', ups: [['rimbalzo', 1]] },
    { name: 'rimbalzo2', ups: [['rimbalzo', 2]] },
  ],
  weapons: null, // generato da DATA.SECONDARY_IDS
  natural: [{ name: 'naturale', ups: [] }],
};

function runBot(ctx, opts) {
  opts = opts || {};
  const seed = opts.seed || 1;
  const daily = !!opts.daily;
  const setup = opts.setup || [];
  if (!ctx.__rng) vm.runInContext('function __rng(a) { a = (a >>> 0) || 1; return function () { a = (a + 0x6D2B79F5) >>> 0; let t = Math.imul(a ^ (a >>> 15), a | 1); t ^= t + Math.imul(t ^ (t >>> 7), t | 61); return ((t ^ (t >>> 14)) >>> 0) / 4294967296; }; }', ctx);
  if (opts.primary) vm.runInContext('SAVE.primaries.push("' + opts.primary + '"); SAVE.primary = "' + opts.primary + '";', ctx);
  vm.runInContext('toMenu(); Math.random = __rng(' + seed + '); startRun(' + (daily ? '{ daily: true }' : '{}') + ');', ctx);
  let init = '';
  if (opts.secondary) init += 'giveSecondary("' + opts.secondary + '");';
  (opts.ups || []).forEach(function (u) { for (let i = 0; i < u[1]; i++) init += 'applyUpgrade("' + u[0] + '");'; });
  if (init) vm.runInContext(init, ctx);
  vm.runInContext('G.toast = null; G.pendingToasts = [];', ctx);
  return ctx.__BOT.play({ dt: opts.dt || 1 / 30, maxT: opts.maxT || 420, isolate: !!opts.isolate });
}

function buildProfiles() {
  const ctx = makeRunner();
  const secIds = vm.runInContext('DATA.SECONDARY_IDS', ctx);
  PROFILES.weapons = secIds.map(function (id) { return { name: id, secondary: id }; });
  return PROFILES;
}

// from: primo seme, per dividere una misura lunga in piu' processi; primary: arma primaria
function runSuite(name, seeds, filter, from, primary) {
  const profiles = buildProfiles()[name];
  if (!profiles) throw new Error('suite sconosciuta: ' + name);
  const ctx = makeRunner();
  const out = [];
  for (let pi = 0; pi < profiles.length; pi++) {
    const pr = profiles[pi];
    if (filter && filter.length && filter.indexOf(pr.name) < 0) continue;
    const row = { name: pr.name, runs: 0, wins: 0, floorSum: 0, timeSum: 0, killsSum: 0, bosses: 0, chests: 0, coins: 0, spent: 0, credits: 0, floors: 0, errors: 0 };
    for (let s = from || 0; s < (from || 0) + seeds; s++) {
      const seed = 1000 + s * 37;
      let res;
      const iso = name !== 'natural';
      try { res = runBot(ctx, { seed: seed, ups: pr.ups || [], secondary: pr.secondary || null, primary: primary, isolate: iso }); }
      catch (e) { res = { error: String(e && e.message || e), win: false, floor: 1, time: 0, kills: 0, bosses: 0, chests: 0 }; }
      row.runs++;
      if (res.error) row.errors++;
      if (res.win) row.wins++;
      row.floorSum += res.floor || 1;
      row.timeSum += res.time || 0;
      row.killsSum += res.kills || 0;
      row.bosses += res.bosses || 0;
      row.chests += res.chests || 0;
      row.coins += res.coins || 0; row.spent += res.spent || 0; row.credits += res.credits || 0; row.floors += res.floor || 1;
    }
    row.winPct = Math.round(row.wins / row.runs * 100);
    row.avgFloor = +(row.floorSum / row.runs).toFixed(2);
    row.avgTime = Math.round(row.timeSum / row.runs);
    row.avgKills = +(row.killsSum / row.runs).toFixed(1);
    out.push(row);
  }
  return out;
}

function printTable(title, rows) {
  console.log('\n' + title);
  console.log('  profilo           esiti  piano  tempo  uccisi  boss  forzieri  err  $/piano  spesi  crediti');
  rows.forEach(function (r) {
    const name = r.name.length > 16 ? r.name.slice(0, 16) : r.name;
    console.log('  ' + name.padEnd(16) + ' ' + (r.wins + '/' + r.runs).padEnd(6) + ' ' + String(r.avgFloor).padEnd(6) + ' ' + String(r.avgTime).padEnd(6) + ' ' + String(r.avgKills).padEnd(7) + ' ' + String(r.bosses).padEnd(5) + ' ' + String(r.chests).padEnd(9) + ' ' + String(r.errors).padEnd(4) + ' ' + String(Math.round(r.coins / r.floors)).padEnd(8) + ' ' + String(Math.round(r.spent / r.floors)).padEnd(6) + ' ' + Math.round(r.credits / r.runs));
  });
}

function parseArgs(argv) {
  const a = { seeds: 8, suite: 'all', only: null, json: null, from: 0, primary: null };
  for (let i = 0; i < argv.length; i++) {
    const k = argv[i];
    if (k === '--seeds') a.seeds = Math.max(1, parseInt(argv[++i], 10) || 8);
    else if (k === '--suite') a.suite = argv[++i] || 'all';
    else if (k === '--from') a.from = Math.max(0, parseInt(argv[++i], 10) || 0);
    else if (k === '--primary') a.primary = argv[++i];
    else if (k === '--only') a.only = (argv[++i] || '').split(',').filter(Boolean);
    else if (k === '--json') a.json = argv[++i] || 'playtest.json';
  }
  return a;
}

if (require.main === module) {
  const args = parseArgs(process.argv.slice(2));
  const report = { seeds: args.seeds, suites: {} };
  const suites = args.suite === 'all' ? ['upgrades', 'weapons', 'natural'] : [args.suite];
  suites.forEach(function (s) {
    const rows = runSuite(s, args.seeds, args.only, args.from, args.primary);
    report.suites[s] = rows;
    printTable(s.toUpperCase() + ' (' + args.seeds + ' semi)', rows);
  });
  if (args.json) fs.writeFileSync(path.join(process.cwd(), args.json), JSON.stringify(report, null, 2));
  console.log('');
}

module.exports = { loadGame: loadGame, makeRunner: makeRunner, runBot: runBot, runSuite: runSuite, mulberry32: mulberry32 };
