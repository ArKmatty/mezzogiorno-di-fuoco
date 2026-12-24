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
  function makeNode(id, gx, gy, theme) {
    return {
      id: id, gx: gx, gy: gy, type: 'combat', theme: theme, layer: 0,
      visited: false, chest: false, secret: false, secretSide: 'L', secretY: 208,
      hazard: null, shapeId: null,
      doors: { N: null, E: null, S: null, W: null },
    };
  }
  function link(a, b, dir) { a.doors[dir] = b.id; b.doors[OPP[dir]] = a.id; }
  function degree(n) { let d = 0; for (let i = 0; i < 4; i++) if (n.doors[DIR_LIST[i]] != null) d++; return d; }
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
    let guard = 0;
    function growTree(limit) {
      while (nodes.length < limit && guard++ < 900) {
        let base;
        if (rng() < 0.55 && recent.length) base = recent[Math.floor(rng() * recent.length)];
        else base = nodes[Math.floor(rng() * nodes.length)];
        const dirs = shuffle(DIR_LIST.slice(), rng);
        for (let di = 0; di < dirs.length; di++) {
          const d = dirs[di];
          const nx = base.gx + DIRS[d][0], ny = base.gy + DIRS[d][1];
          if (Math.abs(nx) > GRID_LIMIT || Math.abs(ny) > GRID_LIMIT) continue;
          if (cells[key(nx, ny)]) continue;
          // la stanza nuova tocca solo quella da cui nasce: niente porte involontarie
          let touch = 0;
          for (let oi = 0; oi < 4; oi++) {
            const od = DIR_LIST[oi];
            if (cells[key(nx + DIRS[od][0], ny + DIRS[od][1])]) touch++;
          }
          if (touch !== 1) continue;
          const theme = rng() < 0.62 ? startTheme : flipTheme(startTheme);
          const n = makeNode(nodes.length, nx, ny, theme);
          nodes.push(n); cells[key(nx, ny)] = n;
          link(base, n, d);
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
        for (let di = 0; di < 4; di++) {
          const d = DIR_LIST[di];
          const nx = n.gx + DIRS[d][0], ny = n.gy + DIRS[d][1];
          if (Math.abs(nx) > GRID_LIMIT || Math.abs(ny) > GRID_LIMIT || cells[key(nx, ny)]) continue;
          const nb = [];
          for (let oi = 0; oi < 4; oi++) {
            const od = DIR_LIST[oi];
            const o = cells[key(nx + DIRS[od][0], ny + DIRS[od][1])];
            if (o) nb.push({ o: o, dir: od });
          }
          if (nb.length >= 2) cands.push({ nx: nx, ny: ny, nb: nb });
        }
      }
      if (!cands.length) break;
      const c = cands[Math.floor(rng() * cands.length)];
      const theme = rng() < 0.62 ? startTheme : flipTheme(startTheme);
      const n = makeNode(nodes.length, c.nx, c.ny, theme);
      nodes.push(n); cells[key(c.nx, c.ny)] = n;
      for (let i = 0; i < c.nb.length; i++) link(n, c.nb[i].o, c.nb[i].dir);
      loops++;
    }
    growTree(target);
    // distanza dall'ingresso (BFS sulle porte) = livello della stanza
    const queue = [start]; start.layer = 0;
    for (let qi = 0; qi < queue.length; qi++) {
      const cur = queue[qi];
      for (let di = 0; di < 4; di++) {
        const nid = cur.doors[DIR_LIST[di]];
        if (nid == null) continue;
        const nb = nodes[nid];
        if (nb.layer === 0 && nb !== start) { nb.layer = cur.layer + 1; queue.push(nb); }
      }
    }
    // il boss: una stanza lontana con il muro nord libero (porta d'uscita del piano)
    let maxLayer = 0;
    for (let i = 0; i < nodes.length; i++) if (nodes[i].layer > maxLayer) maxLayer = nodes[i].layer;
    let bossCands = nodes.filter(function (n) { return n !== start && n.doors.N == null && n.layer >= maxLayer - 1; });
    if (!bossCands.length) bossCands = nodes.filter(function (n) { return n !== start && n.doors.N == null; });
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
      DIR_LIST.forEach(function (d) {
        const nid = cur.doors[d];
        if (nid != null && nid !== boss.id && !open[nid]) { open[nid] = true; reach.push(nodes[nid]); }
      });
    }
    const elitePool2 = nodes.filter(function (n) { return n !== start && n !== boss && n.type === 'combat' && open[n.id]; });
    const elitePool = elitePool2.filter(function (n) { return degree(n) === 1; });
    let elite = pickFrom(elitePool.length ? elitePool : elitePool2);
    if (elite) elite.type = 'elite';
    // bottega: una per piano, meglio in un vicolo cieco, sempre raggiungibile senza la chiave
    const shopPool = nodes.filter(function (n) { return n.type === 'combat' && open[n.id]; });
    const shopLeaf = shopPool.filter(function (n) { return degree(n) === 1; });
    const shopFrom = shopLeaf.length ? shopLeaf : shopPool;
    if (shopFrom.length) shopFrom[Math.floor(rng() * shopFrom.length)].type = 'shop';
    if (rng() < 0.35) {
      const extra = pickFrom(nodes.filter(function (n) { return n !== start && n !== boss && n.type === 'combat'; }));
      if (extra) extra.type = 'elite';
    }
    // crepe segrete: 0-2 per piano, su muri laterali liberi da porte
    const secPool = nodes.filter(function (n) {
      return (n.type === 'combat' || n.type === 'elite') && (n.doors.W == null || n.doors.E == null);
    });
    const wantCracks = (rng() < 0.72 ? 1 : 0) + (rng() < 0.35 ? 1 : 0);
    for (let ci = 0; ci < wantCracks && secPool.length; ci++) {
      const sn = secPool.splice(Math.floor(rng() * secPool.length), 1)[0];
      sn.secret = true;
      sn.secretSide = sn.doors.W == null ? 'L' : 'R';
      sn.secretY = [152, 208, 266][Math.floor(rng() * 3)];
    }
    // stanze evento: una al primo piano, poi due diverse; mai dove c'e una crepa
    const evPool = shuffle(nodes.filter(function (n) { return n.type === 'combat' && !n.secret && n !== start; }), rng);
    const evTypes = shuffle(EVENT_TYPES.slice(), rng);
    for (let i = 0; i < (floor === 1 ? 1 : 2) && i < evPool.length; i++) evPool[i].type = evTypes[i];
    // limiti della griglia per il disegno della mappa
    let minX = 9, maxX = -9, minY = 9, maxY = -9;
    for (let i = 0; i < nodes.length; i++) {
      const n = nodes[i];
      if (n.gx < minX) minX = n.gx; if (n.gx > maxX) maxX = n.gx;
      if (n.gy < minY) minY = n.gy; if (n.gy > maxY) maxY = n.gy;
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
    for (let i = 0; i < 4; i++) {
      const dir = DIR_LIST[i];
      if (n.doors[dir] != null) out.push({ dir: dir, id: n.doors[dir], node: nodeOf(plan, n.doors[dir]) });
    }
    return out;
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
    for (let i = 0; i < 4; i++) if (n.doors[DIR_LIST[i]] === plan.bossId) return true;
    return false;
  }
  function reachableFrom(plan, id) {
    const seen = {};
    const stack = [id];
    while (stack.length) {
      const cur = stack.pop();
      if (seen[cur]) continue;
      seen[cur] = true;
      const n = nodeOf(plan, cur);
      if (n) for (let i = 0; i < 4; i++) {
        const nid = n.doors[DIR_LIST[i]];
        if (nid != null && !seen[nid]) stack.push(nid);
      }
    }
    return seen;
  }
  // posizioni per la mappa a schermo: griglia reale del piano, nord in alto
  function layout(plan, x, y, w, h) {
    const spanX = Math.max(1, plan.maxX - plan.minX), spanY = Math.max(1, plan.maxY - plan.minY);
    const cw = w / (spanX + 1), chh = h / (spanY + 1);
    const out = [];
    for (let i = 0; i < plan.nodes.length; i++) {
      const n = plan.nodes[i];
      out.push({
        id: n.id,
        x: Math.round(x + cw * (n.gx - plan.minX + 0.5)),
        y: Math.round(y + chh * (n.gy - plan.minY + 0.5)),
        type: n.type, gx: n.gx, gy: n.gy, layer: n.layer,
      });
    }
    return out;
  }

  return {
    FLOOR_ROOMS: FLOOR_ROOMS, DIRS: DIRS, DIR_LIST: DIR_LIST, OPP: OPP,
    TYPE_DESC: TYPE_DESC, EVENT_TYPES: EVENT_TYPES,
    generate: generate, nodeOf: nodeOf, neighborsOf: neighborsOf,
    parentsOf: parentsOf, isPreBoss: isPreBoss,
    layout: layout, reachableFrom: reachableFrom,
  };
});
