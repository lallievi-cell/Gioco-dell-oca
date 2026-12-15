import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,startRoll,confirmRoll,choose} from '../src/engine/run.ts';
import type {Run} from '../src/engine/run.ts';
import {forecastChoices} from '../src/engine/choice-forecast.ts';
import {choiceCopy} from '../src/ui/choice-copy.ts';
function at(position:number,overrides:Partial<Run>={}):Run{
 const r={...newRun('choice-proof'),position,...overrides},id=r.bag.tray[0];
 return confirmRoll(startRoll({...r,bag:{...r.bag,dice:{...r.bag.dice,[id]:{...r.bag.dice[id],faces:[1,1,1,1,1,1]}}}},[id]));
}
function parity(r:Run){
 assert.equal(r.phase,'choice');const before=structuredClone(r),predictions=forecastChoices(r);
 assert.deepEqual(predictions.map(p=>p.option),r.choice!.options);
 for(const p of predictions){
  const next=choose(r,r.choice!.id,p.option);
  if(p.kind==='choice'){assert.equal(next.phase,'choice');assert.deepEqual(next.choice,p.choice);}
  else{assert.equal(next.position,p.position);assert.equal(next.last!.score,p.points);assert.equal(next.score,p.total);assert.equal(next.turns,p.turns);assert.equal(next.coins,p.coins);assert.equal(next.roundBonus,p.roundBonus);assert.equal(next.contract,p.contract);assert.equal(next.phase==='lost',p.lost);}
 }
 assert.deepEqual(r,before);return predictions;
}
test('inn options use actual remaining rolls, coin cap/toll and future multiplier',()=>{
 const r=at(18,{rule:'winterToll',turns:3});const p=parity(r);
 assert.equal(p.length,4);const rest=p.find(x=>x.option==='rest')!,coins=p.find(x=>x.option==='coins')!,factor=p.find(x=>x.option==='factor')!,both=p.find(x=>x.option==='both')!;
 assert.ok(rest.kind==='done'&&coins.kind==='done'&&factor.kind==='done'&&both.kind==='done');
 if(rest.kind==='done'&&coins.kind==='done'&&factor.kind==='done'&&both.kind==='done'){
  assert.equal(coins.turns,rest.turns-1);assert.equal(factor.roundBonus,rest.roundBonus+1);assert.equal(both.turns,0);assert.ok(both.lost);assert.equal(choiceCopy(r,both).status,'loss');
 }
});
test('prison respects affordability and contract; gate preview includes actual reward',()=>{
 const prison=at(51,{coins:10});const p=parity(prison);assert.deepEqual(p.map(x=>x.option),['contract','bail']);
 const poor=at(51,{coins:0});assert.deepEqual(parity(poor).map(x=>x.option),['contract']);
 const gate=at(62,{score:100000n});const g=parity(gate);const entry=g.find(x=>x.option==='enter')!;
 assert.ok(entry.kind==='done'&&entry.entered&&entry.payout>0);assert.equal(choiceCopy(gate,entry).status,'clear');
});
test('fork can lead to another decision without inventing terminal points',()=>{
 const r=at(16,{seals:{17:'S11'}});const p=parity(r),advance=p.find(x=>x.option==='advance')!;
 assert.equal(advance.kind,'choice');if(advance.kind==='choice'){assert.equal(advance.choice.kind,'inn');assert.equal(advance.position,19);assert.equal(choiceCopy(r,advance).status,'conditional');}
 const next=choose(r,r.choice!.id,'advance');parity(next);
});
test('non-choice states have no forecasts',()=>assert.deepEqual(forecastChoices(newRun('none')),[]));
