# SPIRALE 63 — Progressione, pedine e modalità v2
Data 2026-12-13. Companion del Master e Catalogo. Baseline di design non testata. Le regole di modalità qui specificate prevalgono su quelle generiche del Master.

## 1. Progressione
Ogni run parte con risorse standard, senza bonus statistici permanenti acquistabili. Il giocatore sblocca nuovi stili e migliora la propria abilità; non deve perdere deliberatamente per aumentare statistiche base. Sbloccabili orizzontali, registri per pedina, ascensioni e sfide. Piumaggio 0 = gioco base completo. Profilo locale: vittorie, record, discovery, traguardi, ascensione massima per pedina, tutorial, settings, daily. Traguardi accreditati alla conclusione di run classiche non practice anche perse; abbandono non conta salvo discovery non competitiva. Nessuna valuta meta acquistabile.

## 2. Sei pedine
ID | Pedina | Passiva e setup | Sblocco
---|---|---|---
P01 | Oca Classica | +1 lancio iniziale ogni Giro; 4 Ducati iniziali | subito
P02 | Baro | Una inversione fisica gratuita per Giro in ADJUST, conta come unico intervento post-roll. Un D6 standard sostituito con [1,2,4,4,5,5]. | 5 Doppi complessivi
P03 | Galeotto | 10 lanci base, +1 slot Piuma. Fallimento contratto non azzera score, ma nessun premio successo. | 3 contratti riusciti
P04 | Mastro Artigiano | 3 sigilli casuali distinti su 3 standard vuote, RNG setup. -25% prezzo sigilli, floor con minimo 1. | 5 sigilli installati
P05 | Becchino | Scheletro aggiunto alla 35, cap condiviso 2/Giro; ogni reset aumenta F Run del 15% composto (1.15^n), attivo da turno seguente. | 3 reset Scheletro
P06 | Alchimista | 2 D6 standard iniziali diventano Vetro, +1 slot Talismano. In Bottega dopo Giro 4/6/7 boss, talismano gratuito se spazio. | 3 rotture Vetro
Tutte partono con 4 Ducati. Ascensione modifica lanci dopo passiva, minimo 6. P04 non sovrascrive caselle; P05 sospende il segno della 35; P06 non aggiunge dadi. Sblocco al termine di run qualificata, contatori cumulativi.

## 3. Piumaggi 0–10 (cumulativi)
Una vittoria classica al livello corrente più alto per pedina sblocca il successivo per quella pedina. Si possono selezionare livelli inferiori. Sfide, daily, practice non sbloccano ascensioni.
Livello | Nome | Nuovo malus cumulativo
---|---|---
0 | Carta Bianca | nessuno
1 | Piuma di Rame | soglie ×1.15
2 | Piuma di Bronzo | +1 prezzi merci/Piume/Forgia e reroll base; non vendita/cauzioni/azioni in board
3 | Piuma di Ferro | -1 lancio base
4 | Piuma di Piombo | seconda Prigione su standard casuale 20..50 per run, esclusi speciali pedina
5 | Piuma d'Argento | interesse massimo 4 Ducati
6 | Piuma d'Onice | -1 Soffio base, minimo 0
7 | Piuma di Vetro | -1 slot Talismano, minimo 1
8 | Piuma Cremisi | payout base -1, minimo 0
9 | Piuma d'Oro | overkill 2S/3S/4S per +1/+2/+3
10 | Piuma d'Ossidiana | soglie ×1.20 ulteriore
Ascensioni cumulative; soglie e R18 moltiplicate come razionali, ceil una volta. Seconda Prigione fissata per la run e visibile; sospende segno/sigillo. Prezzi: applica aumenti, poi sconto pedina, floor minimo 1.

## 4. Unlock pool e Compendio
Prototipo: tutte le 80 Piume disponibili per test. Release: C e U tutte dall'inizio; R e L sbloccabili per famiglia (2 R e 1 L per ciascuna). Traguardi cumulativi in run classiche non practice concluse:
Famiglia | R | L
---|---|---
Oche | 20 Oche effettive | 75
Precisione | 20 Mira | 75
Doppi | 10 Doppi | 35
Sigilli | 15 visite su sigilli | 60
Trappole | 5 contratti riusciti o reset Scheletro | 20
Rimbalzi | 10 bounce | 40
Vetro/forgia | 5 rotture Vetro o forgiature | 20
Economia | 40 Ducati generati in board | 200
Pool fotografato al setup, nessun cambio in corso. Se rarità non disponibile rinormalizza. Gate di qualità: se le prime run risultano svantaggiate in modo eccessivo, aprire una R per famiglia dall'inizio o rendere tutto accessibile (priorità alla qualità, non grinding).
Compendio: 80 Piume, 12 Sigilli, 15 Talismani, 6 pedine, 20 regole, 15 sfide; silhouette e indizio fino a sblocco, scoperto quando equipaggiato/usato o regola affrontata. Statistiche per pedina: run concluse, vittorie, miglior Giro, turno, score classico, endless, combo, Oche, rimbalzi, contratti, reset. Record distinti per modalità. Nessun progresso competitivo in tutorial.

## 5. Modalità
Classica: 8 Giri, scelta pedina e Piumaggio, seed casuale o manuale (manuale practice, separato). Record classico = somma punteggi degli 8 Giri completati; sconfitte ordinate per Giri completati e score dei Giri completati. Score del Giro 8 non alterato da endless.
Endless: proseguire dopo 8; record = maggiore Giro completato, a parità score totale endless; soglie e boss secondo Master.
Daily: giorno UTC, seed da SHA-256('spirale63/daily/'+YYYY-MM-DD+'/'+rulesetVersion), pedina determinata da stream daily, Piumaggio 0, pool completo, un tentativo avviato/giorno. Resume consentito, ripartenza no; classifica solo se server verifica replay, stessa versione e pool. Offline etichettato locale non classificato. Ordinamento Giri completati, score cumulato, ex aequo condivisi. Nessuna classifica globale fittizia.
Sfide: seed dedicato; sblocco dopo prima vittoria o 5 run concluse; Piumaggio 0, pool completo, traguardi separati.

## 6. Quindici sfide
Soglie primi Giri del Master salvo indicazione; vittoria = tutti i Giri previsti. Regole esplicite scenario prevalgono sul setup pedina. Boss normali esclusi salvo indicazione.
ID | Nome | Giri | Setup e regola
---|---|---:|---
C01 | Tutto Vetro | 4 | Alchimista, tutti 6 dadi Vetro, 8 Ducati; prestiti normali.
C02 | Spirale al Contrario | 3 | Percorso visivo speculare: coordinate logiche 1..63, visuali 63..1; tipi/segni/cancello restano sugli indici logici. Partenza al centro, arrivo al bordo.
C03 | Solo Oche | 3 | Oca Classica, 6 lanci base (+1 passiva), aggiungi 13 Oche a standard distinte via seed setup; soglie ×1.5.
C04 | La Mano del Baro | 4 | Baro, inversioni 2/Giro, almeno un dado corto in tray iniziale.
C05 | Il Giardino Minuto | 3 | Oca Classica, massimo 1 dado/turno, 17 lanci base, Piuma Passo Breve iniziale.
C06 | I Gemelli | 4 | Baro, 4 D6 [1,1,3,3,5,5], 2 [2,2,4,4,6,6], Piuma Gemello, esattamente 2 dadi.
C07 | La Casa di Cera | 4 | Artigiano, 8 sigilli iniziali distinti invece di 3, soglie ×1.5.
C08 | Il Labirinto | 3 | Galeotto, aggiungi Labirinto a 16 e 47.
C09 | Un Ultimo Respiro | 4 | Becchino, 8 lanci base, reset +8 anziché +6, cap invariato; Necromante prevale se equipaggiato.
C10 | Borsa Vuota | 4 | Oca Classica, zero Ducati, interesse disattivato, Piuma Pedaggio iniziale.
C11 | L'Usuraio | 4 | Oca Classica, 25 Ducati, prezzi +2, Piuma Esattore, soglie ×1.3.
C12 | Retromarcia | 3 | Baro, un D6 standard sostituito con [-2,-3,0,4,5,6], Piuma Gambero.
C13 | Una Sola Forgia | 4 | Artigiano, Forgia di Bottega utilizzabile una sola volta nella run, Piuma Cartografo.
C14 | L'Ultima Campana | 4 | Oca Classica, finale Giro 4 R17 Mietitore, +2 lanci base e Clessidra Rotta.
C15 | Il Libro Spezzato | 8 | Oca Classica, boss ogni Giro dal 2, finali dal 6, soglie ×1.2, 8 Ducati.
Scenari che alterano griglia mantengono mappa logica e regole generali. C02 cambia solo mapping visivo: da validare se abbastanza distinta; se no sostituire con uno scenario realmente asimmetrico. Sigilli non installabili su speciali. Oggetti iniziali contano per i limiti slot.

## 7. Onboarding e narrativa ambientale
Obiettivi da misurare: prima decisione significativa entro 30 secondi, prima combo entro 90. Tutorial separato, 5 micro-capitoli ripetibili: dado/anteprima; due dadi/Oca; score/cancello; Forgia/Sigillo; contratto/Bottega. Esempi deterministici dichiarati come esercizi; nessun RNG truccato in run vera.
Cornice: il Libro delle Spirali è un atlante i cui fogli sono rimasti incompiuti dopo la scomparsa dell'incisore. Ogni pedina vuole raggiungere il giardino per un motivo diverso. L'oste, custode delle tavole, osserva ma non guida ogni mossa. I boss sono alterazioni della stampa, non nemici con punti vita. Narrazione per brevi battute di apertura, locanda, prima trappola, sconfitta e vittoria; niente dialoghi obbligatori ripetuti. Archi: Sentiero (prima promessa), Siepe (incertezza), Mulino (mestiere), Bivio (scelta), Torre (ambizione), Mura (conseguenze), Chiostro (memoria), Giardino (compimento). Registro di battute già viste; skip e disattivazione; i dialoghi non modificano RNG o economia. Testi completi e asset da produrre dopo vertical slice; non presentare questa cornice come sceneggiatura finita.

## 8. Monetizzazione e release
Prototipo web gratuito, senza acquisti. Release nativa ipotetica premium 4,99 euro oppure demo Giri 1–4 con Oca Classica e acquisto singolo; nessuna decisione commerciale irrevocabile. No ads invasive, energia, loot box a pagamento o vantaggi venduti. Cosmetic DLC soltanto dopo gioco completo. Localizzazione IT/EN per vertical slice; FR/DE/ES/JP dopo verifica della UI e testi. Privacy minima e dati locali di default.
