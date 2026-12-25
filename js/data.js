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
      desc: 'SEI COLPI NEL TAMBURO, MAI A SECCO',
    },
    // lama: niente cartucce, "mag" sono i fendenti della combo (l'ultimo pesa di piu') e la ricarica e' la pausa
    machete: {
      id: 'machete', name: 'MACHETE', kind: 'primary', melee: true, mag: 3,
      dmg: 1, r: 2.6, reach: 40, spread: 0,
      fireDelay: 0.26, reloadIdle: 0.6, reloadIdleEmpty: 0, reloadTime: 0.5,
      knock: 120, shake: 0, recoil: 0, snd: 'slash',
      desc: 'TAGLIA I BANDITI E I LORO PROIETTILI',
    },
    doppietta: {
      id: 'doppietta', name: 'DOPPIETTA', kind: 'secondary', mag: 2, reserveMax: 10, reserveStart: 6,
      dmg: 1, speed: 640, r: 2.2, life: 0.30, spread: 0.34, pellets: 6,
      fireDelay: 0.42, reloadIdle: 2.2, reloadIdleEmpty: 0.65, reloadTime: 0.85,
      knock: 150, shake: 3.2, recoil: 4.2, snd: 'shootHeavy',
      desc: 'UNA ROSA DI PALLINI, DA VICINO',
    },
    carabina: {
      id: 'carabina', name: 'CARABINA', kind: 'secondary', mag: 12, reserveMax: 24, reserveStart: 12,
      dmg: 1, speed: 700, r: 2.4, life: 1.0, spread: 0.055, pellets: 1,
      fireDelay: 0.11, reloadIdle: 2.0, reloadIdleEmpty: 0.60, reloadTime: 1.05,
      knock: 70, shake: 0.9, recoil: 1.6, snd: 'shootRifle',
      desc: 'SPARA A RAFFICA, SENZA SOSTE',
    },
    longcolt: {
      id: 'longcolt', name: 'LONG COLT', kind: 'secondary', mag: 4, reserveMax: 12, reserveStart: 8,
      dmg: 2, speed: 820, r: 3.0, life: 1.2, spread: 0.0, pellets: 1, pierce: 4,
      fireDelay: 0.42, reloadIdle: 1.8, reloadIdleEmpty: 0.50, reloadTime: 0.90,
      knock: 130, shake: 2.0, recoil: 3.2, snd: 'shootLong',
      desc: 'UN COLPO SECCO CHE TRAPASSA LA FILA',
    },
    // ---- armi da sbloccare nel rifugio / con i boss ----
    winchester: {
      id: 'winchester', name: 'WINCHESTER', kind: 'secondary', mag: 8, reserveMax: 20, reserveStart: 10,
      dmg: 1, speed: 740, r: 2.6, life: 1.1, spread: 0.03, pellets: 1, pierce: 2,
      fireDelay: 0.22, reloadIdle: 2.2, reloadIdleEmpty: 0.60, reloadTime: 1.15,
      knock: 100, shake: 1.6, recoil: 2.8, snd: 'shootLever',
      desc: 'A LEVA, BUCA ANCHE CHI STA DIETRO',
    },
    gemelli: {
      id: 'gemelli', name: 'COLT GEMELLI', kind: 'secondary', mag: 12, reserveMax: 30, reserveStart: 14,
      dmg: 1, speed: 600, r: 2.4, life: 0.85, spread: 0.10, pellets: 1,
      fireDelay: 0.085, reloadIdle: 2.0, reloadIdleEmpty: 0.55, reloadTime: 1.25,
      knock: 60, shake: 0.8, recoil: 1.4, snd: 'shootTwin',
      desc: 'DUE COLT CHE NON STANNO MAI ZITTE',
    },
    cannotto: {
      id: 'cannotto', name: 'CANNOTTO', kind: 'secondary', mag: 3, reserveMax: 9, reserveStart: 5,
      dmg: 3, speed: 640, r: 4.0, life: 1.2, spread: 0.02, pellets: 1, pierce: 5,
      fireDelay: 0.60, reloadIdle: 2.2, reloadIdleEmpty: 0.65, reloadTime: 1.50,
      knock: 170, shake: 3.0, recoil: 4.4, snd: 'shootCannon',
      desc: 'UN CANNONE CHE STA IN UNA MANO',
    },
  };
  // primarie: da Roco si comprano (o si vincono) e si sceglie con quale partire; mai nelle casse
  const PRIMARIES = [
    { id: 'revolver', cost: 0, note: 'Sei colpi, mai a secco' },
    { id: 'machete', cost: 150, note: 'Da vicino: taglia anche i proiettili', challenge: 'machete' },
  ];
  const SECONDARY_IDS = ['doppietta', 'carabina', 'longcolt', 'winchester', 'gemelli', 'cannotto'];
  // armi trovate subito nelle casse; le altre si sbloccano nel rifugio (crediti o sfida) o battendo un boss
  const START_WEAPONS = ['doppietta', 'carabina', 'longcolt'];
  const LOCKED_WEAPONS = [
    { id: 'winchester', cost: 180, note: 'Fucile a leva: preciso e traforante', challenge: 'winchester' },
    { id: 'gemelli', cost: 260, note: 'Due colt: raffica fittissima', challenge: 'gemelli' },
    { id: 'cannotto', cost: 380, note: 'Cannone da mano: botte pesanti', challenge: 'cannotto' },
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
    cuore: { id: 'cuore', name: 'Cuore in più', desc: 'Un cuore in più, e ti senti meglio', col: '#e0433f', plain: true },
    grilletto: { id: 'grilletto', name: 'Grilletto leggero', desc: 'Il dito vola: spari più in fretta', col: '#ffd24a', plain: true },
    ricarica: { id: 'ricarica', name: 'Mani leste', desc: 'Ricarichi in un lampo', col: '#8fd0e0', plain: true },
    stivali: { id: 'stivali', name: 'Stivali buoni', desc: 'Cammini più svelto', col: '#c98f4e', plain: true },
    schivata: { id: 'schivata', name: 'Passo felpato', desc: 'La capriola torna prima', col: '#9be08a', plain: true },
    calibro: { id: 'calibro', name: 'Palle grosse', desc: 'Colpi che pesano, ma spari più lento', col: '#ff9a4a' },
    perforante: { id: 'perforante', name: 'Traforo', desc: 'I colpi passano oltre, e chi sta dietro soffre di più', col: '#ffd24a' },
    mira: { id: 'mira', name: 'Mirino dorato', desc: 'Il primo colpo del tamburo picchia duro; miri meglio', col: '#8fd0e0', plain: true },
    sangue: { id: 'sangue', name: 'Sangue freddo', desc: 'Dopo una ferita resti intoccabile più a lungo', col: '#9be08a', plain: true },
    frenesia: { id: 'frenesia', name: 'Frenesia', desc: 'Ogni nemico abbattuto ti mette le ali per un attimo', col: '#e0433f' },
    riflesso: { id: 'riflesso', name: 'Riflessi', desc: 'Schivata perfetta: ondata e colpo extra', col: '#ffe36a' },
    fortuna: { id: 'fortuna', name: 'Fortuna', desc: 'Più dollari, cuori e cure dai forzieri', col: '#73d68a', plain: true },
    rimbalzo: { id: 'rimbalzo', name: 'Rimbalzo', desc: 'Rimbalzano sui muri, cercano un bandito e fanno più male', col: '#8fd0e0' },
    ultimo: { id: 'ultimo', name: 'Ultimo colpo', desc: "L'ultimo colpo del tamburo è tremendo e trapassa la fila", col: '#ff9a4a' },
    tuffo: { id: 'tuffo', name: 'Tiro in tuffo', desc: 'Spari anche in capriola: colpi più forti, gratis', col: '#9be08a' },
    fuoco: { id: 'fuoco', name: 'Palle infuocate', desc: 'I banditi colpiti prendono fuoco', col: '#ff7a2a' },
    lazo: { id: 'lazo', name: 'Lazo', desc: 'I colpi tirano i banditi verso di te e li rallentano', col: '#c98f4e' },
    dinamite: { id: 'dinamite', name: 'Candelotto', desc: 'Ogni tanto, insieme al colpo, parte un candelotto', col: '#e0433f' },
    doppia: { id: 'doppia', name: 'Canna doppia', desc: 'Spari due colpi affiancati, ognuno un po\' più debole', col: '#c9d4e0' },
    ferro: { id: 'ferro', name: 'Ferro di cavallo', desc: 'I colpi che mancano tornano indietro verso di te', col: '#c9d4e0' },
    calamita: { id: 'calamita', name: 'Calamita', desc: 'I colpi curvano verso i banditi', col: '#e0433f' },
    punte: { id: 'punte', name: 'Punte spezzate', desc: 'Quando colpisce, il proiettile si divide in schegge', col: '#ffb04a' },
    serpente: { id: 'serpente', name: 'Serpente a sonagli', desc: 'I colpi avvelenano; alla morte il veleno passa ai vicini', col: '#9be05a' },
    telegrafo: { id: 'telegrafo', name: 'Filo del telegrafo', desc: 'Una scossa salta dal bandito colpito a un altro vicino', col: '#8fd0ff' },
    fiaschetta: { id: 'fiaschetta', name: 'Fiaschetta', desc: 'Qualche colpo lascia una pozza di whisky che prende fuoco', col: '#d9902a' },
    stella: { id: 'stella', name: 'Stella da sceriffo', desc: 'Ti gira intorno, ferisce i banditi e ferma i proiettili', col: '#ffd24a' },
  };
  const UPGRADE_IDS = ['doppia', 'ferro', 'calamita', 'punte', 'serpente', 'telegrafo', 'fiaschetta', 'stella', 'fuoco', 'lazo', 'dinamite', 'cuore', 'grilletto', 'ricarica', 'stivali', 'schivata', 'calibro', 'perforante', 'mira', 'sangue', 'frenesia', 'riflesso', 'fortuna', 'rimbalzo', 'ultimo', 'tuffo'];

  // ---------------- OGGETTI ATTIVABILI ----------------
  // tasto destro; rooms = stanze da pulire per ricaricarlo; boost = oggetti che ne cambiano l'effetto (actives.js)
  const ACTIVES = {
    barile: { id: 'barile', name: 'Barile di polvere', desc: 'Lo fai rotolare avanti: esplode quando gli spari', col: '#e0433f', rooms: 2, boost: ['dinamite', 'fuoco'] },
    whisky: { id: 'whisky', name: 'Bottiglia di whisky', desc: 'Lancia una grande pozza che rallenta i banditi e poi prende fuoco', col: '#d9902a', rooms: 1, boost: ['fiaschetta', 'telegrafo', 'fuoco'] },
    treno: { id: 'treno', name: 'Fischietto del treno', desc: 'Un treno attraversa la stanza dove miri e travolge tutti', col: '#c9d4e0', rooms: 4, boost: [] },
    orologio: { id: 'orologio', name: 'Orologio da taschino', desc: 'Per un poco banditi e proiettili vanno al rallentatore', col: '#8fd0e0', rooms: 3, boost: ['calamita', 'punte'] },
    mezzogiorno: { id: 'mezzogiorno', name: 'Mezzogiorno', desc: 'Un colpo a ogni bandito che vedi, tutti insieme', col: '#ffd24a', rooms: 3, boost: ['fuoco', 'serpente', 'telegrafo', 'punte', 'doppia'] },
    tonico: { id: 'tonico', name: 'Tonico del ciarlatano', desc: "Ti rimette in sesto, ma per un po' barcolli", col: '#9be05a', rooms: 4, boost: ['cuore'] },
    taglia: { id: 'taglia', name: 'Manifesto di taglia', desc: 'Il bandito che punti combatte per te fino a fine stanza', col: '#e8cf9a', rooms: 2, boost: ['serpente'] },
    dado: { id: 'dado', name: 'Dado truccato', desc: 'Cambia gli oggetti sui piedistalli della stanza', col: '#f2e8d0', rooms: 4, boost: [] },
  };
  const ACTIVE_IDS = Object.keys(ACTIVES);
  // merce della bottega che si consuma subito
  const GOODS = {
    cura: { id: 'cura', name: 'Cura', desc: 'Ti rimette in sesto', col: '#e0433f' },
    munizioni: { id: 'munizioni', name: 'Munizioni', desc: 'Riempie la riserva della tua arma secondaria', col: '#8fd0e0' },
  };

  // ---------------- SINERGIE ----------------
  // due oggetti diversi insieme cambiano il modo di giocare; gli effetti stanno in items.js
  const SYNERGIES = [
    { id: 'flambe', need: ['fuoco', 'fiaschetta'], name: 'Flambé', desc: 'Le pozze di whisky si accendono subito e sono più grandi' },
    { id: 'rogo', need: ['fuoco', 'dinamite'], name: 'Rogo', desc: 'Le tue esplosioni lasciano fiamme a terra' },
    { id: 'gas', need: ['fuoco', 'serpente'], name: 'Gas di palude', desc: 'Un bandito avvelenato che prende fuoco esplode' },
    { id: 'corto', need: ['telegrafo', 'fiaschetta'], name: 'Corto circuito', desc: 'La scossa colpisce tutti quelli nella pozza' },
    { id: 'linea', need: ['telegrafo', 'rimbalzo'], name: 'Linea elettrica', desc: 'Ogni rimbalzo lancia una scossa' },
    { id: 'flipper', need: ['punte', 'rimbalzo'], name: 'Flipper', desc: 'Il colpo si divide anche sui muri' },
    { id: 'ritorno', need: ['ferro', 'perforante'], name: 'Andata e ritorno', desc: 'Al ritorno il colpo attraversa tutti e fa più male' },
    { id: 'avvoltoi', need: ['ferro', 'calamita'], name: 'Avvoltoi', desc: 'I colpi ti girano intorno, poi si lanciano su un bandito' },
    { id: 'pacco', need: ['lazo', 'dinamite'], name: 'Pacco regalo', desc: 'Il candelotto risucchia i banditi prima di esplodere' },
    { id: 'cannone', need: ['calibro', 'perforante'], name: 'Palla di cannone', desc: 'Colpi enormi che sfondano legno e casse e proseguono' },
    { id: 'finale', need: ['doppia', 'ultimo'], name: 'Gran finale', desc: "L'ultimo colpo parte in tutte le direzioni" },
    { id: 'girandola', need: ['doppia', 'tuffo'], name: 'Girandola', desc: 'In capriola spari a raggiera' },
    { id: 'mittente', need: ['stella', 'riflesso'], name: 'Ritorno al mittente', desc: 'La stella rimanda i proiettili ai banditi' },
    { id: 'scia', need: ['fuoco', 'schivata'], name: 'Scia infernale', desc: 'La capriola lascia una striscia di fuoco' },
    { id: 'raffica', need: ['frenesia', 'grilletto'], name: 'Mitragliatrice', desc: 'Durante la frenesia non consumi munizioni' },
    { id: 'respiro', need: ['cuore', 'sangue'], name: 'Ultimo respiro', desc: 'Una volta per piano scampi a un colpo mortale, per un soffio' },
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
    campana: { id: 'campana', name: 'CAMPANA DELLO SCERIFFO', short: 'CAMPANA', desc: 'Sparale: stordisce i banditi', color: '#ffe36a' },
    carrelli: { id: 'carrelli', name: 'CARRELLI DELLA MINIERA', short: 'CARRELLI', desc: 'Travolgono chi sta sui binari', color: '#ff9a4a' },
    ceri: { id: 'ceri', name: 'CERI ACCESI', short: 'CERI', desc: 'Se cadono lasciano una striscia di fuoco', color: '#ffb04a' },
    cannone: { id: 'cannone', name: 'CANNONE DEL FORTE', short: 'CANNONE', desc: 'Un colpo solo, che sfonda i ripari', color: '#c9d4e0' },
  };
  const HAZARD_IDS = ['polvere', 'sabbia', 'dinamite'];
  // la meccanica di ogni luogo, nell'ordine di FLOORS (gimmicks.js)
  const PLACE_HAZARDS = ['campana', 'carrelli', 'ceri', 'cannone'];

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

  // ---------------- DISPOSIZIONI DELLE STANZE ----------------
  // Ogni stanza e' una griglia disegnata a mano: 13x7 celle riempiono esattamente lo schermo,
  // 26 colonne o 14 righe fanno una stanza grande il doppio (due caselle sulla mappa).
  //   M  muro pieno (cambia il contorno)      V  dirupo: ferma i piedi, non i colpi      B  ponte
  //   =  parete di legno: si sfonda sparando  ~  angolo mancante, fuori dalla stanza
  //   #  copertura grande (casse nel saloon, rocce in strada): blocca passaggio, colpi e vista
  //   o  copertura piccola                    n  posto di un bandito
  //   b  barile        c  cassa          T  tavolo / carretto     K  bancone / staccionata
  //   p  piano / abbeveratoio            h  cassa / fieno         r  barile / sasso
  //   x  sedia / cactus                  s  sgabello / bottiglia
  //   ?  a caso: barile, cassa o niente
  // La stanza si specchia a caso, anche dall'alto in basso se non ha tende, banconi o angoli mancanti.
  // Le porte stanno al centro dei lati di ogni casella: davanti resta sempre libero.
  function D(x, y, w, h, kind) { return { x: x, y: y, w: w, h: h, kind: kind || 'curtain' }; }
  const SHAPES = {
    open: {
      name: 'SALA GRANDE',
      grid: ['.............', '.............', '.............', '.............', '.............', '.............', '.............'],
    },
    atrio: {
      name: 'ATRIO',
      grid: [
        '.b.........b.',
        '.............',
        '..T.......T..',
        '.............',
        '.............',
        '.............',
        '.............',
      ],
    },
    // il banco del mercante sta al centro (world.js, layoutShop): li' resta vuoto
    bottega: {
      name: 'BOTTEGA',
      grid: [
        'c...........c',
        '.............',
        '.............',
        '.............',
        '.............',
        '.............',
        'b...........b',
      ],
    },
    // ---- in tutti i posti ----
    croce: {
      name: 'CROCE',
      grid: [
        'MMMM.....MMMM',
        'MMMM..n..MMMM',
        '.....o.o.....',
        '..n.......n..',
        '.....o.o.....',
        'MMMM.....MMMM',
        'MMMM.....MMMM',
      ],
    },
    cortile: {
      name: 'CORTILE',
      grid: [
        '.............',
        '.n.........n.',
        '...MMMMMMM...',
        '...MMMMMMM...',
        '...MMMMMMM...',
        '.o.........o.',
        '......n......',
      ],
    },
    serpentone: {
      name: 'SERPENTONE',
      grid: [
        '.........n...',
        '.......MMMMMM',
        '.n.o...MMMMMM',
        '.............',
        'MMMMMM...o.n.',
        'MMMMMM.......',
        '.............',
      ],
    },
    accampamento: {
      name: 'ACCAMPAMENTO',
      grid: [
        '.n.........n.',
        '..##.....##..',
        '.............',
        '.....VVV.....',
        '.....VVV.....',
        '.............',
        '.b....n....b.',
      ],
    },
    viale: {
      name: 'VIALE',
      grid: [
        '.............',
        '.n.MM...MM.n.',
        '...MM...MM...',
        '...MM...MM...',
        '...MM...MM...',
        '.o.MM...MM.o.',
        '......n......',
      ],
    },
    diagonale: {
      name: 'DIAGONALE',
      grid: [
        'MMMM.......n.',
        'MMM..........',
        'M......o.....',
        '.............',
        '.....o.....MM',
        '.n.......MMMM',
        '........MMMMM',
      ],
    },
    voragine: {
      name: 'VORAGINE',
      grid: [
        '.n.........n.',
        '..o.......o..',
        '....VVVVV....',
        '....VVVVV....',
        '....VVVVV....',
        '..o.......o..',
        '......n......',
      ],
    },
    fosse: {
      name: 'FOSSE',
      grid: [
        '.n....n....n.',
        '..VVV...VVV..',
        '..VVV...VVV..',
        '......o......',
        '..VVV...VVV..',
        '..VVV...VVV..',
        '.n.........n.',
      ],
    },
    crinale: {
      name: 'CRINALE',
      grid: [
        '.n...........',
        '.........o.n.',
        'VVVVV........',
        '.............',
        '..n.....VVVVV',
        '...o.........',
        '...........n.',
      ],
    },
    barricades: {
      name: 'BARRICATE',
      grid: [
        '.............',
        '..##..n..##..',
        '.............',
        '......#......',
        '.n.........n.',
        '..##.....##..',
        '.............',
      ],
    },
    colonnato: {
      name: 'COLONNATO',
      grid: [
        '.............',
        '...o.....o...',
        '.n....n....n.',
        '...o.....o...',
        '.n.........n.',
        '...o.....o...',
        '.............',
      ],
    },
    fort: {
      name: 'FORTINO',
      grid: [
        '.n.........n.',
        '....==.==....',
        '....=...=....',
        '....=.n.=....',
        '....=...=....',
        '....==.==....',
        '.............',
      ],
    },
    deposito: {
      name: 'DEPOSITO',
      grid: [
        '...=.....=...',
        '.n.=..n..=.n.',
        '...==...==...',
        '.............',
        '...==...==...',
        '.c.=.....=.c.',
        '...=.....=...',
      ],
    },
    clessidra: {
      name: 'CLESSIDRA',
      grid: [
        '.............',
        '.n..o...o..n.',
        'MMMM.....MMMM',
        '.............',
        'MMMM.....MMMM',
        '....o...o....',
        '.n.........n.',
      ],
    },
    borgo: {
      name: 'BORGO',
      grid: [
        '..n......MM..',
        '.MMM.....MM..',
        '.MMM.........',
        '......o..n...',
        '........MMM..',
        '.n.MM...MMM..',
        '...MM........',
      ],
    },
    // ---- solo al chiuso ----
    retro: {
      name: 'RETRO DEL SALOON',
      grid: [
        '.....=....b..',
        '.n...=....n..',
        '.....=.......',
        '..==.===.==..',
        '.n.....=...n.',
        '..b....=.....',
        '.............',
      ],
    },
    counter: {
      name: 'BANCONE',
      grid: [
        '.p....n......',
        '.........T...',
        '..K..........',
        '.............',
        '.........T...',
        '.n.........n.',
        '.............',
      ],
    },
    tables: {
      name: 'TAVOLATA',
      grid: [
        '......n......',
        '...T.....T...',
        '.............',
        '.n.........n.',
        '.............',
        '...T.....T...',
        '.............',
      ],
    },
    curtains: {
      name: 'SALOTTINO',
      grid: [
        '.n.=.....=.n.',
        '...=.....=...',
        '.==.......==.',
        '.............',
        '.==.......==.',
        '...=.....=...',
        '.T.=.....=.T.',
      ],
      drapes: [D(128, 156, 10, 70), D(502, 156, 10, 70)],
    },
    // ---- solo all'aperto ----
    gola: {
      name: 'GOLA COL PONTE',
      grid: [
        '.............',
        '.no...n...on.',
        'VVVVVBBBVVVVV',
        '.............',
        '...o.....o...',
        '.............',
        '.............',
      ],
    },
    ponti: {
      name: 'DUE PONTI',
      grid: [
        '.n....n....n.',
        '.............',
        'VVBBVVVVVBBVV',
        '.............',
        '..o.......o..',
        '.............',
        '.............',
      ],
    },
    stable: {
      name: 'STALLA',
      grid: [
        '.h...n.....h.',
        '.............',
        '..K.......K..',
        '.............',
        '.............',
        '.n.........n.',
        '.p.........p.',
      ],
    },
    caravan: {
      name: 'CAROVANA',
      grid: [
        '.............',
        '..T...n...T..',
        '.............',
        '.n.........n.',
        '.............',
        '..T.......T..',
        '.............',
      ],
    },
    canyon: {
      name: 'PIETRAIA',
      grid: [
        'MM.........MM',
        'M..r.....r..M',
        '.n.........n.',
        '.....VVV.....',
        '.............',
        'M..x.....x..M',
        'MM.........MM',
      ],
    },
    alley: {
      name: 'VICOLO',
      grid: [
        'MM.......MMMM',
        'MM....n..MMMM',
        '.........MMMM',
        '......o......',
        'MMMM......c..',
        'MMMM.......n.',
        'MMMM.......MM',
      ],
      drapes: [D(126, 166, 100, 10, 'laundry')],
    },
    // ---- piu grandi dello schermo ----
    long: {
      name: 'VIA LUNGA',
      grid: [
        '.........MM.............n.',
        '..n..b...MM..........VVV..',
        '.............o.......VVV..',
        '..........................',
        '..VVV.......o.............',
        '..VVV..........MM...b..n..',
        '.n.............MM.........',
      ],
    },
    valico: {
      name: 'IL VALICO',
      grid: [
        '.n........MM..MM........n.',
        '...o......MM..MM......o...',
        '..........MM..MM..........',
        '.............n............',
        '..........MM..MM..........',
        '...o.n....MM..MM....n.o...',
        '..........MM..MM..........',
      ],
    },
    vicolo: {
      name: 'VICOLO ALTO',
      grid: [
        '..n.......n..',
        '.o.........o.',
        '....MM.......',
        '....MM.......',
        '.............',
        '..VVVV....n..',
        '..VVVV...MMM.',
        '.MMM...VVVV..',
        '..n....VVVV..',
        '.............',
        '.......MM....',
        '.......MM....',
        '.o.........o.',
        '..n.......n..',
      ],
    },
    terrazzi: {
      name: 'I TERRAZZI',
      grid: [
        '.............',
        '.n..o...o..n.',
        '.............',
        '.............',
        '.............',
        'VVVVV...VVVVV',
        '......n......',
        '.............',
        'VVVVV...VVVVV',
        '.............',
        '..n.MM.MM.n..',
        '....MM.MM....',
        '.............',
        '.b.........b.',
      ],
    },
    double: {
      name: 'PIAZZA GRANDE',
      grid: [
        'MMM......n.............MMM',
        'MMM.......o............MMM',
        '..........................',
        '...n.....MMM..............',
        '.........MMM.....n........',
        '......VVVV................',
        '......VVVV...o............',
        '............o...VVVV......',
        '................VVVV..n...',
        '..........................',
        '..............MMM.........',
        '....n.........MMM.........',
        'MMM............o.......MMM',
        'MMM.............n......MMM',
      ],
    },
    cratere: {
      name: 'IL CRATERE',
      grid: [
        '.n......................n.',
        '...o..................o...',
        '..........................',
        '....MM....n.........MM....',
        '....MM..............MM....',
        '........VVVV..VVVV........',
        '........VVVV..VVVV........',
        '........VVVV..VVVV........',
        '........VVVV..VVVV........',
        '....MM..............MM....',
        '....MM.........n....MM....',
        '..........................',
        '...o..................o...',
        '.n......................n.',
      ],
    },
    elle: {
      name: 'GOMITO',
      grid: [
        '..........................',
        '..n......MMM.....o.....n..',
        '.........MMM..............',
        '..........................',
        '...VVVV............MMM....',
        '..........o........MMM....',
        '..........................',
        '~~~~~~~~~~~~~.............',
        '~~~~~~~~~~~~~.........n...',
        '~~~~~~~~~~~~~....VVV......',
        '~~~~~~~~~~~~~....VVV..o...',
        '~~~~~~~~~~~~~.............',
        '~~~~~~~~~~~~~..b..........',
        '~~~~~~~~~~~~~..n..........',
      ],
    },
  };
  // arredi delle arene dei boss e delle stanze segrete: sempre ai lati, il centro resta libero
  const ARENAS = {
    duelo: ['.............', '..T.......T..', '.............', '.............', '.............', '..b.......b..', '.............'],
    gola: ['.............', '..r.......r..', '.............', '.............', '.............', '..b.......b..', '.............'],
    confine: ['.............', '..c.......c..', '.............', '.............', '.............', '..T.......T..', '.............'],
    tesoro: ['.............', '..b.......b..', '.............', '.............', '.............', '..T.......T..', '.............'],
    segreta: ['.c.........c.', '.............', '.............', '.............', '.............', '.............', '.b.........b.'],
  };
  const COMMON_SHAPES = ['croce', 'cortile', 'serpentone', 'accampamento', 'viale', 'diagonale', 'voragine', 'fosse', 'crinale', 'barricades', 'colonnato', 'fort', 'deposito', 'clessidra', 'borgo'];
  const THEME_SHAPES = {
    saloon: COMMON_SHAPES.concat(['retro', 'counter', 'tables', 'curtains']),
    street: COMMON_SHAPES.concat(['gola', 'ponti', 'stable', 'caravan', 'canyon', 'alley']),
  };
  // stanze grandi: una casella della mappa ogni 13x7 celle. Le porte si aprono al centro di ogni
  // casella: colonne 6 e 19, righe 3 e 10; restano libere come la meta' del lato in basso.
  // Nelle stanze a L manca una casella intera (~, in basso a sinistra; lo specchio la porta a destra):
  // due porte possono aprirsi sui suoi muri interni.
  const BIG_SHAPES = { '2x1': ['long', 'valico'], '1x2': ['vicolo', 'terrazzi'], '2x2': ['double', 'cratere'], L: ['elle'] };

  return {
    WEAPONS, PRIMARIES, SECONDARY_IDS, START_WEAPONS, LOCKED_WEAPONS, BOSS_REWARDS,
    SKINS, UPGRADES, UPGRADE_IDS, ACTIVES, ACTIVE_IDS, SYNERGIES,
    FLOORS, FLOOR_COUNT, RUN_MODS, HAZARDS, HAZARD_IDS, PLACE_HAZARDS, BOSSES, BOSS_BY_FLOOR, SHAPES, THEME_SHAPES, BIG_SHAPES, ARENAS, GOODS,
  };
})();
if (typeof module !== 'undefined' && module.exports) module.exports = DATA;
