# Handoff (26/12/2026)

**Obiettivo:** portare Noonfire sui portali (CrazyGames, itch.io) come roguelite che si ha voglia di rigiocare.

Si lavora su un worktree e si pubblica con `git push origin HEAD:main`. Come verificare: i quattro comandi in `CLAUDE.md`; per guardare, `index.html?debug` (`window.__mdf`). Sorgenti dei disegni in `~/.claude/noonfire-arte/`.

## Stato adesso

**Machete pubblicato su `main`**, con i quattro punti corretti; da provare giocando (portata 52, angolo della lama a riposo). Si lavora nel worktree `~/.freebuff/worktrees/3f96f49c/7f82e5c5342615d5ed6131e9fdc926e18f642b698b07127a`.

- Portata 40 → 52 (`js/data.js`).
- Banner, numeri volanti e insegne erano scritti a 1-3 px (`glyphPass` in `js/art.js`): c'era da prima del machete.
- Rifugio: senza corsa `gunName` usa `SAVE.primary`.
- Impugnatura: pugno al posto del calcio della pistola, lama alzata a riposo (`js/sprites.js`).

## Da fare

1. Art design (rapporto in `docs/analisi-art-design.md`, figure nella cartella omonima, non in un commit). Fatte e pubblicate le correzioni 3.1, 7.2, 5.4, 5.3, 6.1, 5.5, 3.3 (contorno solo dopo un colpo; il lampo bianco è rimasto). Fatto e pubblicato anche 5.1 (fuoco a lingue su bruciatura, in `drawFires`). 1.3 (dischi piatti) fatto e pubblicato. 2.1 (lampo, fumo e colpo dalla punta dell'arma: `ART.heroTip` in `js/sprites.js`, `gunTip` in `js/engine.js`) fatto e pubblicato. 4.1 cima dei blocchi fatto e pubblicato (`massTop` in `js/art-room.js`, versione tenue). 3.2 (bordo chiaro sui nemici) chiuso senza modifiche: l'utente ha visto la prova e non lo vuole. In 5.5 l'annuncio "le fiamme" del Reverendo è rimasto.
2. 1.1 parete della missione fatta e pubblicata (400x300, immagine generata dall'utente, tutta terracotta; sorgenti in `noonfire-arte/stanze/parete_missione/`, `conv.py`). Nel rapporto restano 4.3 crepa, 5.2 proiettili per boss, 4.2 arene uniche (serve l'ok).
3. Passo 2 delle armi primarie: derringer.

## Segnalazioni dell'utente dal gioco (26/12)

Schermate in `~/.claude/noonfire-arte/segnalazioni-2026-12-26/`.

1. Arredi quasi tutti in piedi, di fronte: sembrano finti e messi a caso. Vuole un'atmosfera alla Enter the Gungeon (`3-riferimento-gungeon`). Tocca le regole attuali degli arredi in `CLAUDE.md`: ridiscuterle con lui.
2. Le stanze sembrano recintate.
3. Linea verticale nella tempesta: corretta (`drawFog` in `js/render.js`, centro della nebbia agganciato ai pixel).
4. Il negozio è di gran lunga la cosa fatta meglio (animazione e stile): prenderlo come riferimento.
5. Vuole animazioni più lineari e progressive (da chiarire quali).

**In attesa di ok (punti 1 e 2):** bozza di saloon alla Gungeon in `docs/stanza-gungeon/confronto.png` (non in un commit), sorgente `noonfire-arte/stanze/gungeon/bozza.js` (solo sfondo, arredi finti; non e' nel gioco). Stessa bozza nella Gola: `docs/stanza-gungeon/confronto_gola.png` (`gola.js`). Attenzione: il binario disegnato somiglia al pericolo dei carrelli, se si approva va cambiato con una pista di terra o usato solo nelle stanze coi carrelli. Regole proposte: niente cornici dorate, blocchi con facciata alta 40 unita' (stesso ingombro), zoccolo ai muri, tappeto che divide il pavimento, arredi visti dall'alto e appoggiati a qualcosa.

**Stile approvato (26/12)**, con la Gola ritoccata (`docs/stanza-gungeon/gola_dopo.png`). I 4 disegni generati sono convertiti (`noonfire-arte/stanze/gungeon/`: `sorgenti/`, `converti.py`, `pezzi/`; scelto `carrello_a`) e provati in `docs/stanza-gungeon/gola_disegni.png`: manca l'ok dell'utente. Poi si montano saloon e Gola; pista di terra al posto del binario dove non ci sono carrelli.

## Armi primarie

Progetto approvato in `docs/superpowers/specs/2026-12-25-armi-primarie-design.md` (provviste per corsa scartate dall'utente). Passo 1 (schede di Roco, machete in `js/melee.js`, `DATA.PRIMARIES`) fatto; poi derringer, poi tomahawk.

Bot (36 semi, `natural`): revolver identico a prima (piano 1,67); machete 1,67 con portata 52 (era 1,19 con 40), 0 vittorie; il bot combatte male da vicino.

## Contenuti oggi

4 piani, 5 boss, 26 potenziamenti, 16 sinergie, 8 oggetti attivabili, 8 armi (2 primarie, 6 secondarie), 4 modificatori di corsa, 35 forme di stanza più quelle grandi e le arene. Tutti i boss sono animati, meccaniche per luogo pubblicate (campana al Paese, carrelli nella Gola, ceri al Confine, cannoni alla Frontiera).

## Altri punti aperti

- Da provare giocando: animazioni dei boss, meccaniche per luogo (suono della campana compreso), campioni audio, leggibilità di mira e colpi in movimento, barre vita in stanze affollate. Se il gioco diventa troppo facile: `GIMMICK.bellStun` e `bellCD`.
- SDK di CrazyGames (dopo il rifugio).
- Minori: ritratti veri nei dialoghi; skin (nascoste, disegno vecchio); sfida del giorno (nascosta, serve un seed pulito).

## Parere sullo stato del gioco

Basato su codice, scene ferme e bot: ipotesi da controllare giocando. La grafica è il punto più forte; il combattimento ha una base completa; il punto debole è il motivo per tornare. Aiuterebbero potenziamenti che cambiano il modo di giocare, più attacchi dei boss e altre scelte che pesino a ogni corsa.

## Note tecniche

- Boss: fogli in `noonfire-arte/<boss>/` (l'ultimo è `cuervo/`: `cuervo.js`, `gif.js`, `esporta.js`, da lanciare in `noonfire-arte/`; `genera.py` non va rilanciato). Montaggio: `ART.animatedBoss` e `drawJefe` in `js/sprites.js`, `FALLS` in `js/render.js`.
- Braccia in codice: le ossa seguono la distanza della mano (richiesta dell'utente). El Jefe ha ancora ossa fisse e il Verdugo forse piega in dentro: sistemare se lo chiede.
- Meccaniche: sorgente dei disegni in `noonfire-arte/stanze/meccaniche/m.py`.
- Prova nel gioco: serve un server http (con `file://` manca `window.__mdf`); `m.render(1.3)` sempre con il tempo.
