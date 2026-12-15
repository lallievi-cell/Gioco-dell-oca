import type {Run} from '../engine/run.ts';
import {upcomingRule,standardCell} from '../engine/run.ts';
import type {FeatherId} from '../engine/content.ts';
import type {Material} from '../engine/bag.ts';
type Fit={state:'ready'|'missing'|'blocked'|'situational';message:string};
const mira:readonly FeatherId[]=['F006','F012','F014','F015','F017','F018','F019'];
const doubles:readonly FeatherId[]=['F021','F022','F024','F025','F026','F027','F028','F029','F030'];
const seals:readonly FeatherId[]=['F031','F033','F034','F035','F036','F037','F038','F039','F040'];
const materials:Partial<Record<FeatherId,Material>>={F061:'glass',F064:'glass',F070:'glass',F063:'lead',F065:'jade',F077:'brass'};
const label:Record<string,string>={glass:'Vetro',lead:'Piombo',jade:'Giada',brass:'Ottone'};
/** Inventory-level prerequisites only. Do not draw the next tray or read RNG. */
export function featherFit(r:Run,id:FeatherId):Fit{
 const rule=r.phase==='roundWon'?upcomingRule(r):r.rule;
 const dice=Object.values(r.bag.dice).filter(d=>!d.loan&&!r.bag.destroyed.includes(d.id));
 const exactTwo=rule==='heavy'||r.challengeId==='C06',singleOnly=r.challengeId==='C05';
 if(mira.includes(id)&&exactTwo)return {state:'blocked',message:'Mira non disponibile: questo Giro richiede due dadi.'};
 if(doubles.includes(id)&&singleOnly)return {state:'blocked',message:'Doppio non disponibile: la sfida consente un solo dado.'};
 if(seals.includes(id)){
  const count=Object.keys(r.seals).map(Number).filter(p=>standardCell(r,p)&&(rule!=='blackWax'||p%2===1)).length;
  return {state:count?'ready':'missing',message:count+' Sigilli attivi senza Mantello nella configurazione mostrata. Le visite non sono garantite.'};
 }
 const m=materials[id];
 if(m){const count=dice.filter(d=>d.material===m).length;return {state:count?'ready':'missing',message:count+' dadi permanenti di '+label[m]+' disponibili nel sacchetto. Il vassoio e il risultato possono variare.'};}
 if(id==='F068'){const growth=r.counters?.F068??0,count=dice.filter(d=>d.material==='glass').length;return {state:growth||count?'ready':'missing',message:'Vetri disponibili: '+count+'; rotture già accumulate: '+growth+'. Il bonus accumulato resta anche senza Vetro.'};}
 if(id==='F067'){const count=new Set(dice.map(d=>d.material)).size;return {state:singleOnly?'blocked':count>=2?'ready':'missing',message:count+' materiali distinti nel sacchetto. Servono due materiali non prestito nello stesso lancio.'};}
 if(id==='F062'){const count=dice.filter(d=>d.material!=='wood').length;return {state:count?'ready':'missing',message:count+' dadi non Legno permanenti; il bonus dipende dai dadi lanciati.'};}
 if(id==='F073'||id==='F076'){const limit=id==='F073'?10:25;return {state:r.coins>=limit?'ready':'missing',message:'Saldo mostrato '+r.coins+' Ducati; soglia al lancio '+limit+'. Può cambiare prima di tirare.'};}
 if(id==='F074'||id==='F075'||id==='F078'||id==='F080')return {state:'situational',message:'Il bonus dipende dal saldo al lancio; saldo mostrato '+r.coins+' Ducati.'};
 if(id==='F020')return {state:'ready',message:exactTwo||singleOnly?'Vassoio extra disponibile; il vincolo di selezione resta.':'Vassoio extra e fino a tre dadi selezionabili.'};
 if(id==='F017'){const count=dice.filter(d=>d.faces.some(f=>f===1||f==='wild')).length;return {state:count?'ready':'missing',message:count+' dadi permanenti con faccia 1 o Jolly; non è una probabilità di attivazione.'};}
 if(doubles.includes(id)){
  // A Wild can resolve to 1..6 and an Oca to 3; 2x is not numeric.
  const values=(faces:readonly (number|string)[])=>new Set(faces.flatMap(f=>typeof f==='number'?[f]:f==='wild'?[1,2,3,4,5,6]:f==='goose'?[3]:[]));
  const sets=dice.map(d=>values(d.faces));let pairs=0;
  for(let i=0;i<sets.length;i++)for(let j=i+1;j<sets.length;j++)if([...sets[i]].some(v=>sets[j].has(v)&&(id==='F025'?v%2===0:id==='F026'?Math.abs(v%2)===1:id==='F027'?v>=5:true)))pairs++;
  return {state:pairs?'ready':'missing',message:pairs+' coppie di dadi permanenti con valori compatibili. Il vassoio e i risultati possono variare.'};
 }
 return {state:'situational',message:'Dipende dal percorso o dal risultato del lancio; nessuna attivazione garantita.'};
}
