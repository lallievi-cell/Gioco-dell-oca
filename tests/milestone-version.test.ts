import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,startRoll,confirmRoll,choose,milestoneReward,nextRound,startDaily,startChallenge} from '../src/engine/run.ts';
import {forecastChoices} from '../src/engine/choice-forecast.ts';
import {encode,decode} from '../src/persist/save.ts';
import {journeyGuide} from '../src/ui/journey-guide.ts';
import type {Run} from '../src/engine/run.ts';
function gate(round:number,version?:'milestones-v1'){
 const r=newRun('milestone','P01',0,'gradual','guided-v1','galeotto-v1','judge-act-v1',version),id=r.bag.tray[0];
 const a:Run={...r,round,position:62,score:r.target,completed:Array(round-1).fill(r.target),bag:{...r.bag,dice:{...r.bag.dice,[id]:{...r.bag.dice[id],faces:[1,1,1,1,1,1]}}}};
 const c=confirmRoll(startRoll(a,[id]));assert.equal(c.phase,'choice');return c;
}
test('entry adds exactly 3 coins on III and V, forecast matches settlement, save cannot reaward',()=>{for(const n of [2,3,4,5,6]){const a=gate(n),b=gate(n,'milestones-v1'),f=forecastChoices(b).find(x=>x.option==='enter');assert.equal(f?.kind,'done');const x=choose(a,a.choice!.id,'enter'),y=choose(b,b.choice!.id,'enter');assert.equal(y.coins-x.coins,n===3||n===5?3:0);if(f?.kind==='done')assert.equal(f.coins,y.coins);assert.deepEqual(y.rng,x.rng);const loaded=decode(encode(y));assert.equal(loaded.coins,y.coins);assert.equal(nextRound(loaded).coins,y.coins);assert.throws(()=>choose(loaded,b.choice!.id,'enter'));}});
test('version preserved and restricted to new classic progression',()=>{const r=newRun('v','P01',0,'gradual','guided-v1','galeotto-v1','judge-act-v1','milestones-v1');assert.equal(milestoneReward(r,3),3);assert.equal(milestoneReward(r,5),3);assert.equal(milestoneReward({...r,mode:'daily'},3),0);assert.equal(milestoneReward({...r,challengeId:'C01'},3),0);assert.equal(startDaily('v','2026-12-15').journeyVersion,undefined);assert.equal(startChallenge('v','C01').journeyVersion,undefined);assert.deepEqual(journeyGuide({...r,completed:[1n,2n,3n]}).milestones,[{round:3,reward:3,claimed:true},{round:5,reward:3,claimed:false}]);});
