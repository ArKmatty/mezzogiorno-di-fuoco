'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - data.js
   Dati di gioco: armi, potenziamenti, piani, forme delle stanze.
   ============================================================ */
const DATA = (function () {
  // ---------------- ARMI ----------------
  const WEAPONS = {
    revolver: {
      id: 'revolver', name: 'REVOLVER', kind: 'primary', mag: 6,
      dmg: 1, speed: 560, r: 2.6, life: 1.4, spread: 0.035, pellets: 1,
      fireDelay: 0.27, dryDelay: 0.30, reloadIdle: 1.6, reloadIdleEmpty: 0.55, reloadTime: 0.95,
      knock: 90, shake: 1.1, recoil: 2.4, snd: 'shoot', drySnd: 'dry',
      desc: 'TAMBURO DA 6 - MUNIZIONI INFINITE',
    },
    doppietta: {
      id: 'doppietta', name: 'DOPPIETTA', kind: 'secondary', mag: 2, reserveMax: 10, reserveStart: 6,
      dmg: 1, speed: 640, r: 2.2, life: 0.30, spread: 0.34, pellets: 6,
      fireDelay: 0.42, reloadIdle: 2.2, reloadIdleEmpty: 0.65, reloadTime: 0.85,
      knock: 150, shake: 3.2, recoil: 4.2, snd: 'shootHeavy',
      desc: 'DISPERSIONE - 6 PALLINI, CORTA GITTATA',
    },
    carabina: {
      id: 'carabina', name: 'CARABINA', kind: 'secondary', mag: 12, reserveMax: 24, reserveStart: 12,
      dmg: 1, speed: 700, r: 2.4, life: 1.0, spread: 0.055, pellets: 1,
      fireDelay: 0.11, reloadIdle: 2.0, reloadIdleEmpty: 0.60, reloadTime: 1.05,
      knock: 70, shake: 0.9, recoil: 1.6, snd: 'shootRifle',
      desc: 'RAPIDA - 12 COLPI IN SEQUENZA',
    },
    longcolt: {
      id: 'longcolt', name: 'LONG COLT', kind: 'secondary', mag: 4, reserveMax: 12, reserveStart: 8,
      dmg: 2, speed: 820, r: 3.0, life: 1.2, spread: 0.0, pellets: 1, pierce: 4,
      fireDelay: 0.42, reloadIdle: 1.8, reloadIdleEmpty: 0.50, reloadTime: 0.90,
      knock: 130, shake: 2.0, recoil: 3.2, snd: 'shootLong',
      desc: 'TRAPASSA FINO A 4 BANDITI - 2 DANNI',
    },
    // ---- armi da sbloccare nel rifugio / con i boss ----
    winchester: {
      id: 'winchester', name: 'WINCHESTER', kind: 'secondary', mag: 8, reserveMax: 20, reserveStart: 10,
      dmg: 1, speed: 740, r: 2.6, life: 1.1, spread: 0.03, pellets: 1, pierce: 2,
      fireDelay: 0.22, reloadIdle: 2.2, reloadIdleEmpty: 0.60, reloadTime: 1.15,
      knock: 100, shake: 1.6, recoil: 2.8, snd: 'shootLever',
      desc: 'LEVER ACTION - 8 COLPI, TRAFORA 2 BANDITI',
    },
    gemelli: {
      id: 'gemelli', name: 'COLT GEMELLI', kind: 'secondary', mag: 12, reserveMax: 30, reserveStart: 14,
      dmg: 1, speed: 600, r: 2.4, life: 0.85, spread: 0.10, pellets: 1,
      fireDelay: 0.085, reloadIdle: 2.0, reloadIdleEmpty: 0.55, reloadTime: 1.25,
      knock: 60, shake: 0.8, recoil: 1.4, snd: 'shootTwin',
      desc: 'DUE COLT A SPEGNIMENTO - 12 COLPI RAPIDI',
    },
    cannotto: {
      id: 'cannotto', name: 'CANNOTTO', kind: 'secondary', mag: 3, reserveMax: 9, reserveStart: 5,
      dmg: 3, speed: 640, r: 4.0, life: 1.2, spread: 0.02, pellets: 1, pierce: 5,
      fireDelay: 0.60, reloadIdle: 2.2, reloadIdleEmpty: 0.65, reloadTime: 1.50,
      knock: 170, shake: 3.0, recoil: 4.4, snd: 'shootCannon',
      desc: 'DERINGER PESANTE - 3 DANNI, TRAFORA 5',
    },
  };
  const SECONDARY_IDS = ['doppietta', 'carabina', 'longcolt', 'winchester', 'gemelli', 'cannotto'];
  // armi trovate subito nelle casse; le altre si sbloccano nel rifugio (crediti o sfida) o battendo un boss
  const START_WEAPONS = ['doppietta', 'carabina', 'longcolt'];
  const LOCKED_WEAPONS = [
    { id: 'winchester', cost: 180, note: 'Fucile a leva: preciso e traforante', challenge: 'winchester' },
    { id: 'gemelli', cost: 260, note: 'Due colt: raffica fittissima', challenge: 'gemelli' },
    { id: 'cannotto', cost: 380, note: 'Cannone da mano: 3 danni a colpo', challenge: 'cannotto' },
  ];
  const BOSS_REWARDS = { jefe: 'winchester', toro: 'gemelli', reverendo: 'cannotto' };

  // ---------------- SKIN (personaggio) ----------------
  // over = colori che sostituiscono HERO_PAL
  const SKINS = [
    { id: 'classico', name: 'IL FORESTIERO', cost: 0, desc: 'Poncho blu, sciarpa cremisi e piuma rossa', over: {} },
    { id: 'ranger', name: 'RANGER', cost: 60, desc: 'Poncho verde oliva e cuoio', over: { base: '#3f5a2c', baseHi: '#658740', baseDk: '#27391a', cloth: '#8a5a2c', clothHi: '#b87a40', clothDk: '#573618', hat: '#5a4630', hatHi: '#83694a', hatDk: '#3a2c1c', band: '#c9962e', bandHi: '#f0c060', hatGold: '#ffd76a' } },
    { id: 'nero', name: 'FUMO NERO', cost: 90, desc: 'Tutto nero e argento', over: { cloth: '#2a2a30', clothHi: '#45454e', clothDk: '#18181d', hat: '#222228', hatHi: '#3c3c46', hatDk: '#121216', band: '#18181c', bandHi: '#2a2a32', hatGold: '#b9c0cc', base: '#3a3a42', baseHi: '#585862', baseDk: '#222228', boot: '#1a1a1e', bootHi: '#303038' } },
    { id: 'oro', name: 'IL DORATO', cost: 140, desc: 'Oro zecchino dal cappello agli speroni', over: { cloth: '#d9a52a', clothHi: '#f6cf5a', clothDk: '#9c6f14', hat: '#e6b43a', hatHi: '#ffe27a', hatDk: '#9c6f14', band: '#7a4a1a', bandHi: '#a86a2a', base: '#b98a2e', baseHi: '#e2b654', baseDk: '#7a5a18', gold: '#fff0a8' } },
    { id: 'azzurro', name: 'FANTASMA AZZURRO', cost: 160, desc: 'Celeste spettrale e argento', over: { base: '#5a93bc', baseHi: '#8cc6ea', baseDk: '#315b7a', cloth: '#d9d2c0', clothHi: '#f5efdf', clothDk: '#9a9382', hat: '#8a94a2', hatHi: '#c0c8d4', hatDk: '#5a626e', band: '#aab4c2', bandHi: '#e2e8f0', hatGold: '#e8eef5', gold: '#e8eef5' } },
    { id: 'sindaco', name: 'IL SINDACO', cost: 220, desc: 'Viola e merletti, per festeggiare', over: { cloth: '#6a2f7a', clothHi: '#9850aa', clothDk: '#451c52', base: '#5c2c6e', baseHi: '#8a4aa2', baseDk: '#371a44', hat: '#3a2a4a', hatHi: '#5e4874', hatDk: '#241a30', band: '#d9a52a', bandHi: '#f6cf5a', gold: '#ffe27a' } },
  ];

  // ---------------- POTENZIAMENTI ----------------
  const UPGRADES = {
    cuore: { id: 'cuore', name: 'Cuore in più', desc: '+1 vita massima e cura 1', col: '#e0433f' },
    grilletto: { id: 'grilletto', name: 'Grilletto leggero', desc: '+35% cadenza di fuoco', col: '#ffd24a' },
    ricarica: { id: 'ricarica', name: 'Mani leste', desc: '-40% tempo di ricarica', col: '#8fd0e0' },
    stivali: { id: 'stivali', name: 'Stivali buoni', desc: '+12% velocità di movimento', col: '#c98f4e' },
    schivata: { id: 'schivata', name: 'Passo felpato', desc: '-40% attesa della capriola', col: '#9be08a' },
    calibro: { id: 'calibro', name: 'Palle grosse', desc: '+1 danno a ogni colpo, -20% cadenza di fuoco', col: '#ff9a4a' },
    perforante: { id: 'perforante', name: 'Traforo', desc: '+1 nemico colpito; ogni bersaglio in fila subisce +1 danno in più', col: '#ffd24a' },
    mira: { id: 'mira', name: 'Mirino dorato', desc: 'Il primo colpo di ogni tamburo fa +2 danni; più precisione e velocità', col: '#8fd0e0' },
    sangue: { id: 'sangue', name: 'Sangue freddo', desc: '+45% invulnerabilità dopo un colpo', col: '#9be08a' },
    frenesia: { id: 'frenesia', name: 'Frenesia', desc: 'Uccisioni: più cadenza e velocità per 2s', col: '#e0433f' },
    riflesso: { id: 'riflesso', name: 'Riflessi', desc: 'Schivata perfetta: ondata e colpo extra', col: '#ffe36a' },
    fortuna: { id: 'fortuna', name: 'Fortuna', desc: 'Più crediti, cuori e cure dai forzieri', col: '#73d68a' },
    rimbalzo: { id: 'rimbalzo', name: 'Rimbalzo', desc: 'Rimbalzano sui muri e puntano a un bandito: +1 danno per rimbalzo', col: '#8fd0e0' },
    ultimo: { id: 'ultimo', name: 'Ultimo colpo', desc: "L'ultimo colpo: +2 danni, colpisce 3 banditi; copie extra: +1 danno e +1 bandito", col: '#ff9a4a' },
    tuffo: { id: 'tuffo', name: 'Tiro in tuffo', desc: 'Puoi sparare in capriola: i colpi in capriola fanno +1 danno per livello e non consumano munizioni', col: '#9be08a' },
    fuoco: { id: 'fuoco', name: 'Palle infuocate', desc: 'I banditi colpiti prendono fuoco: +1 danno poco dopo, per livello', col: '#ff7a2a' },
    lazo: { id: 'lazo', name: 'Lazo', desc: 'I colpi tirano i banditi verso di te e li rallentano', col: '#c98f4e' },
    dinamite: { id: 'dinamite', name: 'Candelotto', desc: 'Ogni 10 colpi lanci anche un candelotto; con più livelli, più spesso', col: '#e0433f' },
  };
  const UPGRADE_IDS = ['fuoco', 'lazo', 'dinamite', 'cuore', 'grilletto', 'ricarica', 'stivali', 'schivata', 'calibro', 'perforante', 'mira', 'sangue', 'frenesia', 'riflesso', 'fortuna', 'rimbalzo', 'ultimo', 'tuffo'];

  // ---------------- SINERGIE ----------------
  // due potenziamenti diversi attivano un bonus speciale (una volta per corsa)
  const SYNERGIES = [
    { id: 'fuoco', need: ['grilletto', 'ricarica'], name: 'Fuoco rapido', desc: 'Sinergia: cadenza e ricarica extra' },
    { id: 'rogo', need: ['fuoco', 'dinamite'], name: 'Rogo', desc: 'Sinergia: il fuoco fa +1 danno' },
    { id: 'cappio', need: ['lazo', 'stivali'], name: 'Cappio stretto', desc: 'Sinergia: i banditi impastoiati sono ancora più lenti' },
    { id: 'piombo', need: ['calibro', 'perforante'], name: 'Piombo grosso', desc: 'Sinergia: +1 danno e +1 nemico colpito' },
    { id: 'passo', need: ['stivali', 'schivata'], name: 'Passo leggero', desc: 'Sinergia: più veloce e capriola pronta' },
    { id: 'sangue', need: ['sangue', 'riflesso'], name: 'Non mi prendi', desc: 'Sinergia: ondata più ampia e più invulnerabile' },
    { id: 'istinto', need: ['frenesia', 'fortuna'], name: 'Colpo di fortuna', desc: 'Sinergia: frenesia più lunga e forzieri ricchi' },
    { id: 'occhio', need: ['mira', 'perforante'], name: 'Occhio di falco', desc: 'Sinergia: +1 nemico colpito e colpi più lunghi' },
    { id: 'macellaio', need: ['calibro', 'frenesia'], name: 'Macchina da guerra', desc: 'Sinergia: frenesia allungata a ogni uccisione' },
    { id: 'vendetta', need: ['sangue', 'frenesia'], name: 'Sangue bollente', desc: 'Sinergia: se ti colpiscono parte la frenesia' },
    { id: 'ossa', need: ['cuore', 'sangue'], name: 'Ossa dure', desc: 'Sinergia: +1 vita massima e curati di 1' },
    { id: 'matta', need: ['rimbalzo', 'perforante'], name: 'Palla matta', desc: 'Sinergia: i proiettili rimbalzano una volta in più' },
    { id: 'maestro', need: ['ultimo', 'calibro'], name: 'Colpo da maestro', desc: 'Sinergia: ultimo colpo +1 danno e più preciso' },
    { id: 'caduta', need: ['tuffo', 'schivata'], name: 'Mira in caduta', desc: 'Sinergia: in capriola +1 danno e colpisci un bandito in più' },
  ];

  // ---------------- PIANI (la corsa) ----------------
  // Ogni piano e una mappa di stanze con bivi: vedi floorgen.js.
  const FLOORS = [
    { name: 'IL PAESE' },
    { name: 'LA GOLA' },
    { name: 'IL CONFINE' },
    { name: 'LA FRONTIERA' },
  ];
  const FLOOR_COUNT = FLOORS.length;

  // ---------------- VARIANTI DELLA CORSA ----------------
  // una per run: cambia pericoli, forzieri o bande nemiche
  const RUN_MODS = [
    { id: 'tempesta', name: 'TEMPESTA', desc: 'Sabbia e vento in quasi ogni stanza' },
    { id: 'polveriera', name: 'POLVERIERA', desc: 'Polvere da sparo e dinamite ovunque' },
    { id: 'oro', name: 'VENA D ORO', desc: 'Più forzieri e tesori nei piani' },
    { id: 'taglia', name: 'TAGLIA GROSSA', desc: 'Più banditi elite e rinforzi' },
  ];

  // ---------------- PERICOLI DELLE STANZE ----------------
  const HAZARDS = {
    polvere: { id: 'polvere', name: 'POLVERE DA SPARO', short: 'POLVERE', desc: 'Botti rossi che esplodono', color: '#ff8a4a' },
    sabbia: { id: 'sabbia', name: 'TEMPESTA DI SABBIA', short: 'SABBIA', desc: 'Vista corta e vento forte', color: '#e0b06a' },
    dinamite: { id: 'dinamite', name: 'DINAMITE', short: 'DINAMITE', desc: 'Cariche che cadono dall\'alto', color: '#ff7a4a' },
  };
  const HAZARD_IDS = ['polvere', 'sabbia', 'dinamite'];

  // ---------------- BOSS ----------------
  // cyc: sequenza di mosse per fase. Mosse: fan, ring, bombs, move, spiral, charge, blink.
  const BOSSES = {
    jefe: {
      id: 'jefe', floor: 1, name: 'EL JEFE', title: 'IL SIGNORE DEL PALCOSCENICO',
      hp: 50, r: 14, speed: 40, speed2: 52, speed3: 64, ringSpeed: 134, fanSpeed: 172, spiralSpeed: 146, chargeSpeed: 385, bombT: 0.95,
      sprite: 'gunslinger', pal: 'BOSS_PAL', arena: 'duelo', hazard: null, credits: 60,
      phase2: 'FASE 2: LE BOMBE!', phase3: 'FASE 3: FURIA!',
      summon: { ph: 3, type: 'cane', n: 2, text: 'EVOCA I CANI!' },
      cyc: { 1: ['fan', 'move', 'ring', 'move'], 2: ['ring', 'bombs', 'fan', 'move', 'ring'], 3: ['summon', 'spiral', 'charge', 'fan', 'move', 'ring', 'bombs'] },
      fanCount: [3, 4, 5], ringCount: [10, 14, 14],
    },
    toro: {
      id: 'toro', floor: 2, name: 'EL TORO', title: 'IL GIGANTE DELLA GOLA',
      hp: 56, r: 15, speed: 34, speed2: 46, speed3: 58, ringSpeed: 126, fanSpeed: 166, spiralSpeed: 140, chargeSpeed: 430, bombT: 0.95,
      sprite: 'brute', pal: 'TORO_PAL', arena: 'gola', hazard: 'sabbia', credits: 90,
      phase2: 'FASE 2: LA CARICA!', phase3: 'FASE 3: BRAMITO!',
      summon: { ph: 3, type: 'lupo', n: 2, text: 'EVOCA I LUPI!' },
      cyc: { 1: ['move', 'fan', 'charge', 'move', 'ring'], 2: ['charge', 'bombs', 'fan', 'move', 'ring'], 3: ['summon', 'spiral', 'charge', 'fan', 'bombs', 'charge'] },
      fanCount: [3, 4, 5], ringCount: [10, 12, 14],
    },
    reverendo: {
      id: 'reverendo', floor: 3, name: 'IL REVERENDO', title: 'IL PADRONE DEL CONFINE',
      hp: 63, r: 14, speed: 44, speed2: 56, speed3: 68, ringSpeed: 140, fanSpeed: 178, spiralSpeed: 152, chargeSpeed: 400, bombT: 0.9,
      sprite: 'gunslinger', pal: 'REVERENDO_PAL', arena: 'confine', hazard: null, credits: 140,
      phase2: 'FASE 2: LE FIAMME!', phase3: 'FASE 3: GIUDIZIO!',
      summon: { ph: 3, type: 'cane', n: 2, text: 'EVOCA I CANI!' },
      cyc: { 1: ['fan', 'blink', 'ring', 'move'], 2: ['ring', 'bombs', 'blink', 'spiral', 'fan'], 3: ['summon', 'spiral', 'charge', 'blink', 'ring', 'fan', 'bombs'] },
      fanCount: [3, 4, 5], ringCount: [10, 14, 16],
    },
    verdugo: {
      id: 'verdugo', floor: 4, name: 'EL VERDUGO', title: 'IL CARNEFICE DELLA FRONTIERA',
      hp: 70, r: 14, speed: 46, speed2: 58, speed3: 70, ringSpeed: 142, fanSpeed: 180, spiralSpeed: 154, chargeSpeed: 405, bombT: 0.9,
      sprite: 'gunslinger', pal: 'VERDUGO_PAL', arena: 'confine', hazard: null, credits: 180,
      phase2: 'FASE 2: LA FALCE!', phase3: 'FASE 3: SENTENZA!',
      summon: { ph: 3, type: 'lupo', n: 2, text: 'EVOCA I LUPI!' },
      cyc: { 1: ['fan', 'ring', 'move', 'blink'], 2: ['ring', 'bombs', 'charge', 'fan', 'blink'], 3: ['summon', 'spiral', 'charge', 'fan', 'bombs', 'blink'] },
      fanCount: [3, 4, 5], ringCount: [10, 14, 16],
    },
    cuervo: {
      id: 'cuervo', floor: 0, secret: true, name: 'EL CUERVO', title: 'IL GUARDIANO DEL TESORO',
      hp: 42, r: 14, speed: 48, speed2: 58, speed3: 68, ringSpeed: 138, fanSpeed: 176, spiralSpeed: 150, chargeSpeed: 390, bombT: 0.9,
      sprite: 'gunslinger', pal: 'CUERVO_PAL', arena: 'tesoro', hazard: null, credits: 120,
      phase2: 'FASE 2: LO SCIAME!', phase3: 'FASE 3: NOTTE!',
      summon: { ph: 2, type: 'cane', n: 2, text: 'EVOCA I CANI!' },
      cyc: { 1: ['blink', 'fan', 'fan', 'ring', 'move'], 2: ['summon', 'ring', 'blink', 'spiral', 'bombs', 'fan'], 3: ['spiral', 'blink', 'charge', 'ring', 'fan', 'bombs'] },
      fanCount: [3, 4, 5], ringCount: [10, 12, 14],
    },
  };
  const BOSS_BY_FLOOR = { 1: 'jefe', 2: 'toro', 3: 'reverendo', 4: 'verdugo' };

  // ---------------- FORME DELLE STANZE ----------------
  // A = area calpestabile {x0:16,y0:44,x1:624,y1:338}. Porta in alto al centro, uscita in basso al centro.
  // solids = muri/pilastri/strutture (bloccano passaggio, proiettili e vista)
  // drapes = tende e panni stesi (bloccano solo la vista, si attraversano)
  function W(x, y, w, h) { return { x: x, y: y, w: w, h: h, kind: 'wall' }; }
  function P(x, y, s) { return { x: x, y: y, w: s || 24, h: s || 24, kind: 'pillar' }; }
  function D(x, y, w, h, kind) { return { x: x, y: y, w: w, h: h, kind: kind || 'curtain' }; }
  function mirrorX(list) {
    return list.map(function (s) { return Object.assign({}, s, { x: 640 - s.x - s.w }); });
  }

  const SHAPES = {
    open: {
      name: 'SALA GRANDE',
      build: function () { return []; },
      drapes: function () { return [D(186, 148, 10, 86), D(444, 148, 10, 86)]; },
    },
    pillars: {
      name: 'PILASTRI',
      build: function (rand) {
        if (rand() < 0.5) return [P(158, 142), P(458, 142), P(158, 252), P(458, 252)];
        return [P(120, 110, 26), P(494, 110, 26), P(120, 266, 26), P(494, 266, 26), P(306, 176, 28)];
      },
      drapes: function (rand) {
        if (rand() < 0.5) return [D(258, 192, 124, 10)];
        return [D(170, 196, 8, 72), D(462, 196, 8, 72)];
      },
    },
    lshape: {
      name: 'ALA A L',
      build: function (rand) {
        const v = Math.floor(rand() * 4);
        if (v === 0) return [W(16, 240, 150, 98)];
        if (v === 1) return [W(474, 240, 150, 98)];
        if (v === 2) return [W(16, 44, 126, 98)];
        return [W(498, 44, 126, 98)];
      },
      drapes: function (rand) {
        const v = Math.floor(rand() * 4);
        if (v === 0) return [D(172, 150, 8, 66)];
        if (v === 1) return [D(460, 150, 8, 66)];
        if (v === 2) return [D(118, 148, 70, 8)];
        return [D(452, 148, 70, 8)];
      },
    },
    corner: {
      name: 'ANGOLO CIECO',
      build: function (rand) {
        const v = Math.floor(rand() * 4);
        if (v === 0) return [W(16, 44, 124, 64), W(16, 108, 66, 58)];
        if (v === 1) return [W(500, 44, 124, 64), W(542, 108, 82, 58)];
        if (v === 2) return [W(16, 276, 112, 62), W(16, 222, 60, 54)];
        return [W(512, 276, 112, 62), W(548, 222, 76, 54)];
      },
      drapes: function (rand) {
        const v = Math.floor(rand() * 4);
        if (v === 0) return [D(92, 120, 8, 62)];
        if (v === 1) return [D(540, 120, 8, 62)];
        if (v === 2) return [D(82, 226, 8, 62)];
        return [D(550, 226, 8, 62)];
      },
    },
    corridor: {
      name: 'CORRIDOIO',
      build: function (rand) {
        const base = [W(246, 44, 18, 156), W(376, 128, 18, 202), W(16, 150, 118, 16), W(506, 150, 118, 16)];
        return rand() < 0.5 ? base : mirrorX(base);
      },
      drapes: function (rand) {
        const base = [D(264, 100, 112, 10), D(452, 166, 8, 64)];
        return rand() < 0.5 ? base : mirrorX(base);
      },
    },
    balcony: {
      name: 'SOPPALCO',
      build: function (rand) {
        if (rand() < 0.5) {
          return [{ x: 16, y: 44, w: 118, h: 76, kind: 'balcony' }, W(134, 44, 16, 92)];
        }
        return [{ x: 506, y: 44, w: 118, h: 76, kind: 'balcony' }, W(490, 44, 16, 92)];
      },
      drapes: function (rand) {
        if (rand() < 0.5) return [D(130, 150, 72, 8)];
        return [D(438, 150, 72, 8)];
      },
    },
    stage: {
      name: 'PALCO',
      build: function (rand) {
        if (rand() < 0.5) return [{ x: 486, y: 240, w: 138, h: 98, kind: 'stage' }, W(470, 196, 16, 62)];
        return [{ x: 16, y: 240, w: 138, h: 98, kind: 'stage' }, W(154, 196, 16, 62)];
      },
      drapes: function (rand) {
        if (rand() < 0.5) return [D(486, 232, 138, 8)];
        return [D(16, 232, 138, 8)];
      },
    },
    porch: {
      name: 'PORTICO',
      build: function (rand) {
        if (rand() < 0.5) return [{ x: 486, y: 240, w: 138, h: 98, kind: 'porch' }, W(470, 196, 16, 62)];
        return [{ x: 16, y: 240, w: 138, h: 98, kind: 'porch' }, W(154, 196, 16, 62)];
      },
      drapes: function (rand) {
        if (rand() < 0.5) return [D(500, 180, 8, 60)];
        return [D(132, 180, 8, 60)];
      },
    },
    split: {
      name: 'TRAMEZZI',
      build: function () {
        return [W(16, 138, 250, 16), W(374, 214, 250, 16), P(120, 236, 22), P(498, 86, 22)];
      },
      drapes: function () {
        return [D(540, 160, 8, 48), D(388, 84, 96, 10)];
      },
    },
    booths: {
      name: 'STANZETTE',
      build: function () {
        return [
          W(16, 118, 124, 14), W(16, 226, 124, 14), W(140, 118, 16, 36), W(140, 194, 16, 46),
          W(500, 118, 124, 14), W(500, 226, 124, 14), W(484, 118, 16, 36), W(484, 194, 16, 46),
          P(242, 164, 24), P(374, 164, 24),
        ];
      },
      drapes: function () { return [D(132, 152, 8, 44), D(500, 152, 8, 44)]; },
    },
    cross: {
      name: 'INCROCIO',
      build: function () {
        return [
          W(16, 44, 196, 106), W(428, 44, 196, 106), W(16, 242, 196, 96), W(428, 242, 196, 96),
          P(242, 178, 22), P(376, 178, 22),
        ];
      },
      drapes: function () { return [D(272, 108, 96, 10), D(272, 264, 96, 10)]; },
    },
    alley: {
      name: 'VICOLO',
      build: function () {
        return [W(16, 44, 240, 120), W(384, 44, 240, 120), W(16, 232, 240, 106), W(372, 214, 252, 124)];
      },
      drapes: function () { return [D(256, 96, 128, 10, 'laundry'), D(256, 286, 116, 10, 'laundry')]; },
    },
  };
  const THEME_SHAPES = {
    saloon: ['open', 'pillars', 'lshape', 'corner', 'balcony', 'stage', 'split', 'booths'],
    street: ['open', 'pillars', 'lshape', 'corner', 'corridor', 'porch', 'cross', 'alley', 'booths'],
  };

  return {
    WEAPONS, SECONDARY_IDS, START_WEAPONS, LOCKED_WEAPONS, BOSS_REWARDS,
    SKINS, UPGRADES, UPGRADE_IDS, SYNERGIES,
    FLOORS, FLOOR_COUNT, RUN_MODS, HAZARDS, HAZARD_IDS, BOSSES, BOSS_BY_FLOOR, SHAPES, THEME_SHAPES,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
