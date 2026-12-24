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
  if (type === 'shop') { body = '#2f5a3a'; rim = '#8fd08a'; txt = '#e6ffe0'; }
  let ch = type === 'start' ? 'S' : type === 'treasure' ? 'T' : type === 'elite' ? 'E' : type === 'boss' ? 'B' : type === 'shop' ? '$' : '+';
  if (FloorGen.EVENT_TYPES.indexOf(type) >= 0) { body = '#2f4a6a'; rim = '#8fd0e0'; txt = '#e8f6ff'; ch = '!'; }
  let chCol = (type === 'combat' && visited) ? rim : txt;
  if (!visited) { body = '#2a2018'; rim = '#7a6a52'; txt = '#c9b48a'; ch = '?'; chCol = txt; }
  if (isCurrent) { body = '#ffd24a'; rim = '#ffe08a'; txt = '#2a120c'; ch = '+'; chCol = '#2a120c'; }
  return { body: body, rim: rim, txt: txt, ch: ch, chCol: chCol };
}
// piccolo forziere della mappa e della legenda (sc = scala)
function drawMapChest(g, x, y, sc) {
  const w = Math.round(10 * sc), h = Math.round(8 * sc);
  ART.rect(g, x - 1, y - 1, w + 2, h + 2, '#0d0706');
  ART.rect(g, x, y, w, h, '#8a5a2a');
  ART.rect(g, x, y, w, Math.max(2, Math.round(2 * sc)), '#d9a04a');
  ART.rect(g, x + Math.round(w / 2) - 1, y + Math.round(h * 0.42), 2, Math.max(2, Math.round(h * 0.34)), '#ffe08a');
  ART.rect(g, x, y + h - 1, w, 1, '#4a2c14');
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
  mLegno(g, 16, 8, 608, 344);
  uiHeading(g, T('MAPPA') + ' - ' + T('PIANO') + ' ' + G.floor + ' - ' + T(floorAreaName(G.floor)), 320, 17, 19, { align: 'center', col: UI_STYLE.brassBright });
  const mod = G.runMod;
  const sub = mod ? T('Variante:') + ' ' + sentence(mod.name) + ' - ' + sentence(mod.desc) : 'Le stanze sono collegate da porte: scegli tu dove andare';
  ART.uiText(g, uiTruncate(sub, 560, 10, 600), 320, 41, '#f2dcae', { align: 'center', size: 10, weight: 600 });
  ART.rect(g, 36, 56, 568, 1, 'rgba(201,145,60,0.4)');
  // caselle grandi quanto ci sta, centrate
  const cols = plan.maxX - plan.minX + 1, rowsN = plan.maxY - plan.minY + 1;
  const cw = Math.floor(Math.min(76, 560 / cols)), ch = Math.floor(Math.min(48, 188 / rowsN));
  const ox = Math.round(320 - (cw * cols) / 2), oy = Math.round(156 - (ch * rowsN) / 2);
  const pos = FloorGen.layout(plan, ox, oy, cw * cols, ch * rowsN);
  const bw = Math.round(cw * 0.72), bh = Math.round(ch * 0.74);
  const cur = planNode(); const curId = cur ? cur.id : -1;
  // stanze note: visitate oppure adiacenti a una visitata
  const known = {};
  for (let i = 0; i < plan.nodes.length; i++) {
    const n = plan.nodes[i];
    if (n.visited) {
      known[n.id] = true;
      FloorGen.neighborsOf(plan, n.id).forEach(function (e) { known[e.id] = true; });
    }
  }
  // centro di una casella della griglia
  const cellX = function (gx) { return ox + cw * (gx - plan.minX + 0.5); }, cellY = function (gy) { return oy + ch * (gy - plan.minY + 0.5); };
  // la scritta sta al centro della stanza, o nel gomito di una L
  const labelAt = function (n, p) {
    return n.cut ? { x: Math.round(cellX(n.gx + (n.cut === 'SW' ? 1 : 0))), y: Math.round(cellY(n.gy)) } : { x: Math.round(p.x), y: Math.round(p.y) };
  };
  // corridoi tra stanze note: uno per porta, sulla casella giusta
  for (let i = 0; i < plan.nodes.length; i++) {
    const nd = plan.nodes[i]; if (!nd.visited) continue;
    const links = FloorGen.neighborsOf(plan, nd.id);
    for (let di = 0; di < links.length; di++) {
      const bothVis = links[di].node.visited;
      if (bothVis && links[di].id < nd.id) continue;
      const c = FloorGen.doorCells(nd, links[di].key);
      g.save();
      g.globalAlpha = bothVis ? 0.85 : 0.4;
      g.strokeStyle = bothVis ? '#d9a04a' : '#7a6a52'; g.lineWidth = bothVis ? 5 : 3;
      g.beginPath(); g.moveTo(cellX(c.x), cellY(c.y)); g.lineTo(cellX(c.nx), cellY(c.ny)); g.stroke();
      g.restore();
    }
  }
  // stanze non ancora scoperte: sagome tenui, senza tipo ne collegamenti, per far leggere l'estensione del piano
  for (let i = 0; i < plan.nodes.length; i++) {
    if (known[i]) continue;
    const p = pos[i]; if (!p) continue;
    const un = plan.nodes[i], sw = Math.round(bw - 4 + (un.w - 1) * cw), sh = Math.round(bh - 4 + (un.h - 1) * ch);
    const gx = Math.round(p.x - sw / 2), gy = Math.round(p.y - sh / 2);
    fillRoom(g, un, gx, gy, sw, sh, bw - 4, bh - 4, 1, 'rgba(13,7,6,0.5)');
    fillRoom(g, un, gx, gy, sw, sh, bw - 4, bh - 4, 0, '#1b1410');
    ART.rect(g, gx, gy, sw, 1, '#463a2c');
    const at = labelAt(un, p);
    ART.uiText(g, '?', at.x, at.y - 6, '#7a6a52', { align: 'center', size: 12 });
  }
  for (let i = 0; i < plan.nodes.length; i++) {
    const nd = plan.nodes[i], p = pos[i]; if (!p || !known[nd.id]) continue;
    const isCur = nd.id === curId, vis = nd.visited;
    let w = Math.round(bw + (nd.w - 1) * cw), h = Math.round(bh + (nd.h - 1) * ch);
    if (nd.type === 'boss') { w = bw + 6; h = bh + 4; }
    // l'elite ha la chiave: appena la stanza e nota si vede dov'e
    const look = mapNodeLook(nd.type, vis || nd.type === 'elite', isCur);
    g.save();
    if (!vis) g.globalAlpha = 0.85;
    const rx = Math.round(p.x - w / 2), ry = Math.round(p.y - h / 2);
    const box = function (pad, col) { fillRoom(g, nd, rx, ry, w, h, bw, bh, pad, col); };
    box(2, '#0d0706');
    box(1, isCur ? '#ffe08a' : look.rim);
    box(0, look.body);
    ART.rect(g, rx, ry, w, 2, look.rim);
    if (!nd.cut) ART.rect(g, rx, ry + h - 2, w, 2, 'rgba(0,0,0,0.35)');
    if (nd.type === 'treasure' || nd.type === 'boss') ART.star(g, rx + 7, ry + 7, 4, isCur ? '#2a120c' : look.rim);
    if (!vis && Math.floor(t * 3 + i) % 4 === 0) box(3, 'rgba(255,233,160,0.14)');
    if (isCur) { g.save(); g.globalAlpha = 0.3 + 0.2 * Math.sin(t * 5); box(4, '#ffd24a'); g.restore(); }
    const at = labelAt(nd, p);
    ART.uiText(g, look.ch, at.x, at.y - 6, look.chCol, { align: 'center', size: 12, weight: 700, outline: isCur ? '#ffe08a' : '#0d0706' });
    if (nd.secret && vis) { ART.rect(g, rx + w + 1, ry - 1, 4, 4, '#0d0706'); ART.rect(g, rx + w + 2, ry, 2, 2, '#9fd0e8'); }
    // forziere non ancora aperto in una stanza gia visitata
    const rm = G.rooms && G.rooms[nd.id];
    if (nd.type === 'boss' && floorNeedsKey()) drawUpIcon(g, 'lucchetto', rx + w, ry, 1.5);
    if (nd.type === 'elite' && floorNeedsKey()) drawUpIcon(g, 'chiave', rx + w, ry, 1.5);
    // oggetto lasciato sul piedistallo
    if (vis && !nd.secret && rm && rm.itemSpec && rm.itemSpec.spawned && !rm.itemSpec.taken) drawUpIcon(g, rm.itemSpec.id, rx + 3, ry - 2, 1.4);
    if (vis && nd.type !== 'boss' && !nd.secret && rm && rm.chestSpec && !rm.chestSpec.taken) {
      const cx = rx + w - 11, cy = ry - 8;
      drawMapChest(g, cx, cy, 1.5);
      if (Math.sin(t * 4 + i * 1.7) > 0.4) { ART.rect(g, cx + 10, cy - 3, 2, 2, '#fff3c4'); ART.rect(g, cx + 9, cy - 2, 4, 1, '#fff3c4'); }
    }
    g.restore();
  }
  // legenda su due righe: simboli e colori uguali a quelli della mappa
  function legendRow(items, sy) {
    const lws = [];
    let totalW = 0;
    for (let i = 0; i < items.length; i++) {
      lws[i] = uiMeasure(items[i].label, 10, 500);
      totalW += 23 + lws[i] + (i ? 14 : 0);
    }
    let lx = Math.round(320 - totalW / 2);
    for (let i = 0; i < items.length; i++) {
      const it = items[i];
      if (it.look) {
        const look = it.look;
        ART.rect(g, lx, sy, 19, 17, '#0d0706');
        ART.rect(g, lx + 1, sy + 1, 17, 15, look.rim);
        ART.rect(g, lx + 2, sy + 2, 15, 13, look.body);
        ART.uiText(g, look.ch, lx + 10, sy + 5, look.chCol, { align: 'center', size: 10 });
      } else if (it.icon === 'secret') {
        ART.rect(g, lx, sy, 19, 17, '#0d0706');
        ART.rect(g, lx + 1, sy + 1, 17, 15, '#7a6a52');
        ART.rect(g, lx + 2, sy + 2, 15, 13, '#2a2018');
        ART.rect(g, lx + 13, sy + 5, 4, 6, '#0d0706');
        ART.rect(g, lx + 13, sy + 6, 3, 3, '#9fd0e8');
      } else {
        drawMapChest(g, lx + 2, sy + 2, 1.6);
      }
      ART.uiText(g, it.label, lx + 23, sy + 5, '#fff3d0', { size: 10 });
      lx += 23 + lws[i] + 14;
    }
  }
  legendRow([
    { label: 'Tu sei qui', look: mapNodeLook('combat', true, true) },
    { label: 'Banditi', look: mapNodeLook('combat', true, false) },
    { label: 'Tesoro', look: mapNodeLook('treasure', true, false) },
    { label: 'Elite', look: mapNodeLook('elite', true, false) },
    { label: 'Bottega', look: mapNodeLook('shop', true, false) },
    { label: 'Evento', look: mapNodeLook('duel', true, false) },
    { label: 'Boss', look: mapNodeLook('boss', true, false) },
  ], 258);
  legendRow([
    { label: 'Da esplorare', look: mapNodeLook('combat', false, false) },
    { label: 'Segreto', icon: 'secret' },
    { label: 'Forziere', icon: 'chest' },
  ], 281);
  let doneN = 0; for (let i = 0; i < plan.nodes.length; i++) if (plan.nodes[i].visited) doneN++;
  const mapBoss = sentence((DATA.BOSSES[floorBossId(G.floor)] || {}).name || '?');
  ART.uiText(g, T('Stanze visitate') + ': ' + doneN + '/' + plan.nodes.length + ' · ' + T('Boss del piano') + ': ' + mapBoss, 320, 305, '#ffd76a', { align: 'center', size: 10, weight: 600 });
  if (SAVE.contract && !G.contractDone) {
    const cdef = Contracts.contractById(SAVE.contract.id);
    if (cdef) {
      const pr = Contracts.progress(cdef, G.runStats);
      let dn = 0, next = null;
      for (let i = 0; i < pr.goals.length; i++) { if (pr.goals[i].done) dn++; else if (!next) next = pr.goals[i]; }
      const s = T('Contratto') + ': ' + sentence(cdef.name) + ' ' + dn + '/' + pr.goals.length + (next ? ' · ' + T('Prossimo') + ': ' + sentence(next.label) + ' (' + next.cur + '/' + next.n + ')' : ' · ' + T('Completato'));
      ART.uiText(g, uiTruncate(s, 572, 10, 500), 320, 318, '#9be08a', { align: 'center', size: 10 });
    }
  }
  capRow(g, [['TAB / ESC', 'chiudi · il gioco continua']], 320, 331);
  g.restore();
}

// ============================================================
//  RENDER, CICLO, AVVIO
// ============================================================
function render(t) {
  const g = ctx;
  g.setTransform(ART.RS, 0, 0, ART.RS, 0, 0);
  g.clearRect(0, 0, W, H);
  const cursor = (G.state === 'playing' || G.state === 'transitionIn') ? 'none' : 'default';
  if (canvas.style.cursor !== cursor) canvas.style.cursor = cursor;
  if (G.state === 'menu') { drawMenu(g, t); drawSoundMsg(g, t); return; }
  if (G.state === 'help') { drawHelp(g, t); drawSoundMsg(g, t); return; }
  if (G.state === 'pausedHelp') { drawHelp(g, t); drawSoundMsg(g, t); return; }
  if (G.state === 'hub') { drawHub(g, t); drawSoundMsg(g, t); return; }
  if (G.state === 'loot') { drawScene(g, t); drawLoot(g, t); drawSoundMsg(g, t); return; }
  if (G.state === 'pausedKeys') { drawScene(g, t); drawPausedKeys(g); drawSoundMsg(g, t); return; }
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
// dissolvenza tra due schermate: si scurisce, si cambia, si riapre
const SCREEN_FADE = 0.45;
let screenFade = null;
function fadeTo(action) { if (!screenFade) screenFade = { t: 0, action: action }; }
function updateScreenFade(dt) {
  if (!screenFade) return;
  screenFade.t += dt;
  if (screenFade.action && screenFade.t >= SCREEN_FADE) { screenFade.action(); screenFade.action = null; }
  if (screenFade.t >= SCREEN_FADE * 2) screenFade = null;
}
function drawScreenFade(g) {
  if (!screenFade) return;
  const a = 1 - Math.abs(screenFade.t - SCREEN_FADE) / SCREEN_FADE;
  g.setTransform(ART.RS, 0, 0, ART.RS, 0, 0);
  g.fillStyle = 'rgba(14,8,5,' + clamp(a, 0, 1).toFixed(3) + ')';
  g.fillRect(0, 0, W, H);
}
function frame(now) {
  const dt = Math.min(0.05, Math.max(0.001, (now - lastT) / 1000));
  lastT = now;
  if (G.state !== 'paused' && G.state !== 'pausedHelp' && G.state !== 'pausedKeys') time += dt;
  update(dt);
  updateScreenFade(dt);
  // durante la dissolvenza il brano sta gia scendendo al volume del rifugio
  Sfx.updateTrack(dt, screenFade ? 'hub' : G.state);
  render(time);
  drawScreenFade(ctx);
  requestAnimationFrame(frame);
}
function boot() {
  fitCanvas();
  toMenu();
  // debug:inizio (strumenti di prova con ?debug nell'indirizzo; build.js li toglie da dist/)
  if (/[?&]debug\b/.test(window.location.search)) window.__mdf = {
    get G() { return G; },
    CFG: CFG, DATA: DATA, ART: ART, Sfx: Sfx, menu: menu, mouse: mouse, keys: keys, view: view,
    get save() { return SAVE; }, hub: hub, toHub: toHub, hubActivate: hubActivate, hubBuy: hubBuy, hubKey: hubKey, hubDialogNext: hubDialogNext,
    addCredits: addCredits, addCreditsTest: function (n) { SAVE.credits += n; saveGame(); }, weaponPool: weaponPool, heroSet: heroSet, tryFire: tryFire,
    resetSave: function () { SAVE = freshSave(); saveGame(); }, I18N: I18N, toggleLanguage: toggleLanguage,
    FloorGen: FloorGen, Contracts: Contracts, updateContract: updateContract, HUB_POSTS: HUB_POSTS,
    openFloorMap: openFloorMap, closeFloorMap: closeFloorMap, drawFloorMap: drawFloorMap,
    pickHazard: pickHazard, igniteKeg: igniteKeg, explodeKeg: explodeKeg, igniteMolotov: igniteMolotov, boomStrike: boomStrike, updateHazards: updateHazards, shieldUp: shieldUp, trophyLines: trophyLines, spawnBomb: spawnBomb, spawnReinforcement: spawnReinforcement,
    startRun: startRun, warp: warp, toMenu: toMenu, enterNode: enterNode, makeFloorPlan: makeFloorPlan, openDoor: openDoor, exitRoom: exitRoom, doorByKey: doorByKey, doorEntryPoint: doorEntryPoint, canBreakCrack: canBreakCrack,
    finishTransitionOut: finishTransitionOut, giveSecondary: giveSecondary, applyUpgrade: applyUpgrade, pickLootCard: pickLootCard, buildLootChoices: buildLootChoices,
    rerollLoot: rerollLoot, skipLoot: skipLoot, buyItem: buyItem, keyDown: keyDown, isGameKey: isGameKey, dailyKey: dailyKey, dailySeed: dailySeed, enterNextFloor: enterNextFloor,
    addCoins: addCoins, pauseActivate: pauseActivate, adjustShake: adjustShake, cycleShake: cycleShake, keyBind: keyBind,
    spawnChest: spawnChest, spawnPedestal: spawnPedestal, openChest: openChest, floorNeedsKey: floorNeedsKey, killEnemy: killEnemy, hitEnemy: hitEnemy, startPhase: startPhase,
    startSecretTransition: startSecretTransition, flipProp: flipProp, damageProp: damageProp, breakCrack: breakCrack,
    updateInteract: updateInteract, doInteract: doInteract, updateCamera: updateCamera, updateHubWalk: updateHubWalk, chamberPipState: chamberPipState, spawnRing: spawnRing, damagePlayer: damagePlayer, killPlayer: killPlayer, collectDodge: collectDodge, startRoll: startRoll, enemyVisible: enemyVisible, losClear: losClear, inCoverAt: inCoverAt, makeEnemy: makeEnemy, computeFlowField: computeFlowField, findCoverSpot: findCoverSpot, findPeekSpot: findPeekSpot, navDir: navDir, addHeart: addHeart, heartDropChance: heartDropChance, setMouse: function (x, y) { mouse.x = x; mouse.y = y; },
    setVolume: function (v) { const st = Sfx.setVolume(v); G.volVal = st.volume; G.muted = st.muted; return st; },
    frame: frame, render: render, update: update,
  };
  // debug:fine
  lastT = performance.now();
  requestAnimationFrame(frame);
}
boot();
