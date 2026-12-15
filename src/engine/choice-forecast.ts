import {resolveTurn} from './turn.ts';
import type {Choice,Contract,TurnEvent} from './turn.ts';
import {turnPrize,maxRounds} from './run.ts';
import type {Run} from './run.ts';
export type ChoiceForecast=Readonly<
 {option:string;kind:'choice';position:number;choice:Choice;events:readonly TurnEvent[]}|
 {option:string;kind:'done';position:number;points:bigint;total:bigint;turns:number;coins:number;payout:number;prize:ReturnType<typeof turnPrize>;roundBonus:number;contract:Contract|null;entered:boolean;won:boolean;lost:boolean;events:readonly TurnEvent[]}
>;
/** Resolve each legal option only to the next decision or deterministic settlement.
 * Never call choose(), since it can consume effects/bag/shop RNG. No actual
 * settlement, bag draw, glass break or profile/save changes occur here. */
export function forecastChoices(run:Run):readonly ChoiceForecast[]{
 if(run.phase!=='choice'||!run.pending||!run.choice)return [];
 const p=run.pending,c=run.choice;
 if(p.unresolved.length)throw Error('choice with unresolved wild');
 const checkpoint=resolveTurn(p.input,p.choices);
 if(checkpoint.kind!=='choice'||checkpoint.choice.id!==c.id||checkpoint.choice.options.join('|')!==c.options.join('|'))throw Error('invalid choice checkpoint');
 return c.options.map(option=>{
  const result=resolveTurn(p.input,[...p.choices,option]);
  if(result.kind==='choice')return {option,kind:'choice',position:result.events.at(-1)?.position??run.position,choice:result.choice,events:result.events};
  const prize=turnPrize(run,result),payout=prize?.total??0;
  return {option,kind:'done',position:result.position,points:result.score,total:run.score+result.score,turns:result.turns,coins:result.coins+payout,payout,prize,roundBonus:result.roundBonus,contract:result.contract,entered:result.entered,won:result.entered&&run.round>=maxRounds(run)&&!result.defeated,lost:result.defeated===true||(!result.entered&&result.turns===0),events:result.events};
 });
}
