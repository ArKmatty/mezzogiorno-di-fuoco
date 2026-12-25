'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - contracts.js
   Contratti del rifugio (3 obiettivi per corsa) e sfide per
   sbloccare le armi. Modulo autonomo (browser + Node per i test).
   ============================================================ */
(function (root, factory) {
  const api = factory();
  if (typeof module !== 'undefined' && module.exports) module.exports = api;
  if (root) root.Contracts = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this), function () {
  const STAT_KEYS = ['kills', 'eliteKills', 'chests', 'flawless', 'dodges', 'dodgeKills', 'bosses'];
  function emptyStats() { return { kills: 0, eliteKills: 0, chests: 0, flawless: 0, dodges: 0, dodgeKills: 0, bosses: 0 }; }

  // ogni contratto ha esattamente 3 obiettivi e una ricompensa in crediti
  const CONTRACTS = [
    { id: 'taglia', name: 'TAGLIA GROSSA', reward: 80, goals: [
      { k: 'kills', n: 12, label: 'ELIMINA 12 BANDITI' },
      { k: 'eliteKills', n: 1, label: 'SCONFIGGI 1 BANDITO ELITE' },
      { k: 'chests', n: 1, label: 'APRI 1 FORZIERE' },
    ] },
    { id: 'sangue', name: 'SANGUE FREDDO', reward: 90, goals: [
      { k: 'flawless', n: 2, label: 'SUPERA 2 STANZE SENZA FERITE' },
      { k: 'dodges', n: 3, label: 'FAI 3 SCHIVATE PERFETTE' },
      { k: 'kills', n: 8, label: 'ELIMINA 8 BANDITI' },
    ] },
    { id: 'polvere', name: 'POLVERE E PIOMBO', reward: 85, goals: [
      { k: 'dodgeKills', n: 2, label: '2 UCCISIONI IN CAPRIOLA' },
      { k: 'kills', n: 10, label: 'ELIMINA 10 BANDITI' },
      { k: 'chests', n: 1, label: 'APRI 1 FORZIERE' },
    ] },
    { id: 'corsa', name: 'CORSA ALLA PORTA', reward: 100, goals: [
      { k: 'flawless', n: 3, label: 'SUPERA 3 STANZE SENZA FERITE' },
      { k: 'chests', n: 2, label: 'APRI 2 FORZIERI' },
      { k: 'kills', n: 12, label: 'ELIMINA 12 BANDITI' },
    ] },
    { id: 'leggenda', name: 'LEGGENDA', reward: 110, goals: [
      { k: 'bosses', n: 1, label: 'SCONFIGGI 1 BOSS' },
      { k: 'eliteKills', n: 2, label: 'SCONFIGGI 2 BANDITI ELITE' },
      { k: 'dodges', n: 2, label: 'FAI 2 SCHIVATE PERFETTE' },
    ] },
    { id: 'cacciatore', name: 'IL CACCIATORE', reward: 95, goals: [
      { k: 'eliteKills', n: 2, label: 'SCONFIGGI 2 BANDITI ELITE' },
      { k: 'chests', n: 2, label: 'APRI 2 FORZIERI' },
      { k: 'flawless', n: 2, label: 'SUPERA 2 STANZE SENZA FERITE' },
    ] },
    { id: 'tiratore', name: 'IL TIRATORE', reward: 105, goals: [
      { k: 'dodges', n: 2, label: 'FAI 2 SCHIVATE PERFETTE' },
      { k: 'dodgeKills', n: 3, label: '3 UCCISIONI IN CAPRIOLA' },
      { k: 'chests', n: 2, label: 'APRI 2 FORZIERI' },
    ] },
    { id: 'strage', name: 'STRAGE', reward: 120, goals: [
      { k: 'kills', n: 15, label: 'ELIMINA 15 BANDITI' },
      { k: 'eliteKills', n: 1, label: 'SCONFIGGI 1 BANDITO ELITE' },
      { k: 'bosses', n: 1, label: 'SCONFIGGI 1 BOSS' },
    ] },
  ];

  // sfide alternative ai crediti per sbloccare le armi dell'arsenale
  const CHALLENGES = {
    machete: { k: 'kills', n: 100, label: '100 BANDITI ELIMINATI' },
    winchester: { k: 'dodgeKills', n: 5, label: '5 UCCISIONI IN CAPRIOLA' },
    gemelli: { k: 'eliteKills', n: 6, label: '6 BANDITI ELITE SCONFITTI' },
    cannotto: { k: 'bossKills', n: 3, label: '3 BOSS SCONFITTI' },
  };

  function prng(seed) {
    let a = (seed >>> 0) || 1;
    return function () {
      a = (a + 0x6D2B79F5) >>> 0;
      let t = a;
      t = Math.imul(t ^ (t >>> 15), t | 1);
      t ^= t + Math.imul(t ^ (t >>> 7), t | 61);
      return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
    };
  }
  function contractById(id) {
    for (let i = 0; i < CONTRACTS.length; i++) if (CONTRACTS[i].id === id) return CONTRACTS[i];
    return null;
  }
  // tre offerte diverse, scelte in modo stabile a partire da un seme
  function offers(seed, count) {
    const n = Math.min(count || 3, CONTRACTS.length);
    const rng = prng(seed);
    const pool = CONTRACTS.slice();
    for (let i = pool.length - 1; i > 0; i--) {
      const j = Math.floor(rng() * (i + 1));
      const t = pool[i]; pool[i] = pool[j]; pool[j] = t;
    }
    return pool.slice(0, n);
  }
  function progress(contract, stats) {
    const st = stats || {};
    const goals = contract.goals.map(function (g) {
      const cur = Math.min(g.n, Math.max(0, st[g.k] || 0));
      return { k: g.k, n: g.n, label: g.label, cur: cur, done: cur >= g.n };
    });
    let done = goals.length > 0;
    for (let i = 0; i < goals.length; i++) if (!goals[i].done) done = false;
    return { goals: goals, done: done };
  }
  function challenge(id, counters) {
    const ch = CHALLENGES[id];
    if (!ch) return null;
    const c = counters || {};
    const cur = Math.min(ch.n, Math.max(0, c[ch.k] || 0));
    return { k: ch.k, n: ch.n, cur: cur, label: ch.label, done: cur >= ch.n };
  }

  return {
    STAT_KEYS: STAT_KEYS, CONTRACTS: CONTRACTS, CHALLENGES: CHALLENGES,
    emptyStats: emptyStats, contractById: contractById, offers: offers, progress: progress, challenge: challenge,
  };
});
