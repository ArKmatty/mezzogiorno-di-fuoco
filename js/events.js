'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - events.js
   Stanze evento: duello, poker, patto col forestiero, prigioniero.
   La stanza non ha nemici e le porte restano aperte finche non si
   accetta: chi vuole tira dritto. Stato in G.room.ev.
   ============================================================ */
const EVENTS = {
  duel: { npc: 'tiratore', label: 'SFIDA', main: 'DUELLO A MEZZOGIORNO', sub: 'SPARA AL SEGNALE, NON PRIMA' },
  poker: { npc: 'cecchino', label: 'SIEDITI', main: 'TAVOLO DA POKER', sub: 'PESCA UNA CARTA' },
  pact: { npc: 'piromane', label: 'ASCOLTA', main: 'IL FORESTIERO', sub: 'OGNI PATTO HA UN PREZZO' },
  prisoner: { npc: 'scudiero', label: 'LIBERA', main: 'IL PRIGIONIERO', sub: 'RESISTI ALLA SUA BANDA' },
};
const POKER_COST = 20;

function setupEvent(room, type) {
  // spazio libero attorno al personaggio: niente sgabelli o casse addosso
  const cx = CFG.door.centerX, cy = CFG.spawn.y - 130;
  room.dyn = room.dyn.filter(function (p) { return dynGap(p, cx, cy + 14) > 34; });
  markNavDirty(room);
  const npc = makeEnemy(EVENTS[type].npc, 0, CFG.door.centerX, CFG.spawn.y - 130, Math.random);
  npc.state = 'idle'; npc.stateT = 0; npc.aim = Math.PI / 2; npc.seenNow = true;
  return { type: type, npc: npc, phase: 'idle', t: 0, down: false, done: false };
}

function eventInteract(pl) {
  const ev = G.room && G.room.ev;
  if (!ev || ev.done || ev.phase !== 'idle') return null;
  const n = ev.npc;
  if (Math.hypot(pl.x - n.x, pl.y - n.y) > 40) return null;
  return { type: 'event', x: n.x, y: n.y - 10, label: EVENTS[ev.type].label };
}

// porte chiuse finche l'evento non si risolve
function sealRoom() {
  G.room.cleared = false;
  G.door.state = 'closed'; G.door.openT = 0; G.door.bumpMsg = 0; G.bannerT = 0; G.clearDelay = -1;
}

// premio: forziere che ricompare se si esce senza aprirlo
function eventReward(kind) {
  G.room.chestSpec = { kind: kind, spawned: true, taken: false };
  spawnChest(kind);
}

function startEvent() {
  const room = G.room, ev = room.ev;
  if (ev.type === 'duel') {
    sealRoom();
    ev.phase = 'wait'; ev.t = 1.5 + Math.random() * 2; ev.down = mouse.down;
    G.title = { main: 'ASPETTA...', sub: 'CLICCA SOLO AL SEGNALE', t: 0, life: ev.t };
    Sfx.play('switchW');
  } else if (ev.type === 'prisoner') {
    const doors = room.doors.filter(function (d) { return d.target !== 'next' && d.target !== 'back'; });
    sealRoom();
    ev.phase = 'siege';
    const n = 4 + G.floor;
    for (let i = 0; i < n && doors.length; i++) {
      room.reinforce.push({ t: 1 + Math.floor(i / 2) * 3.2 + (i % 2) * 0.4, type: pickReinforceType(G.floor), dir: doors[i % doors.length].dir, state: 'wait', warnT: 0, done: false, elite: false });
    }
    G.title = { main: 'ARRIVA LA BANDA!', sub: 'RESISTI', t: 0, life: 2 };
    Sfx.setMusicMood('combat');
    Sfx.play('trap');
  } else if (ev.type === 'poker') {
    openChoice('Tavolo da poker', 'Puntare costa ' + POKER_COST + ' crediti: una carta nasconde un potenziamento, una crediti, una niente', pokerCards(), 'ALZATI');
  } else {
    openChoice('Il patto', 'Scegli un prezzo, oppure rifiuta con Salta', pactCards(), 'RIFIUTA');
  }
}

// le scelte usano la schermata del bottino
function openChoice(title, sub, cards) {
  G.loot = { t: 0, sel: 1, cards: cards, bonusNext: false, bonusTitle: false, rerollsLeft: 0, event: true, title: title, sub: sub };
  G.state = 'loot';
  clearGameplayInput();
  Sfx.play('switchW');
}

function finishChoice(toast) {
  G.loot = null; G.state = 'playing'; G.fade = 0;
  clearGameplayInput();
  if (toast) { toast.life = 3.2; G.toast = null; showToast(toast); }
}

function eventToast(name, desc, col) {
  return { kind: 'upgrade', title: 'EVENTO', name: name, desc: desc, col: col || '#ffd24a' };
}

function pokerCards() {
  const prizes = ['upgrade', 'credits', 'nothing'];
  for (let i = prizes.length - 1; i > 0; i--) { const j = Math.floor(Math.random() * (i + 1)); const t = prizes[i]; prizes[i] = prizes[j]; prizes[j] = t; }
  return prizes.map(function (prize) {
    return {
      type: 'event', icon: 'carta', title: 'Carta coperta', name: '???', desc: 'Costa ' + POKER_COST + ' crediti', col: '#9e2b2c',
      apply: function () {
        if (SAVE.credits < POKER_COST) { Sfx.play('empty'); return eventToast('NIENTE SOLDI', 'Il mazziere scuote la testa', '#c9b48a'); }
        SAVE.credits -= POKER_COST; saveGame();
        G.room.ev.done = true;
        const id = prize === 'upgrade' ? pickUpgrades(1)[0] : null;
        if (id) { Sfx.play('itemGet'); return applyUpgrade(id); }
        if (prize === 'nothing') { Sfx.play('empty'); return eventToast('CARTA BASSA', 'La casa ringrazia', '#c9b48a'); }
        addCredits(POKER_COST * 3, null, null, true); Sfx.play('gamble');
        return eventToast('TRIS!', '+' + POKER_COST * 3 + ' crediti');
      },
    };
  });
}

function pactCards() {
  const p = G.player;
  const card = function (icon, name, desc, col, can, pay) {
    return {
      type: 'event', icon: icon, title: 'Patto', name: name, desc: desc, col: col,
      apply: function () {
        if (!can()) { Sfx.play('empty'); return eventToast('NON PUOI PAGARE', 'Il forestiero sorride', '#c9b48a'); }
        G.room.ev.done = true;
        Sfx.play('itemGet');
        return pay();
      },
    };
  };
  const twoUps = function () { const ids = pickUpgrades(3).filter(function (id) { return id !== 'cuore'; }).slice(0, 2); let t = null; ids.forEach(function (id) { t = applyUpgrade(id); }); return t; };
  return [
    card('cuore', 'Un cuore per due doni', '-1 vita massima, 2 potenziamenti', '#e04a3c',
      function () { return p.maxHp > 2; },
      function () { p.maxHp -= 1; p.hp = Math.min(p.hp, p.maxHp); return twoUps() || eventToast('FATTO', 'Il patto è siglato'); }),
    card('goccia', 'Sangue per piombo', '-2 vite adesso, 1 potenziamento', '#e0a040',
      function () { return p.hp > 2; },
      function () { p.hp -= 2; G.hurtFlash = 0.4; const id = pickUpgrades(1)[0]; return id ? applyUpgrade(id) : eventToast('FATTO', 'Il patto è siglato'); }),
    card('moneta', 'Oro per un cuore', '-40 crediti, +1 vita massima', '#ffd24a',
      function () { return SAVE.credits >= 40; },
      function () { SAVE.credits -= 40; saveGame(); return applyUpgrade('cuore'); }),
  ];
}

function duelFight(why) {
  const ev = G.room.ev, n = ev.npc;
  ev.done = true; ev.phase = 'fight';
  const e = makeEnemy('tiratore', 0, n.x, n.y, Math.random, true);
  G.enemies.push(e);
  G.title = { main: why, sub: 'ORA SI FA SUL SERIO', t: 0, life: 1.8 };
  Sfx.setMusicMood('combat');
  Sfx.play('eliteSpawn');
}

function updateEvent(dt) {
  const ev = G.room && G.room.ev;
  if (!ev) return;
  if (ev.phase === 'siege') {
    const left = G.room.reinforce.some(function (r) { return !r.done; }) || G.enemies.some(function (e) { return !e.dead; });
    if (!left) {
      ev.done = true; ev.phase = 'over';
      eventReward('gold');
      addText(ev.npc.x, ev.npc.y - 30, 'GRAZIE, AMICO!', '#ffe36a', 1.8);
    }
    return;
  }
  if (ev.phase !== 'wait' && ev.phase !== 'draw') return;
  const press = mouse.down && !ev.down;
  ev.down = mouse.down;
  ev.t -= dt;
  if (ev.phase === 'wait') {
    if (press) { duelFight('TROPPO PRESTO!'); return; }
    if (ev.t <= 0) {
      ev.phase = 'draw'; ev.t = Math.max(0.3, 0.6 - 0.06 * G.floor);
      G.title = { main: 'SPARA!', sub: '', t: 0.3, life: 1.2 };
      Sfx.play('bossRoar');
    }
    return;
  }
  if (press) {
    ev.done = true; ev.phase = 'over';
    G.title = { main: 'COLPITO!', sub: 'IL PREMIO È TUO', t: 0, life: 1.8 };
    Sfx.play('eliteDown'); addShake(3, 0.2);
    ev.npc.dead = true;
    eventReward('gold');
  } else if (ev.t <= 0) {
    damagePlayer(G.player, 1, ev.npc.x, ev.npc.y);
    duelFight('TROPPO LENTO!');
  }
}
