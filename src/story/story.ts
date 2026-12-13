import type {Run} from '../engine/run.ts';
import type {Profile} from '../persist/profile.ts';
import type {StorageLike} from '../persist/save.ts';
import type {PawnId} from '../engine/pawns.ts';
type Passage=Readonly<{id:string;title:string;kind:'Tavola'|'Viandante'|'Ritorno'|'Memoria'|'Rivelazione';lines:readonly (readonly [string,string])[];pawn?:PawnId}>;
const page=(id:string,title:string,kind:Passage['kind'],lines:Passage['lines'],pawn?:PawnId):Passage=>({id,title,kind,lines,...(pawn?{pawn}:{})});
export const PASSAGES:readonly Passage[]=[
 page('chapter-1','Il Sentiero','Tavola',[
 ['Oste','L’incisore lasciò otto tavole e una porta che nessuno sa aprire. Da allora il Libro ricomincia sempre dalla stessa pietra.'],
 ['Viandante','E il Giardino?'],
 ['Oste','È ancora là, nell’ultima pagina. Ma non confondere arrivare con meritare di entrare.']]),
 page('chapter-2','La Siepe','Tavola',[
 ['Oste','Dietro quella siepe ho sentito le voci di chi è passato prima di te. Nessuna sapeva di essere già stata qui.'],
 ['Viandante','Allora perché ricordo la strada?'],
 ['Oste','Forse perché non sei soltanto un segno sulla carta.']]),
 page('chapter-3','Il Mulino','Tavola',[
 ['Oste','Qui l’incisore macinava le sue lastre. Diceva che anche il caso ha una grana, se impari a guardarla.'],
 ['Viandante','Posso cambiare quella grana?'],
 ['Oste','I tuoi dadi sono il primo attrezzo. Il resto lo scoprirai camminando.']]),
 page('chapter-4','Il Bivio','Tavola',[
 ['Oste','Ogni tavola conservava una correzione a margine. Qualcuno le ha trasformate in leggi.'],
 ['Viandante','I custodi che incontro non sono sempre gli stessi.'],
 ['Oste','Sono gli errori della stampa. Hanno imparato a difendersi.']]),
 page('chapter-5','La Torre','Tavola',[
 ['Oste','L’incisore voleva una strada perfetta, una sola combinazione senza errore. Costruì questa torre per contemplarla.'],
 ['Viandante','Che cosa vide?'],
 ['Oste','Un percorso senza nessuno che avesse voglia di percorrerlo.']]),
 page('chapter-6','Le Mura','Tavola',[
 ['Oste','Un giorno cercai di convincerlo a lasciare il Libro incompiuto. Mi rispose che un’opera interrotta non appartiene a nessuno.'],
 ['Viandante','Eppure eccoci qui.'],
 ['Oste','Sì. Forse allora sbagliavamo entrambi.']]),
 page('chapter-7','Il Chiostro','Tavola',[
 ['Oste','Nel chiostro troverai un’impronta delle sue mani. Non cercare il suo volto. Guarda quello che ha lasciato agli altri.'],
 ['Viandante','Le pagine ricordano?'],
 ['Oste','Solo quello che qualcuno decide di portare con sé.']]),
 page('chapter-8','Il Giardino','Tavola',[
 ['Oste','L’ultima porta non custodisce un tesoro. Custodisce lo spazio bianco che l’incisore non riuscì a riempire.'],
 ['Viandante','E se la apro?'],
 ['Oste','Il resto del Libro sarà finalmente una scelta tua.']]),
 page('pawn-P01','Una casa oltre il cancello','Viandante',[['Oca Classica','Non cerco un trono. Voglio soltanto sapere dove termina il sentiero che seguivo da pulcino.'],['Oste','Allora non lasciare che siano i dadi a decidere perché cammini.']],'P01'),
 page('pawn-P02','Il debito del Baro','Viandante',[['Baro','Una volta ho barato contro l’incisore. Lui rise, poi mi chiese di restituirgli una vittoria onesta.'],['Oste','Ricorda la differenza tra cambiare una faccia e cambiare una promessa.']],'P02'),
 page('pawn-P03','Una pena senza fine','Viandante',[['Galeotto','La mia condanna era un numero. La prigione è sparita, il numero è rimasto. Voglio sapere chi lo scrisse.'],['Oste','Porta le catene fino al Giardino. Lì scoprirai se ti servono ancora.']],'P03'),
 page('pawn-P04','Il mestiere interrotto','Viandante',[['Mastro Artigiano','Riconosco le incisioni del maestro. Sono le ultime cose che mi insegnò prima di sparire.'],['Oste','Allora sai che una lastra non si ripara nascondendo ogni crepa.']],'P04'),
 page('pawn-P05','Un nome sulla pietra','Viandante',[['Becchino','Ho sepolto tutti i nomi del Libro tranne uno. Quello dell’uomo che mi diede la pala.'],['Oste','Forse non tutti i nomi hanno bisogno di una tomba.']],'P05'),
 page('pawn-P06','La formula incompiuta','Viandante',[['Alchimista','Ho trasformato il vetro in oro e l’oro in cenere. Non ho ancora trovato il modo di trasformare una perdita in un inizio.'],['Oste','Qui avrai molte occasioni per tentare.']],'P06'),
 page('return-P01','Piume nella polvere','Ritorno',[['Oca Classica','Credevo di aver perso il sentiero.'],['Oste','Hai trovato una strada che non funziona. È già una mappa.']],'P01'),
 page('return-P02','Il conto rimane aperto','Ritorno',[['Baro','Avrei dovuto capovolgere quel dado.'],['Oste','Forse. Ma nessun trucco riscrive il motivo per cui sei partito.']],'P02'),
 page('return-P03','La porta non è chiusa','Ritorno',[['Galeotto','Ancora qui. Una condanna che ricomincia.'],['Oste','Una porta può essere aperta più di una volta. La prossima decisione è tua.']],'P03'),
 page('return-P04','La crepa nella lastra','Ritorno',[['Mastro Artigiano','La mia opera non ha retto.'],['Oste','Le crepe mostrano dove lavorare. Il metallo non ti giudica.']],'P04'),
 page('return-P05','Il lavoro dei vivi','Ritorno',[['Becchino','Non c’è lapide per il mio viaggio?'],['Oste','Non ancora. Non sei venuto qui per finire il tuo lavoro.']],'P05'),
 page('return-P06','Una prova fallita','Ritorno',[['Alchimista','Un altro esperimento perduto.'],['Oste','Annota ciò che hai visto. L’esperimento non era la pietra, ma il viaggio.']],'P06'),
 page('loss-1','Il primo ritorno','Rivelazione',[['Oste','Non preoccuparti del foglio strappato. Io ricordo chi sei.'],['Viandante','Anche dopo che tutto ricomincia?'],['Oste','Soprattutto allora.']]),
 page('loss-3','Tre pagine bruciate','Rivelazione',[['Oste','Ho trovato tre fogli nel camino. Ognuno portava lo stesso disegno, ma una mano diversa.'],['Viandante','Qualcuno ci ha preceduti.'],['Oste','O forse stiamo imparando a disegnare da soli.']]),
 page('loss-5','La promessa dell’Oste','Rivelazione',[['Viandante','Perché continui ad aspettarmi?'],['Oste','Perché promisi al maestro che avrei conservato un posto per ogni viaggiatore. Non promisi di condurlo al centro.'],['Viandante','Questa volta sarà il mio viaggio.']]),
 page('event-goose','Il richiamo','Memoria',[['Oste','Hai sentito lo stormo? Una piuma può mostrare la via, ma molte possono portarti ben oltre la tua intenzione.']]),
 page('event-contract','Una parola mantenuta','Memoria',[['Oste','Il Libro ti ha chiesto una promessa e tu l’hai mantenuta. Alcune serrature riconoscono le azioni, non le chiavi.']]),
 page('event-reset','Il margine dei morti','Memoria',[['Oste','Lo Scheletro non ti ha restituito il passato. Ti ha restituito il tempo. Usalo meglio.']]),
 page('event-glass','Il suono del vetro','Memoria',[['Oste','Quel frammento di dado è ancora sul bancone. La bellezza della materia non la rende eterna.']]),
 page('event-seal','La tua incisione','Memoria',[['Oste','Hai scritto sul Libro senza chiedere il permesso. Era esattamente ciò che il maestro temeva, ed era ciò di cui aveva bisogno.']]),
 page('event-bounce','La porta respinge','Memoria',[['Oste','Il cancello non misura soltanto la distanza. Tornare indietro non significa sempre andare nella direzione sbagliata.']]),
 page('victory','La pagina bianca','Rivelazione',[['Oste','Sei arrivato dove il maestro si fermò.'],['Viandante','Non c’è nulla scritto.'],['Oste','Appunto. La fine che cercava non esisteva. Adesso puoi scrivere la tua.']]),
 page('victory-two','Il Libro aperto','Rivelazione',[['Oste','Hai aperto il Giardino una seconda volta. Il Libro non è più una prigione.'],['Viandante','E tu?'],['Oste','Io resterò alla Locanda. Qualcuno dovrà ricordare le storie di chi viene dopo.']])
];
const byId=new Map(PASSAGES.map(p=>[p.id,p]));
export const passage=(id:string)=>byId.get(id);
export type Story=Readonly<{version:1;unlocked:readonly string[];read:readonly string[];quiet:boolean}>;
const KEY='spirale63.story.v1';
export const newStory=():Story=>({version:1,unlocked:[],read:[],quiet:false});
export function loadStory(storage:StorageLike):Story{
 try{const x=JSON.parse(storage.getItem(KEY)??'null');if(x?.version!==1||!Array.isArray(x.unlocked)||!Array.isArray(x.read))return newStory();const unlocked=[...new Set<string>(x.unlocked.filter((id:unknown)=>typeof id==='string'&&byId.has(id)))];return {version:1,unlocked,read:[...new Set<string>(x.read.filter((id:unknown)=>typeof id==='string'&&unlocked.includes(id)))],quiet:x.quiet===true};}catch{return newStory();}
}
export function saveStory(storage:StorageLike,s:Story){storage.setItem(KEY,JSON.stringify(s));}
export const unread=(s:Story)=>s.unlocked.filter(id=>!s.read.includes(id));
export function readPassage(s:Story,id:string):Story{return s.unlocked.includes(id)&&!s.read.includes(id)?{...s,read:[...s.read,id]}:s;}
export function discover(s:Story,r:Run|null,p:Profile):Story{
 const ids=new Set(s.unlocked),add=(id:string)=>{if(byId.has(id))ids.add(id);};
 const classic=!!r&&(r.mode??'classic')==='classic';
 // Historic profiles can recover only facts that were actually recorded.
 const reached=Math.min(8,Math.max(p.bestRound>0?Math.min(8,p.bestRound+1):0,p.finished.length?1:0,classic?r!.round:0));
 for(let n=1;n<=reached;n++)add('chapter-'+n);
 const losses=Math.max(0,p.finished.length-p.wins);
 for(const n of [1,3,5])if(losses>=n)add('loss-'+n);
 if(p.wins>=1)add('victory');if(p.wins>=2)add('victory-two');
 if(p.metrics.contracts>0)add('event-contract');if(p.metrics.resets>0)add('event-reset');if(p.metrics.glass>0)add('event-glass');if(p.metrics.seals>0)add('event-seal');
 if(classic&&r){
  const pawn=r.pawn??'P01';add('pawn-'+pawn);
  if(r.phase==='lost')add('return-'+pawn);
  if((r.last?.gooseCount??0)>0)add('event-goose');
  if((r.metrics?.contracts??0)>0)add('event-contract');
  if((r.metrics?.resets??0)>0)add('event-reset');
  if((r.metrics?.glass??0)>0)add('event-glass');
  if((r.metrics?.seals??0)>0)add('event-seal');
  if(r.last?.events.some(e=>e.type==='bounce'&&e.detail==='garden'))add('event-bounce');
 }
 const unlocked=[...ids];return unlocked.length===s.unlocked.length?s:{...s,unlocked};
}
export function contextual(s:Story,r:Run):Passage|undefined{
 if(s.quiet||(r.mode??'classic')!=='classic')return;
 const id=r.phase==='won'?'victory':r.phase==='lost'?'return-'+(r.pawn??'P01'):r.phase==='roundWon'?'chapter-'+r.round:undefined;
 return id&&s.unlocked.includes(id)?passage(id):undefined;
}
