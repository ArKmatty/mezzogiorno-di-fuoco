# Noonfire

@HANDOFF.md

Roguelite western in JavaScript e canvas. Script classici in ordine, senza bundler né dipendenze.

## Prima di dire "fatto"

```
node tests/run-tests.js
node tests/game-tests.js        # 40 s; --part 1/4 ... 4/4 insieme: circa 20 s
node scripts/build.js          # rigenera dist/, che è la cartella pubblicata
node scripts/build.js --check
```

A lavoro finito, con test e build a posto: commit e push su `main` subito, senza chiedere conferma, poi dirlo.

- File JS nuovo o rimosso: aggiorna `index.html` e gli elenchi di file in `tests/game-tests.js` e `scripts/playtest.js`.
- Testi a schermo: si scrivono in italiano nel codice; aggiungi la traduzione in `js/i18n.js`. La lingua predefinita è l'inglese.
- PNG nuovo in `assets/sprites/`: registralo in `scripts/sprites.js` (e in `js/scenery.js` se è un arredo o una texture), poi `node scripts/sprites.js`. Non modificare `js/sprite-manifest.js` a mano.
- Guarda il risultato nel gioco: `index.html?debug` espone `window.__mdf` (avvio, teletrasporto, aggiornamento, disegno).

## Modello e consumo

All'inizio di un lavoro, se il modello in uso non e' quello adatto, consiglialo in una riga (lo cambia l'utente): **Opus medio** per codice difficile (stanze, meccaniche, bug ostinati), **Sonnet low** per montaggi, prove e passi gia' collaudati; **Sonnet medium** per disegni e ritocchi, dove va guardato il risultato. Non serve salire a high o max (Sonnet high consuma quanto Opus medio). Con la chat lunga o piena di immagini, consiglia una chat nuova.

Per capire il codice consulta prima la mappa in `graphify-out/` (`graphify query "domanda"`, `graphify def NOME`, `graphify callers NOME`) invece di leggere interi file; per una stringa precisa basta la ricerca di testo. La mappa e' locale e puo' essere vecchia: `graphify update .` la aggiorna senza costi.

Arredi: i sorgenti degli ultimi disegni da script stanno in `~/.claude/noonfire-arte/stanze/` (`muretti2/muri.js`, `piatti/p.js` poi `crepe.js`, `missione/m.js`). Non applicare un passaggio di colore automatico a tutti gli arredi: provato e scartato, la coerenza si fa nel disegno.

## Stanze

Le forme sono griglie 13x7 (o multipli) in `DATA.SHAPES`, `js/data.js`; la legenda delle lettere è sopra l'elenco. Davanti alle porte deve restare libero. Ogni 13x7 celle è una casella della mappa con le sue porte (colonne 6 e 19, righe 3 e 10): le stanze grandi stanno in `DATA.BIG_SHAPES`, divise per misura. Le porte si chiamano `N` `E` `S` `W` e, sulla seconda casella del muro, `N1` `E1` `S1` `W1` (`js/floorgen.js`). Una stanza a L è una 2x2 con `cut` `SW` o `SE`: la casella mancante si disegna con `~` in basso a sinistra. Il dirupo (`V`) ferma i piedi ma non colpi e vista: un controllo di movimento usa `hitCollider(x, y, r, true)`.

## Arredi

Pochi pezzi per stanza (di solito 4-6), simmetrici o a specchio, mai per riempire: le arene dei boss e le stanze segrete sono griglie in `DATA.ARENAS`. I disegni sono `assets/sprites/arr_<ruolo>_<posto>_<int|est>.png`, visti di fronte, con 1 pixel del file = 2 del canvas come muri e pavimenti e i colori del posto; se manca il più preciso vale il più generico. Si disegnano da `js/scenery.js` (`covers`, `ROLE`), sempre alla loro misura. L'ombra degli arredi e' la loro sagoma spostata in basso a destra (`cast` in `js/scenery.js`), come quella di muri e blocchi (`ART.shadowBox`); `ART.shadow` (ellisse) e' per personaggi e oggetti. Niente travi, filetti o borchie lungo i bordi delle stanze: sembrano una recinzione. Niente ombre scritte a mano altrove; fa eccezione la bottega.

Stile approvato: ombreggiato, con volume (bordo chiaro in alto a sinistra, ombra sotto), contorno bruno scuro e misure del file invariate. L'eroe ha contorno e contrasto in più. Metodo migliore per i pezzi nuovi: immagine generata (la incolla l'utente in chat), convertita in pixel e ripulita; i pezzi squadrati vanno bene anche a mano in Aseprite (plugin `aseprite-ai-artist`) e quelli gia' fatti restano; le superfici grandi e ruvide (pareti) vengono peggio così: la parete del forte resta quella di prima. Ogni disegno nuovo si mostra accanto al vecchio prima di montarlo. I sorgenti stanno fuori dal progetto, in `~/.claude/noonfire-arte/stanze/`: non rilanciare `set.js ... scrivi` né `aseprite/monta.js`, sovrascrivono o ritoccano due volte i disegni attuali.

Ridisegnati così: tavolo, sedia, barile, muretti del forte, baule, cassa, abbeveratoio, panca di missione, altare, rastrelliera, muretti di missione, fieno, sassi, carrello (questi tre e i muretti del forte disegnati da script), cactus (quest'ultimo partito da un'immagine generata, convertita e ripulita: e' il metodo che rende di piu').

Gola (`js/gorge.js`, stile alla Gungeon approvato): pareti di roccia, massi con la parete alta, imbocco di miniera e varchi con palizzata, pista battuta fra le porte, casse e barili visti dall'alto; niente cornici dorate. I pezzi sono `arr_gola_*`, `arr_*_gola`, fatti da `~/.claude/noonfire-arte/stanze/gungeon/esporta.py`. I massi si tagliano o si ripetono a misura (`runs`), mai in scala. E' il modello per gli altri luoghi, che per ora hanno gli arredi di fronte.

## Meccaniche dei luoghi

`js/gimmicks.js`: campana, carrelli, ceri, cannone. Sono pericoli della stanza (`room.hazard`, scelti in `pickHazard` da `DATA.PLACE_HAZARDS`); i numeri stanno in `GIMMICK`. Se non trovano posto la stanza resta senza. I colpi arrivano da `damageProp(pr, dmg, ang, foe)`: quelli dei banditi (`foe`) non suonano la campana e non accendono il cannone.

## Oggetti e sinergie

Nomi e coppie stanno in `js/data.js`, gli effetti sui colpi in `js/items.js`, gli oggetti attivabili (tasto destro) in `js/actives.js`, il disegno in `js/item-art.js`. Un colpo del giocatore nasce sempre da `pushShot`, così gli effetti si sommano da soli. Ogni sinergia ha la sua prova in `tests/game-tests.js`.

## Armi primarie

`DATA.PRIMARIES` (`js/data.js`), comprate e scelte da Roco, salvate in `SAVE.primaries` e `SAVE.primary`; mai in `SAVE.unlocked`, che riempie le casse. L'arma in uso si legge con `primDef(p)`. Il fendente sta in `js/melee.js`: gli oggetti nati per i proiettili hanno li' un effetto loro. Mirino e Ultimo colpo scattano ogni 6 colpi (`p.sixN`) con le primarie diverse dal revolver. Bot: `--primary machete`; `--from N` divide i semi in piu' processi.

## Audio

Tutto passa da `Sfx.play(nome, x)` (`js/audio.js`): `x` e' la posizione nel mondo di chi suona e serve per i suoni dei nemici e del mondo. Un suono nuovo va in `SOUNDS` o `SAMPLE_MAP` e in `MIX` (gruppo e guadagno); bus, precedenza e limiti stanno in `GROUPS`. I livelli si tarano con `~/.claude/noonfire-arte/audio/misura.js`, non a occhio. Niente musica registrata su Content ID.

Il suono di mira dei nemici e' stato tolto apposta (in stanze affollate era un caos): non rimetterlo. Campioni nuovi solo CC0 e approvati all'ascolto prima di montarli, con la fonte in `assets/audio/SOURCES.md`.

## Portali (CrazyGames, itch.io)

- Salvataggio nuovo: `Gioca` porta subito alla stanza 1, con oggetto e consigli a terra; il rifugio si apre alla prima corsa finita (`SAVE.finished`).
- Skin e sfida del giorno sono nascoste, non cancellate: le skin non hanno le animazioni nuove, la sfida non era riproducibile (serve un seed pulito).
- Il gioco sta in un iframe (focus al clic) e tace fuori focus. Il gancio `?debug` viene tolto da `dist/` in `scripts/build.js`.
- Resta da fare: SDK di CrazyGames.

## Bilanciamento

`node scripts/playtest.js --seeds 36 --suite natural` prima e dopo la modifica. Il bot serve a confrontare due versioni, non a dire se il gioco è difficile per una persona.

## Non toccare

La chiave di salvataggio `mdf_save_v3`: cambiarla cancella i progressi dei giocatori.
