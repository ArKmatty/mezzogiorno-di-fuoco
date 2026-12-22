'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - game.js
   Mappa del piano, render finale, ciclo, avvio.
   ============================================================ */
// Aspetto di un nodo della mappa: usato sia dalle stanze sia dalla legenda.
function mapNodeLook(type, visited, isCurrent) {
  let body = '#5a3a22', rim = '#c9913c', txt = '#ffe6b4';
  if (type === 'treasure') { body = '#8a6220'; rim = '#ffd24a'; txt = '#fff3c4'; }
  if (type === 'elite') { body = '#6a2226'; rim = '#e05a4a'; txt = '#ffd0b8'; }
  if (type === 'boss') { body = '#4e1216'; rim = '#ff5a4a'; txt = '#fff0c8'; }
  let ch = type === 'start' ? 'S' : type === 'treasure' ? 'T' : type === 'elite' ? 'E' : type === 'boss' ? 'B' : '+';
  let chCol = (type === 'combat' && visited) ? rim : txt;
  if (!visited) { body = '#2a2018'; rim = '#7a6a52'; txt = '#c9b48a'; ch = '?'; chCol = txt; }
  if (isCurrent) { body = '#ffd24a'; rim = '#ffe08a'; txt = '#2a120c'; ch = '+'; chCol = '#2a120c'; }
  return { body: body, rim: rim, txt: txt, ch: ch, chCol: chCol };
}
function drawFloorMap(g, t) {
  const plan = G.floorPlan; if (!plan) return;
  const k = clamp((G.mapT || 0) / 0.12, 0, 1);
  g.save();
  g.globalAlpha = k * 0.62;
  g.fillStyle = '#080508'; g.fillRect(0, 0, W, H);
  g.restore();
  g.save();
  g.globalAlpha = k;
  flatPanel(g, 92, 26, 456, 312, '#b58645');
  ART.title(g, 'MAPPA - PIANO ' + G.floor + ' - ' + floorAreaName(G.floor), 320, 34, 2, { align: 'center' });
  const mod = G.runMod;
  const sub = mod ? 'Variante: ' + sentence(mod.name) + ' - ' + sentence(mod.desc) : 'Le stanze sono collegate da porte: scegli tu dove andare';
  ART.uiText(g, uiTruncate(sub, 432, 10, 600), 320, 57, '#f2dcae', { align: 'center', size: 10, weight: 600 });
  ART.rect(g, 112, 70, 416, 1, 'rgba(201,145,60,0.4)');
  const pos = FloorGen.layout(plan, 140, 74, 360, 160);
  const cur = planNode(); const curId = cur ? cur.id : -1;
  // stanze note: visitate oppure adiacenti a una visitata
  const known = {};
  for (let i = 0; i < plan.nodes.length; i++) {
    const n = plan.nodes[i];
    if (n.visited) {
      known[n.id] = true;
      for (let di = 0; di < 4; di++) { const nid = n.doors[FloorGen.DIR_LIST[di]]; if (nid != null) known[nid] = true; }
    }
  }
  // corridoi tra stanze note
  for (let i = 0; i < plan.nodes.length; i++) {
    const nd = plan.nodes[i]; if (!nd.visited) continue;
    for (let di = 0; di < 4; di++) {
      const dir = FloorGen.DIR_LIST[di];
      const nid = nd.doors[dir]; if (nid == null || nid < nd.id) continue;
      const pb = pos[nid], pa = pos[nd.id];
      const bothVis = plan.nodes[nid].visited;
      g.save();
      g.globalAlpha = bothVis ? 0.85 : 0.4;
      g.strokeStyle = bothVis ? '#d9a04a' : '#7a6a52'; g.lineWidth = bothVis ? 3 : 2;
      g.beginPath(); g.moveTo(pa.x, pa.y); g.lineTo(pb.x, pb.y); g.stroke();
      g.restore();
    }
  }
  // stanze non ancora scoperte: sagome tenui, senza tipo ne collegamenti, per far leggere l'estensione del piano
  for (let i = 0; i < plan.nodes.length; i++) {
    if (known[i]) continue;
    const p = pos[i]; if (!p) continue;
    const gx = Math.round(p.x - 10), gy = Math.round(p.y - 7);
    ART.rect(g, gx - 1, gy - 1, 22, 16, 'rgba(13,7,6,0.5)');
    ART.rect(g, gx, gy, 20, 14, '#1b1410');
    ART.rect(g, gx, gy, 20, 1, '#463a2c');
    ART.rect(g, gx, gy, 1, 14, '#2f261e');
    ART.rect(g, gx, gy + 13, 20, 1, 'rgba(0,0,0,0.3)');
    ART.text(g, '?', Math.round(p.x), gy + 4, '#6a5b48', { align: 'center' });
  }
  for (let i = 0; i < plan.nodes.length; i++) {
    const nd = plan.nodes[i], p = pos[i]; if (!p || !known[nd.id]) continue;
    const isCur = nd.id === curId, vis = nd.visited;
    let w = 24, h = 18;
    if (nd.type === 'boss') { w = 30; h = 22; }
    const look = mapNodeLook(nd.type, vis, isCur);
    g.save();
    if (!vis) g.globalAlpha = 0.85;
    const rx = Math.round(p.x - w / 2), ry = Math.round(p.y - h / 2);
    ART.rect(g, rx - 2, ry - 2, w + 4, h + 4, '#0d0706');
    ART.rect(g, rx - 1, ry - 1, w + 2, h + 2, isCur ? '#ffe08a' : look.rim);
    ART.rect(g, rx, ry, w, h, look.body);
    ART.rect(g, rx, ry, w, 2, look.rim);
    ART.rect(g, rx, ry + h - 2, w, 2, 'rgba(0,0,0,0.35)');
    if (nd.type === 'treasure' || nd.type === 'boss') ART.star(g, rx + 4, ry + 4, 2, isCur ? '#2a120c' : look.rim);
    if (!vis && Math.floor(t * 3 + i) % 4 === 0) ART.rect(g, rx - 3, ry - 3, w + 6, h + 6, 'rgba(255,233,160,0.14)');
    if (isCur) { g.save(); g.globalAlpha = 0.3 + 0.2 * Math.sin(t * 5); ART.rect(g, rx - 4, ry - 4, w + 8, h + 8, '#ffd24a'); g.restore(); }
    ART.text(g, look.ch, Math.round(p.x), Math.round(p.y) - 3, look.chCol, { align: 'center', outline: isCur ? '#ffe08a' : '#0d0706' });
    if (nd.secret && vis) { ART.rect(g, rx + w + 1, ry - 1, 4, 4, '#0d0706'); ART.rect(g, rx + w + 2, ry, 2, 2, '#9fd0e8'); }
    g.restore();
  }
  // legenda: piccoli nodi con gli stessi colori e simboli della mappa
  const leg = [
    { label: 'Tu sei qui', look: mapNodeLook('combat', true, true) },
    { label: 'Banditi', look: mapNodeLook('combat', true, false) },
    { label: 'Tesoro', look: mapNodeLook('treasure', true, false) },
    { label: 'Elite', look: mapNodeLook('elite', true, false) },
    { label: 'Boss', look: mapNodeLook('boss', true, false) },
    { label: 'Da esplorare', look: mapNodeLook('combat', false, false) },
  ];
  const lws = [];
  let totalW = 0;
  for (let i = 0; i < leg.length; i++) {
    lws[i] = uiMeasure(leg[i].label, 10, 500);
    totalW += 17 + lws[i] + (i ? 9 : 0);
  }
  let lx = Math.round(320 - totalW / 2);
  for (let i = 0; i < leg.length; i++) {
    const look = leg[i].look, sy = 246;
    ART.rect(g, lx, sy, 14, 12, '#0d0706');
    ART.rect(g, lx + 1, sy + 1, 12, 10, look.rim);
    ART.rect(g, lx + 2, sy + 2, 10, 8, look.body);
    ART.text(g, look.ch, lx + 7, sy + 2, look.chCol, { align: 'center' });
    ART.uiText(g, leg[i].label, lx + 17, 249, '#f2e2c4', { size: 10 });
    lx += 17 + lws[i] + 9;
  }
  ART.uiText(g, 'S = ingresso · sagoma = stanza ignota · azzurro = crepa segreta', 320, 267, '#b8a888', { align: 'center', size: 10 });
  let doneN = 0; for (let i = 0; i < plan.nodes.length; i++) if (plan.nodes[i].visited) doneN++;
  const mapBoss = sentence((DATA.BOSSES[floorBossId(G.floor)] || {}).name || '?');
  ART.uiText(g, 'Stanze visitate: ' + doneN + '/' + plan.nodes.length + ' · Boss del piano: ' + mapBoss, 320, 283, '#ffd76a', { align: 'center', size: 11, weight: 600 });
  if (SAVE.contract && !G.contractDone) {
    const cdef = Contracts.contractById(SAVE.contract.id);
    if (cdef) {
      const pr = Contracts.progress(cdef, G.runStats);
      let dn = 0, next = null;
      for (let i = 0; i < pr.goals.length; i++) { if (pr.goals[i].done) dn++; else if (!next) next = pr.goals[i]; }
      const s = 'Contratto: ' + sentence(cdef.name) + ' ' + dn + '/' + pr.goals.length + (next ? ' · Prossimo: ' + sentence(next.label) + ' (' + next.cur + '/' + next.n + ')' : ' · Completato');
      ART.uiText(g, uiTruncate(s, 428, 10, 500), 320, 297, '#9be08a', { align: 'center', size: 10 });
    }
  }
  const bl = 0.6 + 0.4 * Math.sin(t * 5);
  g.save(); g.globalAlpha = bl;
  ART.uiText(g, 'Tab / Esc / clic: chiudi · il gioco continua', 320, 319, '#ffe9c0', { align: 'center', size: 10, weight: 600 });
  g.restore();
  g.restore();
}

// ============================================================
//  RENDER, CICLO, AVVIO
// ============================================================
function render(t) {
  const g = ctx;
  g.setTransform(ART.RS, 0, 0, ART.RS, 0, 0);
  g.clearRect(0, 0, W, H);
  canvas.style.cursor = (G.state === 'playing' || G.state === 'transitionIn') ? 'none' : 'default';
  if (G.state === 'menu') { drawMenu(g, t); drawSoundMsg(g, t); return; }
  if (G.state === 'help') { drawHelp(g, t); drawSoundMsg(g, t); return; }
  if (G.state === 'pausedHelp') { drawHelp(g, t); drawSoundMsg(g, t); return; }
  if (G.state === 'hub') { drawHub(g, t); drawSoundMsg(g, t); return; }
  if (G.state === 'loot') { drawScene(g, t); drawLoot(g, t); drawSoundMsg(g, t); return; }
  g.save();
  if (G.shakeT > 0) {
    const k = (G.shakeT / G.shakeDur) * G.shakeMag;
    g.translate(Math.round((Math.random() * 2 - 1) * k), Math.round((Math.random() * 2 - 1) * k));
  }
  // rinculo dell'arma: la vista arretra per un attimo, nella direzione opposta al colpo
  if (G.player && !G.player.dead && G.player.recoil > 0.2) {
    const rc = G.player.recoil * 0.7;
    g.translate(Math.round(Math.cos(G.player.aim) * rc), Math.round(Math.sin(G.player.aim) * rc));
  }
  drawScene(g, t);
  g.restore();
  if (G.hurtFlash > 0 || (G.player && !G.player.dead && G.player.hp <= 1) || (G.player && G.player.dead)) drawHurt(g, t);
  if (G.state === 'gameover') drawGameOver(g, t);
  else if (G.state === 'victory') drawVictory(g, t);
  if (G.fade > 0.001) { g.fillStyle = 'rgba(14,8,5,' + clamp(G.fade, 0, 1).toFixed(3) + ')'; g.fillRect(0, 0, W, H); }
  if (G.state === 'paused') drawPause(g);
  drawSoundMsg(g, t);
  if (G.state === 'playing' || G.state === 'transitionIn') drawReticle(g);
  if (G.mapOpen && (G.state === 'playing' || G.state === 'transitionIn')) drawFloorMap(g, t);
}
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
  lastT = now;
  if (G.state !== 'paused' && G.state !== 'pausedHelp') time += dt;
  update(dt);
  render(time);
  requestAnimationFrame(frame);
}
function boot() {
  fitCanvas();
  toMenu();
  // strumenti di prova: esistono solo aprendo il gioco con ?debug nell'indirizzo
  if (/[?&]debug\b/.test(window.location.search)) window.__mdf = {
    get G() { return G; },
    CFG: CFG, DATA: DATA, ART: ART, Sfx: Sfx, menu: menu, mouse: mouse, keys: keys, view: view,
    get save() { return SAVE; }, hub: hub, toHub: toHub, hubActivate: hubActivate, hubBuy: hubBuy, hubKey: hubKey, hubDialogNext: hubDialogNext,
    addCredits: addCredits, addCreditsTest: function (n) { SAVE.credits += n; saveGame(); }, weaponPool: weaponPool, heroSet: heroSet, tryFire: tryFire,
    resetSave: function () { SAVE = freshSave(); saveGame(); },
    FloorGen: FloorGen, Contracts: Contracts, updateContract: updateContract, HUB_POSTS: HUB_POSTS,
    openFloorMap: openFloorMap, closeFloorMap: closeFloorMap, drawFloorMap: drawFloorMap,
    pickHazard: pickHazard, igniteKeg: igniteKeg, explodeKeg: explodeKeg, igniteMolotov: igniteMolotov, boomStrike: boomStrike, updateHazards: updateHazards, shieldUp: shieldUp, trophyLines: trophyLines, spawnBomb: spawnBomb, spawnReinforcement: spawnReinforcement,
    startRun: startRun, warp: warp, toMenu: toMenu, enterNode: enterNode, makeFloorPlan: makeFloorPlan, openDoor: openDoor, exitRoom: exitRoom, doorByDir: doorByDir, doorEntryPoint: doorEntryPoint, canBreakCrack: canBreakCrack,
    finishTransitionOut: finishTransitionOut, giveSecondary: giveSecondary, applyUpgrade: applyUpgrade, pickLootCard: pickLootCard, buildLootChoices: buildLootChoices,
    spawnChest: spawnChest, openChest: openChest, killEnemy: killEnemy, hitEnemy: hitEnemy, startPhase: startPhase,
    startSecretTransition: startSecretTransition, flipProp: flipProp, damageProp: damageProp, breakCrack: breakCrack,
    updateInteract: updateInteract, doInteract: doInteract, updateCamera: updateCamera, updateHubWalk: updateHubWalk, chamberPipState: chamberPipState, spawnRing: spawnRing, damagePlayer: damagePlayer, killPlayer: killPlayer, collectDodge: collectDodge, startRoll: startRoll, enemyVisible: enemyVisible, losClear: losClear, inCoverAt: inCoverAt, makeEnemy: makeEnemy, computeFlowField: computeFlowField, findCoverSpot: findCoverSpot, findPeekSpot: findPeekSpot, navDir: navDir, addHeart: addHeart, heartDropChance: heartDropChance, setMouse: function (x, y) { mouse.x = x; mouse.y = y; },
    setVolume: function (v) { const st = Sfx.setVolume(v); G.volVal = st.volume; G.muted = st.muted; return st; },
    frame: frame, render: render, update: update,
  };
  lastT = performance.now();
  requestAnimationFrame(frame);
}
boot();
