# Inventario: disegni a codice e animazioni (26/12/2026)

Metodo: lettura del codice, più un conteggio nel gioco (56 stanze sui 4 piani, boss compresi) di quali funzioni disegnano davvero forme a codice.

## 1. A codice e visibile giocando

| Cosa | Dove | Oggi |
|---|---|---|
| Lampo dello sparo, eroe e nemici | `drawPlayer`, `drawEntity` (`js/render.js`), `ART.muzzleFlash` (`js/sprites.js`) | linee sottili, stonano con i pixel |
| Proiettile nemico e scia | `drawBullets` | mappa di pixel ruotata |
| Scie dei colpi con oggetti, scossa | `drawShotTrail`, `pixelBolt` (`js/item-art.js`) | quadretti e linee |
| Fendente del machete | `drawBlade` | mezzaluna calcolata |
| Bossoli, fumo, scintille, anelli, foglie | `drawGroundFx`, `drawParticles` | rettangoli, ellissi, cerchi |
| Comparsa dei nemici | `drawSpawnWarn` | ellisse e riquadro con "!" |
| Scudo: riflesso, parata, rottura | `drawEntity` | linee, anelli, schegge |
| Stelle da stordito, aure di fase ed élite, stella élite | `drawEntity` | rettangoli ed ellissi |
| Dinamite che cade | `drawStrikes` | rettangoli |
| Bruciatura sotto il fuoco | `drawFires` | ellissi (le fiamme sono sprite) |
| Segni a terra, bottiglia rotta | `ART.mark`, `drawRubble` | rettangoli |
| Danni ad arredi e pareti di legno | `drawDamage`, `drawCoverProp` | fori e linee |
| Crepa del muro segreto | `drawCrack` | linee e luce |
| Luce delle porte, assi delle porte chiuse | `drawDoor`, `drawThinDoor`, `boardDoor` | strisce |
| Cappello che vola | `ART.drawLooseHat` (`js/scenery.js`) | mappa di pixel |
| Mano dell'eroe | `drawSpriteArm` (`js/sprites.js`) | 5-6 rettangoli |
| Aloni di cuori, munizioni, forzieri, oggetti | `drawPickups`, `drawChest`, `drawPedestal` | ellissi |
| Linee di mira e aree di pericolo | `drawTelegraphs`, `drawStrikes`, `drawCannonAim` | linee tratteggiate lisce |
| Fondo delle stanze: bordi, dirupi, segno dell'arena | `paintPits`, `paintArenaMark`, `massTop`, `gorge.js` | misto sprite e codice |
| HUD, minimappa, mappa, schermate | `js/ui.js`, `js/game.js` | pannelli a codice, icone sprite |

## 2. A codice ma solo di riserva

Compare solo se il PNG manca o con una skin (nascoste): `js/art-chars.js`, `js/chars.js`, quasi tutti i `PROP_PAINTERS`, forzieri, porte, tavoli e carri rovesciati, molotov, bomba, cuore, munizioni, esplosione, arredi del rifugio. Si può togliere, ma le skin usano ancora i personaggi a codice: prima va deciso se tenerle.

## 3. Animazioni

| Chi | Fotogrammi |
|---|---|
| Eroe | fermo 8 (5 al secondo), passo 8, sparo 3 (solo da fermo), capriola 4, morte 10 |
| Nemici | fermo 8, passo 8, colpito 2, attacco 2-8 (dove si trattiene, gli ultimi 2-4 in ciclo), morte 10 |
| Boss | da 4 a 12 per foglio, fermo a 7 al secondo |
| Cane | fogli vecchi, sistema a parte (`js/foes.js`) |
| Mercante (riferimento) | 26 fotogrammi, 8 al secondo, tre azioni |
| Abitanti del rifugio | 1 fotogramma che sale e scende |
| Porte, forzieri | 2 disegni, cambio secco |
| Tavoli, casse, barili | cambio secco da intero a rovesciato o rotto |

Perché sembrano a scatti:

1. **Nessun passaggio fra una mossa e l'altra**: fermo, passo, sparo, colpito e le tre viste si scambiano nello stesso istante.
2. **Mosse che mancano all'eroe**: colpito, ricarica (si vede solo dai proiettili attorno), sparo camminando, partenza e frenata, uso dell'oggetto.
3. **Pochi fotogrammi nei gesti veloci**: capriola 4 pose in 0,32 s, colpito 2.
4. **Deformazioni a codice sopra gli sprite** (`procTransform`): allungano, schiacciano e inclinano i fotogrammi, e i pixel si sformano.
5. **Il mondo scatta**: porte, forzieri, tavoli, rotture.

I generatori di eroe e nemici (`anim.js`, `uomo.js` in `noonfire-arte/`) calcolano fermo e passo da una fase continua: portarli da 8 a 16 fotogrammi dovrebbe costare poco (da provare; vanno adattate le tabelle `PASSO_DY` e `MOVES` in `js/sprites.js`). Le mosse nuove vanno invece disegnate.

Peso: `assets/sprites` è 10,9 MB, `dist/` 14 MB. Da tenere d'occhio per i portali.
