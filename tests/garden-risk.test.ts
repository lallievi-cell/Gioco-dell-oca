import {test} from 'node:test';
import assert from 'node:assert/strict';
import {overkillThresholds,reward} from '../src/engine/score.ts';
import {newRun,startRoll,confirmRoll,choose} from '../src/engine/run.ts';
import type {Run} from '../src/engine/run.ts';
import {forecastChoices} from '../src/engine/choice-forecast.ts';
import {gardenRisk,marginalOverkill} from '../src/engine/garden-risk.ts';
import {gardenCopy} from '../src/ui/choice-copy.ts';
function gate(patch:Partial<Run>={}){
 const r={...newRun('garden-reward'),position:62,score:600n,...patch},id=r.bag.tray[0];
 return confirmRoll(startRoll({...r,bag:{...r.bag,dice:{...r.bag.dice,[id]:{...r.bag.dice[id],faces:[1,1,1,1,1,1]}}}},[id]));
}
test('overkill thresholds retain old reward arithmetic including odd targets and A9',()=>{
 for(const a of [0,8,9,10])for(const target of [5n,600n,951n])for(let s=target;s<=4n*target;s++){
  const legacy=a>=9?(s>=4n*target?3:s>=3n*target?2:s>=2n*target?1:0):(s>=3n*target?3:s>=2n*target?2:2n*s>=3n*target?1:0);
  assert.equal(reward(5,4,10,true,s,target,a).overkill,legacy);
 }
 assert.deepEqual(overkillThresholds(5n),[8n,10n,15n]);
});
test('garden reward breakdown equals committed payout; C10 has no interest',()=>{
 for(const patch of [{coins:24},{coins:24,challengeId:'C10' as const}]){
  const r=gate(patch),before=structuredClone(r),f=forecastChoices(r),g=gardenRisk(r,f)!;
  const entry=g.entry,p=entry.prize!;assert.equal(p.total,p.base+p.turns+p.interest+p.precision+p.overkill);
  assert.equal(p.precision,5);if(patch.challengeId)assert.equal(p.interest,0);
  const next=choose(r,r.choice!.id,'enter');assert.equal(next.coins,entry.coins);
  assert.equal(gardenCopy(r,f)!.payout,p.total);assert.deepEqual(r,before);assert.equal(marginalOverkill(r,f,false),false);
 }
});
test('no extra overkill bonus above cap; experimental policy avoids final round and repeats',()=>{
 const r=gate({score:100000n}),f=forecastChoices(r),g=gardenRisk(r,f)!;assert.equal(g.headroom,0);assert.equal(g.next,null);assert.equal(marginalOverkill(r,f,false),false);
 const last=gate({round:8,score:100000n});assert.equal(gardenRisk(last,forecastChoices(last))!.final,true);
 assert.equal(marginalOverkill(r,f,true),false);
});
