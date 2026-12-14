import {buildTurnInput,rollFaceAt,suppressesFeather,validateRollSelection} from './run.ts';
import type {Run} from './run.ts';
import {resolveTurn} from './turn.ts';
import type {RollFace,TurnInput,TurnResolution} from './turn.ts';
import type {FeatherId} from './content.ts';

/** Equal-weight public scenarios, independent of all game RNG streams.
 * A locked die has one possible index, not six. R18 uniformly removes one
 * equipped feather: enumerate the public distribution, never peek at rng.effects.
 * Wild values and encounter decisions are not random; defer them explicitly.
 * Bounds refer to events up to the first decision, not ultimate landing. */
export type PublicScenario=Readonly<{faces:readonly RollFace[];activeFeathers:readonly FeatherId[]}>;
export function* publicScenarios(run:Run,ids:readonly string[]):Generator<PublicScenario>{
 validateRollSelection(run,ids);
 const variants=suppressesFeather(run)?run.feathers.map((_,i)=>run.feathers.filter((_,j)=>i!==j)):[run.feathers];
 function* faces(i:number,chosen:RollFace[]):Generator<RollFace[]>{
  if(i===ids.length){yield chosen;return;}
  const id=ids[i],lock=run.prepBonus?.lock,indices=lock?.id===id?[lock.index]:[0,1,2,3,4,5];
  for(const index of indices)yield* faces(i+1,[...chosen,rollFaceAt(run,id,index)]);
 }
 for(const roll of faces(0,[]))for(const activeFeathers of variants)yield {faces:roll,activeFeathers};
}
export type ForecastBucket=Readonly<{position:number;count:number;kind:'settled'|'choice'}>;
export type EventBounds=Readonly<{confirmed:number;possible:number;total:number}>;
export type TacticalForecast=Readonly<{
 total:number;settled:number;choice:number;wild:number;
 checkpoints:readonly ForecastBucket[];choices:Readonly<Record<string,number>>;
 goose:EventBounds;trap:EventBounds;contract:EventBounds;gate:EventBounds;entry:EventBounds;loss:EventBounds;
 score:Readonly<{min:bigint;max:bigint;sum:bigint;count:number}>|null;
}>;
type EventName='goose'|'trap'|'contract'|'gate'|'entry'|'loss';
const eventNames:readonly EventName[]=['goose','trap','contract','gate','entry','loss'];
const trapKinds=['well','maze','prison','skeleton'];
/** First checkpoint summary. Confirmed counts are lower bounds; possible
 * counts conservatively include all still unresolved scenarios. They are
 * NOT exact probabilities beyond a choice, and score stats cover settled only. */
export function forecastSelection(run:Run,ids:readonly string[]):TacticalForecast{
 let total=0,settled=0,choice=0,wild=0,min:bigint|null=null,max:bigint|null=null,sum=0n;
 const buckets=new Map<string,ForecastBucket>(),choices:Record<string,number>={};
 const confirmed:Record<EventName,number>={goose:0,trap:0,contract:0,gate:0,entry:0,loss:0};
 const possible:Record<EventName,number>={...confirmed};
 for(const scenario of publicScenarios(run,ids)){
  total++;
  if(scenario.faces.some(x=>x.face==='wild')){wild++;for(const k of eventNames)possible[k]++;continue;}
  const result=resolveTurn(buildTurnInput(run,scenario.faces,scenario.activeFeathers));
  const pending=result.kind==='choice',done=result.kind==='done'?result:null;
  if(pending){choice++;const key=result.choice.kind;choices[key]=(choices[key]??0)+1;}else if(done){
   settled++;min=min===null||done.score<min?done.score:min;max=max===null||done.score>max?done.score:max;sum+=done.score;
  }
  const position=done?.position??result.events.at(-1)?.position??run.position;
  const kind=pending?'choice':'settled',key=kind+':'+position,prev=buckets.get(key);
  buckets.set(key,{position,kind,count:(prev?.count??0)+1});
  const events=result.events;
  const flags:Record<EventName,boolean>={
   goose:events.some(e=>e.type==='goose'),trap:events.some(e=>e.type==='land'&&trapKinds.includes(e.detail??'')),
   contract:events.some(e=>e.type==='contract'&&e.detail==='success'),
   gate:events.some(e=>e.position===63),entry:done?.entered===true,
   loss:!!done&&(done.defeated===true||(!done.entered&&done.turns===0))
  };
  for(const k of eventNames){if(flags[k])confirmed[k]++;if(flags[k]||pending)possible[k]++;}
 }
 const bound=(key:EventName)=>({confirmed:confirmed[key],possible:possible[key],total});
 return {total,settled,choice,wild,checkpoints:[...buckets.values()].sort((a,b)=>a.position-b.position||a.kind.localeCompare(b.kind)),choices,
 goose:bound('goose'),trap:bound('trap'),contract:bound('contract'),gate:bound('gate'),entry:bound('entry'),loss:bound('loss'),
 score:min===null||max===null?null:{min,max,sum,count:settled}};
}
/** ADJUST forecast for already chosen public faces; caller must resolve Wild
 * choices before using it. Never performs settlement or consumes RNG. */
export function forecastAdjusted(input:TurnInput,unresolved:readonly string[],choices:readonly string[]=[]):TurnResolution|null{
 if(unresolved.length)return null;
 return resolveTurn(input,choices);
}
