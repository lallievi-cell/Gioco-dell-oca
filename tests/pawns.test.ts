import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,startRoll,baroFlip,confirmRoll,choose,buySeal,nextRound,pawnOf} from '../src/engine/run.ts';
import {resolveTurn} from '../src/engine/turn.ts';
import type {Run} from '../src/engine/run.ts';
import {stock} from '../src/engine/shop.ts';
import {newProfile,credit,unlocked} from '../src/persist/profile.ts';
import {emptyMetrics} from '../src/engine/pawns.ts';
test('all pawn setups and deterministic artisan',()=>{
 assert.equal(newRun('p','P01').turns,13);assert.equal(newRun('p','P03').turns,10);
 assert.deepEqual(newRun('p','P02').bag.dice.d1.faces,[1,2,4,4,5,5]);
 const a=newRun('p','P04');assert.deepEqual(a,newRun('p','P04'));assert.equal(Object.keys(a.seals).length,3);assert.equal(new Set(Object.values(a.seals)).size,3);
 assert.equal(Object.values(newRun('p','P06').bag.dice).filter(d=>d.material==='glass').length,2);
});
test('baro exact opposite, one per round',()=>{
 let r=newRun('baro','P02');const id=r.bag.tray[0];r=startRoll(r,[id]);const old=r.pending!.input.roll[0].index!;
 r=baroFlip(r,id);assert.equal(r.pending!.input.roll[0].index,5-old);assert.ok(r.baroUsed);assert.throws(()=>baroFlip(r,id));
 const s=stock(r.rng.shop,[],[]);assert.equal(nextRound({...r,phase:'roundWon',shop:s.shop}).baroUsed,false);
});
test('artisan discount',()=>{let r=newRun('discount','P04');const s=stock(r.rng.shop,[],[]);r={...r,coins:20,seals:{},phase:'roundWon',shop:{...s.shop,seals:['S08']}};const n=buySeal(r,'S08',3);assert.equal(n.coins,18);assert.equal(n.metrics?.seals,1);});
test('galeotto failure still scores and becchino gets extra skeleton and run factor',()=>{
 const d={id:'d1',face:1,resolved:1,material:'wood' as const,maximum:6,loan:false};
 const i={position:1,score:0n,target:100000n,turns:10,coins:0,roundBonus:0,resets:0,contract:'double' as const,roll:[d]};
 const a=resolveTurn({...i,galeotto:true});assert.equal(a.kind,'done');if(a.kind==='done')assert.ok(a.score>0n);
 const b=resolveTurn({...i,position:34,contract:null,becchino:true});assert.equal(b.kind,'done');if(b.kind==='done'){assert.equal(b.position,1);assert.equal(b.resets,1);}
 const c=resolveTurn({...i,contract:null,becchino:true,runResets:1});assert.equal(c.kind,'done');if(c.kind==='done')assert.equal(c.factor,'69/20');
});
test('profile credits finished runs once and never abandoned runs',()=>{
 const r=newRun('finished');const p=newProfile(),m={...emptyMetrics(),doubles:5,glass:3};
 assert.equal(credit(p,{...r,metrics:m}),p);const end:Run={...r,phase:'lost',metrics:m};
 const n=credit(p,end);assert.ok(unlocked(n,'P02'));assert.ok(unlocked(n,'P06'));assert.ok(!unlocked(n,'P03'));assert.deepEqual(credit(n,end),n);
 assert.equal(pawnOf({...r,pawn:undefined}),'P01');
});
