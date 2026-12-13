import {newRun,startRoll,confirmRoll,choose,useBlow,buyFeather} from '../engine/run.ts';
import type {Run} from '../engine/run.ts';
import type {Bag} from '../engine/bag.ts';
export const LESSONS=[
 {title:'Il primo passo',voice:'Scegli un dado. Con un solo dado ottieni +2 al moltiplicatore. Esempio: 100 punti base × 3 = 300 punti.',task:'Seleziona il dado da 3 e lancialo.',takeaway:'Un dado può essere più efficace di due: ottieni un moltiplicatore più alto anche se avanzi meno.'},
 {title:'La forza dello stormo',voice:'Due numeri uguali danno +3 al moltiplicatore. Le Oche ripetono il movimento: prova a raggiungerne una.',task:'Seleziona i due dadi da 2 e lanciali.',takeaway:'Due numeri uguali potenziano il punteggio. Ogni Oca attivata ripete il movimento e aumenta ancora il moltiplicatore. Una catena può portarti molto lontano.'},
 {title:'Un nuovo respiro',voice:'Non ti piacciono i dadi in mano? Il Soffio cambia quelli selezionati senza consumare un lancio.',task:'Seleziona un dado e usa il Soffio.',takeaway:'Il Soffio cambia la tua mano, non modifica le facce dei dadi. Hai un numero limitato di Soffi a ogni Giro.'},
 {title:'La porta chiusa',voice:'Arrivare alla casella 63 non basta. Devi raggiungere anche la soglia punti.',task:'Lancia il dado da 3 senza avere raggiunto la soglia.',takeaway:'Se la soglia non è raggiunta, il cancello ti respinge. Il rimbalzo può comunque aumentare il punteggio.'},
 {title:'Il Giardino d’Oro',voice:'Ora hai già raggiunto la soglia. Raggiungi il cancello e scegli di entrare.',task:'Lancia il dado da 3, poi entra nel Giardino.',takeaway:'Per completare il Giro devi raggiungere la soglia e il Giardino prima di esaurire i lanci.'},
 {title:'La Locanda del Viandante',voice:'I Ducati ottenuti ti permettono di costruire una strategia. Compra la tua prima Piuma.',task:'Acquista la Piuma offerta.',takeaway:'Le Piume danno bonus duraturi, i Sigilli potenziano le caselle, i Talismani si usano una sola volta e la Forgia migliora i dadi.'}
] as const;
export type Tutorial=Readonly<{lesson:number;run:Run;selected:readonly string[];done:boolean}>;
function fixedBag(b:Bag,values:readonly number[]):Bag{
 const dice={...b.dice};b.tray.forEach((id,i)=>{const v=values[i]??1;dice[id]={...dice[id],faces:Array(6).fill(v)};});return {...b,dice};
}
function fixture(index:number):Run{
 const r=newRun('tutorial-v1-'+index);
 if(index===5){
  const g=fixture(4),a=confirmRoll(startRoll(g,[g.bag.tray[0]]));
  const result=a.phase==='choice'?choose(a,a.choice!.id,'enter'):a;
  if(result.phase!=='roundWon'||!result.shop)throw Error('tutorial shop fixture');
  return {...result,coins:20,shop:{...result.shop,feathers:['F001']}};
 }
 const values=index===1?[2,2,1]:[3,1,1];
 return {...r,bag:fixedBag(r.bag,values),position:index===1?1:index>=3?60:0,score:index===4?r.target:0n};
}
export function newTutorial(lesson=0):Tutorial{
 if(!Number.isInteger(lesson)||lesson<0||lesson>=LESSONS.length)throw Error('invalid lesson');
 return {lesson,run:fixture(lesson),selected:[],done:false};
}
export function selectDie(t:Tutorial,id:string):Tutorial{
 if(t.done||t.lesson===5||t.run.phase!=='prep'||!t.run.bag.tray.includes(id))return t;
 const max=t.lesson===1?2:1,selected=t.selected.includes(id)?t.selected.filter(x=>x!==id):[...t.selected,id].slice(-max);
 return {...t,selected};
}
export function ready(t:Tutorial):boolean{
 if(t.done||t.run.phase!=='prep'||t.lesson===5)return false;
 if(t.lesson===2)return t.selected.length===1;
 const ids=t.run.bag.tray.slice(0,t.lesson===1?2:1);
 return t.selected.length===ids.length&&ids.every(id=>t.selected.includes(id));
}
export function perform(t:Tutorial,action:'roll'|'confirm'|'enter'|'blow'|'buy'):Tutorial{
 if(t.done)return t;const r=t.run;
 if(action==='roll'&&t.lesson!==2&&ready(t))return {...t,run:startRoll(r,t.selected),selected:[]};
 if(action==='confirm'&&r.phase==='adjust'){
  const n=confirmRoll(r);return {...t,run:n,done:n.phase!=='choice'};
 }
 if(action==='enter'&&t.lesson===4&&r.phase==='choice'&&r.choice?.options.includes('enter'))return {...t,run:choose(r,r.choice.id,'enter'),done:true};
 if(action==='blow'&&t.lesson===2&&ready(t))return {...t,run:useBlow(r,t.selected),selected:[],done:true};
 if(action==='buy'&&t.lesson===5&&r.phase==='roundWon')return {...t,run:buyFeather(r,'F001'),done:true};
 return t;
}
export function advanceLesson(t:Tutorial):Tutorial|null{return !t.done?t:t.lesson===LESSONS.length-1?null:newTutorial(t.lesson+1);}
