import {seedRng,bounded,shuffle} from './rng.ts';
import {RULES} from './rules.ts';
import type {Rule} from './rules.ts';
import {roundTarget} from './score.ts';
import type {BalanceVersion} from './score.ts';
export const CHALLENGES=[
  {
    "id": "C01",
    "name": "Tutto Vetro",
    "rounds": 4,
    "description": "Alchimista, tutti 6 dadi Vetro, 8 Ducati; prestiti normali.",
    "pawn": "P06"
  },
  {
    "id": "C02",
    "name": "Spirale al Contrario",
    "rounds": 3,
    "description": "Percorso visivo speculare: coordinate logiche 1..63, visuali 63..1; tipi/segni/cancello restano sugli indici logici. Partenza al centro, arrivo al bordo.",
    "pawn": "P01"
  },
  {
    "id": "C03",
    "name": "Solo Oche",
    "rounds": 3,
    "description": "Oca Classica, 6 lanci base (+1 passiva), aggiungi 13 Oche a standard distinte via seed setup; soglie ×1.5.",
    "pawn": "P01"
  },
  {
    "id": "C04",
    "name": "La Mano del Baro",
    "rounds": 4,
    "description": "Baro, inversioni 2/Giro, almeno un dado corto in tray iniziale.",
    "pawn": "P02"
  },
  {
    "id": "C05",
    "name": "Il Giardino Minuto",
    "rounds": 3,
    "description": "Oca Classica, massimo 1 dado/turno, 17 lanci base, Piuma Passo Breve iniziale.",
    "pawn": "P01"
  },
  {
    "id": "C06",
    "name": "I Gemelli",
    "rounds": 4,
    "description": "Baro, 4 D6 [1,1,3,3,5,5], 2 [2,2,4,4,6,6], Piuma Gemello, esattamente 2 dadi.",
    "pawn": "P02"
  },
  {
    "id": "C07",
    "name": "La Casa di Cera",
    "rounds": 4,
    "description": "Artigiano, 8 sigilli iniziali distinti invece di 3, soglie ×1.5.",
    "pawn": "P04"
  },
  {
    "id": "C08",
    "name": "Il Labirinto",
    "rounds": 3,
    "description": "Galeotto, aggiungi Labirinto a 16 e 47.",
    "pawn": "P03"
  },
  {
    "id": "C09",
    "name": "Un Ultimo Respiro",
    "rounds": 4,
    "description": "Becchino, 8 lanci base, reset +8 anziché +6, cap invariato; Necromante prevale se equipaggiato.",
    "pawn": "P05"
  },
  {
    "id": "C10",
    "name": "Borsa Vuota",
    "rounds": 4,
    "description": "Oca Classica, zero Ducati, interesse disattivato, Piuma Pedaggio iniziale.",
    "pawn": "P01"
  },
  {
    "id": "C11",
    "name": "L'Usuraio",
    "rounds": 4,
    "description": "Oca Classica, 25 Ducati, prezzi +2, Piuma Esattore, soglie ×1.3.",
    "pawn": "P01"
  },
  {
    "id": "C12",
    "name": "Retromarcia",
    "rounds": 3,
    "description": "Baro, un D6 standard sostituito con [-2,-3,0,4,5,6], Piuma Gambero.",
    "pawn": "P02"
  },
  {
    "id": "C13",
    "name": "Una Sola Forgia",
    "rounds": 4,
    "description": "Artigiano, Forgia di Bottega utilizzabile una sola volta nella run, Piuma Cartografo.",
    "pawn": "P04"
  },
  {
    "id": "C14",
    "name": "L'Ultima Campana",
    "rounds": 4,
    "description": "Oca Classica, finale Giro 4 R17 Mietitore, +2 lanci base e Clessidra Rotta.",
    "pawn": "P01"
  },
  {
    "id": "C15",
    "name": "Il Libro Spezzato",
    "rounds": 8,
    "description": "Oca Classica, boss ogni Giro dal 2, finali dal 6, soglie ×1.2, 8 Ducati.",
    "pawn": "P01"
  }
] as const;
export type ChallengeId=typeof CHALLENGES[number]['id'];
export type Mode='classic'|'challenge'|'daily'|'endless';
export function challenge(id:ChallengeId){const c=CHALLENGES.find(x=>x.id===id);if(!c)throw Error('Sfida non valida');return c;}
export function challengeRules(seed:string,id:ChallengeId):readonly Rule[]{
 const c=challenge(id),out:Rule[]=Array(c.rounds).fill('none');
 if(id==='C14')out[3]='reaper';
 if(id==='C15'){
  const b=shuffle(RULES.filter(r=>r.tier==='Boss').map(r=>r.key),seedRng(seed,'challenge:boss')).items;
  const f=shuffle(RULES.filter(r=>r.tier==='Finale').map(r=>r.key),seedRng(seed,'challenge:final')).items;
  for(let i=1;i<5;i++)out[i]=b[i-1];for(let i=5;i<8;i++)out[i]=f[i-5];
 }
 return out;
}
export function modeTarget(round:number,level:number,rule:Rule,id?:ChallengeId,version:BalanceVersion='legacy'){
 const base=roundTarget(round,level,rule==='brokenSpiral',version);
 const ratio=id==='C03'||id==='C07'?[3n,2n]:id==='C11'?[13n,10n]:id==='C15'?[6n,5n]:[1n,1n];
 // Challenge multipliers combine with R18 before the sole ceiling.
 if(id){const raw=roundTarget(round,0,false,version);const n=ratio[0]*(rule==='brokenSpiral'?5n:1n),d=ratio[1]*(rule==='brokenSpiral'?4n:1n);return (raw*n+d-1n)/d;}
 return base;
}
export function endlessRule(seed:string,round:number):Rule{
 const tier=round%4===0?'Finale':round%2===0?'Boss':'Lieve';
 if(round%2!==0)return 'none';
 const pool=RULES.filter(r=>r.tier===tier);return pool[bounded(seedRng(seed,'endless:'+round),pool.length).value].key;
}
export function dailyPawn(seed:string){return (['P01','P02','P03','P04','P05','P06'] as const)[bounded(seedRng(seed,'daily'),6).value];}
export async function dailySeed(date:string){if(!/^\d{4}-\d{2}-\d{2}$/.test(date))throw Error('Data non valida');const bytes=await crypto.subtle.digest('SHA-256',new TextEncoder().encode('spirale63/daily/'+date+'/0.10'));return Array.from(new Uint8Array(bytes),b=>b.toString(16).padStart(2,'0')).join('');}
