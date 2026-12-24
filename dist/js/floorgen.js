'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - floorgen.js
   Generatore delle mappe dei piani: stanze disposte su una
   griglia (stile Isaac), collegate da porte. Le stanze sono
   gia tutte li: si gira liberamente finche le porte sono aperte.
   Modulo autonomo (browser + Node per i test).
   ============================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.FloorGen = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  // intervallo del numero di stanze per piano
  const FLOOR_ROOMS = { 1: [9, 11], 2: [11, 14], 3: [13, 16], 4: [15, 18] };
  const DIRS = { N: [0, -1], E: [1, 0], S: [0, 1], W: [-1, 0] };
  const DIR_LIST = ['N', 'E', 'S', 'W'];
  const OPP = { N: 'S', S: 'N', E: 'W', W: 'E' };
  const GRID_LIMIT = 3;
  // una porta per ogni casella del muro: 'N' 'E' 'S' 'W' per la prima (da sinistra o dall'alto),
  // 'N1' 'S1' per la seconda colonna, 'E1' 'W1' per la seconda riga
  const DOOR_KEYS = DIR_LIST.concat(DIR_LIST.map(function (d) { return d + '1'; }));
  // stanze grandi: larghezza e altezza in caselle, peso di scelta, a L o no.
  // Una stanza a L e' una 2x2 senza la casella in basso a sinistra (cut 'SW') o a destra ('SE')
  const BIG_SIZES = [[2, 1, 0.33], [1, 2, 0.22], [2, 2, 0.22], [2, 2, 0.23, true]];
  const EVENT_TYPES = ['duel', 'poker', 'pact', 'prisoner'];
  const TYPE_DESC = {
    duel: 'DUELLO', poker: 'POKER', pact: 'UN FORESTIERO', prisoner: 'PRIGIONIERO',
    start: 'PUNTO DI PARTENZA',
    combat: 'ELIMINA I BANDITI',
    treasure: 'FORZIERE GARANTITO',
    shop: 'TUTTO HA UN PREZZO',
    elite: 'UN BANDITO ELITE',
    boss: 'IL SIGNORE DEL PIANO',
  };
  function key(x, y) { return x + ',' + y; }
  function shuffle(arr, rand) {
    for (let i = arr.length - 1; i > 0; i--) {
      const j = Math.floor(rand() * (i + 1));
      const t = arr[i]; arr[i] = arr[j]; arr[j] = t;
    }
    return arr;
  }
  function makeNode(id, gx, gy, theme, w, h, cut) {
    return {
      id: id, gx: gx, gy: gy, w: w || 1, h: h || 1, cut: cut || null, type: 'combat', theme: theme, layer: 0,
      visited: false, chest: false, secret: false, secretSide: 'L', secretY: 208,
      hazard: null, shapeId: null,
      doors: { N: null, E: null, S: null, W: null },
    };
  }
  function isBig(n) { return n.w * n.h > 1; }
  function doorDir(key) { return key.charAt(0); }
  function doorIndex(key) { return key.length > 1 ? 1 : 0; }
  function hasCell(n, x, y) {
    if (x < n.gx || y < n.gy || x >= n.gx + n.w || y >= n.gy + n.h) return false;
    return !n.cut || y === n.gy || x !== n.gx + (n.cut === 'SW' ? 0 : 1);
  }
  function cellsOf(n) {
    const out = [];
    for (let y = n.gy; y < n.gy + n.h; y++) for (let x = n.gx; x < n.gx + n.w; x++) if (hasCell(n, x, y)) out.push({ x: x, y: y });
    return out;
  }
  // casella della stanza su cui si apre la porta e casella che le sta di fronte
  function doorCells(n, key) {
    const d = doorDir(key), i = doorIndex(key);
    let x = d === 'W' ? n.gx : d === 'E' ? n.gx + n.w - 1 : n.gx + i;
    let y = d === 'N' ? n.gy : d === 'S' ? n.gy + n.h - 1 : n.gy + i;
    // sull'angolo mancante di una L la porta si apre sul muro interno
    if (!hasCell(n, x, y)) { x -= d === 'S' ? 0 : DIRS[d][0]; y -= d === 'S' ? 1 : 0; }
    return { x: x, y: y, nx: x + DIRS[d][0], ny: y + DIRS[d][1] };
  }
  function slotsOf(n) {
    return DOOR_KEYS.filter(function (k) { return !doorIndex(k) || (doorDir(k) === 'N' || doorDir(k) === 'S' ? n.w : n.h) > 1; });
  }
  // un muro intero senza porte
  function wallFree(n, dir) { return n.doors[dir] == null && n.doors[dir + '1'] == null; }
  function degree(n) {
    const seen = {};
    DOOR_KEYS.forEach(function (k) { if (n.doors[k] != null) seen[n.doors[k]] = true; });
    return Object.keys(seen).length;
  }
  function flipTheme(t) { return t === 'saloon' ? 'street' : 'saloon'; }

  // genera il piano completo. rand: funzione 0..1 (default Math.random)
  function generate(floor, rand) {
    const rng = rand || Math.random;
    const range = FLOOR_ROOMS[floor] || FLOOR_ROOMS[4];
    const target = range[0] + Math.floor(rng() * (range[1] - range[0] + 1));
    // 0-2 stanze ad anello: si parte da un albero piu piccolo e si chiudono i buchi
    const loopWant = rng() < 0.8 ? 1 + Math.floor(rng() * 2) : 0;
    const cells = {};
    const nodes = [];
    const startTheme = rng() < 0.5 ? 'saloon' : 'street';
    const start = makeNode(0, 0, 0, startTheme);
    start.type = 'start';
    nodes.push(start); cells[key(0, 0)] = start;
    const recent = [start];
    let guard = 0, bigLeft = rng() < 0.35 ? 2 : 1;
    // stanza nuova sulla griglia: una porta su ogni casella che ne tocca un'altra
    function place(gx, gy, w, h, cut) {
      const n = makeNode(nodes.length, gx, gy, rng() < 0.62 ? startTheme : flipTheme(startTheme), w, h, cut);
      nodes.push(n);
      cellsOf(n).forEach(function (c) { cells[key(c.x, c.y)] = n; });
      slotsOf(n).forEach(function (k) {
        if (n.doors[k] === undefined) n.doors[k] = null;
        const c = doorCells(n, k), o = cells[key(c.nx, c.ny)];
        if (!o) return;
        n.doors[k] = o.id;
        o.doors[facingKey(o, doorDir(k), c.nx, c.ny)] = n.id;
      });
      return n;
    }
    function fits(gx, gy, w, h, cut) {
      return cellsOf({ gx: gx, gy: gy, w: w, h: h, cut: cut }).every(function (c) {
        return Math.abs(c.x) <= GRID_LIMIT && Math.abs(c.y) <= GRID_LIMIT && !cells[key(c.x, c.y)];
      });
    }
    // stanze gia presenti che confinano con quella nuova
    function touching(gx, gy, w, h, cut) {
      const probe = { gx: gx, gy: gy, w: w, h: h, cut: cut }, out = [];
      slotsOf(probe).forEach(function (k) {
        const c = doorCells(probe, k), o = cells[key(c.nx, c.ny)];
        if (o && out.indexOf(o) < 0) out.push(o);
      });
      return out;
    }
    function pickSize() {
      let r = rng();
      for (let i = 0; i < BIG_SIZES.length; i++) { r -= BIG_SIZES[i][2]; if (r <= 0) return BIG_SIZES[i]; }
      return BIG_SIZES[0];
    }
    function growTree(limit) {
      while (nodes.length < limit && guard++ < 900) {
        let base;
        if (rng() < 0.55 && recent.length) base = recent[Math.floor(rng() * recent.length)];
        else base = nodes[Math.floor(rng() * nodes.length)];
        // le ultime stanze del piano sono grandi per forza, se ancora ne manca una
        const big = bigLeft > 0 && (rng() < 0.22 || limit - nodes.length <= bigLeft + 1);
        const size = big ? pickSize() : [1, 1], w = size[0], h = size[1];
        const cut = size[3] ? (rng() < 0.5 ? 'SW' : 'SE') : null;
        const slots = shuffle(slotsOf(base), rng);
        for (let di = 0; di < slots.length; di++) {
          const d = doorDir(slots[di]), c = doorCells(base, slots[di]);
          // la stanza grande puo sporgere da un lato o dall'altro della porta
          const slip = Math.floor(rng() * 2);
          const gx = d === 'E' ? c.nx : d === 'W' ? c.nx - w + 1 : c.nx - slip * (w - 1);
          const gy = d === 'S' ? c.ny : d === 'N' ? c.ny - h + 1 : c.ny - slip * (h - 1);
          // la stanza nuova tocca solo quella da cui nasce: niente porte involontarie
          if (!fits(gx, gy, w, h, cut) || touching(gx, gy, w, h, cut).length !== 1) continue;
          const n = place(gx, gy, w, h, cut);
          if (big) bigLeft--;
          recent.push(n); if (recent.length > 4) recent.shift();
          break;
        }
      }
    }
    growTree(Math.max(range[0], target - loopWant));
    // anelli: stanze che chiudono un buco tra due o piu stanze gia presenti (bivi e scorciatoie)
    for (let loops = 0; loops < loopWant && nodes.length < range[1];) {
      const cands = [];
      for (let i = 0; i < nodes.length; i++) {
        const n = nodes[i];
        slotsOf(n).forEach(function (k) {
          const c = doorCells(n, k);
          if (fits(c.nx, c.ny, 1, 1) && touching(c.nx, c.ny, 1, 1).length >= 2) cands.push(c);
        });
      }
      if (!cands.length) break;
      const c = cands[Math.floor(rng() * cands.length)];
      place(c.nx, c.ny, 1, 1);
      loops++;
    }
    growTree(target);
    // distanza dall'ingresso (BFS sulle porte) = livello della stanza
    const queue = [start]; start.layer = 0;
    for (let qi = 0; qi < queue.length; qi++) {
      const cur = queue[qi];
      for (let di = 0; di < DOOR_KEYS.length; di++) {
        const nid = cur.doors[DOOR_KEYS[di]];
        if (nid == null) continue;
        const nb = nodes[nid];
        if (nb.layer === 0 && nb !== start) { nb.layer = cur.layer + 1; queue.push(nb); }
      }
    }
    // il boss: una stanza lontana da una casella, col muro nord libero (porta d'uscita del piano)
    let maxLayer = 0;
    for (let i = 0; i < nodes.length; i++) if (nodes[i].layer > maxLayer) maxLayer = nodes[i].layer;
    let bossCands = nodes.filter(function (n) { return n !== start && !isBig(n) && n.doors.N == null && n.layer >= maxLayer - 1; });
    if (!bossCands.length) bossCands = nodes.filter(function (n) { return n !== start && !isBig(n) && n.doors.N == null; });
    const boss = bossCands.length ? bossCands[Math.floor(rng() * bossCands.length)] : nodes[nodes.length - 1];
    boss.type = 'boss';
    // tesoro: vicolo cieco lontano
    function pickFrom(pool) {
      if (!pool.length) return null;
      let maxL = 0;
      for (let i = 0; i < pool.length; i++) if (pool[i].layer > maxL) maxL = pool[i].layer;
      const top = pool.filter(function (n) { return n.layer >= maxL - 1; });
      return top[Math.floor(rng() * top.length)];
    }
    const leafPool = nodes.filter(function (n) { return n !== start && n !== boss && degree(n) === 1; });
    const openPool = nodes.filter(function (n) { return n !== start && n !== boss; });
    let treasure = pickFrom(leafPool.length ? leafPool : openPool);
    if (treasure) treasure.type = 'treasure';
    // a volte un secondo tesoro in un'altra stanza
    if (rng() < 0.35) {
      const extra = pickFrom(nodes.filter(function (n) { return n !== start && n !== boss && n.type === 'combat'; }));
      if (extra) extra.type = 'treasure';
    }
    // elite: un vicolo cieco (o una stanza lontana), a volte un secondo elite
    // l'elite ha la chiave del boss: deve stare in una stanza che si raggiunge senza attraversarlo
    const open = {}; open[start.id] = true;
    for (const reach = [start]; reach.length;) {
      const cur = reach.pop();
      DOOR_KEYS.forEach(function (k) {
        const nid = cur.doors[k];
        if (nid != null && nid !== boss.id && !open[nid]) { open[nid] = true; reach.push(nodes[nid]); }
      });
    }
    const elitePool2 = nodes.filter(function (n) { return n !== start && n !== boss && n.type === 'combat' && open[n.id]; });
    const elitePool = elitePool2.filter(function (n) { return degree(n) === 1; });
    let elite = pickFrom(elitePool.length ? elitePool : elitePool2);
    if (elite) elite.type = 'elite';
    // bottega: una per piano, meglio in un vicolo cieco, sempre raggiungibile senza la chiave
    const shopPool = nodes.filter(function (n) { return n.type === 'combat' && !isBig(n) && open[n.id]; });
    const shopLeaf = shopPool.filter(function (n) { return degree(n) === 1; });
    const shopFrom = shopLeaf.length ? shopLeaf : shopPool;
    if (shopFrom.length) shopFrom[Math.floor(rng() * shopFrom.length)].type = 'shop';
    if (rng() < 0.35) {
      const extra = pickFrom(nodes.filter(function (n) { return n !== start && n !== boss && n.type === 'combat'; }));
      if (extra) extra.type = 'elite';
    }
    // crepe segrete: 0-2 per piano, su muri laterali liberi da porte
    const secPool = nodes.filter(function (n) {
      return (n.type === 'combat' || n.type === 'elite') && (wallFree(n, 'W') || wallFree(n, 'E'));
    });
    const wantCracks = (rng() < 0.72 ? 1 : 0) + (rng() < 0.35 ? 1 : 0);
    for (let ci = 0; ci < wantCracks && secPool.length; ci++) {
      const sn = secPool.splice(Math.floor(rng() * secPool.length), 1)[0];
      sn.secret = true;
      sn.secretSide = wallFree(sn, 'W') ? 'L' : 'R';
      sn.secretY = [152, 208, 266][Math.floor(rng() * 3)];
    }
    // stanze evento: una al primo piano, poi due diverse; mai dove c'e una crepa
    const evPool = shuffle(nodes.filter(function (n) { return n.type === 'combat' && !n.secret && !isBig(n); }), rng);
    const evTypes = shuffle(EVENT_TYPES.slice(), rng);
    for (let i = 0; i < (floor === 1 ? 1 : 2) && i < evPool.length; i++) evPool[i].type = evTypes[i];
    // capita di rado: niente posto per il boss o per la bottega, si rifa il piano
    if (isBig(boss) || boss.doors.N != null || !shopFrom.length) return generate(floor, rng);
    // limiti della griglia per il disegno della mappa
    let minX = 9, maxX = -9, minY = 9, maxY = -9;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.gx < minX) minX = n.gx; maxX = Math.max(maxX, n.gx + n.w - 1);
      if (n.gy < minY) minY = n.gy; maxY = Math.max(maxY, n.gy + n.h - 1);
    }
    return {
      floor: floor, nodes: nodes, startId: start.id, bossId: boss.id,
      minX: minX, maxX: maxX, minY: minY, maxY: maxY,
    };
  }

  function nodeOf(plan, id) {
    if (!plan || !plan.nodes) return null;
    return plan.nodes[id] || null;
  }
  function neighborsOf(plan, id) {
    const n = nodeOf(plan, id);
    if (!n) return [];
    const out = [];
    DOOR_KEYS.forEach(function (k) {
      if (n.doors[k] != null) out.push({ key: k, dir: doorDir(k), id: n.doors[k], node: nodeOf(plan, n.doors[k]) });
    });
    return out;
  }
  // porta della stanza n che, dal lato opposto a dir, si apre sulla casella (x, y)
  function facingKey(n, dir, x, y) {
    const side = OPP[dir];
    return side + ((side === 'N' || side === 'S' ? x - n.gx : y - n.gy) > 0 ? '1' : '');
  }
  // uscendo da una porta, quella da cui si entra nella stanza accanto
  function entryKey(plan, id, k) {
    const n = nodeOf(plan, id), to = n && nodeOf(plan, n.doors[k]);
    if (!to) return null;
    const c = doorCells(n, k);
    return facingKey(to, doorDir(k), c.nx, c.ny);
  }
  function parentsOf(plan, id) {
    const n = nodeOf(plan, id);
    if (!n) return [];
    const out = [];
    const nb = neighborsOf(plan, id);
    for (let i = 0; i < nb.length; i++) if (nb[i].node && nb[i].node.layer < n.layer) out.push(nb[i].id);
    return out;
  }
  function isPreBoss(plan, id) {
    const n = nodeOf(plan, id);
    if (!n) return false;
    return DOOR_KEYS.some(function (k) { return n.doors[k] === plan.bossId; });
  }
  function reachableFrom(plan, id) {
    const seen = {};
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop();
      if (seen[cur]) continue;
      seen[cur] = true;
      const n = nodeOf(plan, cur);
      if (n) for (let i = 0; i < DOOR_KEYS.length; i++) {
        const nid = n.doors[DOOR_KEYS[i]];
        if (nid != null && !seen[nid]) stack.push(nid);
      }
    }
    return seen;
  }
  // posizioni per la mappa a schermo: griglia reale del piano, nord in alto; x e y sono il centro
  // della stanza, cw e ch la misura di una casella
  function layout(plan, x, y, w, h) {
    const spanX = Math.max(1, plan.maxX - plan.minX), spanY = Math.max(1, plan.maxY - plan.minY);
    const cw = w / (spanX + 1), chh = h / (spanY + 1);
    const out = [];
    for (let i = 0; i < plan.nodes.length; i++) {
      const n = plan.nodes[i];
      out.push({
        id: n.id,
        x: Math.round(x + cw * (n.gx - plan.minX + n.w / 2)),
        y: Math.round(y + chh * (n.gy - plan.minY + n.h / 2)),
        type: n.type, gx: n.gx, gy: n.gy, layer: n.layer, cw: cw, ch: chh,
      });
    }
    return out;
  }

  return {
    FLOOR_ROOMS: FLOOR_ROOMS, DIRS: DIRS, DIR_LIST: DIR_LIST, OPP: OPP, DOOR_KEYS: DOOR_KEYS,
    TYPE_DESC: TYPE_DESC, EVENT_TYPES: EVENT_TYPES,
    generate: generate, nodeOf: nodeOf, neighborsOf: neighborsOf,
    parentsOf: parentsOf, isPreBoss: isPreBoss,
    layout: layout, reachableFrom: reachableFrom,
    doorDir: doorDir, doorIndex: doorIndex, doorCells: doorCells, cellsOf: cellsOf, slotsOf: slotsOf, entryKey: entryKey, isBig: isBig, wallFree: wallFree,
  };
});
