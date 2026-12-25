# Handoff (25/12/2026)

**Obiettivo:** portare Noonfire sui portali (CrazyGames, itch.io) come roguelite che si ha voglia di rigiocare.

Si lavora su un worktree e si pubblica con `git push origin HEAD:main`. Come verificare: i quattro comandi in `CLAUDE.md`; per guardare, `index.html?debug` (`window.__mdf`). Sorgenti dei disegni in `~/.claude/noonfire-arte/`.

## Stato adesso

**Il machete è fatto ma NON pubblicato:** commit locale "Rifugio: arma primaria a scelta da Roco e il machete" sul ramo `freebuff/gioco-web-rogue-like-western`, worktree `~/.freebuff/worktrees/3f96f49c/7f82e5c5342615d5ed6131e9fdc926e18f642b698b07127a`. La nuova chat va aperta su questa cartella. Test (17 + 61) e build a posto.

L'utente l'ha provato: **il machete è figo, aggiunge difficoltà, forse troppa.** Poi ha chiesto di non fare nulla in quella chat.

## Da fare (segnalato dall'utente, niente ancora toccato)

1. **Difficoltà del machete:** secondo l'utente il limite è la portata più che il danno. Oggi `reach: 40` in `js/data.js` (`WEAPONS.machete`).
2. **Font rotto nei banner:** a inizio piano la scritta "PIANO 1 - LA FRONTIERA" è minuscola dentro un banner rosso molto grande (sotto, "Ingresso - Trova il boss" è normale). Screenshot dell'utente. Causa non cercata: verificare anche se c'era già prima del machete e gli altri banner.
3. **Rifugio:** dopo aver cambiato arma l'eroe nella lobby impugna ancora la pistola. Ipotesi: `gunName` in `js/sprites.js` legge l'arma da `G.player`, non da `SAVE.primary`.
4. **Impugnatura:** il machete non è tenuto come un machete. Ipotesi: in `js/sprites.js` (`drawSpriteArm`) sopra la mano dell'eroe si disegna ancora il calcio del revolver, e la lama punta come una canna. Mostrare il prima/dopo all'utente.

Quando l'utente è contento: push su `main`.

## Armi primarie

Progetto approvato in `docs/superpowers/specs/2026-12-25-armi-primarie-design.md` (provviste per corsa scartate dall'utente). Passo 1 (schede di Roco, machete in `js/melee.js`, `DATA.PRIMARIES`) da rifinire con i punti sopra; poi derringer, poi tomahawk.

Bot (36 semi, `natural`): revolver identico a prima (piano 1,67); machete 1,22 e 0 vittorie, ma il bot combatte male da vicino.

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
