'use strict';
/* NOONFIRE - art-chars.js
   palette dei personaggi, armi ruotate ed effetti (le figure stanno in chars.js). */
(function () {
  const { RS, TAU, ARM_SIZE, ARM_PIV, ARM_PX, setSnap, rect, ell, diamond, line } = ART;


  // ---------------- palette personaggi ----------------
  // Il Forestiero: poncho blu notte, sciarpa cremisi, cappello scuro a tesa larga
  // con fascia d'oro, piuma rossa e stella d'argento. Palette lontana dai banditi.
  const HERO_PAL = {
    out: '#130c10', boot: '#33221a', bootHi: '#6a4528',
    cloth: '#b6262c', clothHi: '#e84c3e', clothDk: '#70151c',
    base: '#225a7a', baseHi: '#4690b6', baseDk: '#123448',
    gold: '#ffd05a', skin: '#eab38a', skinDk: '#b57a58',
    hatOut: '#130c10', hat: '#2e3d50', hatHi: '#58708e', hatDk: '#18222f',
    band: '#d9a02e', bandHi: '#ffe08a', hatGold: '#ffd76a',
  };

  const PISTOLERO_BASE = {
    out: '#0f0b10', boot: '#1c1826', bootHi: '#3a3450',
    cloth: '#cc2a2e', clothHi: '#f04e3c', clothDk: '#7c1a20',
    base: '#2e2c4a', baseHi: '#4c4a72', baseDk: '#1a1830',
    gold: '#ffd05a', skin: '#d09a70', skinDk: '#9a6a48',
    hatOut: '#0f0b10', hat: '#4a3e66', hatHi: '#7a6c9e', hatDk: '#2a2238',
    band: '#e0a030', bandHi: '#ffd05a', hatGold: '#ffd76a',
  };

  const MELEE_BASE = {
    out: '#100c0a', boot: '#261a12', bootHi: '#4a3420',
    cloth: '#2b7aa8', clothHi: '#4aa6d0', clothDk: '#184e6e',
    base: '#b8863a', baseHi: '#e0b060', baseDk: '#6e4a1e',
    gold: '#ffd05a', skin: '#d6a074', skinDk: '#a87550',
    hatOut: '#100c0a', hat: '#8a5a30', hatHi: '#b8844e', hatDk: '#4e3018',
    band: '#e0a030', bandHi: '#ffd05a', hatGold: '#ffd76a',
  };

  function variantPal(base, over) {
    const p = {};
    for (const k in base) p[k] = base[k];
    for (const k in over) p[k] = over[k];
    return p;
  }

  function monoPal(col) {
    const p = {};
    for (const k in HERO_PAL) p[k] = col;
    return p;
  }

  const WHITE_PAL = monoPal('#ffffff');
  const GHOST_PAL = monoPal('#ffe4a8');

  const BANDIT_DEFS = {
    pistolero: {
      name: 'Pistolero', hp: 3, r: 8, armKind: 'revolver',
      style: { flaps: true, bowler: false },
      variants: [
        { cloth: '#b3272c', clothHi: '#dd4d3e', clothDk: '#7a1a20' },
        { cloth: '#b3521f', clothHi: '#dd7c3e', clothDk: '#7a3412' },
        { cloth: '#7a3a8c', clothHi: '#a55eb8', clothDk: '#4e2260' },
      ],
    },
    melee: {
      name: 'Tagliagole', hp: 3, r: 8, armKind: 'machete',
      style: { flaps: true, bowler: true },
      variants: [
        { cloth: '#2f6a8c', clothHi: '#4a97b8', clothDk: '#1e4863' },
        { cloth: '#3f7a3a', clothHi: '#63a85a', clothDk: '#28522a' },
        { cloth: '#8a3a55', clothHi: '#b85a78', clothDk: '#5c2238' },
      ],
    },
    cecchino: {
      name: 'Cecchino', hp: 3, r: 8, armKind: 'rifle',
      style: { flaps: false, bowler: false },
      variants: [
        { cloth: '#6b6a3a', clothHi: '#8f8e50', clothDk: '#494826' },
        { cloth: '#8a6a3a', clothHi: '#b39055', clothDk: '#5e4524' },
        { cloth: '#4f6a5a', clothHi: '#729180', clothDk: '#33463c' },
      ],
    },
    scudiero: {
      name: 'Scudiero', hp: 6, r: 9.5, armKind: 'shield',
      style: { flaps: false, bowler: true },
      variants: [
        { cloth: '#3a4a5e', clothHi: '#5c7288', clothDk: '#222e3c' },
        { cloth: '#5a4a32', clothHi: '#84704e', clothDk: '#3a2e1e' },
        { cloth: '#4a3a5e', clothHi: '#6e5888', clothDk: '#2c2238' },
      ],
    },
    piromane: {
      name: 'Piromane', hp: 4, r: 8.5, armKind: 'molotov',
      style: { flaps: true, bowler: false },
      variants: [
        { cloth: '#a0401e', clothHi: '#d06a34', clothDk: '#6a2810' },
        { cloth: '#8a5a1e', clothHi: '#b88434', clothDk: '#5a3810' },
        { cloth: '#8a2a3a', clothHi: '#b8505e', clothDk: '#5a1824' },
      ],
    },
    cavaliere: {
      name: 'Cavaliere', hp: 6, r: 11.5, armKind: 'revolver',
      style: { flaps: true, bowler: false },
      variants: [
        { cloth: '#5e3a22', clothHi: '#8a5a36', clothDk: '#3a2212' },
        { cloth: '#3a4a2e', clothHi: '#5e7448', clothDk: '#222e1a' },
        { cloth: '#4a2e4a', clothHi: '#704a70', clothDk: '#2c1a2c' },
      ],
    },
    dinamitardo: {
      name: 'Dinamitardo', hp: 4, r: 8.5, armKind: 'bomb',
      style: { flaps: true, bowler: true },
      variants: [
        { cloth: '#5c3a80', clothHi: '#8055aa', clothDk: '#3c2456' },
        { cloth: '#4a4a5e', clothHi: '#6e6e88', clothDk: '#303040' },
        { cloth: '#7a3a2c', clothHi: '#a05a42', clothDk: '#52241a' },
      ],
    },
    bandolero: {
      name: 'Bandolero', hp: 4, r: 8.5, armKind: 'revolver',
      style: { flaps: true, bowler: false },
      variants: [
        { cloth: '#1f6a6a', clothHi: '#3a9a92', clothDk: '#124242' },
        { cloth: '#5a3a72', clothHi: '#8256a0', clothDk: '#38224a' },
        { cloth: '#7a4a1e', clothHi: '#a87038', clothDk: '#4e2c10' },
      ],
    },
    tiratore: {
      name: 'Tiratore', hp: 4, r: 8.5, armKind: 'rifle',
      style: { flaps: false, bowler: true },
      variants: [
        { cloth: '#2e3a5e', clothHi: '#4c5e8c', clothDk: '#1c2440' },
        { cloth: '#3a5a4e', clothHi: '#588a76', clothDk: '#22382f' },
        { cloth: '#6a2a3e', clothHi: '#964058', clothDk: '#421826' },
      ],
    },
  };

  // ---------------- armi pre-ruotate ----------------
  function buildArmSet(kind, pal) {
    // un solo canvas ad alta risoluzione: la rotazione avviene quando si disegna
    const base = document.createElement('canvas');
    base.width = ARM_SIZE * ARM_PX; base.height = ARM_SIZE * ARM_PX;
    const b = base.getContext('2d');
    b.imageSmoothingEnabled = false;
    b.setTransform(ARM_PX, 0, 0, ARM_PX, ARM_PIV * ARM_PX, ARM_PIV * ARM_PX);
    const prevSnap = setSnap(ARM_PX);
    const o = pal.out;
    // manica
    rect(b, 0, -4, 9, 9, o);
    rect(b, 1, -3, 7, 7, pal.sleeve);
    rect(b, 1, -3, 7, 2, pal.sleeveHi);
    rect(b, 1, 2, 7, 2, pal.sleeveDk);
    if (kind === 'revolver') {
      // impugnatura in legno
      rect(b, 6, 1, 5, 4, o);
      rect(b, 7, 2, 3, 2, pal.wood);
      // tamburo
      ell(b, 12, -1, 3.6, 3.3, o);
      ell(b, 12, -1, 2.6, 2.3, pal.steel);
      ell(b, 11.2, -1.8, 1.3, 0.9, pal.steelHi);
      // canna
      rect(b, 14, -3, 8, 5, o);
      rect(b, 14, -2, 7, 3, pal.steel);
      rect(b, 14, -2, 7, 1, pal.steelHi);
      // volata
      rect(b, 20, -2, 2, 3, o);
      rect(b, 20, -2, 1, 3, pal.steelHi);
      // mano
      ell(b, 9, 0, 3.1, 3.0, o);
      ell(b, 9, 0, 2.2, 2.1, pal.skin);
      ell(b, 8.3, 0.7, 1.1, 1.0, pal.skinDk);
    } else if (kind === 'rifle') {
      // fucile a canna lunga: calcio, canna, mirino
      rect(b, 4, -3, 7, 7, o);
      rect(b, 5, -2, 5, 5, pal.wood);
      rect(b, 5, -2, 5, 1, '#8a5a34');
      rect(b, 10, -3, 20, 6, o);
      rect(b, 10, -2, 19, 3, pal.steel);
      rect(b, 10, -2, 19, 1, pal.steelHi);
      rect(b, 12, -5, 2, 2, o); rect(b, 12, -5, 2, 1, pal.steelHi);
      rect(b, 24, -4, 3, 2, o); rect(b, 24, -4, 3, 1, pal.steel);
      rect(b, 29, -2, 2, 3, o); rect(b, 29, -2, 1, 3, pal.steelHi);
      ell(b, 10, 3, 3.0, 2.8, o);
      ell(b, 10, 3, 2.1, 1.9, pal.skin);
      ell(b, 9.3, 3.7, 1.0, 0.9, pal.skinDk);
    } else if (kind === 'bomb') {
      // braccio con bomba tonda e miccia accesa
      ell(b, 15, 0, 5.6, 5.6, o);
      ell(b, 15, 0, 4.6, 4.6, '#2c2a30');
      ell(b, 15, 0, 3.4, 3.4, '#3f3d46');
      ell(b, 13.8, -1.2, 1.6, 1.4, '#7a7884');
      rect(b, 14, -9, 2, 4, '#6b4a2a');
      rect(b, 15, -12, 2, 2, '#ffd24a');
      rect(b, 17, -13, 1, 1, '#fff6d0');
      ell(b, 7, 0, 3.1, 3.0, o);
      ell(b, 7, 0, 2.2, 2.1, pal.skin);
      ell(b, 6.3, 0.7, 1.1, 1.0, pal.skinDk);
    } else if (kind === 'molotov') {
      // braccio con bottiglia e straccio infuocato
      rect(b, 9, -3, 9, 6, o);
      rect(b, 10, -2, 7, 4, '#5a7a3a');
      rect(b, 10, -2, 7, 1, '#8fb06a');
      rect(b, 17, -2, 4, 3, o);
      rect(b, 18, -1, 2, 1, '#c9d8a8');
      rect(b, 20, -5, 2, 4, '#6b4a2a');
      rect(b, 21, -8, 2, 3, '#ff8a2a');
      rect(b, 21, -9, 2, 1, '#ffe36a');
      ell(b, 8, 0, 3.1, 3.0, o);
      ell(b, 8, 0, 2.2, 2.1, pal.skin);
      ell(b, 7.3, 0.7, 1.1, 1.0, pal.skinDk);
    } else if (kind === 'shield') {
      // scudo a kite di legno con rinforzi di ferro, puntato in avanti
      rect(b, 8, -5.6, 12.5, 11.2, o);
      rect(b, 10, -6.6, 9, 13.2, o);
      rect(b, 19, -4.4, 2.8, 8.8, o);
      rect(b, 21, -2.2, 2.2, 4.4, o);
      // faccia di legno
      rect(b, 9.2, -4.8, 11, 9.6, '#6e4c2a');
      rect(b, 11, -5.8, 8, 11.6, '#6e4c2a');
      rect(b, 10.2, -4.0, 9.4, 8.0, '#a07442');
      rect(b, 12, -5.0, 6.4, 10.0, '#a07442');
      rect(b, 13.6, -4.8, 1.2, 9.6, '#6e4c2a');
      rect(b, 16.8, -4.2, 1.2, 8.4, '#6e4c2a');
      // bordo di ferro
      rect(b, 8.8, -5.4, 12, 1.4, '#3a3e4a');
      rect(b, 8.8, 4.0, 12, 1.4, '#3a3e4a');
      rect(b, 9.4, -5.0, 11, 0.9, '#c2ccda');
      rect(b, 9.4, 3.7, 11, 0.9, '#7f8898');
      rect(b, 20.2, -3.8, 1.4, 7.6, '#3a3e4a');
      rect(b, 20.6, -3.2, 0.9, 6.4, '#c2ccda');
      // punta frontale
      rect(b, 21.8, -1.8, 2.2, 3.6, '#3a3e4a');
      rect(b, 22.2, -1.0, 1.8, 2.0, '#e6eef8');
      // borchie
      rect(b, 11.6, -4.8, 1.6, 1.6, '#d8e0ec');
      rect(b, 11.6, 3.2, 1.6, 1.6, '#d8e0ec');
      rect(b, 18.4, -3.8, 1.6, 1.6, '#d8e0ec');
      rect(b, 18.4, 2.2, 1.6, 1.6, '#d8e0ec');
      // umbone centrale a losanga
      diamond(b, 15.4, 0, 3.2, o);
      diamond(b, 15.4, 0, 2.1, '#c9a23a');
      diamond(b, 15.4, 0, 1.0, '#fff0b0');
      // mano che impugna
      ell(b, 6, 0, 3.1, 3.0, o);
      ell(b, 6, 0, 2.2, 2.1, pal.skin);
      ell(b, 5.3, 0.7, 1.1, 1.0, pal.skinDk);
    } else {
      // guardia
      rect(b, 8, -5, 2, 10, o);
      rect(b, 8, -4, 1, 8, pal.wood);
      // lama machete
      rect(b, 9, -4, 15, 8, o);
      rect(b, 10, -3, 13, 6, pal.blade);
      rect(b, 10, -3, 13, 2, pal.bladeHi);
      rect(b, 10, 1, 13, 2, pal.bladeDk);
      rect(b, 22, -2, 2, 4, pal.bladeHi);
      // mano
      ell(b, 6, 0, 3.1, 3.0, o);
      ell(b, 6, 0, 2.2, 2.1, pal.skin);
      ell(b, 5.3, 0.7, 1.1, 1.0, pal.skinDk);
    }
    setSnap(prevSnap);
    return base;
  }

  function armPalette(P, sleeveFrom) {
    const isMachete = sleeveFrom === 'melee';
    return {
      out: P.out,
      sleeve: isMachete ? P.base : P.cloth,
      sleeveHi: isMachete ? P.baseHi : P.clothHi,
      sleeveDk: isMachete ? P.baseDk : P.clothDk,
      skin: P.skin, skinDk: P.skinDk,
      wood: '#6b3d20',
      steel: '#39404e', steelHi: '#8a96ac',
      blade: '#c8cfd8', bladeHi: '#f4f7fb', bladeDk: '#8a94a2',
    };
  }

  const CECCHINO_BASE = {
    out: '#100d0a', boot: '#241a12', bootHi: '#3e2f20',
    cloth: '#5c6a3a', clothHi: '#8a9a50', clothDk: '#3e4826',
    base: '#3a4a30', baseHi: '#5c7448', baseDk: '#222e1c',
    gold: '#c9a23a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#13100c', hat: '#8a7040', hatHi: '#b89a5c', hatDk: '#5a4526',
    band: '#8a2a22', bandHi: '#b8403a', hatGold: '#d49a2a',
  };
  const DINAMITARDO_BASE = {
    out: '#100c12', boot: '#221a24', bootHi: '#3a2e3e',
    cloth: '#5c3a80', clothHi: '#8055aa', clothDk: '#3c2456',
    base: '#3a3440', baseHi: '#575062', baseDk: '#241f2a',
    gold: '#e08a2a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#100c12', hat: '#4a3e5e', hatHi: '#6e5e88', hatDk: '#2a2238',
    band: '#c06a1e', bandHi: '#e08a2a', hatGold: '#ffb04a',
  };
  const BANDOLERO_BASE = {
    out: '#0f0d12', boot: '#201a1e', bootHi: '#3a2e32',
    cloth: '#1f6a6a', clothHi: '#3a9a92', clothDk: '#124242',
    base: '#4a3a2c', baseHi: '#6e5842', baseDk: '#2c2218',
    gold: '#e8b03a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#0f0d12', hat: '#3a4a44', hatHi: '#5e7468', hatDk: '#1e2a26',
    band: '#c9862e', bandHi: '#e8b03a', hatGold: '#ffe08a',
  };
  const TIRATORE_BASE = {
    out: '#0d0e14', boot: '#1c1c24', bootHi: '#30303c',
    cloth: '#2e3a5e', clothHi: '#4c5e8c', clothDk: '#1c2440',
    base: '#3a352c', baseHi: '#5a5342', baseDk: '#221e18',
    gold: '#c9a23a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#0d0e14', hat: '#3a4a6e', hatHi: '#5e729c', hatDk: '#222c44',
    band: '#8a2a22', bandHi: '#b8403a', hatGold: '#e6c25a',
  };
  const SCUDIERO_BASE = {
    out: '#0f1116', boot: '#1e2228', bootHi: '#343a44',
    cloth: '#3a4a5e', clothHi: '#5c7288', clothDk: '#222e3c',
    base: '#3a3630', baseHi: '#5c564c', baseDk: '#221f1a',
    gold: '#c9a23a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#0f1116', hat: '#3e4a58', hatHi: '#62748a', hatDk: '#242c36',
    band: '#8a2a22', bandHi: '#b8403a', hatGold: '#d49a2a',
  };
  const PIROMANE_BASE = {
    out: '#140d0c', boot: '#261814', bootHi: '#422a22',
    cloth: '#a0401e', clothHi: '#d06a34', clothDk: '#6a2810',
    base: '#3a2e28', baseHi: '#5a4a40', baseDk: '#241c18',
    gold: '#e08a2a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#140d0c', hat: '#6e3e22', hatHi: '#a05e34', hatDk: '#3e2212',
    band: '#e08a2a', bandHi: '#ffb04a', hatGold: '#ffd24a',
  };
  const CAVALIERE_BASE = {
    out: '#120e0c', boot: '#261c14', bootHi: '#402e20',
    cloth: '#5e3a22', clothHi: '#8a5a36', clothDk: '#3a2212',
    base: '#3e3a4a', baseHi: '#5e5a70', baseDk: '#262232',
    gold: '#d49a2a', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#120e0c', hat: '#5a3e24', hatHi: '#8a6238', hatDk: '#32200f',
    band: '#8a2a22', bandHi: '#b8403a', hatGold: '#e0b04a',
  };
  const BOSS_PAL = {
    out: '#120c0e', boot: '#221a1e', bootHi: '#3e3038',
    cloth: '#8a1f24', clothHi: '#c23a34', clothDk: '#5a1218',
    base: '#2c1e22', baseHi: '#4e3a40', baseDk: '#181014',
    gold: '#f2c14e', skin: '#c99268', skinDk: '#9a6a48',
    hatOut: '#120c0e', hat: '#3e2a30', hatHi: '#6a4e58', hatDk: '#24161a',
    band: '#c99a2a', bandHi: '#f2c14e', hatGold: '#ffe08a',
  };
  const DOG_PAL = {
    out: '#1a120d', fur: '#8a6a4a', furHi: '#b89368', furDk: '#5e4530', belly: '#c9ac84',
    nose: '#1a120d', eye: '#ffd24a', eyeMad: '#ff5a3c',
  };
  const WOLF_PAL = {
    out: '#101116', fur: '#6a6e7c', furHi: '#9aa0b0', furDk: '#414552', belly: '#c2c6d0',
    nose: '#14151a', eye: '#ffd24a', eyeMad: '#ff3c2a',
  };
  const BRUTE_PAL = {
    out: '#150d09', hide: '#6b3a24', hideHi: '#96573a', hideDk: '#452416',
    cloth: '#8a1f24', clothHi: '#c23a34', clothDk: '#5a1218',
    horn: '#e8dcc0', hornDk: '#b8a888', eye: '#ff5a3c', hoof: '#2a1a10',
  };
  // palette dei boss speciali
  const TORO_PAL = {
    out: '#100c0e', hide: '#2c262c', hideHi: '#4c424c', hideDk: '#181418',
    cloth: '#b3272c', clothHi: '#e04a3c', clothDk: '#7a1a20',
    horn: '#f2e6c8', hornDk: '#c0b090', eye: '#ffd24a', hoof: '#1a1418',
  };
  const REVERENDO_PAL = {
    out: '#0e0b14', boot: '#1c1626', bootHi: '#322a40',
    cloth: '#2a1a3a', clothHi: '#46305e', clothDk: '#180e24',
    base: '#1e1a24', baseHi: '#38323e', baseDk: '#100d14',
    gold: '#d9a52a', skin: '#c9b8a0', skinDk: '#9a8a76',
    hatOut: '#0e0b14', hat: '#1c1426', hatHi: '#3a2c4c', hatDk: '#0f0a16',
    band: '#d9a52a', bandHi: '#ffe08a', hatGold: '#ffe08a',
  };
  const CUERVO_PAL = {
    out: '#0a1014', boot: '#141e24', bootHi: '#263640',
    cloth: '#1c2a32', clothHi: '#34505c', clothDk: '#101a20',
    base: '#2a2622', baseHi: '#48423c', baseDk: '#181512',
    gold: '#9fd0e0', skin: '#9ab0b0', skinDk: '#6e8484',
    hatOut: '#0a1014', hat: '#22303a', hatHi: '#3e5664', hatDk: '#141e24',
    band: '#7a8a92', bandHi: '#b0c4cc', hatGold: '#c8e4ec',
  };
  const VERDUGO_PAL = {
    out: '#0f0b0b', boot: '#1e1515', bootHi: '#362626',
    cloth: '#4a3a2a', clothHi: '#6e5840', clothDk: '#2a2018',
    base: '#26201c', baseHi: '#443a32', baseDk: '#14100e',
    gold: '#c9c0a8', skin: '#b89a78', skinDk: '#8a7056',
    hatOut: '#0f0b0b', hat: '#1a1412', hatHi: '#342a26', hatDk: '#0c0808',
    band: '#8a2a24', bandHi: '#c8403a', hatGold: '#e8d8b0',
  };
  // set completi: eroe + varianti banditi
  const HERO_SET = { pal: HERO_PAL, arm: buildArmSet('revolver', armPalette(HERO_PAL, 'hero')) };
  const BANDIT_BASES = {
    pistolero: PISTOLERO_BASE, melee: MELEE_BASE, cecchino: CECCHINO_BASE, dinamitardo: DINAMITARDO_BASE,
    bandolero: BANDOLERO_BASE, tiratore: TIRATORE_BASE,
    scudiero: SCUDIERO_BASE, piromane: PIROMANE_BASE, cavaliere: CAVALIERE_BASE,
  };
  const BANDIT_SETS = {};
  for (const type of Object.keys(BANDIT_DEFS)) {
    BANDIT_SETS[type] = [];
    const def = BANDIT_DEFS[type];
    for (const v of def.variants) {
      const P = variantPal(BANDIT_BASES[type], v);
      BANDIT_SETS[type].push({ pal: P, arm: buildArmSet(def.armKind, armPalette(P, type === 'melee' ? 'melee' : 'hero')) });
    }
  }
  const BOSS_SET = { pal: BOSS_PAL, arm: buildArmSet('revolver', armPalette(BOSS_PAL, 'hero')) };
  const BOSS_SETS = {
    jefe: BOSS_SET,
    reverendo: { pal: REVERENDO_PAL, arm: buildArmSet('revolver', armPalette(REVERENDO_PAL, 'hero')) },
    verdugo: { pal: VERDUGO_PAL, arm: buildArmSet('revolver', armPalette(VERDUGO_PAL, 'hero')) },
    cuervo: { pal: CUERVO_PAL, arm: buildArmSet('revolver', armPalette(CUERVO_PAL, 'hero')) },
  };

  // ---------------- effetti pre-renderizzati ----------------
  function makeFlashFrames() {
    const frames = [];
    const specs = [
      { fx: 11, fy: 5, vx: 3.2, vy: 11, wx: 4.6, wy: 2.3 },
      { fx: 9, fy: 4, vx: 2.6, vy: 9, wx: 3.6, wy: 1.9 },
      { fx: 7, fy: 3, vx: 2.0, vy: 6.5, wx: 2.8, wy: 1.5 },
    ];
    for (const s of specs) {
      const c = document.createElement('canvas'); c.width = 36 * RS; c.height = 30 * RS;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false; g.scale(RS, RS);
      // alone arancione
      diamond(g, 13, 15, s.fx + 1, '#e8761e');
      diamond(g, s.fx - 1, 15, s.fy, '#e8761e');
      diamond(g, 11, 15, 3, 13, '#f08a2a');
      // nucleo giallo
      diamond(g, 12, 15, s.fx - 2, '#ffd24a');
      diamond(g, s.fx - 2, 15, s.fy - 1, '#ffd24a');
      diamond(g, 11, 15, 1.5, 9, '#ffe36a');
      // bianco
      diamond(g, 11, 15, s.wx, '#fff6d0');
      diamond(g, 10, 15, s.wy, '#fff6d0');
      rect(g, 9, 14, 4, 3, '#ffffff');
      frames.push(c);
    }
    return frames;
  }

  function makeTumbleFrames() {
    const frames = [];
    for (let f = 0; f < 4; f++) {
      const c = document.createElement('canvas'); c.width = 22 * RS; c.height = 22 * RS;
      const g = c.getContext('2d');
      g.imageSmoothingEnabled = false; g.scale(RS, RS);
      const pts = [];
      const N = 20;
      for (let k = 0; k < N; k++) {
        const a = k / N * TAU + f * 0.5;
        const rad = 5.2 + 1.6 * Math.sin(k * 2.3 + f * 1.7);
        const px = 11 + Math.cos(a) * rad, py = 11 + Math.sin(a) * rad;
        pts.push([px, py]);
        rect(g, px, py, 2, 2, k % 3 === 0 ? '#e0bb7a' : (k % 3 === 1 ? '#b8863f' : '#8a6234'));
      }
      for (let k = 0; k < 7; k++) {
        const a = pts[k * 3 % N], b = pts[(k * 5 + 3 + f) % N];
        line(g, a[0], a[1], b[0], b[1], k % 2 ? '#a87a40' : '#8a6234', 1);
      }
      // centro intrecciato
      for (let k = 0; k < 5; k++) {
        const a = k / 5 * TAU + f * 0.8;
        rect(g, 11 + Math.cos(a) * 2.2, 11 + Math.sin(a) * 2.2, 1, 1, '#c79a56');
      }
      frames.push(c);
    }
    return frames;
  }

  const flashes = makeFlashFrames();
  const tumble = makeTumbleFrames();

  // cappello in volo (particella) disegnato con primitive
  function drawLooseHat(g, x, y, spin, flip, pal) {
    // flip: 0..1 schiacciamento per simulare la rotazione
    const rx = Math.round(8.5 * (1 - Math.abs(flip) * 0.55));
    const ry = 7;
    ell(g, x, y, rx + 1.2, ry + 1.2, pal.hatOut);
    ell(g, x, y, rx, ry - 0.8, pal.hat);
    ell(g, x - 1, y - 1, Math.max(1, rx - 3), ry - 3, pal.hatHi);
    ell(g, x, y, Math.max(1, rx * 0.55), Math.max(1, ry * 0.5), pal.hatOut);
    ell(g, x, y, Math.max(1, rx * 0.42), Math.max(1, ry * 0.4), pal.band);
    rect(g, x + Math.round(Math.sin(spin) * 2), y - 1, 2, 1, pal.hatGold);
  }

  Object.assign(ART, {
    flashes,
    tumble,
    drawLooseHat,
    HERO_SET,
    BANDIT_SETS,
    BANDIT_DEFS,
    BOSS_SET,
    BOSS_SETS,
    HERO_PAL,
    BOSS_PAL,
    REVERENDO_PAL,
    CUERVO_PAL,
    TORO_PAL,
    BRUTE_PAL,
    DOG_PAL,
    WOLF_PAL,
    WHITE_PAL,
    GHOST_PAL,
    makeHeroSet: function (pal) { return { pal: pal, arm: buildArmSet('revolver', armPalette(pal, 'hero')) }; },
  });
})();
