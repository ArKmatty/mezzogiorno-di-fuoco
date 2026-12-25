'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - core.js
   Configurazione, salvataggio, input, stato della corsa, flusso tra le stanze.
   ============================================================ */
const W = ART.W, H = ART.H, A = ART.A, TAU = ART.TAU;
const canvas = document.getElementById('game');
canvas.width = W * ART.RS; canvas.height = H * ART.RS;
const ctx = canvas.getContext('2d');
ctx.imageSmoothingEnabled = false;

// ============================================================
//  CONFIGURAZIONE
// ============================================================
const CFG = {
  player: {
    r: 7.5, speed: 156, hpMax: 5, hitIFrames: 1.1, knockback: 230,
    rollTime: 0.32, rollSpeed: 236, rollIFrames: 0.17, rollRecover: 0.14, rollCooldown: 0.24, ghostEvery: 0.04,
  },
  enemy: {
    pistolero: {
      hp: 3, r: 8, spawnTime: 0.4, speed: 82, speedVar: 0.08,
      aimTime: 0.30, turnSpeed: 6.5, burstGap: 0.15,
      shootCDMin: 0.55, shootCDMax: 0.85, firstShotMin: 0.4, firstShotMax: 0.7,
      bulletSpeed: 196, bulletR: 3.2, bulletDmg: 1, muzzleDist: 21,
      coverTMin: 1.5, coverTMax: 2.6,
    },
    bandolero: {
      ai: 'pistolero',
      hp: 4, r: 8.5, spawnTime: 0.42, speed: 94, speedVar: 0.08,
      aimTime: 0.24, turnSpeed: 8.0, burstGap: 0.13,
      shootCDMin: 0.48, shootCDMax: 0.78, firstShotMin: 0.35, firstShotMax: 0.65,
      bulletSpeed: 232, bulletR: 3.3, bulletDmg: 1, muzzleDist: 22,
      coverTMin: 1.3, coverTMax: 2.2,
    },
    melee: {
      hp: 3, r: 8, spawnTime: 0.4, speed: 134, speedVar: 0.07,
      attackRange: 34, slashReach: 44, windup: 0.27, strikeTime: 0.16, strikeAt: 0.08,
      dashRange: 112, dashSpeed: 330, dashTime: 0.24, stagger: 0.34,
      dashWindup: 0.24, dashCD: 0.3, recover: 0.34, slashArc: 1.05, dmg: 1,
    },
    cecchino: {
      hp: 3, r: 8, spawnTime: 0.4, speed: 68, speedVar: 0.07,
      aimTime: 0.90, turnSpeed: 2.9, burstGap: 0.22,
      shootCDMin: 1.6, shootCDMax: 2.1, firstShotMin: 0.6, firstShotMax: 1.0,
      bulletSpeed: 192, bulletR: 5.2, bulletDmg: 1, muzzleDist: 29,
      postMin: 190, postMax: 340, repostMin: 46,
    },
    tiratore: {
      ai: 'cecchino',
      hp: 4, r: 8.5, spawnTime: 0.42, speed: 76, speedVar: 0.07,
      aimTime: 0.66, turnSpeed: 3.8, burstGap: 0.18,
      shootCDMin: 1.3, shootCDMax: 1.75, firstShotMin: 0.5, firstShotMax: 0.85,
      bulletSpeed: 258, bulletR: 4.4, bulletDmg: 1, muzzleDist: 29,
      postMin: 155, postMax: 285, repostMin: 42,
    },
    dinamitardo: {
      hp: 4, r: 8.5, spawnTime: 0.4, speed: 74, speedVar: 0.07,
      keepMin: 150, keepMax: 260, retreatSpeed: 98, windup: 0.36,
      throwCDMin: 1.45, throwCDMax: 1.95, firstThrowMin: 0.55, firstThrowMax: 0.9,
      bombT: 0.90, bombR: 36, bombDmg: 1,
    },
    cane: {
      hp: 2, r: 7.5, spawnTime: 0.35, speed: 158, speedVar: 0.05,
      lungeRange: 54, windup: 0.21, pounceSpeed: 315, pounceTime: 0.20, recover: 0.38, dmg: 1,
    },
    lupo: {
      ai: 'cane',
      hp: 3, r: 8, spawnTime: 0.38, speed: 174, speedVar: 0.05,
      lungeRange: 60, windup: 0.18, pounceSpeed: 336, pounceTime: 0.19, recover: 0.34, dmg: 1,
    },
    caricatore: {
      hp: 5, r: 10.5, spawnTime: 0.45, speed: 76, speedVar: 0.05,
      windup: 0.56, chargeSpeed: 338, chargeTime: 0.80, recover: 0.50, hitDmg: 1, laneRange: 330,
    },
    cavaliere: {
      hp: 6, r: 11.5, spawnTime: 0.5, speed: 98, speedVar: 0.05,
      windup: 0.62, chargeSpeed: 420, chargeTime: 0.72, recover: 0.62, hitDmg: 1, laneRange: 390,
    },
    scudiero: {
      hp: 4, r: 9.5, spawnTime: 0.45, speed: 54, speedVar: 0.05,
      bashRange: 34, bashReach: 40, windup: 0.42, strikeTime: 0.18, strikeAt: 0.07, recover: 0.55, dmg: 1, turnSpeed: 2.2,
      shieldHp: 3, shieldStun: 1.15, shieldRegen: 1.6,
    },
    piromane: {
      hp: 4, r: 8.5, spawnTime: 0.42, speed: 80, speedVar: 0.07,
      keepMin: 140, keepMax: 250, retreatSpeed: 104, windup: 0.38,
      throwCDMin: 1.7, throwCDMax: 2.2, firstThrowMin: 0.6, firstThrowMax: 1.0,
      bombT: 0.85, fireR: 30, fireLife: 3.2,
    },
    boss: {
      hp: 84, r: 14, spawnTime: 1.1, speed: 40, speed2: 52, speed3: 64,
      ringN: 14, ringSpeed: 134, fanSpeed: 172, spiralSpeed: 146, chargeSpeed: 385,
    },
  },
  door: { openTime: 0.55, exitY: 55, exitHalfW: 21, centerX: 320 },
  shake: {
    shoot: 1.1, shootT: 0.07, dash: 1.5, dashT: 0.10, enemyHit: 1.3, enemyHitT: 0.07,
    enemyDeath: 2.6, enemyDeathT: 0.16, hurt: 5.5, hurtT: 0.30, door: 2.2, doorT: 0.22,
  },
  spawn: { x: 320, y: 302 },
  transition: { out: 0.30, in: 0.34 },
  // probabilita che il forziere offra un'arma, con o senza una secondaria in mano
  loot: { gold: { noWeapon: 1, withWeapon: 0.45 }, wood: { noWeapon: 0.7, withWeapon: 0.4 }, elitePedestal: 0.5 },
  // vita di banditi ed elite per piano (i boss hanno la loro)
  enemyHp: [1, 1.35, 1.7, 2.1],
  pickup: { magnet: 46, collect: 13, dropChance: 0.13 },
  shop: { heal: 25, ammo: 15, item: 45, active: 40, activeChance: 0.35 },
};

// scala delle stanze: 1 = 640x360 (tutta in schermata), >1 = stanza piu grande con camera a scorrimento
const view = { x: 0, y: 0 }; // angolo in alto a sinistra della camera, in coordinate mondo
// cut: casella mancante delle stanze a L ('SW' o 'SE')
function applyRoomBounds(sx, sy, cut) {
  A.cut = cut || null;
  A.x1 = 16 + 608 * (sx || 1); A.y1 = 44 + 294 * (sy || 1);
  CFG.door.centerX = cut ? (cut === 'SW' ? 928 : 320) : Math.round((A.x0 + A.x1) / 2);
  CFG.spawn.x = CFG.door.centerX;
  CFG.spawn.y = Math.round(A.y1 - 36);
}
// posto di una porta sul muro: al centro della sua casella
function doorSpot(key) {
  const dir = FloorGen.doorDir(key), i = FloorGen.doorIndex(key);
  // muri interni della L: sopra e di fianco alla casella mancante
  if (A.cut && dir === 'S' && i === (A.cut === 'SW' ? 0 : 1)) return { x: 320 + 608 * i, y: 338 };
  if (A.cut && i === 1 && dir === (A.cut === 'SW' ? 'W' : 'E')) return { x: 624, y: 485 };
  return {
    x: dir === 'W' ? A.x0 : dir === 'E' ? A.x1 : 320 + 608 * i,
    y: dir === 'N' ? A.y0 : dir === 'S' ? A.y1 : 191 + 294 * i,
  };
}
function updateCamera() {
  const r = G && G.room, p = G && G.player;
  if (!r || !p || !r.w) { view.x = 0; view.y = 0; return; }
  view.x = r.w > W ? Math.round(clamp(p.x - W / 2, 0, r.w - W)) : 0;
  view.y = r.h > H ? Math.round(clamp(p.y - 10 - H / 2, 0, r.h - H)) : 0;
}
function clamp(v, a, b) { return v < a ? a : v > b ? b : v; }
function angDiff(a, b) {
  let d = (a - b) % TAU;
  if (d > Math.PI) d -= TAU;
  if (d < -Math.PI) d += TAU;
  return d;
}
function turnToward(a, b, step) { return a + clamp(angDiff(b, a), -step, step); }
function pad2(n) { return (n < 10 ? '0' : '') + n; }
function themeLabel(theme) { return theme === 'street' ? 'STRADA' : 'SALOON'; }

// ============================================================
//  PROGRESSIONE: crediti, armi sbloccate, skin, boss battuti
// ============================================================
const SAVE_KEY = 'mdf_save_v3';
const COUNTER_KEYS = ['kills', 'eliteKills', 'chests', 'dodges', 'dodgeKills', 'bossKills'];
function saveCounters() { return { kills: 0, eliteKills: 0, chests: 0, dodges: 0, dodgeKills: 0, bossKills: 0 }; }
const KEY_DEFAULTS = { up: 'KeyW', down: 'KeyS', left: 'KeyA', right: 'KeyD', roll: 'Space', interact: 'KeyE', reload: 'KeyR' };
const KEY_ALT = { up: ['ArrowUp'], down: ['ArrowDown'], left: ['ArrowLeft'], right: ['ArrowRight'], roll: ['ShiftLeft', 'ShiftRight'], interact: [], reload: [] };
function freshKeys() { return Object.assign({}, KEY_DEFAULTS); }
const SAVE_DEFAULT = { credits: 0, unlocked: [], primaries: ['revolver'], primary: 'revolver', skins: ['classico'], skin: 'classico', bossKills: [], runs: 0, wins: 0, secretBoss: false, finished: false, contract: null, contractsDone: 0, counters: saveCounters(), shake: 1, keys: null, daily: null };
function freshSave() {
  return Object.assign({}, SAVE_DEFAULT, { unlocked: [], primaries: ['revolver'], skins: ['classico'], bossKills: [], counters: saveCounters(), keys: freshKeys(), daily: null, lang: (typeof I18N !== 'undefined' ? I18N.pickLang() : 'it') });
}
function loadSave() {
  let raw = null;
  try {
    raw = window.localStorage.getItem(SAVE_KEY);
    if (raw) {
      const parsed = JSON.parse(raw) || {};
      const s = Object.assign(freshSave(), parsed);
      // salvataggi di prima: chi ha già giocato trova il rifugio aperto
      if (typeof parsed.finished !== 'boolean') s.finished = s.runs > 0;
      if (!Array.isArray(s.unlocked)) s.unlocked = [];
      if (!Array.isArray(s.primaries)) s.primaries = [];
      if (s.primaries.indexOf('revolver') < 0) s.primaries.unshift('revolver');
      if (s.primaries.indexOf(s.primary) < 0 || !DATA.PRIMARIES.some(function (w) { return w.id === s.primary; })) s.primary = 'revolver';
      if (!Array.isArray(s.skins) || s.skins.indexOf('classico') < 0) s.skins = ['classico'];
      if (!Array.isArray(s.bossKills)) s.bossKills = [];
      // i vecchi salvataggi segnavano i boss per piano (b1, b2, b3): ora contano i boss sconfitti per nome
      const legacyBoss = { b1: 'jefe', b2: 'toro', b3: 'reverendo' };
      const bk = [];
      for (let i = 0; i < s.bossKills.length; i++) {
        let bid = s.bossKills[i];
        if (legacyBoss[bid]) bid = legacyBoss[bid];
        if (bid && bk.indexOf(bid) < 0) bk.push(bid);
      }
      s.bossKills = bk;
      if (typeof s.credits !== 'number' || !(s.credits >= 0)) s.credits = 0;
      if (!s.counters || typeof s.counters !== 'object') s.counters = saveCounters();
      for (let i = 0; i < COUNTER_KEYS.length; i++) {
        const k = COUNTER_KEYS[i];
        if (typeof s.counters[k] !== 'number' || !(s.counters[k] >= 0)) s.counters[k] = 0;
      }
      if (typeof s.secretBoss !== 'boolean') s.secretBoss = false;
      if (!s.contract || typeof s.contract !== 'object' || !s.contract.id) s.contract = null;
      if (typeof s.contractsDone !== 'number' || !(s.contractsDone >= 0)) s.contractsDone = 0;
      if (s.lang !== 'en' && s.lang !== 'it') s.lang = (typeof I18N !== 'undefined' ? I18N.pickLang() : 'it');
      if (s.shake !== 0 && s.shake !== 0.5 && s.shake !== 1) s.shake = 1;
      if (!s.keys || typeof s.keys !== 'object') s.keys = freshKeys();
      else { const dk = freshKeys(); for (const k in dk) if (typeof s.keys[k] !== 'string' || !s.keys[k]) s.keys[k] = dk[k]; }
      if (!s.daily || typeof s.daily !== 'object') s.daily = null;
      s.skin = 'classico'; // skin nascoste finché non hanno le animazioni nuove
      return s;
    }
  } catch (e) {
    // salvataggio illeggibile: si riparte da zero, ma l'originale non va perso
    ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.STORAGE, severity: ErrorHandler.SEVERITY.HIGH, extra: { key: SAVE_KEY, operation: 'loadSave' } });
    try { if (raw) window.localStorage.setItem(SAVE_KEY + '_corrotto', raw); } catch (e2) {}
  }
  return freshSave();
}
let SAVE = loadSave();
if (typeof I18N !== 'undefined') I18N.setLang(SAVE.lang);
if (typeof SAVE.volume === 'number') Sfx.setVolume(SAVE.volume);
if (SAVE.muted === true && !Sfx.isMuted()) Sfx.toggleMute();
function saveGame() {
  try { window.localStorage.setItem(SAVE_KEY, JSON.stringify(SAVE)); } catch (e) {
    ErrorHandler.log(e, { category: ErrorHandler.CATEGORY.STORAGE, severity: ErrorHandler.SEVERITY.HIGH, extra: { key: SAVE_KEY, operation: 'saveGame' } });
  }
}
function keyDown(action) {
  const m = SAVE.keys || KEY_DEFAULTS;
  if (m[action] && keys[m[action]]) return true;
  const alt = KEY_ALT[action] || [];
  for (let i = 0; i < alt.length; i++) if (keys[alt[i]]) return true;
  return false;
}
function isGameKey(code, action) {
  const m = SAVE.keys || KEY_DEFAULTS;
  if (code === m[action]) return true;
  const alt = KEY_ALT[action] || [];
  return alt.indexOf(code) >= 0;
}
// armi che possono uscire dalle casse: base + quelle sbloccate
function weaponPool() {
  const out = DATA.START_WEAPONS.slice();
  for (let i = 0; i < SAVE.unlocked.length; i++) if (DATA.WEAPONS[SAVE.unlocked[i]] && out.indexOf(SAVE.unlocked[i]) < 0) out.push(SAVE.unlocked[i]);
  return out;
}
function skinDef(id) {
  for (let i = 0; i < DATA.SKINS.length; i++) if (DATA.SKINS[i].id === id) return DATA.SKINS[i];
  return DATA.SKINS[0];
}
const heroSetCache = {};
// id: skin da mostrare (anteprima del sarto); senza, quella indossata
function heroSet(id) {
  const sk = skinDef(id || SAVE.skin);
  if (!heroSetCache[sk.id]) {
    const pal = {};
    for (const k in ART.HERO_PAL) pal[k] = ART.HERO_PAL[k];
    for (const k in sk.over) pal[k] = sk.over[k];
    heroSetCache[sk.id] = ART.makeHeroSet(pal);
  }
  return heroSetCache[sk.id];
}
function addCredits(n, x, y, silent) {
  if (!n || !G) return;
  G.runCredits = (G.runCredits || 0) + n;
  SAVE.credits += n;
  if (n > 0) Sfx.play('coin');
  saveGame();
  G.creditFlash = 0.5;
  if (!silent && x !== undefined) addText(x, y, '+' + n + ' ' + T('CREDITI'), '#ffd24a');
}
// dollari: si guadagnano e si spendono solo dentro la corsa; i crediti restano per il rifugio
function addCoins(n) {
  if (!n || !G) return;
  G.coins += n; G.coinsGot += n;
  Sfx.play('coin');
  G.creditFlash = 0.5;
}
function payCoins(n) {
  if (G.coins < n) { Sfx.play('empty'); return false; }
  G.coins -= n; G.creditFlash = 0.5;
  return true;
}

// ============================================================
//  INPUT (solo PC: tastiera + mouse)
// ============================================================
const keys = Object.create(null);
const mouse = { x: 400, y: 215, down: false };
let wantDash = false, wantInteract = false, wantReload = false, wantWeapon = 0, wantActive = false;
let mouseClientX = null, mouseClientY = null;
// ricalcola la posizione logica del mirino dalla posizione del puntatore e dal rettangolo attuale del canvas
function applyMouseClient() {
  if (mouseClientX === null) return;
  const r = canvas.getBoundingClientRect();
  if (r.width < 1 || r.height < 1) return;
  const mx = (mouseClientX - r.left) * W / r.width;
  const my = (mouseClientY - r.top) * H / r.height;
  mouse.x = clamp(mx, 0, W);
  mouse.y = clamp(my, 0, H);
}
function setMouse(e) {
  mouseClientX = e.clientX; mouseClientY = e.clientY;
  applyMouseClient();
}
function adjustVolume(delta) {
  const st = Sfx.changeVolume(delta);
  G.volMsg = 1.5; G.volVal = st.volume; G.muted = st.muted;
  SAVE.volume = st.volume; SAVE.muted = st.muted; saveGame();
}
function toggleMute() {
  const m = Sfx.toggleMute();
  G.muteMsg = 1.4; G.muted = m;
  SAVE.muted = m; saveGame();
}
function toggleLanguage() {
  SAVE.lang = I18N.toggle();
  saveGame();
  Sfx.play('switchW');
}
function clearGameplayInput() {
  mouse.down = false; wantDash = false; wantInteract = false; wantReload = false; wantWeapon = 0;
  for (const code in keys) keys[code] = false;
}
function resumeGame() {
  if (G.state !== 'paused') return;
  G.state = pauseMenu.from || 'playing';
  clearGameplayInput();
  Sfx.play('unpause');
}
function pauseGame() {
  if (G.state !== 'playing' && G.state !== 'transitionIn') return;
  pauseMenu.from = G.state;
  pauseMenu.sel = 0; pauseMenu.hover = null; pauseMenu.t = 0; pauseMenu.confirm = false;
  G.mapOpen = false;
  G.state = 'paused';
  clearGameplayInput();
  Sfx.play('pause');
}
function returnToPause() {
  if (G.state !== 'pausedHelp') return;
  G.state = 'paused';
  Sfx.play('switchW');
}
function isVolDown(code, key) {
  return code === 'Minus' || code === 'NumpadSubtract' || code === 'BracketLeft' || key === '-' || key === '_' || key === '[';
}
function isVolUp(code, key) {
  return code === 'Equal' || code === 'NumpadAdd' || code === 'BracketRight' || key === '=' || key === '+' || key === ']';
}

window.addEventListener('keydown', function (e) {
  const code = e.code, key = e.key;
  if (code === 'Space' || code.indexOf('Arrow') === 0 || code === 'Tab' || code === 'Escape') e.preventDefault();
  Sfx.init();
  if (code === 'KeyM') { if (!e.repeat) toggleMute(); return; }
  if (isVolDown(code, key)) { if (!e.repeat) adjustVolume(-0.1); return; }
  if (isVolUp(code, key)) { if (!e.repeat) adjustVolume(0.1); return; }
  if (e.repeat) { keys[code] = true; return; }
  keys[code] = true;
  const st = G.state;
  if (st === 'pausedKeys') { keysKey(code); return; }
  if (st === 'menu') { menuKey(code, key); return; }
  if (st === 'help') {
    if (code === 'Enter' || code === 'Escape' || code === 'Space' || code === 'Backspace') { G.state = 'menu'; Sfx.play('switchW'); }
    return;
  }
  if (st === 'pausedHelp') {
    if (code === 'Enter' || code === 'Escape' || code === 'Space' || code === 'Backspace' || code === 'KeyP') returnToPause();
    return;
  }
  if (st === 'paused') { pauseKey(code, key); return; }
  if (st === 'loot') { lootKey(code, key); return; }
  if (st === 'hub') { hubKey(code, key); return; }
  if (st === 'gameover' || st === 'victory') {
    if (G.overlayT > 0.6) {
      if (code === 'KeyR') startRun();
      else if (code === 'Enter' || code === 'NumpadEnter' || code === 'Space') toHub();
    }
    return;
  }
  if (st === 'playing' || st === 'transitionIn') {
    // la mappa e un velo: il gioco continua sotto, i tasti restano attivi
    if (G.mapOpen) {
      if (code === 'Tab' || code === 'Escape' || code === 'Enter' || code === 'NumpadEnter' || code === 'Space') { closeFloorMap(); return; }
    }
    if (code === 'Escape' || code === 'KeyP') { pauseGame(); return; }
    if (code === 'Tab') { openFloorMap(); return; }
    if (isGameKey(code, 'roll')) wantDash = true;
    else if (isGameKey(code, 'interact')) wantInteract = true;
    else if (isGameKey(code, 'reload')) wantReload = true;
    else if (code === 'Digit1' || code === 'Numpad1') wantWeapon = 1;
    else if (code === 'Digit2' || code === 'Numpad2') wantWeapon = 2;
    else if (code === 'KeyQ') wantWeapon = 3;
  }
});
window.addEventListener('keyup', function (e) { keys[e.code] = false; });
window.addEventListener('mousemove', function (e) {
  setMouse(e);
  if (!G) return;
  if (G.state === 'menu' || G.state === 'help') menuHover();
  else if (G.state === 'paused') pauseHover();
  else if (G.state === 'loot') lootHover();
  else if (G.state === 'pausedKeys') keysHover();
  else if (G.state === 'hub') hubHover();
});
canvas.addEventListener('mousedown', function (e) {
  if (e.button === 2 && G.state === 'playing' && !G.mapOpen) { setMouse(e); wantActive = true; }
  if (e.button !== 0) return;
  e.preventDefault();
  window.focus(); // nei portali il gioco sta in un iframe: senza, la tastiera resta alla pagina
  Sfx.init();
  setMouse(e);
  const st = G.state;
  if (st === 'menu') { menuClick(); return; }
  if (st === 'help') { G.state = 'menu'; Sfx.play('switchW'); return; }
  if (st === 'pausedHelp') { returnToPause(); return; }
  if (st === 'pausedKeys') { keysClick(); return; }
  if (st === 'paused') { pauseClick(); return; }
  if (G.mapOpen) { closeFloorMap(); return; }
  if (st === 'loot') { lootClick(); return; }
  if (st === 'hub') { hubClick(); return; }
  if (st === 'gameover' || st === 'victory') { if (G.overlayT > 0.6) { if (mouse.x < 320 && mouse.y >= 314) startRun(); else toHub(); } return; }
  mouse.down = true;
});
window.addEventListener('mouseup', function (e) { if (e.button === 0) mouse.down = false; });
canvas.addEventListener('contextmenu', function (e) { e.preventDefault(); });
canvas.addEventListener('wheel', function (e) {
  e.preventDefault();
  if (G.state === 'playing' || G.state === 'transitionIn') {
    if (e.deltaY !== 0) wantWeapon = 3;
  }
}, { passive: false });
if (typeof document !== 'undefined' && document.addEventListener) document.addEventListener('visibilitychange', function () { Sfx.setAway(document.hidden); });
window.addEventListener('focus', function () { Sfx.setAway(false); });
window.addEventListener('blur', function () {
  Sfx.setAway(true);
  clearGameplayInput();
  G.mapOpen = false;
  pauseGame();
});

// mantiene il 16:9 e riempie tutta l'area disponibile
function fitCanvas() {
  const vw = Math.max(1, window.innerWidth || document.documentElement.clientWidth || W);
  const vh = Math.max(1, window.innerHeight || document.documentElement.clientHeight || H);
  const k = Math.max(0.2, Math.min(vw / W, vh / H));
  const cssW = W * k, cssH = H * k;
  canvas.style.width = cssW + 'px';
  canvas.style.height = cssH + 'px';
  // dopo un ridimensionamento o il passaggio a schermo intero il puntatore resta fermo: riallinea il mirino
  applyMouseClient();
}
function refitAfterFullscreen() {
  fitCanvas();
  if (window.requestAnimationFrame) window.requestAnimationFrame(fitCanvas);
}
window.addEventListener('resize', fitCanvas);
window.addEventListener('orientationchange', fitCanvas);
if (window.visualViewport) window.visualViewport.addEventListener('resize', fitCanvas);
if (document.addEventListener) {
  document.addEventListener('fullscreenchange', refitAfterFullscreen);
  document.addEventListener('webkitfullscreenchange', refitAfterFullscreen);
}

// ============================================================
//  STATO, MENU, CORSA
// ============================================================
const menu = { sel: 0, t: 0, bg: null };
const pauseMenu = { sel: 0, hover: null, t: 0, from: 'playing' };
const keyBind = { sel: 0, waiting: false, hover: null };
const hub = { sel: 0, sel2: 0, tab: 0, t: 0, tick: 0, mode: 'main', npc: null, lines: null, line: 0, msg: '', msgT: 0, bg: null, px: 320, py: 264, vx: 0, vy: 0, walk: 0, moving: false, aim: -Math.PI / 2, near: -1 };
let G = null, time = 0, lastT = 0;

function baseState() {
  return {
    state: 'menu', stateT: 0, fade: 0, overlayT: 0, victoryT: 0,
    room: null, theme: null, floor: 1, node: 0, floorPlan: null, inSecret: false,
    floorOrder: null, runMod: null,
    rooms: {}, secretRooms: {}, secretFrom: null, secretReturn: null,
    lastTheme: null, lastShape: null, lastHazard: null,
    player: null, enemies: [], boss: null, pb: [], eb: [], bombs: [], booms: [], fires: [], strikes: [],
    parts: [], ghosts: [], texts: [], casings: [], hats: [], pickups: [], chests: [],
    door: { state: 'closed', openT: 0, bumpMsg: 0 },
    shakeT: 0, shakeDur: 1, shakeMag: 0, hitstop: 0, slowT: 0, emptyFlash: 0, hurtFlash: 0, hudFlash: 0,
    clearDelay: -1, bannerT: 0, title: null, toast: null, interact: null, trans: null, loot: null,
    air: [], gusts: [], airAcc: 0, gustT: 2.2, tumble: null, tumbleT: 4.5, runTime: 0,
    deathT: 0, muteMsg: 0, volMsg: 0, volVal: Sfx.getVolume(), muted: Sfx.isMuted(),
    roomsCleared: 0, kills: 0, roomsVisited: 0,
    runCredits: 0, coins: 0, coinsGot: 0, creditFlash: 0, bossFirstReward: null, runUnlocks: [], pendingToasts: [], prizes: [], daily: null,
    runStats: Contracts.emptyStats(), roomHit: false, hazardT: 0, contractDone: false, contractProg: null,
    mapOpen: false, mapT: 0,
  };
}

function toMenu() {
  restoreGlobalRandom();
  G = baseState();
  menu.sel = 0; menu.t = 0;
  mouse.down = false; wantDash = false; wantInteract = false; wantReload = false; wantWeapon = 0;
  Sfx.setMusicMood('menu');
}

function toHub() {
  restoreGlobalRandom();
  G = baseState();
  G.state = 'hub';
  hub.mode = 'main'; hub.sel = 0; hub.sel2 = 0; hub.t = 0; hub.msg = ''; hub.msgT = 0; hub.lines = null; hub.line = 0; hub.npc = null; hub.tick = (hub.tick || 0) + 1;
  hub.px = 320; hub.py = 264; hub.vx = 0; hub.vy = 0; hub.walk = 0; hub.moving = false; hub.aim = -Math.PI / 2; hub.near = -1;
  mouse.down = false; wantDash = false; wantInteract = false; wantReload = false; wantWeapon = 0;
  Sfx.setWind(0.03);
  Sfx.setMusicMood('hub');
  // un solo invito: la barra in basso del rifugio indica gia la strada per partire
  saveGame();
}

// sfida del giorno: seme stabile dalla data, cosi mappa e variante sono le stesse per tutti
let randomBeforeOverride = null;
function restoreGlobalRandom() { if (randomBeforeOverride) { Math.random = randomBeforeOverride; randomBeforeOverride = null; } }
function dailyKey() { const d = new Date(); return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()); }
function dailySeed() {
  const key = dailyKey();
  let h = 2166136261;
  for (let i = 0; i < key.length; i++) { h ^= key.charCodeAt(i); h = Math.imul(h, 16777619); }
  return { key: key, seed: (h >>> 0) || 1 };
}
function mulberry32(a) {
  return function () {
    a = (a + 0x6D2B79F5) >>> 0;
    let t = a;
    t = Math.imul(t ^ (t >>> 15), t | 1);
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
}
// assetto della corsa: ordine delle aree/boss e variante, scelti all'inizio della run
function setupRun() {
  const order = DATA.FLOORS.map(function (_, i) { return i; });
  for (let i = order.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = order[i]; order[i] = order[j]; order[j] = t; }
  G.floorOrder = order;
  G.runMod = DATA.RUN_MODS[Math.floor(Math.random() * DATA.RUN_MODS.length)];
  return G.runMod;
}
function floorAreaIndex(floor) {
  const o = G && G.floorOrder;
  return o ? o[(floor - 1) % o.length] : (floor - 1);
}
function floorAreaName(floor) {
  return (DATA.FLOORS[floorAreaIndex(floor)] || DATA.FLOORS[0]).name;
}
function floorBossId(floor) {
  return DATA.BOSS_BY_FLOOR[floorAreaIndex(floor) + 1] || 'jefe';
}
function makeFloorPlan(floor) {
  // mappa fissa del piano: stanze su griglia collegate da porte (stile Isaac)
  const plan = FloorGen.generate(floor, Math.random);
  const used = [];
  plan.nodes.forEach(function (n) {
    if (n.type === 'boss') {
      n.bossId = floorBossId(floor); n.shapeId = 'open';
      return;
    }
    if (n.type === 'start') { n.shapeId = 'atrio'; return; }
    if (n.type === 'shop') { n.shapeId = 'bottega'; n.theme = 'saloon'; return; }
    n.hazard = pickHazard(floor, 'combat', n);
    if (FloorGen.EVENT_TYPES.indexOf(n.type) >= 0) { n.shapeId = 'atrio'; return; }
    n.shapeId = pickShape(n.theme, used.slice(-6), n);
    used.push(n.shapeId);
  });
  const mod = G.runMod ? G.runMod.id : null;
  const valid = plan.nodes.filter(function (n) { return n.type === 'combat' || n.type === 'elite'; });
  // forzieri extra nelle stanze: VENA D ORO ne mette due, altrimenti a volte uno
  let nChests = mod === 'oro' ? 2 : (Math.random() < 0.5 ? 1 : 0);
  while (nChests > 0 && valid.length) {
    const k = Math.floor(Math.random() * valid.length);
    valid[k].chest = true;
    valid.splice(k, 1);
    nChests--;
  }
  return plan;
}
function planNode(id) {
  if (!G.floorPlan) return null;
  return FloorGen.nodeOf(G.floorPlan, id === undefined ? G.node : id);
}
function pickHazard(floor, kind, pnode) {
  if (kind !== 'combat' || !pnode || pnode.type === 'start') return null;
  const mod = G && G.runMod ? G.runMod.id : null;
  // una stanza su tre ha la meccanica del luogo; meno nelle corse che promettono altri pericoli
  const own = DATA.PLACE_HAZARDS[floorAreaIndex(floor)];
  if (own && Math.random() < (mod === 'tempesta' || mod === 'polveriera' ? 0.2 : 0.34)) return own;
  const chance = mod === 'tempesta' ? 0.85 : mod === 'polveriera' ? 0.78 : 0.52;
  if (pnode.type !== 'elite' && Math.random() > chance) return null;
  let pool;
  if (mod === 'tempesta') pool = ['sabbia', 'sabbia', 'sabbia', 'polvere'];
  else if (mod === 'polveriera') pool = ['polvere', 'polvere', 'dinamite', 'dinamite'];
  else if (floor === 1) pool = ['polvere', 'polvere', 'sabbia'];
  else if (floor === 2) pool = ['sabbia', 'sabbia', 'polvere', 'dinamite', 'dinamite'];
  else pool = ['dinamite', 'dinamite', 'sabbia', 'polvere'];
  let h = pool[Math.floor(Math.random() * pool.length)];
  if (h === G.lastHazard) h = pool[(pool.indexOf(h) + 1) % pool.length];
  return h;
}

function nextTheme() { return G.lastTheme === 'saloon' ? 'street' : 'saloon'; }

// le stanze grandi hanno le loro forme, una lista per ogni misura
function pickShape(theme, avoid, node) {
  const skip = [].concat(avoid || []);
  const all = (node && DATA.BIG_SHAPES[node.cut ? 'L' : node.w + 'x' + node.h]) || DATA.THEME_SHAPES[theme];
  let pool = all.filter(function (id) { return skip.indexOf(id) < 0; });
  if (!pool.length) pool = all;
  // ai carrelli serve una riga libera da parete a parete
  if (node && node.hazard === 'carrelli') { const ok = all.filter(function (id) { return shapeHasTrack(id, node); }); if (ok.length) pool = ok; }
  return pool[Math.floor(Math.random() * pool.length)];
}

// mappa del piano: velo sopra il gioco, non mette in pausa
function openFloorMap() {
  if ((G.state !== 'playing' && G.state !== 'transitionIn') || G.mapOpen) return;
  G.mapOpen = true; G.mapT = 0;
  Sfx.play('switchW');
}
function closeFloorMap() {
  if (!G.mapOpen) return;
  G.mapOpen = false;
  Sfx.play('switchW');
}

function finishTransitionOut() {
  const tr = G.trans; G.trans = null;
  if (!tr) { G.state = 'playing'; G.fade = 0; return; }
  if (tr.kind === 'secret') { enterSecretRoom(); return; }
  if (tr.kind === 'door') {
    // uscita da una stanza segreta: si torna nella stanza da cui si e sfondato il muro
    if (G.inSecret) {
      const back = G.secretFrom != null ? G.secretFrom : G.floorPlan.startId;
      enterNode(G.floor, back, { spawnAt: G.secretReturn || null });
      return;
    }
    const cur = planNode();
    const target = tr.target;
    // porta del boss: piano successivo o vittoria
    if (target === 'next') {
      if (G.floor >= DATA.FLOOR_COUNT) {
        G.state = 'victory'; G.overlayT = 0; G.victoryT = 0; G.fade = 0;
        SAVE.wins += 1;
        SAVE.finished = true;
        if (G.daily) SAVE.daily = { dateKey: G.daily.dateKey, won: true };
        saveGame();
        mouse.down = false; Sfx.setMusicMood('explore'); Sfx.play('victory');
        return;
      }
      enterNextFloor();
      return;
    }
    if (target != null && target !== 'back') {
      if (cur) cur.visited = true;
      enterNode(G.floor, target, { entry: FloorGen.entryKey(G.floorPlan, G.node, tr.door) });
      return;
    }
    G.state = 'playing'; G.fade = 0;
    return;
  }
  G.state = 'playing'; G.fade = 0;
}

// si parte per il piano successivo: si tira il fiato, +1 vita se sei ferito
function enterNextFloor() {
  G.floor += 1; G.floorPlan = makeFloorPlan(G.floor); G.rooms = {}; G.secretRooms = {}; G.node = G.floorPlan.startId;
  const healed = !!(G.player && !G.player.dead && G.player.hp < G.player.maxHp);
  if (healed) G.player.hp += 1;
  enterNode(G.floor, G.node, {});
  if (healed) addText(G.player.x, G.player.y - 28, '+1 VITA', '#ff8a8a');
}

function startSecretTransition() {
  if (G.state !== 'playing') return;
  G.mapOpen = false;
  G.trans = { kind: 'secret' };
  G.state = 'transitionOut'; G.stateT = CFG.transition.out; G.fade = 0;
  mouse.down = false; wantDash = false;
}

function startRun(opts) {
  opts = opts || {};
  restoreGlobalRandom();
  G = baseState();
  if (opts.daily) {
    const ds = dailySeed();
    G.daily = { dateKey: ds.key, seed: ds.seed };
    randomBeforeOverride = Math.random;
    Math.random = mulberry32(ds.seed);
  }
  setupRun();
  G.state = 'playing';
  G.floor = 1; G.floorPlan = makeFloorPlan(1); G.node = G.floorPlan.startId;
  G.player = makePlayer();
  G.lastTheme = null; G.lastShape = null; G.lastHazard = null;
  mouse.down = false; wantDash = false; wantInteract = false; wantReload = false; wantWeapon = 0;
  SAVE.runs += 1; saveGame();
  enterNode(1, G.node, { first: true });
}

// aggancio per test: salta a un piano/stanza della corsa
function warp(floor, node, opts) {
  opts = opts || {};
  const keepPlayer = opts.keepPlayer && G && G.player ? G.player : null;
  if (!G || G.state === 'menu' || !G.player) {
    G = baseState();
  }
  if (!G.floorOrder || !G.runMod) setupRun();
  G.mapOpen = false;
  G.state = 'playing'; G.player = keepPlayer || G.player || makePlayer();
  G.floor = floor; G.rooms = {}; G.secretRooms = {};
  if (typeof node === 'string') { opts.type = node; node = null; }
  G.floorPlan = makeFloorPlan(floor);
  let nid;
  if (node !== undefined && node !== null) nid = node;
  else if (opts.type) { const small = function (n) { return !FloorGen.isBig(n); };
    let tn = G.floorPlan.nodes.find(function (n) { return n.type === opts.type && small(n); }) || G.floorPlan.nodes.find(function (n) { return n.type === opts.type; });
    // le stanze evento non ci sono in ogni mappa: se ne ricava una da una stanza normale
    if (!tn && (opts.type === 'combat' || opts.type === 'shop' || FloorGen.EVENT_TYPES.indexOf(opts.type) >= 0)) { tn = G.floorPlan.nodes.find(function (n) { return n.type === 'combat' && !n.secret && small(n); }) || G.floorPlan.nodes.find(function (n) { return small(n) && n.type !== 'start' && n.type !== 'boss' && FloorGen.EVENT_TYPES.indexOf(n.type) < 0; }); if (tn) { tn.type = opts.type; tn.secret = false; } }
    nid = tn ? tn.id : G.floorPlan.startId; }
  else nid = G.floorPlan.startId;
  G.node = nid;
  const pn = G.floorPlan.nodes.find(function (n) { return n.id === nid; });
  if (pn) {
    if (opts.secret) { pn.secret = true; pn.secretSide = (opts.secretSide || 'L'); pn.secretY = opts.secretY || 208; }
    if (opts.chest) pn.chest = true;
  }
  if (opts.noSecret) G.floorPlan.nodes.forEach(function (n) { n.secret = false; });
  mouse.down = false; wantDash = false; wantInteract = false; wantReload = false; wantWeapon = 0;
  enterNode(floor, nid, opts);
  G.state = 'playing'; G.fade = 0; G.title = null;
  return G;
}
