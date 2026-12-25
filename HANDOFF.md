# Handoff (25/12/2026)

**Obiettivo:** portare Noonfire sui portali (CrazyGames, itch.io) come roguelite che si ha voglia di rigiocare.

Si lavora su un worktree e si pubblica con `git push origin HEAD:main`. Come verificare: i quattro comandi in `CLAUDE.md`; per guardare, `index.html?debug` (`window.__mdf`). Sorgenti dei disegni in `~/.claude/noonfire-arte/`.

## Fatto di recente

- Audio, ostacoli per i portali, stanze con forme vere, arredi, interfaccia, animazioni dei nemici comuni.
- Mira, reticolo, colpi nemici, detriti, piedistallo, lucchetto, cartucce sotto l'eroe, stella elite, barra vita sopra il cappello.

## Contenuti oggi

4 piani, 5 boss, 26 potenziamenti, 16 sinergie, 8 oggetti attivabili, 7 armi (6 secondarie), 4 modificatori di corsa, 35 forme di stanza più quelle grandi e le arene.

## Punti aperti

In ordine di importanza:

1. **Nessuno l'ha provato.** Serve la prova con 3-5 persone nuove (rimandata): guardare dove muoiono, cosa non capiscono, se rifanno una corsa.
2. **Boss senza le animazioni nuove:** sono ancora disegnati a codice, accanto a nemici a fotogrammi.
3. **Piani diversi solo nell'aspetto:** manca una meccanica per piano (carrelli nella gola, cannoni al forte).
4. **Rifugio povero:** acquisti e nuove armi primarie, anche corpo a corpo.
5. SDK di CrazyGames.
6. Da controllare giocando: campioni audio (mai confermati a orecchio), leggibilità di mira e colpi in movimento, barre vita in stanze affollate.
7. Minori: ritratti veri nei dialoghi; skin (nascoste, disegno vecchio); sfida del giorno (nascosta, serve un seed pulito).

## Parere sullo stato del gioco

Basato su codice, scene ferme e bot, non su partite vere: va preso come ipotesi da controllare con la prova.

- **Grafica:** il punto più forte. Ambiente, arredi, interfaccia e nemici comuni stanno insieme. Stona quello che è rimasto a codice, boss per primi.
- **Combattimento:** base completa (capriola, ripari, barili, esplosioni, nemici con ruoli diversi, segnali di attacco). Non so dire se si sente bene al mouse.
- **Loop:** stanza, bottino, mappa, boss, bottega è chiaro e standard. Manca una scelta che pesi a ogni corsa oltre a quale potenziamento prendere.
- **Profondità:** discreta per un gioco da portale. Temo che dopo poche ore si sia visto tutto: aiuterebbero più potenziamenti che cambiano il modo di giocare (non solo numeri), più attacchi dei boss e una meccanica per piano.
- **Motivo per tornare:** il punto debole. Si sbloccano 3 armi e qualche contratto; poi il rifugio dà poco.
- **Difficoltà:** il bot (36 semi, `natural`) arriva in media al piano 1,33 e non vince mai. Serve a confrontare versioni, non dice se è difficile per una persona.

## Come continuare

Proposta: **prova con persone → boss animati → meccaniche per piano → rifugio → SDK**. La prova viene prima perché può cambiare l'ordine del resto. Se si vuole rimandarla ancora, partire dai boss.
