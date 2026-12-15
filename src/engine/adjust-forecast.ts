import {chooseWild,baroFlip,useTalisman} from './run.ts';
import type {Run,TalismanTarget} from './run.ts';
import type {TalismanId} from './content.ts';
import {forecastAdjusted} from './tactical-forecast.ts';
export type Adjustment=Readonly<{kind:'keep'}|{kind:'wild';die:string;value:number}|{kind:'baro';die:string}|{kind:'talisman';id:TalismanId;target:TalismanTarget}>;
export type AdjustmentForecast=Readonly<
 {kind:'invalid';reason:string}|
 {kind:'wild';remaining:number}|
 {kind:'choice';position:number;choice:'gate'|'inn'|'prison'|'fork'}|
 {kind:'done';position:number;points:bigint;turns:number;coins:number;gooseCount:number;contractSucceeded:boolean;entered:boolean;lost:boolean}
>;
/** Only deterministic ADJUST commands. No confirmation, settlement, profile,
 * persistence or RNG access. Use live commands, which return new Run snapshots. */
export function previewAdjustment(run:Run,action:Adjustment={kind:'keep'}):AdjustmentForecast{
 if(run.phase!=='adjust'||!run.pending)return {kind:'invalid',reason:'Nessun lancio da valutare'};
 let candidate:Run;
 try{
  switch(action.kind){
   case 'keep':candidate=run;break;
   case 'wild':candidate=chooseWild(run,action.die,action.value);break;
   case 'baro':candidate=baroFlip(run,action.die);break;
   case 'talisman':
    if(!['T04','T07','T13'].includes(action.id))return {kind:'invalid',reason:'Non è un Talismano post-lancio'};
    candidate=useTalisman(run,action.id,action.target);break;
  }
 }catch(e){return {kind:'invalid',reason:e instanceof Error?e.message:'Intervento non disponibile'};}
 const p=candidate.pending!;
 if(p.unresolved.length)return {kind:'wild',remaining:p.unresolved.length};
 const result=forecastAdjusted(p.input,p.unresolved,p.choices)!;
 if(result.kind==='choice')return {kind:'choice',position:result.events.at(-1)?.position??run.position,choice:result.choice.kind};
 return {kind:'done',position:result.position,points:result.score,turns:result.turns,coins:result.coins,gooseCount:result.gooseCount,contractSucceeded:result.events.some(e=>e.type==='contract'&&e.detail==='success'),entered:result.entered,lost:result.defeated===true||(!result.entered&&result.turns===0)};
}
