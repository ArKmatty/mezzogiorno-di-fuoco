# Armi primarie: design

Stato: approvato. Passo 1 (Roco e machete) realizzato, da provare.

## Perché
Ogni corsa comincia uguale, sempre col revolver. I crediti comprano solo 3 secondarie, che i boss regalano comunque.
Obiettivo: scegliere come giocare prima di partire, mischia compresa.

**Fuori:** provviste per corsa (scartate dall'utente), potenziamenti permanenti, nuovi oggetti per le casse, skin.
**Sarebbe un fallimento se:** il machete fosse un revolver a corto raggio, o se un'arma rendesse inutili gli oggetti raccolti.

## Approcci considerati
| Approccio | Pro | Contro |
|---|---|---|
| Armi e provviste per corsa | crediti utili sempre | più lavoro |
| Solo il machete | costa poco, prova la mischia | crediti quasi inutili |
| **Tre armi (scelto dall'utente)** | corse più varie | finiti gli acquisti, i crediti si fermano di nuovo |

## Le armi
I numeri sono punti di partenza da tarare. Per confronto, il revolver fa danno 1 e circa 2,1 danni al secondo, ricarica compresa.

| Arma | Prezzo | Sfida alternativa | Numeri iniziali |
|---|---|---|---|
| Machete | 150 | 100 banditi eliminati | fendenti da 1, 1, 2; arco 130°, portata 40; 0,26 s tra i colpi, pausa 0,5 s |
| Derringer | 250 | 30 schivate perfette | 2 colpi da 2, corto raggio; ricarica da fermo lenta (circa 1,5 s) |
| Tomahawk | 400 | 15 uccisioni in capriola | 2 all'andata, 1 al ritorno; volo di circa 0,9 s in tutto |

Le sfide usano contatori già salvati: chi ha giocato molto può trovare subito un'arma gratis.

**Machete.** Colpisce una volta per fendente ogni bandito nell'arco, mai attraverso i muri. Cancella i proiettili nemici nell'arco.
Lo scudo dello scudiero lo ferma di fronte. Rompe casse e barili; quelli di polvere esplodono vicino a te.

**Derringer.** Ogni capriola lo ricarica subito, anche se hai in mano la secondaria.

**Tomahawk.** Trapassa i banditi; contro un muro, un riparo, uno scudo, un boss o a fine corsa torna indietro.
Il ritorno attraversa gli ostacoli, così non si perde mai. In mano resta vuoto finché non lo riprendi, ma puoi usare la secondaria.
Cambiando stanza torna in mano.

## Potenziamenti
Regola: ogni oggetto deve fare qualcosa con ogni arma. Fuoco, veleno, scossa, lazo, schegge, candelotto, fiaschetta e stella mantengono il loro effetto.

**Mirino dorato e Ultimo colpo** scattano ogni 6 colpi con le tre armi nuove, come col tamburo del revolver. Altrimenti il tomahawk, che ha un colpo solo, li attiverebbe sempre.

| Oggetto | Machete | Tomahawk |
|---|---|---|
| Rimbalzo | rimanda i proiettili tagliati | rimbalza prima di tornare |
| Calamita | piccolo scatto verso il bandito vicino | curva verso i banditi |
| Ferro di cavallo | un secondo fendente di ritorno | ritorno più forte |
| Canna doppia | taglia anche alle spalle | due asce, ognuna più debole |
| Traforo | portata maggiore | più danno a chi sta dietro |
| Grilletto, Mani leste | fendenti e pausa più rapidi | volo più rapido |
| Tiro in tuffo | fendente in capriola | lancio in capriola |

Il derringer spara colpi normali: vale tutto quello che vale per il revolver.
Avvoltoi non fa orbitare il tomahawk, perché ti lascerebbe disarmato: al ritorno l'ascia punta un ultimo bandito.
Girandola e Gran finale col machete diventano un fendente a giro completo.
Mezzogiorno e il colpo extra di Riflessi restano colpi di pistola con qualsiasi arma.

## Da Roco
Due schede, **Primarie** e **Secondarie**: sinistra e destra cambiano scheda, su e giù la riga; col mouse si clicca.
INVIO compra; su un'arma tua, INVIO la impugna. La scelta resta salvata e vale anche per "Riprova".

```
 Arsenale di Roco      [Primarie]  Secondarie      o 310
 > Revolver     Sei colpi, mai a secco           In mano
   Machete      Taglia banditi e proiettili    150 crediti
   Derringer    La capriola lo ricarica        250 crediti
   Tomahawk     Lo lanci e torna               400 crediti
```

Le primarie non escono mai dalle casse.

## Vincoli tecnici
- La chiave `mdf_save_v3` non cambia. Due campi nuovi, `primaries` e `primary`, con ripiego sul revolver se mancano o non sono validi.
  Non si usa `unlocked`: finirebbe nel gruppo delle casse.
- Il revolver è scritto a mano in più punti (`engine.js`, `world.js`, `render.js`): cartucce, ricarica, schivata e cambio stanza devono leggere l'arma primaria attuale.
- Il fendente ha un suo controllo ad arco, ma il danno passa dalle stesse funzioni dei colpi (`hitEnemy`, `shotHit`, `damageProp`).
- Il tomahawk parte da `pushShot` e riusa il ritorno già esistente (`comeBack`).

## Disegni e suoni
Il corpo dell'eroe non cambia. Il machete usa `arma_machete.png`. Da fare: derringer, tomahawk, scia del fendente; si mostrano all'utente prima di montarli.
Suoni: all'inizio quelli già presenti; campioni nuovi solo CC0 e approvati all'ascolto.

## Ordine
1. Schede di Roco e machete, poi **l'utente lo prova**. Se la mischia non diverte, si corregge prima di andare avanti.
2. Derringer.
3. Tomahawk.

Ogni passo si pubblica da solo; un'arma non pronta non appare da Roco.

## Come si verifica
- I quattro comandi di `CLAUDE.md`, e i testi nuovi anche in inglese.
- Prove di gioco: acquisto, sfida e scelta salvata; salvataggio vecchio che si carica; ogni regola delle armi; ogni riga della tabella dei potenziamenti; tomahawk mai perso.
- Bot: possibilità di scegliere la primaria, con distanza ravvicinata per il machete. Il revolver deve dare gli stessi risultati di prima.
- Scene guardate in `?debug`. Il divertimento lo giudica l'utente giocando.

## Lasciato a chi lo realizza
Numeri finali, forma esatta della scia, testi brevi, spaziatura delle schede.
