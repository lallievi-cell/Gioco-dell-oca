import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,startRoll,buildTurnInput,rollFaceAt,useTalisman} from '../src/engine/run.ts';
import type {Run} from '../src/engine/run.ts';
import {resolveTurn} from '../src/engine/turn.ts';
import {forecastSelection,publicScenarios,forecastAdjusted} from '../src/engine/tactical-forecast.ts';
function fixed(run:Run,faces:readonly (number|'wild'|'goose'|'2x')[],i=0):Run{
 const id=run.bag.tray[i];return {...run,bag:{...run.bag,dice:{...run.bag.dice,[id]:{...run.bag.dice[id],faces}}}};
}
test('canonical input and public scenario match actual committed roll, without changing RNG',()=>{
 for(const pawn of ['P01','P03','P04','P05','P06'] as const){
  const r=newRun('public-'+pawn,pawn),ids=r.bag.tray.slice(0,2),snapshot=structuredClone(r),actual=startRoll(r,ids);
  const input=actual.pending!.input;assert.deepEqual(input,buildTurnInput(r,input.roll,input.feathers));
  assert.ok([...publicScenarios(r,ids)].some(s=>JSON.stringify(s.faces)===JSON.stringify(input.roll)));
  const f=forecastSelection(r,ids);assert.equal(f.total,36);assert.equal(f.settled+f.choice+f.wild,36);assert.deepEqual(r,snapshot);
  assert.deepEqual(forecastAdjusted(input,actual.pending!.unresolved),actual.pending!.unresolved.length?null:resolveTurn(input));
 }
});
test('locked face and repeated faces preserve exact weights',()=>{
 let r=fixed(newRun('locked'),[1,1,2,2,3,3]);r={...r,talismans:['T01']};
 const id=r.bag.tray[0],other=r.bag.tray[1];r=useTalisman(r,'T01',{die:id,index:4});
 assert.equal(forecastSelection(r,[id]).total,1);assert.equal(forecastSelection(r,[id,other]).total,6);assert.throws(()=>forecastSelection(r,[other]));
 const unlocked=fixed(newRun('unlocked'),[1,1,1,1,1,1]);assert.equal(forecastSelection(unlocked,[unlocked.bag.tray[0]]).total,6);
});
test('negative movement reflects at start, wind applies, and real bridge reaches its destination',()=>{
 const r=fixed(newRun('reflect'),[-2,-2,-2,-2,-2,-2]);const f=forecastSelection(r,[r.bag.tray[0]]);
 assert.deepEqual(f.checkpoints,[{position:2,count:6,kind:'settled'}]);
 let w=fixed(fixed({...newRun('wind'),position:1,rule:'wind'},[5,5,5,5,5,5]),[5,5,5,5,5,5],1);
 const outcome=resolveTurn(buildTurnInput(w,w.bag.tray.slice(0,2).map(id=>rollFaceAt(w,id,0))));assert.equal(outcome.kind,'done');if(outcome.kind==='done')assert.equal(outcome.movement,9);
 assert.equal(forecastSelection(w,w.bag.tray.slice(0,2)).checkpoints[0].position,10);
 const bridge=fixed(newRun('bridge'),[6,6,6,6,6,6]);assert.deepEqual(forecastSelection(bridge,[bridge.bag.tray[0]]).checkpoints,[{position:12,count:6,kind:'settled'}]);
});
test('wild, choice, and terminal loss remain distinct; no optimistic gate claim',()=>{
 const r=fixed({...newRun('inn'),position:18},[1,1,1,1,1,'wild']);const f=forecastSelection(r,[r.bag.tray[0]]);
 assert.equal(f.wild,1);assert.equal(f.choice,5);assert.equal(f.settled,0);assert.equal(f.choices.inn,5);assert.equal(f.score,null);
 assert.deepEqual(f.checkpoints,[{position:19,count:5,kind:'choice'}]);assert.equal(f.entry.confirmed,0);assert.equal(f.entry.possible,6);
 const gate=fixed({...newRun('gate'),position:62,score:100000n},[1,1,1,1,1,1]);const g=forecastSelection(gate,[gate.bag.tray[0]]);assert.equal(g.gate.confirmed,6);assert.equal(g.entry.confirmed,0);assert.equal(g.choices.gate,6);
 const reaper=fixed({...newRun('death'),rule:'reaper',rollNumber:2,position:0},[1,1,1,1,1,1]);assert.equal(forecastSelection(reaper,[reaper.bag.tray[0]]).loss.confirmed,6);
});
test('R18 enumerates public suppression independently of hidden RNG and retains legal three dice',()=>{
 const r:Run={...newRun('suppress'),rule:'brokenSpiral',rollNumber:2,feathers:['F020','F012','F034']};
 const ids=r.bag.tray.slice(0,3),s=[...publicScenarios(r,ids)];assert.equal(s.length,648);
 assert.ok(s.every(x=>x.activeFeathers.length===2));assert.equal(s.filter(x=>!x.activeFeathers.includes('F020')).length,216);
 const f=forecastSelection(r,ids);assert.equal(f.total,648);assert.equal(f.settled+f.choice+f.wild,648);
 for(const k of ['goose','trap','contract','gate','entry','loss'] as const){assert.ok(f[k].confirmed<=f[k].possible&&f[k].possible<=648);}
 const cloak={...r,prepBonus:{cloak:true}};assert.equal(forecastSelection(cloak,ids).total,216);
});
