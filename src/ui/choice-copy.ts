import type {ChoiceForecast} from '../engine/choice-forecast.ts';
import type {Run} from '../engine/run.ts';
import {gardenRisk} from '../engine/garden-risk.ts';
const names={gate:'Giardino',inn:'Locanda',prison:'Prigione',fork:'Bivio'};
const contracts={even:'movimento pari',single:'un dado',seven:'somma 7',double:'due uguali'};
export const CHOICE_LABELS:Readonly<Record<string,string>>={enter:'Entra nel Giardino',overkill:'Rimbalza per altri punti',rest:'Prosegui senza spendere',coins:'Scambia 1 lancio per Ducati',factor:'Scambia 1 lancio per +1 F',both:'Scambia 2 lanci per entrambi',contract:'Accetta il contratto',bail:'Paga 5 Ducati',stop:'Fermati qui',advance:'Avanza di 2 caselle'};
export function choiceCopy(run:Run,f:ChoiceForecast){
 if(f.kind==='choice')return {headline:'Cas. '+f.position+' · '+names[f.choice.kind],detail:'Segue un’altra decisione; esito finale non ancora definito.',status:'conditional'};
 const n=(x:bigint)=>x.toLocaleString('it-IT');
 const signed=(x:number)=>(x>0?'+':'')+x;
 const status=f.lost?'loss':f.won?'victory':f.entered?'clear':'continue';
 const headline=(f.lost?'Sconfitta prevista':f.won?'Vittoria':f.entered?'Giro concluso':'Cas. '+f.position)+' · +'+n(f.points)+' pt';
 const details=[f.turns+' lanci rimasti',f.coins+' Ducati'];
 if(f.payout)details.push('inclusi '+f.payout+' di premio');
 if(f.roundBonus!==run.roundBonus)details.push(signed(f.roundBonus-run.roundBonus)+' F per i prossimi lanci');
 if(f.contract)details.push('Contratto: '+contracts[f.contract]);
 if(!f.entered&&!f.lost&&run.score+f.points>=run.target)details.push('Soglia raggiunta');
 return {headline,detail:details.join(' · '),status};
}

export function gardenCopy(run:Run,forecasts:readonly ChoiceForecast[]){
 const g=gardenRisk(run,forecasts);if(!g||!g.entry.prize)return null;
 const p=g.entry.prize,n=(x:bigint)=>x.toLocaleString('it-IT');
 const items=[['Base',p.base],['Lanci',p.turns],['Interessi',p.interest],['Precisione',p.precision],['Overkill',p.overkill],...(p.milestone?[['Traguardo',p.milestone] as const]:[])] as const;
 return {payout:p.total,items,headroom:g.headroom,next:g.next===null?'Bonus Overkill già al massimo.':'Prossimo bonus a '+n(g.next)+' pt (mancano '+n(g.needed)+' pt).',
 warning:(g.final?'Questo ingresso completa la partita. ':'')+(p.precision?'Entrando ora ottieni anche 5 Ducati di precisione. ':'')+'Rimbalzando rinunci al premio immediato. Devi tornare al Giardino; lanci, interessi e precisione possono cambiare.'};
}
