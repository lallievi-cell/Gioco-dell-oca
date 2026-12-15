import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,startRoll,chooseWild,confirmRoll} from '../src/engine/run.ts';
import type {Run} from '../src/engine/run.ts';
import type {Face} from '../src/engine/bag.ts';
import {contractOdds,contractRelief,waiveImpossibleContract} from '../src/engine/contracts.ts';
function configured(faces:readonly Face[][],patch:Partial<Run>={}):Run{
 const r={...newRun('contract-lab'),...patch};
 const dice={...r.bag.dice};
 r.bag.tray.forEach((id,i)=>{dice[id]={...dice[id],faces:faces[i]??[1,1,1,1,1,1]};});
 return {...r,bag:{...r.bag,dice}};
}
test('double probabilities use physical index counts and disjoint faces',()=>{
 const r=configured([[1,1,2,2,3,3],[2,2,2,4,4,4],[9,9,9,9,9,9]],{contract:'double',blows:0});
 const [a,b]=r.bag.tray;const row=contractOdds(r).find(x=>x.ids.join() === [a,b].join())!;
 assert.equal(row.total,36);assert.equal(row.success,6);
 assert.equal(contractRelief(r).allowed,false);assert.throws(()=>waiveImpossibleContract(r));
});
test('single-die challenge cannot roll a double; waiver has no prize or RNG effect',()=>{
 const r=configured([[1,2,3,4,5,6]],{contract:'double',challengeId:'C05',blows:3});
 const snapshot=structuredClone(r);assert.ok(contractOdds(r).every(x=>x.success===0));assert.equal(contractRelief(r).allowed,true);
 const next=waiveImpossibleContract(r);assert.deepEqual(next,{...r,contract:null});assert.deepEqual(r,snapshot);
 assert.equal(contractRelief({...r,talismans:['T09']}).allowed,false);
 const id=r.bag.tray[0],ivory={...r,bag:{...r.bag,dice:{...r.bag.dice,[id]:{...r.bag.dice[id],material:'ivory' as const}}}};
 assert.equal(contractRelief(ivory).allowed,false);
});
test('exact two dice with disjoint values, no redraw: relief without pretending success',()=>{
 const r=configured([[1,1,1,1,1,1],[2,2,2,2,2,2],[3,3,3,3,3,3]],{contract:'double',rule:'heavy',blows:0});
 assert.equal(contractOdds(r).length,3);assert.ok(contractOdds(r).every(x=>x.success===0));assert.equal(contractRelief(r).allowed,true);
 assert.equal(contractRelief({...r,talismans:['T13']}).allowed,false);
 assert.equal(contractRelief({...r,blows:1}).allowed,false);
});
test('Wild and wind use same contract rules as actual turn',()=>{
 const w=configured([['wild','wild','wild','wild','wild','wild'],[2,2,2,2,2,2],[9,9,9,9,9,9]],{contract:'double'});
 const ids=w.bag.tray.slice(0,2),row=contractOdds(w).find(x=>x.ids.join()===ids.join())!;
 assert.equal(row.success,36);assert.equal(row.wildDependent,36);let p=startRoll(w,ids);p=chooseWild(p,ids[0],2);const done=confirmRoll(p);assert.ok((done.last?.events??[]).some(e=>e.type==='contract'&&e.detail==='success'));
 const wind=configured([[5,5,5,5,5,5],[5,5,5,5,5,5],[5,5,5,5,5,5]],{contract:'even',rule:'wind'});
 const pair=contractOdds(wind).find(x=>x.ids.length===2)!;assert.equal(pair.success,0);
 const cloaked={...wind,prepBonus:{cloak:true}};assert.equal(contractOdds(cloaked).find(x=>x.ids.length===2)!.success,36);
});
