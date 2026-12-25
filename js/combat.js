'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - combat.js
   Danni, morti, pulizia stanza, aggiornamento del mondo e ciclo.
   ============================================================ */
// ============================================================
//  DANNI AI NEMICI, MORTE, PULIZIA STANZA
// ============================================================
function hitEnemy(e, b) {
  if (e.dead || e.state === 'spawn') return false;
  if (e.type === 'boss' && e.bp === 'trans') return false;
  // scudo dello scudiero: ferma i colpi che arrivano di fronte
  if (e.type === 'scudiero' && shieldUp(e) && !b.noShield) {
    const bAng = Math.atan2(b.vy, b.vx);
    const rel = angDiff(Math.atan2(b.y - (e.y - 2), b.x - e.x), e.aim);
    if (Math.cos(rel) > 0.5 && Math.cos(angDiff(bAng, e.aim)) < -0.15) {
      e.flash = Math.max(e.flash, 0.3); e.blockT = 0.2;
      Sfx.play('clank');
      spawnRing(b.x, b.y, 3, 42, 0.15, '200,220,240', 0.8);
      for (let i = 0; i < 4; i++) { const a = bAng + Math.PI + (Math.random() - 0.5) * 1.8, sp = 40 + Math.random() * 70; spawnSpark(b.x, b.y, Math.cos(a) * sp, Math.sin(a) * sp - 16, i % 2 ? '#dfe8f2' : '#ffd24a', 0.22, 2); }
      // lo scudo si consuma: dopo qualche colpo si spacca e il bandito resta scoperto
      const sdef = CFG.enemy.scudiero;
      e.shieldHp -= 1;
      if (e.shieldHp <= 0) {
        e.shieldHp = 0; e.stunT = sdef.shieldStun; e.shieldRegenT = sdef.shieldRegen; e.shieldBreakT = 0.36;
        addText(e.x, e.y - 28, 'SCUDO ROTTO!', '#ffb86a', 1.25);
        Sfx.play('breakWood');
        addShake(4.2, 0.22);
        G.hitstop = Math.max(G.hitstop, 0.05);
        spawnRing(e.x + Math.cos(e.aim) * 10, e.y - 2 + Math.sin(e.aim) * 10, 6, 72, 0.24, '234,242,255', 0.85);
        spawnRing(e.x + Math.cos(e.aim) * 10, e.y - 2 + Math.sin(e.aim) * 10, 4, 50, 0.2, '255,210,90', 0.7);
        spawnDust(e.x + Math.cos(e.aim) * 10, e.y, 6, 'big');
        for (let i = 0; i < 14; i++) { const a = Math.random() * TAU, sp = 60 + Math.random() * 150; spawnSpark(e.x + Math.cos(e.aim) * 10, e.y - 2, Math.cos(a) * sp, Math.sin(a) * sp - 40, i % 3 === 0 ? '#8a6238' : (i % 2 ? '#c9d4e0' : '#f4f8ff'), 0.55, 3); }
      }
      return 'blocked';
    }
  }
  // Traforo: ogni bandito dopo il primo in fila subisce +1 danno in più
  const pierceExtra = b.pierceMax ? Math.max(0, Math.min(2, b.pierceMax - (b.pierce || 1))) : 0;
  e.hp -= b.dmg + (b.noRamp ? 0 : pierceExtra); e.flash = 1;
  const gas = b.burn && e.poisT > 0 && synOn('gas');
  const pu = G.player.ups;
  // Palle infuocate: il fuoco non si riattizza da solo
  if (pu.fuoco && !b.burn && !b.friendly) e.burnT = e.burnT > 0 ? e.burnT : 1.1;
  const ang = Math.atan2(b.vy, b.vx);
  if (e.type !== 'boss' && e.type !== 'caricatore') {
    const kn = (b.knock || 55) * (e.ai === 'cane' ? 1.1 : 1) * (e.elite ? 0.5 : 1);
    // Lazo: invece di spingere via tira verso il tiratore, e il bandito resta impastoiato
    const lazo = pu.lazo && !b.burn && !b.friendly ? -(1 + 0.35 * pu.lazo) : 1;
    e.kx += Math.cos(ang) * kn * lazo; e.ky += Math.sin(ang) * kn * lazo;
    if (lazo < 0 && !e.roped) { e.roped = true; e.speed *= 0.75; }
  }
  if (e.state === 'idle') e.state = 'chase';
  Sfx.play('hit', e.x);
  // fermo immagine brevissimo + anello bianco + scintille e polvere
  G.hitstop = Math.max(G.hitstop, 0.045);
  if (pierceExtra > 0) {
    // feedback dedicato per i colpi potenziati da Traforo
    spawnRing(b.x, b.y, 5, 88, 0.18, '120,235,255', 0.78);
    for (let i = 0; i < 6; i++) { const a = ang + (Math.random() - 0.5) * 1.1, sp = 55 + Math.random() * 95; spawnSpark(b.x, b.y, Math.cos(a) * sp, Math.sin(a) * sp - 10, i % 2 ? '#78ebff' : '#fff6d0', 0.28, 2); }
    addText(e.x, e.y - 24, '+' + pierceExtra, '#78ebff', 0.9);
  } else {
    spawnRing(b.x, b.y, 4, 72, 0.14, '255,240,200', 0.55);
  }
  for (let i = 0; i < 6; i++) { const a = ang + Math.PI + (Math.random() - 0.5) * 2.4, sp = 34 + Math.random() * 80; spawnSpark(b.x, b.y, Math.cos(a) * sp, Math.sin(a) * sp - 16, i % 2 ? '#ffe36a' : '#e07a4a', 0.25, 2); }
  spawnDust(b.x, b.y, 1, 'dash');
  addShake(CFG.shake.enemyHit, CFG.shake.enemyHitT);
  if (gas) gasBlast(e);
  afterDamage(e, ang);
  return true;
}
// morte e cambio di fase, dopo qualunque danno
function afterDamage(e, ang) {
  if (e.dead) return;
  if (e.hp <= 0) { e.hp = 0; killEnemy(e, ang); return; }
  if (e.type === 'boss') {
    const frac = e.hp / e.maxHp;
    const ph = frac > 0.66 ? 1 : frac > 0.34 ? 2 : 3;
    if (ph > e.phase && e.bp !== 'trans') startPhase(e, ph);
  }
}
function enemyHatPal(e) {
  if (e.type === 'boss') return ART.BOSS_PAL;
  if (e.type === 'cane') return ART.DOG_PAL;
  if (e.type === 'lupo') return ART.WOLF_PAL;
  if (e.type === 'caricatore') return ART.BRUTE_PAL;
  const sets = ART.BANDIT_SETS[e.type];
  if (sets && sets.length) return sets[e.variant % sets.length].pal;
  return ART.HERO_PAL;
}
function killEnemy(e, ang) {
  if (e.dead) return;
  e.dead = true; e.deadT = 0; G.kills++;
  spreadPoison(e);
  if (G.runStats) {
    G.runStats.kills++;
    SAVE.counters.kills = (SAVE.counters.kills || 0) + 1;
    if (e.elite) { G.runStats.eliteKills++; SAVE.counters.eliteKills = (SAVE.counters.eliteKills || 0) + 1; }
    if (G.player && G.player.rollT > 0) { G.runStats.dodgeKills++; SAVE.counters.dodgeKills = (SAVE.counters.dodgeKills || 0) + 1; }
    saveGame();
  }
  e.fallDir = Math.cos(ang || 0) >= 0 ? 1 : -1;
  e.killAng = ang || 0;
  // ultimo colpo: fermo immagine + rallentatore breve (piu marcato se era l'ultimo nemico)
  let others = 0;
  for (let i = 0; i < G.enemies.length; i++) { const o = G.enemies[i]; if (o !== e && !o.dead) others++; }
  G.hitstop = Math.max(G.hitstop, 0.08);
  if (e.type !== 'boss') G.slowT = Math.max(G.slowT || 0, others === 0 ? 0.22 : 0.11);
  // bossolo che salta via dal corpo
  G.casings.push({ x: e.x, y: e.y - 6, h: 8, vh: 80 + Math.random() * 30, vx: (Math.random() - 0.5) * 80, vy: -10 - Math.random() * 10, ang: Math.random() * TAU, va: (Math.random() - 0.5) * 14, life: 2.2, landed: false, spin: 2 });
  Sfx.play('kill', e.x);
  addShake(CFG.shake.enemyDeath, CFG.shake.enemyDeathT);
  if (e.type === 'boss') {
    G.hitstop = Math.max(G.hitstop, 0.14); G.slowT = Math.max(G.slowT || 0, 0.3);
    addShake(7, 0.55); Sfx.play('bossRoar'); Sfx.play('explosion'); Sfx.play('phase');
    for (let i = 0; i < 30; i++) { const a = Math.random() * TAU, sp = 50 + Math.random() * 180; spawnSpark(e.x, e.y - 8, Math.cos(a) * sp, Math.sin(a) * sp - 40, i % 3 === 0 ? '#ffd24a' : (i % 3 === 1 ? '#e0433f' : '#fff6d0'), 0.75, i % 3 === 0 ? 3 : 2); }
    spawnDust(e.x, e.y, 14, 'big');
    const bcfg = bossCfg(e);
    // morto il capo, i cani e gli scagnozzi evocati crollano con lui
    for (let i = 0; i < G.enemies.length; i++) {
      const o = G.enemies[i];
      if (o !== e && !o.dead && o.type !== 'boss') killEnemy(o, Math.atan2(o.y - e.y, o.x - e.x));
    }
    const card = (main, sub, t0) => ({ main: main, sub: sub || '', small: true, t: t0 || 0, life: 1.6 });
    // t negativo: la scritta aspetta che il corpo sia caduto
    G.title = card(T(bcfg.name) + ' ' + T('CADUTO'), '', -0.9);
    if (bcfg.sprite === 'brute') { for (let i = 0; i < 8; i++) spawnDust(e.x + (Math.random() - 0.5) * 44, e.y + (Math.random() - 0.5) * 30, 2, 'big'); }
    else addHat(e.x, e.y - 12, (ART.BOSS_SETS[bcfg.id] || ART.BOSS_SET).pal, -Math.PI / 2, 180);
    G.eb = []; G.bombs = []; G.strikes = [];
    if (G.runStats) { G.runStats.bosses++; SAVE.counters.bossKills = (SAVE.counters.bossKills || 0) + 1; }
    // batti il boss: recuperi 1 punto vita
    if (G.player.hp < G.player.maxHp) { G.player.hp += 1; addText(G.player.x, G.player.y - 34, '+1 VITA', '#ff8a8a'); }
    if (bcfg.secret) {
      // boss segreto: solo trofeo, crediti e il forziere della stanza segreta
      SAVE.secretBoss = true; saveGame();
      G.prizes = [card(T('TROFEO') + ': ' + T(bcfg.name), '+' + (bcfg.credits || 120) + ' ' + T('CREDITI'))];
      addCredits(bcfg.credits || 120);
      Sfx.play('itemGet');
      return;
    }
    // crediti del boss + prima vittoria: sblocca un'arma nuova per sempre
    const fl = G.floor, rw = DATA.BOSS_REWARDS[bcfg.id];
    let gain = [60, 90, 140, 180][fl - 1] || 60, prize = 'BOTTINO DEL BOSS';
    addCredits(gain);
    {
      const key = bcfg.id;
      if (SAVE.bossKills.indexOf(key) < 0) {
        SAVE.bossKills.push(key);
        if (rw && SAVE.unlocked.indexOf(rw) < 0) {
          SAVE.unlocked.push(rw);
          G.bossFirstReward = rw;
          G.runUnlocks = G.runUnlocks || []; G.runUnlocks.push(rw);
          prize = T('ARMA SBLOCCATA') + ': ' + T(DATA.WEAPONS[rw].name);
          Sfx.play('itemGet');
        } else if (rw) {
          prize = 'ARMA GIA TUA'; gain += 40;
          addCredits(40);
        }
        saveGame();
      } else prize = 'BOSS GIA BATTUTO';
    }
    G.prizes = [card(T(prize), '+' + gain + ' ' + T('CREDITI'))];
    saveGame();
    return;
  }
  const pal = enemyHatPal(e);
  if (e.ai !== 'cane' && e.type !== 'caricatore' && !ART.FRAMED[e.type]) addHat(e.x, e.y - 9, pal, ang || 0, 130);
  if (e.type === 'caricatore' && !SCENERY.get('caricatore_a_morte')) addHat(e.x, e.y - 14, pal, ang || 0, 150);
  if (e.type === 'cavaliere' && !SCENERY.get('cavaliere_a_morte')) addHat(e.x, e.y - 16, pal, ang || 0, 150);
  for (let i = 0; i < 12; i++) { const a = Math.random() * TAU, sp = 40 + Math.random() * 130; spawnSpark(e.x, e.y - 4, Math.cos(a) * sp, Math.sin(a) * sp - 30, i % 3 === 0 ? '#b3272c' : (i % 3 === 1 ? '#e0c08a' : '#6b4a2e'), 0.5, i % 2 ? 2 : 3); }
  // scoppio bianco: due anelli e una raffica di scintille verso l'alto
  spawnRing(e.x, e.y - 4, 4, 76, 0.16, '255,240,200', 0.7);
  spawnRing(e.x, e.y - 4, 2, 40, 0.12, '255,190,120', 0.5);
  for (let i = 0; i < 6; i++) { const a = -Math.PI / 2 + (Math.random() - 0.5) * 1.7, sp = 70 + Math.random() * 95; spawnSpark(e.x, e.y - 4, Math.cos(a) * sp, Math.sin(a) * sp, i % 2 ? '#fff6d0' : '#ffd24a', 0.3 + Math.random() * 0.12, 2); }
  spawnDust(e.x, e.y, 7, 'big');
  if (e.type === 'cane') Sfx.play('bark'); else if (e.type === 'lupo') Sfx.play('howl');
  const pl = G.player, luck = pl.ups.fortuna || 0;
  // frenesia: uccisione attiva un buff temporaneo di cadenza e velocita
  if ((pl.ups.frenesia || 0) > 0) {
    const was = (pl.frenzyT || 0) > 0;
    const dur = 2.0 + 0.3 * Math.min(2, pl.ups.frenesia - 1) + (e.elite ? 0.6 : 0);
    pl.frenzyT = Math.max(pl.frenzyT || 0, dur);
    if (!was) { Sfx.play('frenzy'); addText(pl.x, pl.y - 30, 'FRENESIA!', '#ff9a6a'); }
  }
  // combo: uccisioni ravvicinate entro pochi secondi
  pl.combo = (pl.combo || 0) + 1;
  pl.comboT = 3.0 + (e.elite ? 0.5 : 0);
  if (pl.combo >= 3 && pl.combo % 3 === 0) {
    Sfx.play('combo');
    addText(e.x, e.y - 36, 'COMBO x' + pl.combo, '#ffe36a', 1.2);
    dropCoins(e.x, e.y, 1 + Math.floor(pl.combo / 3) + Math.floor(luck / 2));
  }
  let extraDrop = e.elite ? 0.3 : 0;
  if (e.type === 'caricatore') extraDrop += 0.07;
  if (e.type === 'bandolero' || e.type === 'tiratore') extraDrop += 0.05;
  if (pl.wep.secondary && Math.random() < CFG.pickup.dropChance + extraDrop) addPickup(e.x, e.y);
  const hCh = e.elite ? Math.max(heartDropChance(pl), 0.45 + 0.08 * luck) : heartDropChance(pl) + (e.type === 'lupo' ? 0.03 : 0);
  if (Math.random() < hCh) addHeart(e.x, e.y);
  let cred = (e.type === 'caricatore' || e.type === 'dinamitardo' || e.type === 'bandolero' || e.type === 'tiratore' || e.type === 'cavaliere' || e.type === 'piromane') ? 3 : 2;
  if (e.elite) {
    Sfx.play('eliteDown');
    addText(e.x, e.y - 30, 'ELITE CADUTO', '#ffe36a', 1.2);
    addShake(3.2, 0.22);
    for (let i = 0; i < 10; i++) { const a = Math.random() * TAU, sp = 50 + Math.random() * 110; spawnSpark(e.x, e.y - 6, Math.cos(a) * sp, Math.sin(a) * sp - 30, i % 2 ? '#ffe36a' : '#fff6d0', 0.5, 2); }
    cred = 8 + Math.floor(luck * 2);
    // un elite lascia anche qualche credito: anche una corsa finita presto porta qualcosa al rifugio
    addCredits(10, e.x, e.y - 44);
  }
  dropCoins(e.x, e.y, cred);
}

function openDoor() {
  if (G.door.state === 'open') return;
  const room = G.room;
  // la paga spetta una volta sola: un'imboscata richiude la stanza, ma non la fa pagare di nuovo
  const freshClear = !!room && !room.rewarded;
  G.door.state = 'open'; G.door.openT = 0;
  Sfx.play('doorOpen');
  addShake(CFG.shake.door, CFG.shake.doorT);
  // nella stanza d'ingresso la porta e gia aperta: niente striscione che coprirebbe il titolo del piano
  G.bannerT = (room && room.kind === 'start') || (G.boss && G.boss.dead) ? 0 : 2.8; // dopo un boss parlano i premi
  if (freshClear) G.roomsCleared++;
  if (freshClear && room.kind !== 'start' && room.kind !== 'secret') chargeActive(G.player);
  Sfx.setMusicMood('explore');
  if (room) { room.cleared = true; room.rewarded = true; }
  if (freshClear && room.kind !== 'boss' && room.kind !== 'start') addCoins(room.kind === 'secret' ? 25 : 5);
  if (freshClear && room.kind !== 'boss' && room.kind !== 'start' && !G.roomHit && G.runStats) G.runStats.flawless++;
  if (room && room.itemSpec && !room.itemSpec.spawned) {
    room.itemSpec.spawned = true;
    spawnPedestal(room.itemSpec);
  }
  if (room && room.chestSpec && !room.chestSpec.spawned) {
    room.chestSpec.spawned = true;
    spawnChest(room.chestSpec.kind);
  }
  // l'elite del piano aveva la chiave del boss
  if (freshClear && room.mod === 'elite' && floorNeedsKey()) giveBossKey();
}
function spawnReinforcement(room, ri) {
  const door = doorByKey(room, ri.door) || (room.doors && room.doors[0]);
  if (!door) { ri.done = true; return; }
  const at = doorInside(door.key, 24), to = doorInside(door.key, 54), ox = to.x, oy = to.y;
  const e = makeEnemy(ri.type, Math.floor(Math.random() * 3) % 3, at.x, at.y, Math.random, !!ri.elite);
  e.state = 'enter'; e.stateT = 0.5; e.enterTo = { x: ox, y: oy };
  e.wakeT = 0; e.spawnPuffT = 0; e.revealCD = 0;
  e.aim = door.dir === 'W' ? 0 : door.dir === 'E' ? Math.PI : door.dir === 'N' ? Math.PI / 2 : -Math.PI / 2;
  G.enemies.push(e);
  door.knockT = 0.45; door.warnT = 0;
  ri.done = true;
  spawnDust(ox, oy, 5, 'big');
  addText(ox, oy - 26, ri.elite ? 'ELITE!' : '!', ri.elite ? '#ffe36a' : '#ffd24a', ri.elite ? 1.5 : 1.6);
  Sfx.setMusicMood('combat');
  if (ri.elite) Sfx.play('eliteSpawn');
  Sfx.play('newRoom');
}
function updateBurn(dt) {
  const lvl = G.player.ups.fuoco || 0;
  if (!lvl) return;
  for (let i = 0; i < G.enemies.length; i++) {
    const e = G.enemies[i];
    if (e.dead || !(e.burnT > 0)) continue;
    e.burnT -= dt;
    if (Math.random() < dt * 14) spawnSpark(e.x + (Math.random() - 0.5) * 10, e.y - 6, 0, -30, '#ff9a2a', 0.3, 2);
    if (e.burnT <= 0 && !(e.type === 'boss' && e.bp === 'trans')) hitEnemy(e, { dmg: lvl, vx: 0, vy: -1, knock: 0.01, x: e.x, y: e.y, r: 2, noShield: true, kind: 'heavy', burn: true });
  }
}
function updateWorld(dt) {
  updateBurn(dt);
  updateItems(dt);
  updateActives(dt);
  updatePuddles(dt);
  if (G.door.state === 'open') G.door.openT = Math.min(1, G.door.openT + dt / CFG.door.openTime);
  const room = G.room;
  if (room) {
    for (let i = 0; i < room.doors.length; i++) {
      const sd = room.doors[i];
      if (sd.warnT > 0) sd.warnT = Math.max(0, sd.warnT - dt);
      if (sd.knockT > 0) sd.knockT = Math.max(0, sd.knockT - dt);
    }
  }
  const p = G.player;
  let alive = 0;
  for (let i = G.enemies.length - 1; i >= 0; i--) {
    const e = G.enemies[i];
    if (e.dead) {
      e.deadT = (e.deadT || 0) + dt;
      if (e.flash > 0) e.flash = Math.max(0, e.flash - dt * 10);
      if (!e.fellDust && e.deadT > 0.08) { e.fellDust = true; spawnDust(e.x, e.y + 2, 4, 'big'); }
      if (e.type !== 'boss' && e.deadT > (ART.FRAMED[e.type] ? 1.25 : 0.85)) G.enemies.splice(i, 1);
      continue;
    }
    if (!p.dead) updateEnemy(e, dt * foeTime(e), p); else { e.vx = 0; e.vy = 0; e.moving = false; }
    if (!e.dead) alive++;
  }
  // rinforzi dalle porte laterali: avviso, poi entrano
  if (room && room.reinforce.length && !p.dead) {
    for (let i = 0; i < room.reinforce.length; i++) {
      const ri = room.reinforce[i];
      if (ri.done) continue;
      // se la stanza è già vuota, i rinforzi arrivano subito
      if (alive === 0 && ri.state === 'wait' && ri.t > 0.85) ri.t = 0.85;
      ri.t -= dt;
      if (ri.state === 'wait' && ri.t <= 0.85) {
        if (alive >= 7) { ri.t = 1.2; continue; }
        ri.state = 'warn'; ri.warnT = 0.85;
        const sd = doorByKey(room, ri.door) || room.doors[0];
        if (sd) {
          sd.warnT = 0.85;
          Sfx.play('knock');
          const tx = sd.dir === 'W' ? sd.x + 18 : sd.dir === 'E' ? sd.x - 18 : sd.x;
          const ty = sd.dir === 'N' ? sd.y + 8 : sd.dir === 'S' ? sd.y - 18 : sd.y - 16;
          addText(tx, ty, '!', '#ffd24a', 1.7);
          spawnDust(sd.x, sd.y, 3, 'dash');
        }
      }
      if (ri.state === 'warn' && ri.t <= 0) { spawnReinforcement(room, ri); alive++; }
    }
  }
  if (p.dead) return;
  let pending = false;
  if (room) for (let i = 0; i < room.reinforce.length; i++) if (!room.reinforce[i].done) pending = true;
  const dueling = room && room.ev && (room.ev.phase === 'wait' || room.ev.phase === 'draw' || (room.ev.phase === 'siege' && !room.ev.done));
  if (alive === 0 && !pending && !dueling && G.door.state === 'closed') {
    if (G.clearDelay < 0) G.clearDelay = (room && room.kind === 'boss') ? 1.0 : 0.4;
    G.clearDelay -= dt;
    if (G.clearDelay <= 0) openDoor();
  }
}

// ============================================================
//  AGGIORNAMENTO EFFETTI, VENTO, TUMBLEWEED, CICLO
// ============================================================
function updateParticles(dt) {
  for (let i = G.parts.length - 1; i >= 0; i--) {
    const q = G.parts[i];
    q.life -= dt;
    if (q.life <= 0) { G.parts.splice(i, 1); continue; }
    if (q.kind === 'spark') { q.vy += 150 * dt; q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.98; }
    else { q.x += q.vx * dt; q.y += q.vy * dt; q.vx *= 0.94; q.vy *= 0.94; q.r += q.grow * dt; }
  }
  for (let i = G.booms.length - 1; i >= 0; i--) { const q = G.booms[i]; q.life -= dt; if (q.life <= 0) G.booms.splice(i, 1); }
  for (let i = G.texts.length - 1; i >= 0; i--) { const q = G.texts[i]; q.life -= dt; q.y += q.vy * dt; q.vy *= 0.92; if (q.life <= 0) G.texts.splice(i, 1); }
  for (let i = G.ghosts.length - 1; i >= 0; i--) { const q = G.ghosts[i]; q.life -= dt; if (q.life <= 0) G.ghosts.splice(i, 1); }
  for (let i = G.casings.length - 1; i >= 0; i--) {
    const c = G.casings[i];
    c.life -= dt;
    if (c.life <= 0) { G.casings.splice(i, 1); continue; }
    c.x += c.vx * dt; c.y += c.vy * dt; c.ang += c.va * dt;
    if (!c.landed) {
      c.h += c.vh * dt; c.vh -= 420 * dt;
      if (c.h <= 0) { c.h = 0; if (c.vh < -60) { c.vh = -c.vh * 0.4; c.vx *= 0.5; c.vy *= 0.5; } else { c.landed = true; c.vh = 0; c.vx = 0; c.vy = 0; } }
    }
  }
  for (let i = G.hats.length - 1; i >= 0; i--) {
    const h = G.hats[i];
    h.life -= dt;
    if (h.life <= 0) { G.hats.splice(i, 1); continue; }
    h.x += h.vx * dt; h.spin += dt * 9;
    if (!h.landed) {
      h.h += h.vh * dt; h.vh -= 430 * dt;
      if (h.h <= 0) { h.h = 0; if (h.vh < -55) { h.vh = -h.vh * 0.35; h.vx *= 0.4; h.vy *= 0.4; } else { h.landed = true; h.vh = 0; h.vx = 0; h.vy = 0; } }
    }
  }
}
function updateAir(dt) {
  const sandy = !!(G.room && G.room.hazard === 'sabbia');
  G.gustT -= dt;
  if (G.gustT <= 0) {
    G.gustT = sandy ? (0.5 + Math.random() * 0.6) : (1.3 + Math.random() * 2.0);
    G.gusts.push({ t: 0, dur: sandy ? (2.2 + Math.random() * 1.0) : (1.8 + Math.random() * 1.0), dir: (sandy || G.theme === 'street') ? 1 : (Math.random() < 0.5 ? 1 : -1), sp: sandy ? (150 + Math.random() * 110) : (G.theme === 'street' ? 50 + Math.random() * 70 : 18 + Math.random() * 26), y: A.y0 + 24 + Math.random() * (A.y1 - A.y0 - 60), band: sandy ? (40 + Math.random() * 50) : (16 + Math.random() * 34), leaves: Math.random() < (sandy ? 0.35 : (G.theme === 'street' ? 0.6 : 0.25)), accS: 0, accL: 0, emitted: 0, sandy: sandy });
  }
  for (let i = G.gusts.length - 1; i >= 0; i--) {
    const gs = G.gusts[i];
    gs.t += dt;
    if (gs.t >= gs.dur) { G.gusts.splice(i, 1); continue; }
    const fade = Math.sin(clamp(gs.t / gs.dur, 0, 1) * Math.PI);
    gs.accS += dt * (gs.sandy ? 30 : (G.theme === 'street' ? 13 : 7)) * fade;
    while (gs.accS >= 1) {
      gs.accS -= 1;
      const x = gs.dir > 0 ? A.x0 + 4 + Math.random() * 40 : A.x1 - 4 - Math.random() * 40;
      G.air.push({ kind: 'streak', x: x, y: gs.y + Math.random() * gs.band, vx: gs.dir * gs.sp * (0.7 + Math.random() * 0.6), vy: (Math.random() - 0.5) * 8, life: 1.5 + Math.random(), max: 2.4, len: gs.sandy ? (10 + Math.random() * 20) : (7 + Math.random() * 18), col: gs.sandy ? '236,206,150' : (G.theme === 'street' ? '240,214,160' : '244,222,180') });
    }
    if (gs.leaves) {
      gs.accL += dt * 8 * fade;
      while (gs.accL >= 1 && gs.emitted < 9) {
        gs.accL -= 1; gs.emitted++;
        const x = gs.dir > 0 ? A.x0 + 2 : A.x1 - 2;
        G.air.push({ kind: 'leaf', x: x, y: gs.y + Math.random() * gs.band, vx: gs.dir * (40 + Math.random() * 50), vy: (Math.random() - 0.5) * 16, life: 4.2, max: 4.2, ph: Math.random() * TAU, col: Math.random() < 0.5 ? '#c9862e' : '#e0a848', r: 2.2 });
      }
    }
  }
  for (let i = G.air.length - 1; i >= 0; i--) {
    const q = G.air[i];
    q.life -= dt;
    if (q.life <= 0 || q.x < A.x0 - 24 || q.x > A.x1 + 24) { G.air.splice(i, 1); continue; }
    if (q.kind === 'leaf') { q.ph += dt * 5.2; q.x += (q.vx + Math.sin(q.ph) * 16) * dt; q.y += (q.vy + Math.cos(q.ph * 1.3) * 12) * dt; }
    else { q.x += q.vx * dt; q.y += q.vy * dt; }
  }
  const airCap = sandy ? 220 : 120;
  if (G.air.length > airCap) G.air.splice(0, G.air.length - airCap);
}
function updateTumble(dt) {
  if (!G.tumble) {
    G.tumbleT -= dt;
    if (G.tumbleT <= 0) {
      const dir = G.theme === 'street' ? 1 : (Math.random() < 0.5 ? 1 : -1);
      G.tumble = { x: dir > 0 ? A.x0 + 4 : A.x1 - 4, y: A.y0 + 60 + Math.random() * (A.y1 - A.y0 - 100), vx: dir * (G.theme === 'street' ? 52 : 26), ph: Math.random() * 10, dir: dir, age: 0 };
    }
  } else {
    const tw = G.tumble;
    tw.age += dt;
    tw.x += (tw.vx + Math.sin(tw.age * 2.4) * 18) * dt;
    tw.y += Math.sin(tw.age * 1.9) * 10 * dt;
    tw.ph += dt * 6.5;
    if (tw.x < A.x0 - 8 || tw.x > A.x1 + 8 || tw.age > 16) { G.tumble = null; G.tumbleT = 5 + Math.random() * 6; }
  }
}

function update(dt) {
  if (G.state === 'paused' || G.state === 'pausedHelp' || G.state === 'pausedKeys') { pauseMenu.t += dt; return; }
  if (G.mapOpen) G.mapT = (G.mapT || 0) + dt;
  if (G.state === 'loot') { if (G.loot) G.loot.t += dt; return; }
  if (G.shakeT > 0) G.shakeT -= dt;
  if (G.creditFlash > 0) G.creditFlash -= dt;
  if (G.hurtFlash > 0) G.hurtFlash = Math.max(0, G.hurtFlash - dt * 1.9);
  if (G.emptyFlash > 0) G.emptyFlash -= dt;
  if (G.hudFlash > 0) G.hudFlash = Math.max(0, G.hudFlash - dt * 2.4);
  if (G.volMsg > 0) G.volMsg -= dt;
  if (G.muteMsg > 0) G.muteMsg -= dt;
  if (G.bannerT > 0) G.bannerT -= dt;
  if (G.title) { G.title.t += dt; if (G.title.t >= G.title.life) G.title = null; }
  if (!G.title && G.prizes && G.prizes.length) G.title = G.prizes.shift();
  if (G.toast) { G.toast.t += dt; if (G.toast.t >= G.toast.life) G.toast = null; }
  if (!G.toast && G.pendingToasts && G.pendingToasts.length && (G.state === 'playing' || G.state === 'transitionIn')) {
    G.toast = G.pendingToasts.shift(); G.toast.t = 0; G.toast.life = G.toast.life || 3.2;
  }
  if (G.state === 'menu' || G.state === 'help') { menu.t += dt; return; }
  if (G.state === 'hub') { hub.t += dt; if (hub.msgT > 0) hub.msgT -= dt; updateHubWalk(dt); return; }
  if (G.state === 'gameover') { G.overlayT += dt; G.deathT += dt; updateParticles(dt); return; }
  if (G.state === 'victory') { G.overlayT += dt; G.victoryT += dt; updateParticles(dt); return; }
  if (G.state === 'transitionOut') {
    G.stateT -= dt;
    G.fade = clamp(1 - G.stateT / CFG.transition.out, 0, 1);
    updateDynProps(dt); updatePickups(dt); updateParticles(dt); updateAir(dt); updateTumble(dt); updateChests(dt);
    if (G.stateT <= 0) finishTransitionOut();
    return;
  }
  if (G.state === 'transitionIn') {
    G.stateT -= dt;
    G.fade = clamp(G.stateT / CFG.transition.in, 0, 1);
    if (G.stateT <= 0) { G.state = 'playing'; G.fade = 0; }
    updateParticles(dt); updateChests(dt); updateAir(dt); updateDynProps(dt);
    updateInteract();
    return;
  }
  G.runTime += dt;
  if (G.hitstop > 0) { G.hitstop -= dt; return; }
  // rallentatore breve sull'ultimo colpo (morte di un nemico)
  if (G.slowT > 0) { G.slowT = Math.max(0, G.slowT - dt); dt *= 0.45; }
  updatePlayer(dt);
  updateEvent(dt);
  updateShop(dt);
  updateWorld(dt);
  updateDynProps(dt);
  updatePickups(dt);
  updateChests(dt);
  updateBombs(dt);
  updateBullets(dt);
  updateHazards(dt);
  updateContract();
  updateParticles(dt);
  updateAir(dt);
  updateTumble(dt);
  updateInteract();
  if (wantInteract) { wantInteract = false; if (G.state === 'playing') doInteract(); }
  if (G.player.dead) {
    G.deathT += dt;
    if (G.deathT > 1.15) {
      SAVE.finished = true; saveGame();
      G.state = 'gameover'; G.overlayT = 0; G.mapOpen = false; mouse.down = false; wantDash = false; wantInteract = false; wantReload = false; wantWeapon = 0;
      Sfx.setMusicMood('explore');
      Sfx.play('gameover');
    }
  }
}
