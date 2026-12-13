// Player-facing Italian copy, separate from engine specifications.
import type {FeatherId,SealId,TalismanId} from '../engine/content.ts';
import type {Run} from '../engine/run.ts';
import type {PawnId} from '../engine/pawns.ts';
import type {ChallengeId} from '../engine/modes.ts';
type Copy=readonly [string,string?];
export const FEATHER_COPY:Readonly<Record<FeatherId,Copy>>={
  "F001": [
    "+20 punti base per ogni Oca attivata."
  ],
  "F002": [
    "+4 al moltiplicatore se attivi almeno un’Oca."
  ],
  "F003": [
    "+35 punti base la prima volta che ti fermi su un’Oca nel turno.",
    "Vale anche se l’Oca è addormentata."
  ],
  "F004": [
    "+3 al moltiplicatore per ogni Oca attivata dopo la prima."
  ],
  "F005": [
    "Moltiplicatore ×1,6 se il movimento iniziale è 9 e attivi un’Oca."
  ],
  "F006": [
    "Moltiplicatore ×1,7 se lanci un solo dado e attivi un’Oca."
  ],
  "F007": [
    "Guadagni 1 Ducato se attivi almeno 2 Oche nello stesso turno."
  ],
  "F008": [
    "Ogni salto d’Oca dopo il primo raddoppia il moltiplicatore.",
    "Due salti: ×2; tre: ×4. Contano i salti effettivi."
  ],
  "F009": [
    "Ogni turno con almeno 2 Oche aumenta del 12% il moltiplicatore dei lanci futuri.",
    "Si accumula per tutta la partita, dal turno successivo. Dopo 3 turni riusciti: ×1,36."
  ],
  "F010": [
    "Ogni Oca attivata ti regala 3 Ducati e potenzia i lanci successivi.",
    "Per ogni Oca, +1 al moltiplicatore di partenza dal turno successivo, fino alla fine del Giro."
  ],
  "F011": [
    "+35 punti base ogni volta che ti fermi su Acqua."
  ],
  "F012": [
    "+30 punti base quando lanci un solo dado."
  ],
  "F013": [
    "+5 al moltiplicatore se il movimento iniziale è di 1, 2 o 3 caselle."
  ],
  "F014": [
    "Con un solo dado, raddoppi il valore della casella finale.",
    "Non raddoppia gli altri punti base ottenuti durante il viaggio."
  ],
  "F015": [
    "Moltiplicatore ×1,6 se lanci un solo dado e finisci su una casella normale."
  ],
  "F016": [
    "+80 punti base se finisci tra le caselle 55 e 62."
  ],
  "F017": [
    "Con un solo dado, se ottieni 1 raddoppi il moltiplicatore."
  ],
  "F018": [
    "Ogni lancio con un solo dado potenzia i futuri lanci singoli.",
    "+2 punti base per ogni lancio singolo precedente da quando possiedi la Piuma. Massimo +200; vale solo con un dado."
  ],
  "F019": [
    "Con un solo dado, più facce uguali hai, più alto è il moltiplicatore.",
    "Conta le facce che riportano il numero ottenuto: una = ×1,25; due = ×1,5; sei = ×2,5. Solo risultati numerici."
  ],
  "F020": [
    "Hai 4 dadi tra cui scegliere e puoi lanciarne fino a 3.",
    "Le Regole che impongono un numero di dadi hanno la precedenza. Due risultati numerici uguali valgono come Doppio."
  ],
  "F021": [
    "+8 al moltiplicatore quando ottieni un Doppio.",
    "Il primo dado selezionato torna disponibile se non si rompe."
  ],
  "F022": [
    "+45 punti base quando ottieni un Doppio."
  ],
  "F023": [
    "+5 al moltiplicatore ogni volta che ti fermi su Fuoco."
  ],
  "F024": [
    "Guadagni 2 Ducati quando ottieni un Doppio."
  ],
  "F025": [
    "Moltiplicatore ×1,8 con due risultati numerici pari uguali."
  ],
  "F026": [
    "Moltiplicatore ×1,8 con due risultati numerici dispari uguali."
  ],
  "F027": [
    "+90 punti base con un Doppio di valore 5 o superiore."
  ],
  "F028": [
    "Moltiplicatore ×2,3 quando ottieni un Doppio."
  ],
  "F029": [
    "Ogni Doppio aumenta di 1 il moltiplicatore dei tuoi lanci futuri.",
    "Si accumula per tutta la partita, dal turno successivo."
  ],
  "F030": [
    "Triplica il moltiplicatore con un Doppio.",
    "Se lanci tre dadi e ottieni tre numeri identici, lo moltiplica per 5 invece che per 3."
  ],
  "F031": [
    "+25 punti base ogni volta che ti fermi su un Sigillo attivo."
  ],
  "F032": [
    "+4 al moltiplicatore ogni volta che ti fermi su Pietra."
  ],
  "F033": [
    "+40 punti base la prima volta che visiti un Sigillo attivo nel turno.",
    "Basta passarci sopra, non devi fermarti."
  ],
  "F034": [
    "Ogni Sigillo attivo sul tabellone ti dà +15 punti base e +1 al moltiplicatore.",
    "Non serve visitarlo: il bonus vale per ogni lancio."
  ],
  "F035": [
    "Moltiplicatore ×1,25 per ogni Sigillo diverso che visiti nel turno.",
    "Basta attraversarlo. Tornare sullo stesso Sigillo non aggiunge un altro bonus."
  ],
  "F036": [
    "Guadagni 2 Ducati la prima volta che ti fermi su un Sigillo attivo nel turno."
  ],
  "F037": [
    "+7 al moltiplicatore se visiti almeno 2 Sigilli diversi nello stesso turno.",
    "Conta anche attraversarli."
  ],
  "F038": [
    "Aumenta il moltiplicatore del 12% per ogni Sigillo attivo sul tabellone.",
    "Non serve visitarli. Con 3 Sigilli attivi: ×1,36."
  ],
  "F039": [
    "Moltiplicatore ×1,5 per ogni tipo di casella con Sigillo che visiti.",
    "Grano, Acqua, Fuoco e Pietra contano una volta ciascuno nel turno. Il Sigillo Velo vale tutti e quattro."
  ],
  "F040": [
    "Moltiplicatore ×1,8 per ogni Sigillo diverso visitato nel turno.",
    "Conta anche passarci sopra. Due Sigilli diversi: ×3,24."
  ],
  "F041": [
    "+40 punti base ogni volta che ti fermi su Pozzo, Labirinto, Prigione o Scheletro."
  ],
  "F042": [
    "+6 al moltiplicatore quando completi un contratto."
  ],
  "F043": [
    "+3 al moltiplicatore ogni volta che ti fermi nel Labirinto."
  ],
  "F044": [
    "Pozzo, Labirinto e Prigione potenziano tutti i tuoi lanci futuri.",
    "Ogni volta che ti fermi in uno di questi luoghi, accumuli +3 al moltiplicatore dal turno successivo, per tutta la partita."
  ],
  "F045": [
    "Moltiplicatore ×1,75 quando completi un contratto."
  ],
  "F046": [
    "+80 punti base ogni volta che ti fermi su Locanda o Ponte."
  ],
  "F047": [
    "Guadagni 4 Ducati ogni volta che lo Scheletro ti fa rinascere."
  ],
  "F048": [
    "Quando rinasci, recuperi 10 lanci invece di 6.",
    "Inoltre compaiono fino a 3 Sigilli Oca di Legno su caselle normali libere, scelti a caso. Resta il limite di 24 lanci."
  ],
  "F049": [
    "Ogni contratto riuscito aumenta del 25% il moltiplicatore dei lanci futuri.",
    "Si accumula per tutta la partita: dopo 2 contratti, ×1,5. Vale dal turno successivo."
  ],
  "F050": [
    "Raddoppia il moltiplicatore per ogni resurrezione già avvenuta in questo Giro.",
    "Una resurrezione: ×2; due: ×4. Vale dai lanci successivi."
  ],
  "F051": [
    "+40 punti base se fai almeno un passo all’indietro nel turno."
  ],
  "F052": [
    "+3 al moltiplicatore per ogni rimbalzo."
  ],
  "F053": [
    "+5 al moltiplicatore se il movimento iniziale è all’indietro."
  ],
  "F054": [
    "Moltiplicatore ×1,75 per ogni rimbalzo."
  ],
  "F055": [
    "+6 al moltiplicatore se nello stesso turno cammini avanti e indietro."
  ],
  "F056": [
    "+2 al moltiplicatore ogni 5 passi all’indietro.",
    "Contano i passi effettivamente percorsi, non i teletrasporti."
  ],
  "F057": [
    "Moltiplicatore ×1,8 se finisci dietro la casella da cui sei partito.",
    "Vale anche se sei tornato indietro con un teletrasporto."
  ],
  "F058": [
    "Moltiplicatore ×2,5 ogni volta che inizi un tratto di cammino all’indietro.",
    "Un tratto di più passi conta una volta sola. I teletrasporti non contano."
  ],
  "F059": [
    "Ogni turno con almeno un rimbalzo aumenta del 15% il moltiplicatore dei lanci futuri.",
    "Si accumula per tutta la partita, dal turno successivo."
  ],
  "F060": [
    "Triplica il moltiplicatore per ogni rimbalzo dopo il primo nello stesso turno.",
    "Due rimbalzi: ×3; tre: ×9."
  ],
  "F061": [
    "+40 punti base per ogni dado di Vetro che lanci."
  ],
  "F062": [
    "+2 al moltiplicatore per ogni dado lanciato che non sia di Legno.",
    "I dadi in prestito non contano."
  ],
  "F063": [
    "+25 punti base per ogni dado di Piombo che lanci."
  ],
  "F064": [
    "Moltiplicatore ×1,5 se lanci almeno un dado di Vetro."
  ],
  "F065": [
    "+8 al moltiplicatore se lanci almeno un dado di Giada."
  ],
  "F066": [
    "+45 punti base per ogni faccia speciale ottenuta.",
    "Valgono numeri negativi, 0, 7–9, Piuma, Jolly e 2×: tutte le facce diverse dai numeri da 1 a 6."
  ],
  "F067": [
    "Moltiplicatore ×1,7 se lanci dadi di almeno 2 materiali diversi.",
    "I dadi in prestito non contano."
  ],
  "F068": [
    "Ogni dado di Vetro che si rompe potenzia i tuoi lanci futuri del 50%.",
    "Il bonus si accumula per tutta la partita, dal turno successivo: due dadi rotti = ×2."
  ],
  "F069": [
    "Moltiplicatore ×1,6 per ogni materiale diverso che lanci.",
    "Due materiali diversi: ×2,56. I dadi in prestito non contano."
  ],
  "F070": [
    "Raddoppia il moltiplicatore per ogni dado di Vetro che lanci.",
    "Due dadi di Vetro: ×4. Possono ancora rompersi."
  ],
  "F071": [
    "Guadagni 2 Ducati ogni volta che passi oltre una casella multipla di 10.",
    "10, 20, 30, 40, 50, 60. Fermarti su una di queste non basta."
  ],
  "F072": [
    "+40 punti base ogni volta che ti fermi su Grano."
  ],
  "F073": [
    "+4 al moltiplicatore se possiedi almeno 10 Ducati quando lanci."
  ],
  "F074": [
    "+1 al moltiplicatore ogni 3 Ducati che possiedi quando lanci.",
    "Con 10 Ducati ottieni +3. Non spendi denaro."
  ],
  "F075": [
    "+5 punti base per ogni Ducato che possiedi quando lanci.",
    "Massimo +200 punti base. Non spendi denaro."
  ],
  "F076": [
    "Moltiplicatore ×1,7 se possiedi almeno 25 Ducati quando lanci."
  ],
  "F077": [
    "+5 al moltiplicatore per ogni dado d’Ottone che lanci."
  ],
  "F078": [
    "Aumenta il moltiplicatore del 5% per ogni Ducato che possiedi.",
    "Conta il saldo al lancio, fino a 60 Ducati (×4). Non spendi denaro."
  ],
  "F079": [
    "Ogni acquisto aumenta di 2 il moltiplicatore dei tuoi lanci futuri.",
    "Contano acquisti e operazioni in Forgia effettuati mentre possiedi questa Piuma, non i rinnovi delle offerte."
  ],
  "F080": [
    "Aumenta il moltiplicatore del 20% ogni 5 Ducati che possiedi.",
    "Conta il saldo al lancio, fino a 100 Ducati (×5). Non spendi denaro."
  ]
};
export const SEAL_COPY:Readonly<Record<SealId,Copy>>={
  "S01": [
    "Quando ti fermi qui, moltiplicatore ×1,25 e riparti per metà del tragitto appena fatto.",
    "Arrotonda per eccesso e continua nella stessa direzione. Se non ti eri mosso, non riparti."
  ],
  "S02": [
    "Quando ti fermi qui, torni indietro di 3 caselle e ottieni +2 al moltiplicatore.",
    "Conta come rimbalzo."
  ],
  "S03": [
    "Guadagni 2 Ducati se passi di qui, oppure 4 se ti fermi."
  ],
  "S04": [
    "Se ti fermi qui, potenzi di 1 una faccia di un dado lanciato.",
    "Una faccia numerica a caso, fino al valore 9, su un dado non in prestito. Una volta per Incudine nel turno. Se è anche la tua ultima casella, il suo valore raddoppia."
  ],
  "S05": [
    "Ti attira qui se stai per fermarti su una casella normale adiacente."
  ],
  "S06": [
    "Quando ti fermi qui, copi i bonus della casella finale del lancio precedente.",
    "Solo i bonus propri della casella ai punti base e al moltiplicatore. Non copi spostamenti, Piume, valore della casella o un altro Specchio."
  ],
  "S07": [
    "Questa casella vale contemporaneamente Grano, Acqua, Fuoco e Pietra.",
    "Vale sia quando passi sia quando ti fermi; ogni singolo effetto scatta una sola volta per evento."
  ],
  "S08": [
    "+15 punti base se passi di qui, oppure +70 se ti fermi."
  ],
  "S09": [
    "+1 al moltiplicatore se passi di qui, oppure +6 se ti fermi."
  ],
  "S10": [
    "Recuperi 1 lancio quando ti fermi qui.",
    "Una sola volta per Giro per ciascuna Meridiana."
  ],
  "S11": [
    "Quando ti fermi qui, puoi scegliere di avanzare di altre 2 caselle.",
    "Se non puoi più muoverti, rimani qui."
  ],
  "S12": [
    "Se ti fermi qui dopo aver lanciato un solo dado, moltiplicatore ×1,5.",
    "Se hai lanciato più dadi, ottieni invece +25 punti base."
  ]
};
export const TALISMAN_COPY:Readonly<Record<TalismanId,Copy>>={
  "T01": [
    "Scegli quale faccia uscirà su un dado al prossimo lancio.",
    "Dovrai includere quel dado nel lancio."
  ],
  "T02": [
    "Installa un Sigillo casuale sulla casella in cui ti trovi.",
    "Deve essere una casella normale senza Sigillo."
  ],
  "T03": [
    "Recuperi 2 lanci (fino a un massimo di 24)."
  ],
  "T04": [
    "Capovolgi un dado appena lanciato sulla faccia opposta.",
    "Se ottieni un Jolly, scegli il suo valore."
  ],
  "T05": [
    "Raddoppia il moltiplicatore del prossimo lancio.",
    "Non puoi usarla se hai già usato un Soffio in questo turno. Dopo averla attivata, non puoi usare il Soffio prima di lanciare."
  ],
  "T06": [
    "Spendi fino a 10 Ducati per potenziare il prossimo lancio.",
    "Ogni Ducato speso ti regala 20 punti base."
  ],
  "T07": [
    "Aumenta o diminuisci di 1 il movimento iniziale del lancio.",
    "Entro i limiti di movimento."
  ],
  "T08": [
    "Guadagni subito 3 Ducati."
  ],
  "T09": [
    "Completi automaticamente il contratto attivo al prossimo lancio.",
    "Devi avere un contratto in corso."
  ],
  "T10": [
    "+50 punti base al prossimo lancio."
  ],
  "T11": [
    "Per il prossimo lancio, neutralizzi la penalità della Regola del Giro.",
    "Non elimina l’obbligo di lanciare due dadi, il blocco dei Talismani o l’inseguimento del Mietitore."
  ],
  "T12": [
    "Scegli un dado di Vetro: non si romperà se lo lanci nel prossimo turno."
  ],
  "T13": [
    "Aumenta o diminuisci di 1 il numero ottenuto su un dado.",
    "Tra −4 e 9. Non cambia le facce del dado per i lanci futuri."
  ],
  "T14": [
    "Recuperi 1 Soffio (fino a un massimo di 4)."
  ],
  "T15": [
    "Sposta un Sigillo su un’altra casella normale libera.",
    "Conserva gli utilizzi già consumati in questo Giro."
  ]
};
export const RULE_COPY=[
  "Se il tuo movimento iniziale è di almeno 10 caselle, ne percorri una in meno.",
  "Ogni volta che passi o ti fermi su Grano, paghi 1 Ducato. Se non ne hai, perdi 20 punti base.",
  "Inizi il Giro con un Soffio in meno.",
  "Le caselle normali valgono 5 punti base in meno quando ci finisci il turno (minimo zero).",
  "La prima ricompensa in Ducati di ogni turno è ridotta di 1.",
  "Lanciare un solo dado ti dà +1 al moltiplicatore anziché +2.",
  "Il primo salto d’Oca vale ×1,25 al moltiplicatore anziché ×1,5.",
  "Ogni dado d’Ottone lanciato ti costa 1 Ducato, se ne hai.",
  "Le Oche 5, 14, 23, 32, 41, 50 e 59 dormono: non ti fanno saltare e non danno il bonus.",
  "Devi lanciare esattamente due dadi. Se te ne mancano, ne ricevi in prestito.",
  "Non ripetere lo stesso movimento iniziale del lancio precedente. Se lo fai, ottieni zero punti. Avanti e indietro contano diversamente.",
  "I Sigilli sulle caselle pari (2, 4, 6…) non funzionano in questo Giro.",
  "Non puoi usare i Talismani in questo Giro, ma non li perdi. In compenso inizi con un Soffio in più.",
  "Due numeri uguali non danno più il normale +3 al moltiplicatore. Le Piume legate ai Doppi funzionano ancora.",
  "Ogni terzo lancio, la casella finale vale zero. I punti base guadagnati lungo la strada restano.",
  "Ogni passo indietro ti costa 1 punto base. Il moltiplicatore non cambia.",
  "Dal terzo lancio il Mietitore ti insegue: parte dalla casella 1 e avanza di 5 a ogni lancio. Se sei sulla sua casella o dietro di lui, perdi. Attenzione anche ai ritorni e ai teletrasporti.",
  "Ti servono il 25% di punti in più per completare il Giro. Ogni terzo lancio, una delle tue Piume viene disattivata a caso per quel turno.",
  "Ogni secondo lancio perdi i bonus normali del dado singolo e del Doppio. Se il movimento iniziale supera 9, il moltiplicatore finale diminuisce del 25%.",
  "Nello stesso turno, ogni volta che ti fermi di nuovo su un tipo di casella già incontrato perdi 15 punti base (massimo 90). Grano, Acqua, Fuoco e Pietra contano separatamente, anche con Velo."
] as const;
export const PAWN_COPY:Readonly<Record<PawnId,string>>={
  "P01": "Hai 13 lanci a ogni Giro: un tentativo in più rispetto alla maggior parte dei Viandanti.",
  "P02": "Inizi con un dado modificato. Una volta per Giro puoi capovolgere gratuitamente un dado appena lanciato.",
  "P03": "Hai solo 10 lanci per Giro, ma puoi equipaggiare 6 Piume. Fallire un contratto non azzera il punteggio del turno.",
  "P04": "Inizi con 3 Sigilli diversi e paghi i Sigilli il 25% in meno (prezzo arrotondato per difetto, minimo 1 Ducato).",
  "P05": "Anche la casella 35 ti fa rinascere. Ogni resurrezione moltiplica per 1,15 i lanci futuri, per tutta la partita.",
  "P06": "Inizi con 2 dadi di Vetro e puoi tenere 3 Talismani. Ricevi un Talismano gratis dopo i Giri 4, 6 e 7, se hai spazio."
};
export const CHALLENGE_COPY:Readonly<Record<ChallengeId,string>>={
  "C01": "Gioca con l’Alchimista, sei dadi di Vetro e 8 Ducati. I dadi possono rompersi.",
  "C02": "Parti dal centro e raggiungi il bordo. Le caselle mantengono i loro effetti.",
  "C03": "Hai poche occasioni per lanciare, 13 Oche in più e obiettivi del 50% più alti.",
  "C04": "Con il Baro puoi capovolgere due dadi per Giro, anziché uno. Inizi con almeno un dado dai numeri bassi.",
  "C05": "Lancia un solo dado per volta, con più tentativi a disposizione e la Piuma del Passo Breve.",
  "C06": "Lancia sempre due dadi: quattro hanno solo facce dispari, due solo pari. Inizi con la Piuma del Gemello.",
  "C07": "Inizi con otto Sigilli invece di tre. Gli obiettivi sono del 50% più alti.",
  "C08": "Gioca con il Galeotto. Troverai due Labirinti aggiuntivi, alle caselle 16 e 47.",
  "C09": "Gioca con il Becchino: pochi lanci, ma ogni resurrezione ne recupera 8 (10 con il Necromante).",
  "C10": "Inizi senza Ducati e senza interessi sui risparmi. Hai la Piuma del Pedaggio.",
  "C11": "Inizi con 25 Ducati e la Piuma dell’Esattore. I prezzi aumentano di 2 Ducati, gli obiettivi del 30%.",
  "C12": "Uno dei dadi ha facce −2, −3, 0, 4, 5, 6. Inizi con la Piuma del Gambero.",
  "C13": "Puoi usare la Forgia della Bottega una sola volta in tutta la partita. Inizi con la Piuma del Cartografo.",
  "C14": "Hai due lanci in più e una Clessidra Rotta. Nel quarto Giro ti inseguirà il Mietitore.",
  "C15": "Dal secondo Giro affronti sempre un Boss e dal sesto un Boss finale. Obiettivi più alti del 20%; inizi con 8 Ducati."
};
export const DIFFICULTY_COPY=[
  "Nessuna penalità.",
  "Obiettivi del 15% più alti.",
  "Acquisti, Forgia e rinnovi costano 1 Ducato in più.",
  "Un lancio in meno all’inizio di ogni Giro.",
  "Una seconda Prigione sul tabellone.",
  "Puoi guadagnare al massimo 4 Ducati di interessi.",
  "Un Soffio in meno a inizio Giro.",
  "Puoi portare un Talismano in meno.",
  "Premio di fine Giro ridotto di 1 Ducato.",
  "Per ottenere i premi per i punti extra devi raggiungere 2, 3 o 4 volte l’obiettivo.",
  "Obiettivi ulteriormente aumentati del 20%."
] as const;
export const fullCopy=(c:Copy)=>c.filter(Boolean).join(' ');
export const featherDescription=(id:FeatherId)=>fullCopy(FEATHER_COPY[id]);
export const sealDescription=(id:SealId)=>fullCopy(SEAL_COPY[id]);
export const talismanDescription=(id:TalismanId)=>fullCopy(TALISMAN_COPY[id]);
const dec=(n:number)=>n.toLocaleString('it-IT',{maximumFractionDigits:2});
export function featherProgress(r:Run,id:FeatherId):string|null{
 if(!r.feathers.includes(id))return null;
 const n=r.counters?.[id]??0;
 switch(id){
 case 'F009':return 'Bonus accumulato: ×'+dec(1+.12*n)+' · '+n+' turni con almeno 2 Oche';
 case 'F018':return 'Bonus accumulato: +'+2*Math.min(n,100)+' punti base con un solo dado';
 case 'F029':case 'F044':return 'Bonus accumulato: +'+n+' al moltiplicatore';
 case 'F049':return 'Bonus accumulato: ×'+dec(1+.25*n)+' · '+n+' contratti riusciti';
 case 'F050':return 'Bonus di questo Giro: ×'+dec(2**r.resets);
 case 'F059':return 'Bonus accumulato: ×'+dec(1+.15*n)+' · '+n+' turni con rimbalzo';
 case 'F068':return 'Bonus accumulato: ×'+dec(1+.5*n)+' · '+n+' dadi di Vetro rotti';
 case 'F079':return 'Bonus accumulato: +'+2*n+' al moltiplicatore · '+n+' acquisti';
 default:return null;
 }
}

export const MATERIAL_COPY={
 wood:'Nessun effetto speciale. Conta il numero che ottieni.',
 brass:'Guadagni 1 Ducato quando lo lanci. Se ottieni il numero più alto inciso sul dado, ne guadagni 3 invece di 1. Le penalità del Giro possono ridurre il premio.',
 glass:'Raddoppia il moltiplicatore del lancio, ma ha una probabilità del 25% di rompersi dopo ogni utilizzo.',
 lead:'Ti regala 25 punti base. Se lanci più dadi, riduce di 1 il movimento iniziale per ciascun dado di Piombo.',
 ivory:'Se hai un contratto attivo, lo completi automaticamente lanciando questo dado.',
 jade:'Se attivi almeno un’Oca, la faccia numerica uscita aumenta di 1 per i lanci futuri, fino a 9.'
} as const;
export const SPECIAL_FACE_COPY=[
 ['0','Non aggiunge movimento e regala +4 al moltiplicatore.'],
 ['−1…−4','Sottrai il numero dal movimento: puoi anche tornare indietro.'],
 ['7…9','Funzionano come i numeri normali, ma ti fanno avanzare di più.'],
 ['Oca','Vale 3. La prima casella normale su cui ti fermi durante il lancio si comporta come un’Oca.'],
 ['Jolly (★)','Dopo il lancio scegli un numero da 1 a 6.'],
 ['2×','Raddoppia la somma degli altri dadi, prima della penalità del Piombo. Da solo vale zero movimento.']
] as const;
export const CONTRACT_COPY={
 single:{goal:'Lancia un solo dado.',reward:'100 punti base, moltiplicatore ×2 e 1 lancio recuperato.'},
 even:{goal:'Ottieni un movimento iniziale pari (anche zero o negativo).',reward:'100 punti base, moltiplicatore ×2 e 1 lancio recuperato.'},
 seven:{goal:'Lancia due dadi con numeri che sommati danno 7.',reward:'Moltiplicatore ×3 e 6 Ducati.'},
 double:{goal:'Ottieni due risultati numerici uguali.',reward:'Moltiplicatore ×3 e 6 Ducati.'}
} as const;
export function rollBlock(r:Run,ids:readonly string[]):string|null{
 if(r.phase!=='prep')return 'Completa il lancio in corso.';
 if(r.prepBonus?.lock&&!ids.includes(r.prepBonus.lock.id))return 'Includi il dado scelto con la Bussola.';
 if(!ids.length)return 'Tocca i dadi che vuoi lanciare.';
 if((r.rule==='heavy'||r.challengeId==='C06')&&ids.length!==2)return 'In questo Giro devi lanciare esattamente due dadi.';
 return null;
}
export function blowBlock(r:Run,ids:readonly string[]):string|null{
 if(r.phase!=='prep')return 'Completa il lancio in corso.';
 if(r.blows<=0)return 'Hai esaurito i cambi di dadi per questo Giro.';
 if(r.prepBonus?.flint)return 'La Pietra Focaia impedisce di cambiare dadi prima del prossimo lancio.';
 if(r.prepBonus?.lock&&ids.includes(r.prepBonus.lock.id))return 'Non puoi cambiare il dado fissato dalla Bussola.';
 if(!ids.length)return 'Seleziona i dadi che vuoi sostituire.';
 return null;
}
