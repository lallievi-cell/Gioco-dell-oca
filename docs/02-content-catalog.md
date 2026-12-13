# SPIRALE 63 — Catalogo contenuti v2
Baseline da testare; 80 Piume, 12 Sigilli, 15 Talismani, 20 Regole. Le 15 Piume e gli esempi del GDD 1.0 sono preservati o chiariti; nuovi contenuti sono decisioni progettuali, non dati sperimentali.
Convenzioni: P=Passi, F=Fattore. C/U/R/L = comune/non comune/rara/leggendaria; prezzo 4/6/8/10. Uniche, passivi solo equipaggiati; contatori Run iniziano a 0 all'acquisto e perduti alla vendita (riacquisto in run proibito). "Per ogni" per evento registrato, "distinto" dedup per tile/materiale; "visita" PASS o LAND, LAND non è PASS. LAND finale è ultimo endpoint risolto; 0 non ha segno; Oca effettiva significa trigger non disabilitato, salto effettivo significa segmento realmente eseguito. Bounce = riflessione al cancello o Molla (non retro normale o Labirinto). Doppio e Mira secondo master. Contatori persistenti letti prima del turno, aggiornati al commit; eventi di Bottega aggiornati subito. I bonus P si sommano, modifiche di V separatamente, F applicato per slot. Le Piume non copiano Piume. Tutti gli effetti monetari soggetti ai cap del master. Piume marcate con archetipi solo per discovery, non limitano equipaggiamento.
Disponibilità: 80 tutte disponibili nel pool base del prototipo completo; nella release le comuni e non comuni tutte dall'inizio, rare/leggendarie sbloccate orizzontalmente (03). Nessuna attivazione da oggetti non posseduti.

## 1. Piume
### Oche
ID | Nome | Rarità | Effetto
---|---|---|---
F001 | Sentinella dello Stormo | C | Ogni Oca effettivamente attivata: +20 P.
F002 | Piuma del Richiamo | C | Se almeno una Oca attivata: +4 F.
F003 | Piuma del Nido | C | Primo LAND del turno su Oca: +35 P.
F004 | Piuma del Migratore | U | Per ogni Oca effettiva oltre la prima: +3 F.
F005 | Piuma della Rotta | U | Se movimento iniziale 9 e almeno una Oca: ×1.6 F.
F006 | Piuma della Compagna | U | Se Mira e Oca: ×1.7 F.
F007 | Piuma del Canto | U | Due Oche effettive nello stesso turno: +1 Ducato una volta.
F008 | Piuma dello Stormo | R | Ogni salto Oca effettivo dopo il primo: ×2 F.
F009 | Piuma del Capostormo | R | Contatore Run +1 per turno con almeno 2 Oche; ×(1+0.12*n) F.
F010 | Piuma d'Oro Puro | L | Ogni Oca effettiva: +3 Ducati e +1 F base Giro dal turno successivo.

### Precisione
ID | Nome | Rarità | Effetto
---|---|---|---
F011 | Piuma del Sentiero | C | Ogni LAND Acqua: +35 P.
F012 | Piuma del Mirino | C | Mira: +30 P.
F013 | Piuma della Misura | C | Movimento iniziale 1..3: +5 F.
F014 | Piuma del Passo Breve | U | Mira: V finale ×2.
F015 | Piuma del Compasso | U | Mira con LAND finale standard: ×1.6 F.
F016 | Piuma della Riva | U | LAND finale 55..62: +80 P.
F017 | Piuma dell'Ago | U | Mira con risultato numerico 1: ×2 F.
F018 | Piuma della Firma | R | Mira: contatore Run +1; +2*n P, max n=100.
F019 | Piuma del Geometra | R | Mira: ×(1+0.25*k) F, k=numero facce del dado con valore numerico risolto, max 6.
F020 | Piuma dell'Orologiaio | L | Vassoio +1, selezione max 3; bonus Mira e Doppio restano distinti.

### Doppi
ID | Nome | Rarità | Effetto
---|---|---|---
F021 | Piuma del Gemello | C | Doppio: +8 F, recupera primo dado selezionato al commit se vivo.
F022 | Piuma delle Due Monete | C | Doppio: +45 P.
F023 | Piuma Ardente | C | Ogni LAND Fuoco: +5 F.
F024 | Piuma dello Zecchino | U | Doppio: +2 Ducati.
F025 | Piuma del Simmetrista | U | Doppio pari: ×1.8 F.
F026 | Piuma del Dispari | U | Doppio dispari: ×1.8 F.
F027 | Piuma dei Sei | U | Doppio con valore >=5: +90 P.
F028 | Piuma del Dado Gemello | R | Doppio: ×2.3 F.
F029 | Piuma dell'Incisore | R | Contatore Run +1 per Doppio; +n F.
F030 | Piuma dei Tre Fratelli | L | Doppio: ×3 F; tripla numerica uguale con Orologiaio: ×5 invece.

### Sigilli
ID | Nome | Rarità | Effetto
---|---|---|---
F031 | Piuma del Timbratore | C | Ogni LAND con sigillo attivo: +25 P.
F032 | Piuma del Marmista | C | Ogni LAND Pietra: +4 F.
F033 | Piuma della Resina | C | Primo sigillo attraversato o raggiunto: +40 P.
F034 | Piuma del Cartografo | U | Per sigillo installato e attivo: +15 P e +1 F.
F035 | Piuma del Tracciatore | U | Per sigillo distinto visitato nel turno: ×1.25 F.
F036 | Piuma della Bottega | U | Primo LAND su sigillo: +2 Ducati.
F037 | Piuma del Pontefice | U | Se due sigilli distinti visitati: +7 F.
F038 | Piuma dell'Architetto | R | ×(1+0.12*k) F, k=sigilli attivi installati.
F039 | Piuma del Mosaico | R | Per segno distinto visitato su sigillo: ×1.5 F (Velo conta tutti e quattro).
F040 | Piuma del Gran Maestro | L | Ogni sigillo distinto visitato: ×1.8 F.

### Trappole
ID | Nome | Rarità | Effetto
---|---|---|---
F041 | Piuma del Custode | C | Ogni LAND Pozzo, Labirinto, Prigione, Scheletro: +40 P.
F042 | Piuma del Fuggiasco | C | Contratto riuscito: +6 F.
F043 | Piuma del Lanterniere | C | LAND Labirinto: +3 F.
F044 | Piuma del Galeotto | U | Contatore Run +3 per LAND Pozzo, Labirinto o Prigione; +n F.
F045 | Piuma della Chiave | U | Contratto riuscito: ×1.75 F.
F046 | Piuma del Viandante | U | LAND Locanda o Ponte: +80 P.
F047 | Piuma del Salvatore | U | Scheletro attivato: +4 Ducati.
F048 | Piuma del Necromante | R | Scheletro attivo concede +10 lanci invece di +6 e installa fino a 3 Sigilli Oca di Legno su standard vuote, a commit, RNG effetti.
F049 | Piuma del Liberatore | R | Contatore Run +1 per contratto riuscito; ×(1+0.25*n) F.
F050 | Piuma dell'Alba | L | Per reset Scheletro già avvenuto prima del turno: ×2 F, in aggiunta al buff base.

### Rimbalzi
ID | Nome | Rarità | Effetto
---|---|---|---
F051 | Piuma del Molo | C | Primo segmento negativo: +40 P.
F052 | Piuma della Marea | C | Ogni rimbalzo: +3 F.
F053 | Piuma del Granchio | C | Movimento iniziale negativo: +5 F.
F054 | Piuma d'Elastico | U | Ogni evento bounce: ×1.75 F.
F055 | Piuma del Pendolo | U | Se almeno un segmento positivo e uno negativo: +6 F.
F056 | Piuma della Risacca | U | Per 5 passi fisici all'indietro completi: +2 F.
F057 | Piuma del Ritorno | U | LAND finale con indice minore della partenza del turno: ×1.8 F (teleport incluso).
F058 | Piuma del Gambero | R | Ogni segmento fisico negativo: ×2.5 F.
F059 | Piuma della Spirale Inversa | R | Contatore Run +1 per turno con bounce; ×(1+0.15*n) F.
F060 | Piuma dell'Eterno Ritorno | L | Ogni bounce distinto dopo il primo nel turno: ×3 F.

### Vetro e forgia
ID | Nome | Rarità | Effetto
---|---|---|---
F061 | Piuma della Scintilla | C | Per dado Vetro lanciato: +40 P.
F062 | Piuma del Fabbro | C | Per dado non Legno lanciato: +2 F (prestiti esclusi).
F063 | Piuma della Bilancia | C | Per dado Piombo lanciato: +25 P.
F064 | Piuma del Cristallo | U | Con almeno un Vetro: ×1.5 F.
F065 | Piuma del Gioielliere | U | Con almeno una Giada: +8 F.
F066 | Piuma della Fornace | U | Per faccia non standard uscita (retromarcia, zero, 7–9, Piuma, Jolly, 2x): +45 P.
F067 | Piuma del Crogiolo | U | Se almeno due materiali distinti non prestito lanciati: ×1.7 F.
F068 | Piuma del Frantumatore | R | Contatore Run +1 per Vetro rotto; ×(1+0.5*n) F, dal turno seguente.
F069 | Piuma del Prisma | R | Per materiale distinto non prestito lanciato: ×1.6 F.
F070 | Piuma della Pietra Filosofale | L | Per dado Vetro lanciato: ×2 F aggiuntivo; non impedisce la rottura.

### Economia
ID | Nome | Rarità | Effetto
---|---|---|---
F071 | Piuma del Pedaggio | C | Per PASS su multiplo di 10: +2 Ducati.
F072 | Piuma del Granaio | C | Ogni LAND Grano: +40 P.
F073 | Piuma del Borsellino | C | Se saldo al roll >=10: +4 F.
F074 | Piuma dell'Esattore | U | +floor(saldo al roll/3) F.
F075 | Piuma del Tesoriere | U | +5 P per Ducato al roll, max 200 P.
F076 | Piuma del Mercante | U | Se saldo al roll >=25: ×1.7 F.
F077 | Piuma del Cambiavalute | U | Per dado Ottone lanciato: +5 F.
F078 | Piuma del Banchiere | R | ×(1+0.05*min(saldo al roll,60)) F.
F079 | Piuma del Mecenate | R | Contatore Run +1 per acquisto non reroll dopo aver equipaggiato questa Piuma; +2*n F.
F080 | Piuma del Re Mida | L | ×(1+0.2*min(floor(saldo al roll/5),20)) F; nessuna spesa automatica.

## 2. Sigilli (12)
Posizionamento permanente in run su standard vuota. PASS e LAND distinti. Tutti comuni di bottega a peso uguale salvo Velo e Specchio peso 0.5; prezzo in Ducati. Gli eventi di movimento condividono cap globale.
ID | Nome | Prezzo | Trigger ed effetto
---|---|---:|---
S01 | Oca di Legno | 5 | LAND: ×1.25 F e ripeti metà magnitudine segmento entrante arrotondata per eccesso, stessa direzione; zero non muove.
S02 | Molla | 4 | LAND: -3 passi e +2 F, bounce.
S03 | Zecca | 5 | PASS +2 Ducati, LAND +4, una sola ricompensa per evento.
S04 | Incudine | 6 | LAND: V finale ×2 se è LAND finale; al commit +1 a faccia numerica casuale di dado lanciato permanente, max 9, una volta per turno per sigillo.
S05 | Calamita | 5 | PRE-LAND: attrae da standard adiacente; precedenze master.
S06 | Specchio | 6 | LAND: ripete bonus P/F intrinseci non-movimento del LAND finale precedente, senza V, contatori o ricorsione.
S07 | Velo | 6 | PASS/LAND: tutti 4 Segni contemporaneamente, senza duplicare stesso trigger.
S08 | Fonte | 3 | LAND +70 P; PASS +15 P.
S09 | Braciere | 4 | LAND +6 F; PASS +1 F.
S10 | Meridiana | 6 | LAND +1 lancio, max 1 per Giro per sigillo.
S11 | Bivio | 4 | LAND: scegli fermati o avanza 2 passi (cap movimento); se non può muovere resta.
S12 | Incisione | 5 | LAND: ×1.5 F se Mira, altrimenti +25 P.
Se regola del Giro disattiva un sigillo, nessun effetto, ma persiste. Modifica V finale solo se coincide con LAND finale. La Faccia Piuma non sostituisce sigillo; esegue effetto non-movimento del sigillo, poi Oca virtuale con priorità rispetto a movimento del sigillo (si scarta l'altro movimento).

## 3. Talismani (15)
Consumabili una volta, slot limitati, target validato, pagamento prima dell'effetto. PREP prima del roll, ADJUST prima del movimento. Effetti "prossimo turno" = prossimo roll, si estinguono anche se score 0. Un talismano per ID attivo per turno, nessuna duplicazione dello stesso bonus; più talismani distinti PREP consentiti.
ID | Nome | Prezzo | Fase | Effetto
---|---|---:|---|---
T01 | Bussola d'Ottone | 4 | PREP | Blocca una faccia di un dado selezionato per prossimo roll (consuma comunque RNG di quel dado; selezione bloccata).
T02 | Colla di Resina | 3 | PREP | Installa sigillo casuale da pool su standard vuota attuale; disabilitato altrimenti.
T03 | Clessidra Rotta | 4 | PREP | +2 lanci entro cap.
T04 | Lima del Baro | 3 | ADJUST | Capovolge un dado lanciato alla faccia opposta fisica; se Jolly riapre scelta.
T05 | Pietra Focaia | 3 | PREP | ×2 F prossimo roll; solo se nessun Soffio speso da inizio PREP, blocca Soffio sino al roll.
T06 | Borsa Pesante | 2 | PREP | Scegli 1..min(10,saldo) Ducati, paga e ottieni +20 P ciascuno al prossimo roll.
T07 | Filo Rosso | 3 | ADJUST | Movimento iniziale +1 o -1 a scelta, dopo modificatori, entro clamp.
T08 | Moneta Fortunata | 2 | PREP | +3 Ducati immediati (prezzo basso per premiare acquisizione; da testare).
T09 | Chiave di Rame | 3 | PREP | Se contratto pendente, garantisce successo prossimo roll.
T10 | Gesso | 2 | PREP | Applica +50 P prossimo roll.
T11 | Mantello | 4 | PREP | Ignora un malus numerico della regola del Giro nel prossimo turno; non ignora vincoli di selezione o Mietitore.
T12 | Sale | 3 | PREP | Impedisce rottura di un Vetro scelto per prossimo roll, se lanciato.
T13 | Calibro | 3 | ADJUST | Cambia valore risolto di una faccia numerica di ±1, clamp -4..9; non modifica faccia stampata.
T14 | Sacchetto di Riserva | 3 | PREP | +1 Soffio, massimo 4.
T15 | Ceralacca | 4 | PREP | Sposta un sigillo esistente su un'altra standard vuota; conserva ID e contatori Giro.

## 4. Regole del Tavolo (20)
Pool 8 lievi, 8 boss, 4 finali. Reveal prima della Bottega. Una attiva per Giro. Effetti deterministici, nessuna disattivazione irreversibile di oggetti. Se un vincolo non ha azioni legali, fallback dichiarato nella scheda.
ID | Nome | Classe | Regola
---|---|---|---
R01 | Vento Contrario | Lieve | Se somma movimento risolto >=10, -1 movimento iniziale.
R02 | Tassa sul Ponte | Lieve | Ogni PASS/LAND Grano paga 1 Ducato; se insufficiente -20 P per visita.
R03 | Nebbia | Lieve | Soffi iniziali -1.
R04 | Carta Umida | Lieve | V finale delle standard -5, minimo 0.
R05 | Pedaggio d'Inverno | Lieve | Primo bonus Ducati di ogni turno ridotto di 1, minimo 0.
R06 | Sentiero Stretto | Lieve | Mira +1 F invece di +2.
R07 | Campane Lontane | Lieve | Primo salto Oca: ×1.25 invece di ×1.5.
R08 | Dazio del Fabbro | Lieve | Materiale Ottone paga max 1 Ducato per dado al roll.
R09 | Silenzio delle Oche | Boss | Disattiva Oche di indice dispari nell'elenco ordinato 1-based (5,14,23,32,41,50,59). LAND normale.
R10 | Mano Pesante | Boss | Esattamente 2 dadi; prestito se necessario.
R11 | Inquisitore | Boss | Se movimento iniziale firmato uguale al precedente, score 0 (primo libero).
R12 | Ceralacca Nera | Boss | Disattiva sigilli su indici pari per Giro.
R13 | Fiera Vuota | Boss | Talismani non utilizzabili per Giro, si conservano; Soffi +1.
R14 | Notaio | Boss | Doppio non dà bonus base +3 F (Piume Doppio ancora attive).
R15 | Rintocchi | Boss | Ogni terzo roll V finale=0 (bonus P preservati).
R16 | Acqua Alta | Boss | Ogni segmento negativo perde 1 P per passo, non riduce F.
R17 | Mietitore d'Inchiostro | Finale | Dal roll 3, minaccia pos=1+5*(roll-3), avanza a inizio roll dopo decremento lanci; perdita se posizione della pedina <= minaccia (anche a seguito di Scheletro), verificata prima movimento e dopo ogni segmento/teleport, ingresso 63 prevale solo se non già sconfitti. Nessuna minaccia fino al 3; nessun attraversamento retro sotto frontiera.
R18 | Spirale d'Oro Spezzata | Finale | Soglia ×1.25 arrotondata per eccesso; roll 3,6,9... disabilita per quel turno una Piuma scelta RNG effetti (tra equipaggiate), prima di ADJUST.
R19 | Il Giudice della Misura | Finale | Ogni secondo roll bonus Mira/Doppio base=0; se movimento iniziale >9 F finale ×0.75.
R20 | L'Ultima Stampa | Finale | Primo LAND su ciascun Segno nel turno normale, ulteriori LAND dello stesso Segno -15 P per Segno ripetuto; cap -90 P/turno. Segni Velo valutati distintamente.
