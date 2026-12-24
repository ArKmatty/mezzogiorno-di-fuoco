'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - icons.js
   Icone 13x13 dei potenziamenti (carte e avvisi), disegnate a punti.
   K contorno · W chiaro · Y oro · O arancio · R rosso · S acciaio
   D acciaio scuro · B cuoio · L cuoio chiaro · G verde · A azzurro
   ============================================================ */
const UP_ICON_PAL = { K: '#0d0706', W: '#fff6d8', Y: '#ffd24a', O: '#ff8a2a', k: '#2a1a12', h: '#f0d48a', b: '#c4963f', d: '#8a6428', i: '#9a8c7c', R: '#e0433f', S: '#c9d4e0', D: '#6f7d8c', B: '#8a5a30', L: '#c98f4e', G: '#73d68a', A: '#8fd0e0' };
const UP_ICONS = {
  cuore: ['.............', '..KKK...KKK..', '.KRRRK.KRRRK.', 'KRWWRRKRRRRRK', 'KRWRRRRRRRRRK', 'KRRRRRRRRRRRK', '.KRRRRRRRRRK.', '..KRRRRRRRK..', '...KRRRRRK...', '....KRRRK....', '.....KRK.....', '......K......', '.............'],
  grilletto: ['.............', 'KKKKKKKKKKKK.', 'KSSSSSSSSSSSK', 'KDDDDDDDDDDDK', '.KKKKDKKKKKK.', '....KDK.Y....', '..K.KDKY..K..', '.KYKKDK..K...', '..KYBBBK.....', '...KBBBK.....', '...KBBBBK....', '....KKKKK....', '.............'],
  ricarica: ['.............', '....KKKK.....', '..KKAAAAKK.K.', '.KAAKKKKAAKAK', '.KAK....KAAAK', 'KAK..KK..KAAK', 'KAK.KYYK.KKKK', 'KAK.KYYK.....', 'KAK..KK..KAK.', '.KAK....KAAK.', '.KAAKKKKAAK..', '..KKAAAAKK...', '....KKKK.....'],
  stivali: ['.............', '..KKKKKK.....', '..KLLLLK.....', '..KBBBBK.....', '..KBBBBK.....', '..KBBBBK.....', '..KBBBBKKK...', '..KBBBBBBBKK.', '..KBBBBBBBBBK', '..KKKKKKKKKKK', '..KDDK..KDDKY', '..KKKK..KKKYY', '..........Y.Y'],
  schivata: ['.............', '.........KKK.', '......KKKGGK.', '....KKGGGGGK.', '...KGGWGGGK..', '..KGGWGGGK...', '.KGGWGGGK....', '.KGWGGGK.....', '.KWGGKK......', 'KWKKK........', 'WK...........', 'K............', '.............'],
  calibro: ['.............', '.....KKK.....', '....KOOOK....', '...KOWOOOK...', '...KOWOOOK...', '...KOOOOOK...', '...KKKKKKK...', '...KYWYYYK...', '...KYWYYYK...', '...KYWYYYK...', '...KYYYYYK...', '..KKKKKKKKK..', '.............'],
  perforante: ['.............', '......KK.....', '......KSK....', '.....KSSSK...', 'KKKKKKSSSSK..', 'KYYYYKWWSSSK.', 'KOOOOKSSSSSSK', 'KYYYYKSSSSSK.', 'KKKKKKDDSSK..', '.....KDDDK...', '......KDK....', '......KK.....', '.............'],
  mira: ['......Y......', '....KKYKK....', '..KKAAYAAKK..', '..KA..Y..AK..', '.KA.......AK.', '.KA...R...AK.', 'YYYY.RWR.YYYY', '.KA...R...AK.', '.KA.......AK.', '..KA..Y..AK..', '..KKAAYAAKK..', '....KKYKK....', '......Y......'],
  sangue: ['......K......', '.....KAK.....', '.....KAK.....', '....KAAAK....', '...KAWAAAK...', '...KAWAAAK...', '..KAWAAAAAK..', '..KAWAAAAAK..', '..KAAAAAAAK..', '..KAAAAAAAK..', '...KAAAAAK...', '....KKKKK....', '.............'],
  frenesia: ['.............', '......KK.....', '.....KRK.....', '....KRRK.K...', '...KRORKKRK..', '..KRROORRRK..', '.KRROOOORRRK.', '.KRROOYOORRK.', '.KRROYYYORRK.', '.KRROYWYORRK.', '..KRROWORRK..', '...KKRRRKK...', '.....KKK.....'],
  riflesso: ['.............', '.......KKKK..', '......KYYYK..', '.....KYYYK...', '....KYWYK....', '...KYWYKKKK..', '..KYYYYYYYK..', '..KKKKWYYK...', '.....KYYK....', '....KYYK.....', '....KYK......', '...KYK.......', '...KK........'],
  fortuna: ['.............', '....KKKKK....', '..KKYYYYYKK..', '.KYYKKKKKYYK.', '.KYK.....KYK.', 'KYWK.....KYYK', 'KYYK.....KYYK', 'KYKK.....KKYK', 'KYYK.....KYYK', '.KYK.....KYK.', 'KKYKK...KKYKK', 'KYYYK...KYYYK', 'KKKKK...KKKKK'],
  rimbalzo: ['.............', 'DDDDDDDDDDDDD', 'KKKKKKKKKKKKK', '......W......', '.....W.W.....', '....A...A....', '....A...A....', '...A.....A...', '..A......KKK.', '..A.....KYYYK', '.A......KYWYK', '.A......KYYYK', '.........KKK.'],
  ultimo: ['.............', '...KKKKKKK...', '..KDDDDDDDK..', '.KDDKDDDKDDK.', 'KDDKRKDKKKDDK', 'KDDDKDDKKKDDK', 'KDKKDDDDDKKDK', 'KDKKDDKDDKKDK', 'KDDDDDDDDDDDK', '.KDDKKDKKDDK.', '..KDKKDKKDK..', '...KDDDDDK...', '....KKKKK....'],
  tuffo: ['.............', '....GGGGG....', '..GG.....GG..', '.G.........G.', '.G..KKKK....G', 'G..KSSSSKKK.G', 'G..KDDDDSSSKG', 'G...KKDKKKK.G', 'G....KBBK....', '.G...KBBK.G..', '.G...KKKK.GG.', '..GG.....GGG.', '....GGGG.....'],
  fuoco: ['.....K.......', '....KOK..K...', '....KOOKKOK..', '...KOOOOOOK..', '..KOOYYOOOK..', '..KOYYYYYOK..', '..KOYWWWYOK..', '..KKKKKKKKK..', '...KSSSSSK...', '...KSWSSSK...', '...KDDDDDK...', '...KYYYYYK...', '...KKKKKKK...'],
  lazo: ['.............', '....KKKKK....', '..KKLLLLLKK..', '.KLLKKKKKLLK.', 'KLLK.....KLLK', 'KLK.......KLK', 'KLLK.....KLLK', '.KLLKKKKKLLK.', '..KKLLLLLKK..', '....KKLKK....', '.....KLK.....', '....KLLK.....', '....KKK......'],
  dinamite: ['.........Y.Y.', '..........O..', '.........KY.Y', '........K....', '..KKKKKKK....', '..KRWRKRRK...', '..KRWRKRRK...', '..KLLLLLLK...', '..KRRRKRRK...', '..KRRRKRRK...', '..KLLLLLLK...', '..KRRRKRRK...', '..KKKKKKKK...'],
  chiave: ['.............', '..KKKK.......', '.KYYYYK......', 'KYWKKYYK.....', 'KYK..KYKKKKKK', 'KYK..KYYYYYYK', 'KYYKKYYKKYKYK', '.KYYYYK..KKKK', '..KKKK.......', '.............', '.............', '.............', '.............'],
  lucchetto: ['.............', '....kkkkk....', '...kiiiiik...', '..kikkkkkik..', '..kik...kik..', '..kik...kik..', '.kkkkkkkkkkk.', '.khhhhhhhhdk.', '.khbbbkbbbdk.', '.khbbkkkbbdk.', '.khbbbkbbbdk.', '.kdddddddddk.', '.kkkkkkkkkkk.'],
  // carte delle stanze evento
  carta: ['..KKKKKKKKK..', '..KRRRRRRRK..', '..KRYRRRYRK..', '..KRRRYRRRK..', '..KRRYWYRRK..', '..KRYWWWYRK..', '..KRRYWYRRK..', '..KRRRYRRRK..', '..KRYRRRYRK..', '..KRRRRRRRK..', '..KKKKKKKKK..', '.............', '.............'],
  goccia: ['......K......', '.....KRK.....', '.....KRK.....', '....KRRRK....', '...KRWRRRK...', '...KRWRRRK...', '..KRWRRRRRK..', '..KRRRRRRRK..', '..KRRRRRRRK..', '...KRRRRRK...', '....KKKKK....', '.............', '.............'],
  moneta: ['.............', '....KKKKK....', '..KKYYYYYKK..', '..KYWWYYYYK..', '.KYWYKKKYYYK.', '.KYWKYYYYYYK.', '.KYYKYYYYYYK.', '.KYYKYYYYYYK.', '.KYYYKKKYYYK.', '..KYYYYYYYK..', '..KKYYYYYKK..', '....KKKKK....', '.............'],
};
// cx,cy = centro; sc = lato di un punto. Restituisce false se l'icona non c'e.
function drawUpIcon(g, id, cx, cy, sc) {
  if (typeof SCENERY !== 'undefined' && SCENERY.has('icon_' + id)) {
    const s = SCENERY.size('icon_' + id), side = 13 * sc;
    return SCENERY.centred(g, 'icon_' + id, cx, cy, (s[0] * side) / Math.max(s[0], s[1]));
  }
  const rows = UP_ICONS[id];
  if (!rows) return false;
  const x0 = Math.round(cx - 6.5 * sc), y0 = Math.round(cy - 6.5 * sc);
  for (let y = 0; y < rows.length; y++) {
    for (let x = 0; x < rows[y].length; x++) {
      const col = UP_ICON_PAL[rows[y][x]];
      if (col) ART.rect(g, x0 + x * sc, y0 + y * sc, sc, sc, col);
    }
  }
  return true;
}
