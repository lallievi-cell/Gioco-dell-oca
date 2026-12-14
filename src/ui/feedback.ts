import type {Run} from '../engine/run.ts';
import type {TurnResult} from '../engine/turn.ts';
export function turnFeedback(before:Run,after:Run){
 const last=after.last;
 if(!last||before.seed!==after.seed||before.round!==after.round||last===before.last||after.score<before.score)return null;
 const reached=before.score<after.target&&after.score>=after.target;
 const victory=after.phase==='won',clear=after.phase==='roundWon',lost=after.phase==='lost';
 const events=last.events;
 const tags:string[]=[];
 if(last.gooseCount)tags.push(last.gooseCount===1?'1 Oca':last.gooseCount+' Oche');
 if(events.some(e=>e.type==='bounce'))tags.push('Rimbalzo');
 if(events.some(e=>e.type==='teleport'&&e.detail==='skeleton'))tags.push('Resurrezione');
 if(events.some(e=>e.type==='contract'&&e.detail==='success'))tags.push('Contratto riuscito');
 if((after.metrics?.doubles??0)>(before.metrics?.doubles??0))tags.push('Doppio');
 if(reached)tags.push('Soglia raggiunta');
 if(last.entered&&last.exact)tags.push('Arrivo esatto');
 const tier=victory?'victory':clear?'clear':lost?'lost':last.gooseCount>=3||last.score>=after.target?'grand':last.gooseCount>=2||reached?'combo':'normal';
 const title={victory:'Giardino conquistato',clear:'Giro completato',lost:'Fine del viaggio',grand:'Grande combinazione',combo:'Combinazione',normal:'Punti ottenuti'}[tier];
 return {tier,title,tags,points:last.score,from:before.score,to:after.score};
}
export function countAt(from:bigint,to:bigint,progress:number):bigint{
 const tick=BigInt(Math.floor(Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0))*1000));
 return from+(to-from)*tick/1000n;
}
export function traceOf(last:TurnResult){return last.factorTrace??[];}

export function activatedRelics(last:TurnResult|null):string[]{
 if(!last)return [];
 return [...new Set([...(last.relicTrace??[]).filter(x=>!last.defeated||x.points!=='0'||x.valueMultiplier!=='1/1').map(x=>x.source),...(last.factorTrace??[]).filter(x=>x.amount===undefined||x.amount!==(x.op==='add'?'0/1':'1/1')).map(x=>x.source),...(last.sealTrace??[]).map(x=>x.source),...(last.growthTrace??[]).map(x=>x.source),...(last.settlementTrace??[]).map(x=>x.source)].filter(x=>/^[FS][0-9]{2,3}$/.test(x)))];
}
