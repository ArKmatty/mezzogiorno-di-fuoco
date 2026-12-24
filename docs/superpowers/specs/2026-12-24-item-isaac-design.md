# Item stile Isaac: design

Stato: pezzi 1 e 2 fatti (8 oggetti nuovi, 16 sinergie); pezzo 3: 8 item attivabili fatti, e sei oggetti si vedono addosso al personaggio.

## Perché
I nemici finiscono per morire in un colpo e i piani si possono correre dritti al boss.
Obiettivo: ogni partita si costruisce in modo diverso, ed esplorare il piano conviene.
La priorità è la sinergia tra item.

## Come si ottiene un item: approcci considerati
| Approccio | Pro | Contro |
|---|---|---|
| Piedistallo (scelto) | scoperta, partite diverse, stanze da cercare | meno controllo; le carte restano solo a eventi |
| Tre carte, più rare | controllo, riusa la schermata | si ricostruisce spesso la stessa combinazione |
| Misto (tesoro a piedistallo, boss a carte) | via di mezzo | due regole da imparare |

Scelto il piedistallo (decisione delegata dall'utente).

## Pezzo 1: esplorare conviene
**Piedistallo.** Un item visibile in mezzo alla stanza, con nome e descrizione quando ti avvicini;
si prende col tasto di interazione, si può lasciare lì.

| Dove | Cosa |
|---|---|
| Stanza del tesoro | 1 piedistallo (al posto del forziere d'oro) |
| Boss sconfitto | 1 piedistallo (le armi sbloccate restano come ora) |
| Stanza segreta | 1 piedistallo |
| Elite | la chiave del boss, e nel 50% dei casi un piedistallo |
| Bottega tra i piani | 2 item in vendita (oggi è 1) |
| Forzieri normali | crediti, cuori, munizioni, ogni tanto un'arma; niente potenziamenti |
| Eventi | come ora |

Circa 3 item gratis a piano, 10-12 a partita.

**Boss chiuso.** La porta del boss ha un lucchetto; la chiave ce l'ha l'elite del piano.
L'elite si vede sulla mappa quando hai visitato una stanza vicina. Se un piano non ha elite, la porta è aperta.

**Vita dei nemici** (nemici comuni ed elite, per piano): x1, x1,35, x1,7, x2,1 (arrotondata).
Un bandito da 3 passa a 3, 4, 5, 6. I boss restano come ora e si ritoccano solo se il bot lo suggerisce.

**Controlli.** Test di gioco per: piedistallo preso una volta sola, porta chiusa senza chiave,
chiave che apre, nessun piano impossibile da finire. Bot su 200 semi prima e dopo.

## Pezzo 2: sinergie
Effetti sul colpo che si sommano da soli (oggi: traforo, rimbalzo, fuoco, lazo, candelotto, ultimo colpo;
se ne aggiungono circa 6) e circa 15 combinazioni speciali scritte a mano, al posto delle 14 attuali.
Elenco da approvare prima di programmare.

## Pezzo 3: item attivi e aspetto
Item attivabili (tasto destro) con ricarica a stanze, e il personaggio che cambia aspetto.
Servono sprite nuovi: prompt da preparare quando ci arriviamo.

## Deciso da chi programma
Numeri fini (prezzi, percentuali), disegno del piedistallo e del lucchetto, testi.
