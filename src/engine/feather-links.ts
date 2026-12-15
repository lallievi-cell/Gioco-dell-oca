import type {FeatherId} from './content.ts';
type Link=readonly [FeatherId,FeatherId,string];
// Curated mechanical relationships, not numerical power predictions.
const links:readonly Link[]=[
 ['F001','F002','Gli stessi salti Oca alimentano punti base e moltiplicatore.'],
 ['F001','F008','I salti Oca aumentano i punti; le catene lunghe aggiungono moltiplicatori.'],
 ['F004','F008','Entrambe premiano le catene con più di un salto Oca.'],
 ['F007','F010','Le catene Oca possono generare Ducati e bonus per i lanci futuri.'],
 ['F012','F014','Un dado attiva Mira: più punti base e valore della casella raddoppiato.'],
 ['F012','F019','Mira alimenta punti base e moltiplicatore; facce ripetute potenziano il Geometra.'],
 ['F013','F017','Un dado con molte facce da 1 può attivare entrambi i bonus.'],
 ['F021','F022','Un Doppio può attivare insieme punti base, moltiplicatore e recupero del dado.'],
 ['F024','F028','Un Doppio può generare Ducati e moltiplicare il risultato.'],
 ['F025','F027','Un Doppio di sei soddisfa entrambe le condizioni.'],
 ['F020','F030','L’Orologiaio rende possibile il bonus speciale dei Tre Fratelli con tre valori uguali.'],
 ['F034','F038','Entrambe crescono con il numero di Sigilli attivi installati.'],
 ['F035','F040','Visitare Sigilli distinti alimenta entrambi i moltiplicatori.'],
 ['F031','F036','Atterrare su un Sigillo può generare punti e Ducati.'],
 ['F048','F034','Lo Scheletro può installare nuovi Sigilli, utili al Cartografo.'],
 ['F048','F050','Lo Scheletro potenzia il recupero dei lanci e prepara il bonus dell’Alba.'],
 ['F042','F045','Un contratto riuscito può attivare sia il bonus additivo sia quello moltiplicativo.'],
 ['F045','F049','I contratti riusciti attivano la Chiave e fanno crescere il Liberatore.'],
 ['F052','F054','Lo stesso rimbalzo alimenta bonus additivo e moltiplicativo.'],
 ['F053','F058','Un movimento negativo può alimentare entrambi i bonus.'],
 ['F061','F064','Lanciare Vetro alimenta punti base e moltiplicatore.'],
 ['F061','F070','Ogni dado Vetro può generare punti base e un ulteriore moltiplicatore.'],
 ['F067','F069','Lanciare materiali diversi può attivare entrambi i bonus.'],
 ['F071','F074','Il Pedaggio può alimentare il saldo che potenzia l’Esattore nei lanci successivi.'],
 ['F073','F076','Un saldo di almeno 25 soddisfa entrambe le soglie.'],
 ['F074','F075','I Ducati conservati al lancio alimentano punti base e moltiplicatore.']
];
export function linkedFeathers(id:FeatherId,owned:readonly FeatherId[]){return links.flatMap(([a,b,why])=>a===id?[{id:b,why}]:b===id?[{id:a,why}]:[]).filter(x=>owned.includes(x.id));}
