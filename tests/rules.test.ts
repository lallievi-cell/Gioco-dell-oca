import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RULES,schedule,threat,roundBlows} from '../src/engine/rules.ts';
import {resolveTurn} from '../src/engine/turn.ts';
import type {TurnInput,TurnResult} from '../src/engine/turn.ts';
import {newRun,startRoll,confirmRoll,useTalisman} from '../src/engine/run.ts';
import {encode,decode} from '../src/persist/save.ts';
const d=(n:number,id='d1')=>({id,face:n,resolved:n,material:'wood' as const,maximum:6,loan:false});
const base:TurnInput={position:1,score:0n,target:100000n,turns:10,coins:4,roundBonus:0,resets:0,contract:null,roll:[d(2)]};
function done(extra:Partial<TurnInput>){const x=resolveTurn({...base,...extra});assert.equal(x.kind,'done');return x as TurnResult;}
test('20 rules and seeded nonrepeating tier schedule',()=>{
 assert.equal(RULES.length,20);
 for(let i=0;i<100;i++){const s=schedule('seed'+i);assert.equal(new Set(s).size,8);assert.deepEqual(s,schedule('seed'+i));assert.equal(s[0],'none');for(const j of [1,2,4])assert.equal(RULES.find(r=>r.key===s[j])?.tier,'Lieve');for(const j of [3,5,6])assert.equal(RULES.find(r=>r.key===s[j])?.tier,'Boss');assert.equal(RULES.find(r=>r.key===s[7])?.tier,'Finale');}
 assert.equal(roundBlows('fog'),1);assert.equal(roundBlows('emptyFair'),3);
});
test('mild numerical penalties and cloak',()=>{
 assert.equal(done({rule:'wetPaper'}).score,30n);
 assert.equal(done({rule:'narrow'}).score,30n);
 assert.equal(done({rule:'wetPaper',talismanBonus:{cloak:true}}).score,45n);
 assert.equal(done({rule:'winterToll',seals:{3:'S03'}}).coins,7);
 assert.equal(done({rule:'brassTax',roll:[{...d(2),material:'brass'}]}).coins,4);
 assert.equal(done({position:0,roll:[d(1)],rule:'grainTax'}).coins,3);
 assert.equal(done({position:0,roll:[d(1)],rule:'grainTax',coins:0}).score,0n);
 const g=done({position:0,roll:[d(5)],rule:'bells'});assert.equal(g.factor,'15/4');
});
test('bosses suppress seals, double and final intrinsic value',()=>{
 assert.equal(done({position:2,roll:[d(2)],rule:'blackWax',seals:{4:'S08'}}).score,48n);
 assert.equal(done({position:2,roll:[d(1),d(1,'d2')],rule:'notary'}).factor,'1/1');
 assert.equal(done({rule:'chimes',rollNumber:3}).score,12n);
 assert.equal(done({position:10,roll:[d(-3)],rule:'highWater'}).score,48n);
 assert.throws(()=>useTalisman({...newRun('fair'),rule:'emptyFair',talismans:['T03']},'T03'));
});
test('final rules: pursuit fatal before movement, reverse crossing, judge and repeat penalty',()=>{
 assert.equal(threat('reaper',2),null);assert.equal(threat('reaper',3),1);
 assert.ok(done({rule:'reaper',rollNumber:3}).defeated);
 const a=done({position:8,roll:[d(-3)],rule:'reaper',rollNumber:4});assert.ok(a.defeated);assert.equal(a.position,6);assert.equal(a.score,0n);
 assert.equal(done({rule:'judge',rollNumber:2}).score,15n);
 assert.equal(done({position:20,roll:[d(5),d(5,'d2')],rule:'judge',rollNumber:1}).factor,'3/1');
});
test('broken spiral disables exactly one equipped feather on third roll and replay preserves choice',()=>{
 const r={...newRun('broken'),rule:'brokenSpiral' as const,rollNumber:2,feathers:['F001','F002'] as const};
 const p=startRoll(r,[r.bag.tray[0]]);assert.equal(p.pending!.input.feathers!.length,1);assert.equal(p.feathers.length,2);
 assert.deepEqual(confirmRoll(p),confirmRoll(decode(encode(p))));
});
