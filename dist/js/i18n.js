'use strict';
/* ============================================================
   MEZZOGIORNO DI FUOCO - i18n.js
   Italian / English texts. The game is written in Italian; this
   module translates every visible string to English on demand.
   - tr(s): looks up the Italian text, returns English when active.
   - fmt(tpl, vars): same, with {name} placeholders.
   - All ART text functions are wrapped, so drawn text is translated
     at draw time. Inline composites use T(...) / TF(...).
   ============================================================ */
(function (root) {
  const EN = {
    // ---------- menu ----------
    'Entra nel rifugio': 'Enter the refuge',
    'Comandi e regole': 'Controls and rules',
    'Audio': 'Audio',
    'Un western di frontiera, una corsa alla volta': 'A frontier western, one run at a time',
    'CACCIATORE DI TAGLIE': 'BOUNTY HUNTER',
    'Il Forestiero': 'The Drifter',
    'SU / GIÙ: SCEGLI   ·   INVIO O CLIC: CONFERMA': 'UP / DOWN: CHOOSE   ·   ENTER OR CLICK: CONFIRM',
    'A / D: VOLUME   ·   M: AUDIO   ·   L: LINGUA': 'A / D: VOLUME   ·   M: AUDIO   ·   L: LANGUAGE',
    'MUTO': 'MUTED',
    'Sfida del giorno': 'Daily challenge',
    'SFIDA DEL GIORNO': 'DAILY CHALLENGE',
    'BOTTINO DEL BOSS': 'BOSS LOOT',

    // ---------- help ----------
    'Comandi': 'Controls',
    'Durante la corsa': 'During a run',
    'Muovi': 'Move',
    'W A S D / FRECCE': 'W A S D / ARROWS',
    'Mira': 'Aim',
    'Spara': 'Shoot',
    'CLIC SINISTRO': 'LEFT CLICK',
    'Capriola': 'Dodge',
    'SPAZIO / SHIFT': 'SPACE / SHIFT',
    'Ricarica': 'Reload',
    'Arma': 'Weapon',
    '1 / 2 / Q / ROTELLA': '1 / 2 / Q / WHEEL',
    'Interagisci': 'Interact',
    'Mappa / pausa': 'Map / pause',
    'Munizioni infinite; ricarica da solo.': 'Infinite ammo; it reloads by itself.',
    'Armi secondarie': 'Secondary weapons',
    'Munizioni limitate; cercane altre nei forzieri.': 'Limited ammo; find more in chests.',
    'Tesori': 'Treasures',
    'Scegli un potenziamento tra tre carte.': 'Choose one upgrade from three cards.',
    'Copertura': 'Cover',
    'Usa E sui tavoli; spingi casse e botti.': 'Use E on tables; push crates and barrels.',
    'Schivata perfetta': 'Perfect dodge',
    'Sfiora un colpo per guadagnare un proiettile.': 'Graze a shot to earn a bullet.',
    'Percorso': 'Route',
    'Le porte collegano le stanze: scegli la strada.': 'Doors link the rooms: choose your way.',
    'Sconfitta': 'Defeat',
    'Tieni i crediti e riparti dal rifugio.': 'You keep your credits and restart from the refuge.',
    'Invio, Esc o clic: torna alla pausa': 'Enter, Esc or click: back to pause',
    'Invio, Esc o clic: torna al menu': 'Enter, Esc or click: back to menu',
    'R: cambia carte': 'R: change cards',
    'S: salta il bottino': 'S: skip the loot',
    'BOTTINO SALTATO': 'LOOT SKIPPED',
    'Nessuna carta scelta': 'No card chosen',
    'Bottega': 'Shop',
    'Cura': 'Heal',
    '+1 vita': '+1 health',
    'Munizioni': 'Ammo',
    'Acquista': 'Buy',
    'Venduto': 'Sold',
    'Non disponibile': 'Not available',
    'Continua': 'Continue',
    'Ottieni:': 'Get:',
    'Bottega del viaggio': 'Traveling shop',
    "Spendi i crediti tra un piano e l'altro": 'Spend your credits between floors',
    'Ricarica piena': 'Full refill',
    "Serve un'arma secondaria": 'Needs a secondary weapon',
    'Scegli un acquisto o continua': 'Choose a purchase or continue',
    'FATTA': 'DONE',
    'Spento': 'Off',
    'Metà': 'Half',
    'Pieno': 'Full',
    'ULTIMO': 'LAST',
    'SPAZIO': 'SPACE',
    'SU': 'UP',
    'GIÙ': 'DOWN',
    'SINISTRA': 'LEFT',
    'DESTRA': 'RIGHT',
    'INVIO': 'ENTER',
    'CANC': 'DEL',
    'Backspace: tasti predefiniti': 'Backspace: default keys',
    'Tra un piano e l\'altro spendi i crediti.': 'Spend your credits between floors.',
    'Ogni comando si cambia dalla pausa.': 'Every control can be changed from the pause menu.',

    // ---------- HUD ----------
    'Piano': 'Floor',
    'Fase': 'Phase',
    'Cambio fase!': 'Phase change!',
    'capriola': 'dodge',
    'ricarica': 'reloading',
    'vuoto': 'empty',
    'secondaria vuota [2]': 'no secondary [2]',
    'frenesia': 'frenzy',
    'Stanze': 'Rooms',
    'Stanza segreta': 'Secret room',
    'Banditi': 'Bandits',
    'In arrivo...': 'Incoming...',
    'Via libera!': 'All clear!',
    'Pericolo': 'Hazard',
    'contratto': 'contract',
    'wasd muovi · mouse mira · clic spara · spazio capriola · e interagisci · tab mappa': 'wasd move · mouse aim · click shoot · space dodge · e interact · tab map',
    'Arma secondaria': 'Secondary weapon',
    'Potenziamento': 'Upgrade',
    'Potenziamenti': 'Upgrades',
    'Piano raggiunto': 'Floor reached',
    'Stanze superate': 'Rooms cleared',
    'Banditi uccisi': 'Bandits killed',
    'Tempo di gioco': 'Play time',
    'Crediti guadagnati': 'Credits earned',
    'Nuove armi': 'New weapons',
    'totale': 'total',
    'Sei caduto': 'You fell',
    'I banditi hanno vinto questa volta': 'The bandits won this time',
    'Invio, R o clic: torna al rifugio': 'Enter, R or click: back to the refuge',
    'Hai vinto!': 'You win!',
    'Il confine è libero': 'The border is free',
    'è caduto': 'has fallen',
    'Il boss': 'The boss',
    'VIA LIBERA!': 'ALL CLEAR!',
    'La porta è aperta': 'The door is open',
    'Audio disattivato · m per riattivare': 'Audio off · m to turn on',
    'Audio attivo · m per disattivare': 'Audio on · m to turn off',
    'Volume': 'Volume',
    'muto': 'muted',

    // ---------- pause ----------
    'Pausa': 'Pause',
    'Il tempo si ferma qui': 'Time stops here',
    'Riprendi': 'Resume',
    'Audio disattivato': 'Audio off',
    'Esc / P: riprendi': 'Esc / P: resume',
    'Su / giù: scegli   ·   A / D: volume': 'Up / down: choose   ·   A / D: volume',
    'Su / giù: scegli   ·   A / D: modifica': 'Up / down: choose   ·   A / D: change',
    'La tua corsa': 'Your run',
    'Arma primaria': 'Primary weapon',
    'Secondaria': 'Secondary',
    'Sinergie attive': 'Active synergies',
    'Scuotimento': 'Screen shake',
    'Tasti': 'Keys',
    'Poteri': 'Perks',
    'Sinergie': 'Synergies',
    'Nessuno': 'None',
    'Nessuna': 'None',
    'Tasti e comandi': 'Keys and controls',
    'Tasti predefiniti': 'Default keys',
    'Premi un tasto...': 'Press a key...',
    'Esc: annulla': 'Esc: cancel',
    'Invio: cambia': 'Enter: change',
    'Su': 'Up',
    'Giù': 'Down',
    'Sinistra': 'Left',
    'Destra': 'Right',
    'Tasti rimappabili dalla pausa': 'Keys can be rebound from the pause menu',

    // ---------- refuge ----------
    'Il rifugio': 'The refuge',
    'Armi': 'Weapons',
    'Skin': 'Skins',
    'Boss': 'Boss',
    'La strada': 'The road',
    'Parti per la spedizione': 'Leave on the expedition',
    'Il bancone: storie e consigli': 'The bar: stories and advice',
    'Arsenale': 'Arsenal',
    'Armi da sbloccare per il pool': 'Weapons to unlock for your pool',
    'Sarto': 'Tailor',
    'Skin per il Forestiero': 'Skins for the Drifter',
    'El pianista': 'The pianist',
    'Due parole e un motivetto': 'A few words and a little tune',
    'Contratti': 'Contracts',
    'Firma un contratto: tre obiettivi, una ricompensa': 'Sign a contract: three goals, one reward',
    'Trofei': 'Trophies',
    'La bacheca dei boss sconfitti': 'The board of defeated bosses',
    'Bacheca dei trofei': 'Trophy board',
    'e: conferma · esc: menu': 'e: confirm · esc: menu',
    'e: interagisci · esc: menu': 'e: interact · esc: menu',
    'wasd o frecce: cammina': 'wasd or arrows: walk',
    'wasd o frecce: cammina · la strada in alto per partire': 'wasd or arrows: walk · the road at the top to leave',
    'Arsenale di Roco': "Roco's Arsenal",
    'Le armi sbloccate entrano nel pool delle casse': 'Unlocked weapons join the chest pool',
    'Sfida': 'Challenge',
    'Sbloccata': 'Unlocked',
    'nel tuo pool': 'in your pool',
    'Sfida completata': 'Challenge complete',
    'Invio: sblocca gratis': 'Enter: unlock for free',
    'crediti': 'credits',
    'o completa la sfida': 'or complete the challenge',
    'Nel tuo pool': 'In your pool',
    'A/D o su/giù: scegli · Invio/clic: sblocca · Esc: indietro': 'A/D or up/down: choose · Enter/click: unlock · Esc: back',
    'Bacheca dei contratti': 'Contract board',
    'Scegli un contratto: completa i 3 obiettivi in una sola corsa': 'Pick a contract: complete all 3 goals in one run',
    'Firmato': 'Signed',
    'Hai già un contratto': 'You already have a contract',
    'A/D o su/giù: scegli · Invio/clic: firma · Esc: indietro': 'A/D or up/down: choose · Enter/click: sign · Esc: back',
    'Sarto di Donna Rosa': "Donna Rosa's Tailor",
    'Cambia la pelle al Forestiero': "Change the Drifter's look",
    'In dosso': 'Worn',
    'Tua · Invio per indossarla': 'Yours · Enter to wear it',
    'A/D o su/giù: scegli · Invio/clic: compra o indossa · Esc: indietro': 'A/D or up/down: choose · Enter/click: buy or wear · Esc: back',
    'Invio o clic: continua': 'Enter or click: continue',
    'Contratto già firmato: ': 'Contract already signed: ',
    'Hai già un contratto attivo': 'You already have an active contract',
    'Contratto firmato: ': 'Contract signed: ',
    ' è già nel tuo pool': ' is already in your pool',
    ' sbloccata con la sfida!': ' unlocked with the challenge!',
    'Crediti insufficienti: servono ': 'Not enough credits: you need ',
    ' sbloccata: ora si trova nelle casse': ' unlocked: now found in chests',
    ' in dosso': ' equipped',
    ' è già in dosso': ' is already equipped',

    // ---------- loot ----------
    'Tesoro!': 'Treasure!',
    'Scegli il bottino': 'Choose your loot',
    "L'imboscata paga un potenziamento in più: scegli la seconda carta": 'The ambush pays one extra upgrade: choose your second card',
    'Una carta sola: scegli quella giusta per la tua corsa': 'One card only: choose the right one for your run',
    '1 / 2 / 3 o clic: scegli · A/D: seleziona · Invio: conferma': '1 / 2 / 3 or click: choose · A/D: select · Enter: confirm',
    'Il gioco è in pausa finché scegli': 'The game is paused until you choose',
    'Sinergia': 'Synergy',
    'Sinergia pronta:': 'Synergy ready:',
    'Con': 'With',
    'Liv.': 'Lv.',
    'Danno': 'Damage',
    'Colpi': 'Shots',
    'Riserva': 'Reserve',
    'Nuovo': 'New',
    'ARMA SBLOCCATA': 'WEAPON UNLOCKED',
    'ARMA RICARICATA': 'WEAPON REFILLED',
    'NUOVA ARMA': 'NEW WEAPON',
    'ARMA SECONDARIA': 'SECONDARY WEAPON',
    'POTENZIAMENTO': 'UPGRADE',
    'SINERGIA!': 'SYNERGY!',
    'TESORO': 'TREASURE',
    'CONTRATTO COMPLETATO': 'CONTRACT COMPLETE',
    'ORA È NEL TUO POOL PER SEMPRE': 'NOW IN YOUR POOL FOREVER',
    'CARICATORE E RISERVA PIENI': 'MAGAZINE AND RESERVE FULL',

    // ---------- map ----------
    'MAPPA': 'MAP',
    'Variante:': 'Modifier:',
    'Le stanze sono collegate da porte: scegli tu dove andare': 'Rooms are linked by doors: you choose where to go',
    'Tu sei qui': 'You are here',
    'Tesoro': 'Treasure',
    'Elite': 'Elite',
    'Da esplorare': 'Unexplored',
    'Segreto': 'Secret',
    'Forziere': 'Chest',
    'sagoma = stanza ignota': 'silhouette = unknown room',
    'Stanze visitate': 'Rooms visited',
    'Boss del piano': 'Floor boss',
    'Contratto': 'Contract',
    'Prossimo': 'Next',
    'Completato': 'Complete',
    'Tab / Esc / clic: chiudi · il gioco continua': 'Tab / Esc / click: close · the game keeps running',
    'S = ingresso · sagoma = ignota · azzurro = segreto · forziere = bottino': 'S = entrance · outline = unknown · blue = secret · chest = loot',

    // ---------- world, floating texts, combat ----------
    'CREDITI': 'CREDITS',
    'VITA': 'HEALTH',
    'VITE': 'HEALTH',
    '+1 VITA': '+1 HEALTH',
    'TROPPO STRETTO': 'TOO TIGHT',
    'APRI': 'Open',
    'SFONDA': 'Break',
    'ENTRA': 'Enter',
    'ROVESCIA': 'Flip',
    'SPINGI': 'Push',
    'CALCIA': 'Kick',
    'PRIMA ELIMINA I BANDITI': 'FIRST DEFEAT THE BANDITS',
    'IMBOSCATA!': 'AMBUSH!',
    'CUORE!': 'HEART!',
    'NESSUNA SECONDARIA': 'NO SECONDARY WEAPON',
    'ARMA A SECCO': 'WEAPON EMPTY',
    'TAMBURO VUOTO': 'CYLINDER EMPTY',
    'ULTIMO COLPO': 'LAST SHOT',
    'SCHIVATA!': 'DODGE!',
    'SANGUE BOLLENTE!': 'HOT BLOOD!',
    'SCONFIGGI IL BOSS': 'DEFEAT THE BOSS',
    'ELIMINA I BANDITI': 'DEFEAT THE BANDITS',
    'CADUTO': 'FALLS',
    'TROFEO': 'TROPHY',
    'ARMA GIA TUA: +40 CREDITI': 'WEAPON ALREADY YOURS: +40 CREDITS',
    'BOSS GIA BATTUTO': 'BOSS ALREADY DEFEATED',
    'FRENESIA!': 'FRENZY!',
    'ELITE CADUTO': 'ELITE DOWN',
    'SCUDO ROTTO!': 'SHIELD BROKEN!',
    'STORDITO': 'STUNNED',
    'DISARCIONATO': 'DISMOUNTED',
    'EVOCA I MOSTRI!': 'SUMMONS MONSTERS!',
    'BOMBE!': 'BOMBS!',
    'STORTO!': 'TWISTED!',
    'MEZZOGIORNO DI FUOCO': 'MEZZOGIORNO DI FUOCO',
    'STANZA SEGRETA': 'SECRET ROOM',
    'UN TESORO NASCOSTO': 'A HIDDEN TREASURE',
    'INGRESSO - TROVA IL BOSS': 'ENTRANCE - FIND THE BOSS',
    'PIANO': 'FLOOR',
    'STRADA': 'STREET',
    'SALOON': 'SALOON',
    'PUNTO DI PARTENZA': 'STARTING POINT',
    'FORZIERE GARANTITO': 'GUARANTEED CHEST',
    'UN BANDITO ELITE': 'AN ELITE BANDIT',
    'IL SIGNORE DEL PIANO': 'THE FLOOR LORD',

    // ---------- people and dialogue ----------
    'Viejo': 'Viejo',
    'Roco': 'Roco',
    'Donna Rosa': 'Donna Rosa',
    'El Pianista': 'El Pianista',
    'Il Reverendo': 'The Reverend',
    'Benvenuto al rifugio, forestiero. Qui si torna dopo ogni sparatoria.': 'Welcome to the refuge, stranger. This is where you return after every shootout.',
    'Il confine è libero grazie a te. Ma i banditi tornano sempre.': 'The border is free thanks to you. But the bandits always come back.',
    'Sei tornato con le ossa rotte? Capita. Almeno i crediti restano.': 'Back with broken bones? It happens. At least your credits stay.',
    'Le casse danno solo le armi del tuo pool. Le altre le compri da Roco.': 'Chests only give weapons from your pool. Buy the rest from Roco.',
    "Il primo boss ti lascia un'arma nuova. Sempre. Prova a batterlo.": 'The first boss leaves you a new weapon. Always. Try to beat him.',
    'Hai messo a terra {n} boss. Gli altri ti aspettano con un\'arma in più.': 'Bosses defeated: {n}. The others wait with a new weapon.',
    'Tutti i boss a terra. Tre armi nuove, e il confine è tuo.': 'All bosses down. Three new weapons, and the border is yours.',
    'Se sei messo male, i cuori dei banditi e i forzieri ti rimettono in piedi.': 'If you are hurt, bandit hearts and chests get you back on your feet.',
    'battuto, trofeo in bacheca.': 'defeated, trophy on the board.',
    'ancora in piedi, nessun trofeo.': 'still standing, no trophy yet.',
    'El Cuervo (segreto):': 'El Cuervo (secret):',
    'battuto, il tesoro è tuo.': 'defeated, the treasure is yours.',
    'vive nelle stanze segrete dei piani 2 e 3.': 'lives in the secret rooms of floors 2 and 3.',
    "Sconfiggi un boss per ogni coppa. Le coppe dei primi tre boss valgono un'arma nuova.": 'Defeat a boss for each cup. The cups of the first three bosses are worth a new weapon.',
    'Questa è una ballata in mi minore. La suono sempre prima di uno scontro.': 'This is a ballad in E minor. I always play it before a fight.',
    'Si dice che il confine sia libero. Stasera suono allegro.': 'They say the border is free. Tonight I play something cheerful.',
    'Si dice che El Jefe non dorma mai. Io invece sì.': 'They say El Jefe never sleeps. I do.',
    'Tutti i boss a terra: stasera offrono tutti. Quasi.': 'All bosses down: tonight everyone drinks for free. Almost.',
    'Batti un boss e ti sentirai un eroe. E suonerai meglio.': 'Beat a boss and you will feel like a hero. And you will play better.',
    'Il twang viene dalla chitarra. Il fischio dalla gola. Le pallottole dalla capriola.': 'The twang comes from the guitar. The whistle from the throat. The bullets from the dodge.',
    'Il rumore di questa valle è cambiato. Ascolta bene la prossima sparatoria.': 'The sound of this valley has changed. Listen closely to the next shootout.',

    // ---------- weapons ----------
    'REVOLVER': 'Revolver',
    'TAMBURO DA 6 - MUNIZIONI INFINITE': 'SIX-CHAMBER CYLINDER - INFINITE AMMO',
    'DOPPIETTA': 'Double-Barrel',
    'DISPERSIONE - 6 PALLINI, CORTA GITTATA': 'SPREAD - 6 PELLETS, SHORT RANGE',
    'CARABINA': 'Carbine',
    'RAPIDA - 12 COLPI IN SEQUENZA': 'FAST - 12 SHOTS IN A ROW',
    'LONG COLT': 'Long Colt',
    'TRAPASSA FINO A 4 BANDITI - 2 DANNI': 'PIERCES UP TO 4 BANDITS - 2 DAMAGE',
    'WINCHESTER': 'Winchester',
    'LEVER ACTION - 8 COLPI, TRAFORA 2 BANDITI': 'LEVER ACTION - 8 SHOTS, PIERCES 2 BANDITS',
    'COLT GEMELLI': 'Twin Colts',
    'DUE COLT A SPEGNIMENTO - 12 COLPI RAPIDI': 'TWO FAN-HAMMER COLTS - 12 FAST SHOTS',
    'CANNOTTO': 'Hand Cannon',
    'DERINGER PESANTE - 3 DANNI, TRAFORA 5': 'HEAVY DERINGER - 3 DAMAGE, PIERCES 5',
    'Fucile a leva: preciso e traforante': 'Lever-action rifle: accurate and piercing',
    'Due colt: raffica fittissima': 'Two colts: very tight rapid fire',
    'Cannone da mano: 3 danni a colpo': 'Hand cannon: 3 damage per shot',

    // ---------- skins ----------
    'IL FORESTIERO': 'The Drifter',
    'Poncho blu, sciarpa cremisi e piuma rossa': 'Blue poncho, crimson scarf and red feather',
    'RANGER': 'Ranger',
    'Poncho verde oliva e cuoio': 'Olive-green poncho and leather',
    'FUMO NERO': 'Black Smoke',
    'Tutto nero e argento': 'All black and silver',
    'IL DORATO': 'The Gilded',
    'Oro zecchino dal cappello agli speroni': 'Gold from hat to spurs',
    'FANTASMA AZZURRO': 'Blue Ghost',
    'Celeste spettrale e argento': 'Ghostly sky blue and silver',
    'IL SINDACO': 'The Mayor',
    'Viola e merletti, per festeggiare': 'Purple and lace, for a celebration',

    // ---------- upgrades ----------
    'Cuore in più': 'Extra Heart',
    '+1 vita massima e cura 1': '+1 max health and heal 1',
    'Grilletto leggero': 'Light Trigger',
    '+35% cadenza di fuoco': '+35% fire rate',
    'Mani leste': 'Quick Hands',
    '-40% tempo di ricarica': '-40% reload time',
    'Stivali buoni': 'Good Boots',
    '+12% velocità di movimento': '+12% movement speed',
    'Passo felpato': 'Soft Step',
    '-40% attesa della capriola': '-40% dodge cooldown',
    'Palle grosse': 'Big Bullets',
    '+1 danno a ogni colpo, -20% cadenza di fuoco': '+1 damage per shot, -20% fire rate',
    'Traforo': 'Piercing',
    '+1 nemico colpito; ogni bersaglio in fila subisce +1 danno in più': 'Hits 1 more enemy; each target in line takes +1 more damage',
    'Mirino dorato': 'Golden Sight',
    'Il primo colpo di ogni tamburo fa +2 danni; più precisione e velocità': 'First shot of each cylinder deals +2 damage; better accuracy and speed',
    'Sangue freddo': 'Cold Blood',
    '+45% invulnerabilità dopo un colpo': '+45% invulnerability after a hit',
    'Frenesia': 'Frenzy',
    'Uccisioni: più cadenza e velocità per 2s': 'Kills: more fire rate and speed for 2s',
    'Riflessi': 'Reflexes',
    'Schivata perfetta: ondata e colpo extra': 'Perfect dodge: shockwave and a free shot',
    'Fortuna': 'Luck',
    'Più crediti, cuori e cure dai forzieri': 'More credits, hearts and healing from chests',
    'Rimbalzo': 'Ricochet',
    'Rimbalzano sui muri e puntano a un bandito: +1 danno per rimbalzo': 'Bounce off walls and seek a bandit: +1 damage per bounce',
    'Ultimo colpo': 'Last Shot',
    "L'ultimo colpo: +2 danni, colpisce 3 banditi; copie extra: +1 danno e +1 bandito": 'Last shot: +2 damage, hits 3 bandits; extra copies: +1 damage and +1 bandit',
    'Tiro in tuffo': 'Dive Shot',
    'Rogo': 'Blaze', 'Sinergia: il fuoco fa +1 danno': 'Synergy: fire deals +1 damage',
    'Cappio stretto': 'Tight Noose', 'Sinergia: i banditi impastoiati sono ancora più lenti': 'Synergy: roped bandits are even slower',
    'Palle infuocate': 'Flaming Rounds',
    'I banditi colpiti prendono fuoco: +1 danno poco dopo, per livello': 'Bandits you hit catch fire: +1 damage shortly after, per level',
    'Lazo': 'Lasso',
    'I colpi tirano i banditi verso di te e li rallentano': 'Shots pull bandits toward you and slow them',
    'Candelotto': 'Dynamite Stick',
    'Ogni 10 colpi lanci anche un candelotto; con più livelli, più spesso': 'Every 10 shots you also throw dynamite; more often with levels',
    'Puoi sparare in capriola: i colpi in capriola fanno +1 danno per livello e non consumano munizioni': 'You can shoot while dodging: roll shots deal +1 damage per level and do not use ammo',

    // ---------- synergies ----------
    'Fuoco rapido': 'Rapid Fire',
    'Sinergia: cadenza e ricarica extra': 'Synergy: extra fire rate and reload speed',
    'Piombo grosso': 'Heavy Lead',
    'Sinergia: +1 danno e +1 nemico colpito': 'Synergy: +1 damage and hits 1 more enemy',
    'Passo leggero': 'Light Step',
    'Sinergia: più veloce e capriola pronta': 'Synergy: faster and dodge ready sooner',
    'Non mi prendi': "Can't Touch Me",
    'Sinergia: ondata più ampia e più invulnerabile': 'Synergy: wider shockwave and more invulnerability',
    'Colpo di fortuna': 'Lucky Strike',
    'Sinergia: frenesia più lunga e forzieri ricchi': 'Synergy: longer frenzy and richer chests',
    'Occhio di falco': 'Hawk Eye',
    'Sinergia: +1 nemico colpito e colpi più lunghi': 'Synergy: hits 1 more enemy and longer shots',
    'Macchina da guerra': 'War Machine',
    'Sinergia: frenesia allungata a ogni uccisione': 'Synergy: frenzy extended on every kill',
    'Sangue bollente': 'Hot Blood',
    'Sinergia: se ti colpiscono parte la frenesia': 'Synergy: getting hit starts frenzy',
    'Ossa dure': 'Hard Bones',
    'Sinergia: +1 vita massima e curati di 1': 'Synergy: +1 max health and heal 1',
    'Palla matta': 'Crazy Ball',
    'Sinergia: i proiettili rimbalzano una volta in più': 'Synergy: bullets bounce one extra time',
    'Colpo da maestro': 'Master Shot',
    'Sinergia: ultimo colpo +1 danno e più preciso': 'Synergy: last shot +1 damage and more accurate',
    'Mira in caduta': 'Falling Aim',
    'Sinergia: in capriola +1 danno e colpisci un bandito in più': 'Synergy: +1 damage and hit one more bandit while dodging',

    // ---------- floors, modifiers, hazards ----------
    'IL PAESE': 'The Town',
    'LA GOLA': 'The Gorge',
    'IL CONFINE': 'The Border',
    'LA FRONTIERA': 'The Frontier',
    'TEMPESTA': 'Sandstorm',
    'Sabbia e vento in quasi ogni stanza': 'Sand and wind in almost every room',
    'POLVERIERA': 'Powder Keg',
    'Polvere da sparo e dinamite ovunque': 'Gunpowder and dynamite everywhere',
    'VENA D ORO': 'Gold Vein',
    'Più forzieri e tesori nei piani': 'More chests and treasure on each floor',
    'TAGLIA GROSSA': 'Big Bounty',
    'Più banditi elite e rinforzi': 'More elite bandits and reinforcements',
    'POLVERE DA SPARO': 'Gunpowder',
    'POLVERE': 'Powder',
    'Botti rossi che esplodono': 'Red barrels that explode',
    'TEMPESTA DI SABBIA': 'Sandstorm',
    'SABBIA': 'Sand',
    'Vista corta e vento forte': 'Short sight and strong wind',
    'DINAMITE': 'Dynamite',
    "Cariche che cadono dall'alto": 'Charges falling from above',

    // ---------- bosses ----------
    'EL JEFE': 'El Jefe',
    'IL SIGNORE DEL PALCOSCENICO': 'Master of the stage',
    'FASE 2: LE BOMBE!': 'PHASE 2: THE BOMBS!',
    'FASE 3: FURIA!': 'PHASE 3: RAGE!',
    'EVOCA I CANI!': 'CALLS THE DOGS!',
    'EL TORO': 'El Toro',
    'IL GIGANTE DELLA GOLA': 'Giant of the gorge',
    'FASE 2: LA CARICA!': 'PHASE 2: THE CHARGE!',
    'FASE 3: BRAMITO!': 'PHASE 3: THE ROAR!',
    'EVOCA I LUPI!': 'CALLS THE WOLVES!',
    'IL REVERENDO': 'The Reverend',
    'IL PADRONE DEL CONFINE': 'Master of the border',
    'FASE 2: LE FIAMME!': 'PHASE 2: THE FLAMES!',
    'FASE 3: GIUDIZIO!': 'PHASE 3: JUDGEMENT!',
    'EL VERDUGO': 'El Verdugo',
    'IL CARNEFICE DELLA FRONTIERA': 'The Hangman of the frontier',
    'FASE 2: LA FALCE!': 'PHASE 2: THE SCYTHE!',
    'FASE 3: SENTENZA!': 'PHASE 3: SENTENCE!',
    'EL CUERVO': 'El Cuervo',
    'IL GUARDIANO DEL TESORO': 'Guardian of the treasure',
    'FASE 2: LO SCIAME!': 'PHASE 2: THE SWARM!',
    'FASE 3: NOTTE!': 'PHASE 3: NIGHT!',

    // ---------- room shapes ----------
    'SALA GRANDE': 'Great Hall',
    'PILASTRI': 'Pillars',
    'ALA A L': 'L-Wing',
    'ANGOLO CIECO': 'Blind Corner',
    'CORRIDOIO': 'Corridor',
    'SOPPALCO': 'Balcony',
    'PALCO': 'Stage',
    'PORTICO': 'Porch',
    'TRAMEZZI': 'Partitions',
    'STANZETTE': 'Booths',
    'INCROCIO': 'Crossroads',
    'VICOLO': 'Alley',

    // ---------- contracts ----------
    'SANGUE FREDDO': 'Cold Blood',
    'POLVERE E PIOMBO': 'Powder and Lead',
    'CORSA ALLA PORTA': 'Race to the Door',
    'LEGGENDA': 'Legend',
    'IL CACCIATORE': 'The Hunter',
    'IL TIRATORE': 'The Shooter',
    'STRAGE': 'Massacre',
    'ELIMINA 15 BANDITI': 'DEFEAT 15 BANDITS',
    '3 UCCISIONI IN CAPRIOLA': '3 KILLS WHILE DODGING',
    'ELIMINA 12 BANDITI': 'DEFEAT 12 BANDITS',
    'ELIMINA 10 BANDITI': 'DEFEAT 10 BANDITS',
    'ELIMINA 8 BANDITI': 'DEFEAT 8 BANDITS',
    'SCONFIGGI 1 BANDITO ELITE': 'DEFEAT 1 ELITE BANDIT',
    'SCONFIGGI 2 BANDITI ELITE': 'DEFEAT 2 ELITE BANDITS',
    'APRI 1 FORZIERE': 'OPEN 1 CHEST',
    'APRI 2 FORZIERI': 'OPEN 2 CHESTS',
    'SUPERA 2 STANZE SENZA FERITE': 'CLEAR 2 ROOMS WITHOUT DAMAGE',
    'SUPERA 3 STANZE SENZA FERITE': 'CLEAR 3 ROOMS WITHOUT DAMAGE',
    'FAI 3 SCHIVATE PERFETTE': 'MAKE 3 PERFECT DODGES',
    'FAI 2 SCHIVATE PERFETTE': 'MAKE 2 PERFECT DODGES',
    '2 UCCISIONI IN CAPRIOLA': '2 KILLS WHILE DODGING',
    'SCONFIGGI 1 BOSS': 'DEFEAT 1 BOSS',
    '5 UCCISIONI IN CAPRIOLA': '5 KILLS WHILE DODGING',
    '6 BANDITI ELITE SCONFITTI': '6 ELITE BANDITS DEFEATED',
    '3 BOSS SCONFITTI': '3 BOSSES DEFEATED',

    // ---------- page (index.html) ----------
    'devTitle': 'Best on desktop',
    'devText': 'Mezzogiorno di Fuoco is played with keyboard and mouse: use a bigger screen.',
    'devBtn': 'Play anyway',
    'canvasAria': 'Mezzogiorno di Fuoco - game arena'
  };
  const HTML_IT = {
    devTitle: 'Meglio su desktop',
    devText: 'Mezzogiorno di Fuoco si gioca con tastiera e mouse: usa uno schermo più grande.',
    devBtn: 'Gioca lo stesso',
    canvasAria: 'Mezzogiorno di Fuoco - arena di gioco'
  };

  let lang = 'it';

  function tr(s) {
    if (lang !== 'en' || typeof s !== 'string') return s;
    return Object.prototype.hasOwnProperty.call(EN, s) ? EN[s] : s;
  }
  function fmt(tpl, vars) {
    let out = tr(String(tpl));
    if (!vars) return out;
    return out.replace(/\{(\w+)\}/g, function (m, k) { return vars[k] !== undefined ? String(vars[k]) : m; });
  }
  function pickLang(saved) {
    if (saved === 'en' || saved === 'it') return saved;
    const search = (root.location && root.location.search) || '';
    const m = /[?&]lang=(en|it)\b/.exec(search);
    if (m) return m[1];
    const nav = root.navigator && (root.navigator.language || root.navigator.userLanguage);
    return (nav && !/^it\b/i.test(nav)) ? 'en' : 'it';
  }
  function applyDom() {
    if (typeof document === 'undefined' || !document.documentElement) return;
    document.documentElement.lang = lang === 'en' ? 'en' : 'it';
    const table = lang === 'en' ? EN : HTML_IT;
    const nodes = document.querySelectorAll('[data-i18n]');
    for (let i = 0; i < nodes.length; i++) {
      const k = nodes[i].getAttribute('data-i18n');
      if (table[k]) nodes[i].textContent = table[k];
    }
    const cv = document.getElementById('game');
    if (cv) cv.setAttribute('aria-label', table.canvasAria);
  }
  function setLang(l) {
    lang = l === 'en' ? 'en' : 'it';
    applyDom();
    return lang;
  }
  function toggle() { return setLang(lang === 'en' ? 'it' : 'en'); }

  const api = { tr: tr, fmt: fmt, pickLang: pickLang, setLang: setLang, toggle: toggle, getLang: function () { return lang; }, EN: EN };

  if (root) {
    root.I18N = api;
    root.T = tr;
    root.TF = fmt;
  }

  // Wrap the ART text functions so every drawn string passes through tr().
  // Static literals translate on their own; composites are built with T()/sentence().
  function wrapArt() {
    if (typeof ART === 'undefined' || !ART) return;
    function wrap2(name) {
      const orig = ART[name];
      if (typeof orig !== 'function') return;
      ART[name] = function (g, str) {
        if (lang !== 'en') return orig.apply(ART, arguments);
        const a = Array.prototype.slice.call(arguments, 2);
        return orig.apply(ART, [g, tr(str)].concat(a));
      };
    }
    function wrap1(name) {
      const orig = ART[name];
      if (typeof orig !== 'function') return;
      ART[name] = function (str) {
        if (lang !== 'en') return orig.apply(ART, arguments);
        const a = Array.prototype.slice.call(arguments, 1);
        return orig.apply(ART, [tr(str)].concat(a));
      };
    }
    wrap2('text'); wrap2('uiText'); wrap2('title'); wrap2('displayText');
    wrap1('textWidth'); wrap1('uiTextWidth');
  }
  wrapArt();

  if (typeof module !== 'undefined' && module.exports) module.exports = api;
})(typeof window !== 'undefined' ? window : (typeof globalThis !== 'undefined' ? globalThis : this));
