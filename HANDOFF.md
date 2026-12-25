# Handoff (25/12/2026)

**Obiettivo:** portare Noonfire sui portali (CrazyGames, itch.io) come roguelite che si ha voglia di rigiocare.

Si lavora su un worktree e si pubblica con `git push origin HEAD:main`. Come verificare: i quattro comandi in `CLAUDE.md`; per guardare, `index.html?debug` (`window.__mdf`). Sorgenti dei disegni in `~/.claude/noonfire-arte/`.

## Fatto di recente

- Audio, ostacoli per i portali, stanze con forme vere, arredi, interfaccia, animazioni dei nemici comuni.
- El Toro a fotogrammi (mosse, cambio fase, caduta), braccia dal disegno originale.
- El Jefe a fotogrammi: tutte le mosse, cambio fase e caduta. Guardato in scene ferme (`?debug`), non giocando.
- Mira, reticolo, colpi nemici, detriti, piedistallo, lucchetto, cartucce sotto l'eroe, stella elite, barra vita sopra il cappello.

## Contenuti oggi

4 piani, 5 boss, 26 potenziamenti, 16 sinergie, 8 oggetti attivabili, 7 armi (6 secondarie), 4 modificatori di corsa, 35 forme di stanza più quelle grandi e le arene.

## Punti aperti

In ordine di importanza:

1. **Boss senza le animazioni nuove:** montati El Jefe (`jefe.js` + `esporta6.js`) ed El Toro (`noonfire-arte/toro/`: `toro.js`, `esporta.js`, `gif.js`); scelta del fotogramma in `ART.jefePose`, comune ai due (`js/sprites.js`). Il Toro è stato guardato in scene ferme, non giocando. Montato anche Il Reverendo (revolver e libro, scatto in fumo), guardato in scene ferme. Restano Verdugo e Cuervo. Si fanno uno alla volta: anteprima GIF, ok dell'utente, montaggio.
2. **Piani diversi solo nell'aspetto:** manca una meccanica per piano (carrelli nella gola, cannoni al forte).
3. **Rifugio povero:** acquisti e nuove armi primarie, anche corpo a corpo.
4. SDK di CrazyGames.
5. Da controllare giocando: campioni audio (mai confermati a orecchio), leggibilità di mira e colpi in movimento, barre vita in stanze affollate.
6. Minori: ritratti veri nei dialoghi; skin (nascoste, disegno vecchio); sfida del giorno (nascosta, serve un seed pulito).

## Parere sullo stato del gioco

Basato su codice, scene ferme e bot, non su partite vere: va preso come ipotesi da controllare giocando.

- **Grafica:** il punto più forte. Ambiente, arredi, interfaccia e nemici comuni stanno insieme. Stona quello che è rimasto a codice, boss per primi.
- **Combattimento:** base completa (capriola, ripari, barili, esplosioni, nemici con ruoli diversi, segnali di attacco). Non so dire se si sente bene al mouse.
- **Loop:** stanza, bottino, mappa, boss, bottega è chiaro e standard. Manca una scelta che pesi a ogni corsa oltre a quale potenziamento prendere.
- **Profondità:** discreta per un gioco da portale. Temo che dopo poche ore si sia visto tutto: aiuterebbero più potenziamenti che cambiano il modo di giocare (non solo numeri), più attacchi dei boss e una meccanica per piano.
- **Motivo per tornare:** il punto debole. Si sbloccano 3 armi e qualche contratto; poi il rifugio dà poco.
- **Difficoltà:** il bot (36 semi, `natural`) arriva in media al piano 1,33 e non vince mai. Serve a confrontare versioni, non dice se è difficile per una persona.

## Come continuare

Proposta: **boss animati → meccaniche per piano → rifugio → SDK**.

**Prossimo passo: ok dell'utente su `docs/ui-proposta/verdugo.gif`, poi montaggio** (poi il Cuervo). Sorgenti in `noonfire-arte/verdugo/` (`verdugo.js`, `gif.js`; manca `esporta.js`). Scelte nuove da confermare: scure al posto del machete, revolver nell'altra mano, anello = schianto della scure.
- Al montaggio: fogli 160x128 con piedi a 112 (caduta 220x140, perno 92,128), `blitFrame` e `FALLS` con queste misure; togliere il machete di `foes.js` sul boss.
- Modello più recente: `noonfire-arte/reverendo/` (`reverendo.js`, `gif.js`, `esporta.js`, da lanciare in `noonfire-arte/`).
- Braccia in codice: la lunghezza delle ossa segue la distanza della mano, altrimenti i gomiti sporgono (segnalato dall'utente). El Jefe ha ancora ossa fisse: da sistemare se lo chiede.
- Montaggio: `ART.animatedBoss` e `drawJefe` in `js/sprites.js`, `FALLS` in `js/render.js`, il ciclo sui boss nel test dei fotogrammi.
- Prova nel gioco: serve un server http (con `file://` manca `window.__mdf`); `m.render(1.3)` sempre con il tempo.
