import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,nextRound,merchandisePrice,sealCost,talismanCapacity,buyFeather,buySeal,forge,rerollShop} from '../src/engine/run.ts';
import {roundTarget,reward} from '../src/engine/score.ts';
import {ASCENSIONS,blowsAt} from '../src/engine/ascension.ts';
import {newProfile,credit,maxAscension} from '../src/persist/profile.ts';
import {stock} from '../src/engine/shop.ts';
import {resolveTurn} from '../src/engine/turn.ts';
import {tileAt} from '../src/engine/board.ts';
import {encode,decode} from '../src/persist/save.ts';
test('all levels cumulative, exact target arithmetic',()=>{
 assert.equal(ASCENSIONS.length,11);assert.throws(()=>newRun('a','P01',11));
 const r=newRun('a','P01',10);assert.equal(r.target,483n);assert.equal(r.turns,12);assert.equal(r.blows,1);assert.equal(talismanCapacity(r),1);
 assert.equal(roundTarget(8,10,true),258750n);assert.equal(blowsAt('fog',6),0);assert.equal(blowsAt('emptyFair',6),2);
 assert.equal(talismanCapacity(newRun('a','P06',7)),2);
});
test('second prison seeded, excludes existing special and artisan starting seals',()=>{
 for(let i=0;i<100;i++){const r=newRun('p'+i,'P04',4),x=r.extraPrison!;assert.ok(x>=20&&x<=50);assert.equal(tileAt(x).kind,'standard');assert.ok(!r.seals[x]);assert.equal(newRun('p'+i,'P04',4).extraPrison,x);assert.notEqual(newRun('p'+i,'P05',4).extraPrison,35);}
 const r=newRun('p','P01',4),x=r.extraPrison!;
 const out=resolveTurn({position:x-1,roll:[{id:'d',face:1,resolved:1,material:'wood',maximum:6,loan:false}],score:0n,target:100000n,turns:3,coins:5,roundBonus:0,resets:0,contract:null,extraPrison:x,seals:{[x]:'S08'}});
 assert.equal(out.kind,'choice');if(out.kind==='choice')assert.equal(out.choice.kind,'prison');
 assert.deepEqual(decode(encode(r)),r);
});
test('price increase precedes artisan discount and charges match',()=>{
 let r=newRun('shop','P04',2);const s=stock(r.rng.shop,[],[]);
 r={...r,phase:'roundWon',coins:100,seals:{},shop:{...s.shop,feathers:['F001'],seals:['S08']}};
 assert.equal(merchandisePrice(r,4),5);assert.equal(sealCost(r,3),3);
 let n=buyFeather(r,'F001');assert.equal(n.coins,95);n=buySeal(n,'S08',3);assert.equal(n.coins,92);
 n=forge(n,{kind:'buy',style:'short'});assert.equal(n.coins,86);n=rerollShop(n);assert.equal(n.coins,82);
});
test('per-pawn unlock only on victory at current maximum; repeat and loss do not advance',()=>{
 const r=newRun('win','P01'),p=newProfile();const a=credit(p,{...r,phase:'won'});assert.equal(maxAscension(a,'P01'),1);assert.equal(maxAscension(a,'P02'),0);
 assert.equal(maxAscension(credit(a,{...r,phase:'won'}),'P01'),1);
 assert.equal(maxAscension(credit(a,{...newRun('lower'),phase:'won'}),'P01'),1);
 assert.equal(maxAscension(credit(a,{...newRun('loss','P01',1),phase:'lost'}),'P01'),1);
 assert.equal(maxAscension(credit(a,{...newRun('next','P01',1),phase:'won'}),'P01'),2);
});
test('reward tiers and new round preserve ascension',()=>{
 const a=reward(5,100,0,false,300n,100n,9);assert.equal(a.base,4);assert.equal(a.interest,4);assert.equal(a.overkill,2);
 const r=newRun('round','P01',10),s=stock(r.rng.shop,[],[]);
 const n=nextRound({...r,phase:'roundWon',shop:s.shop});assert.equal(n.ascension,10);assert.equal(n.extraPrison,r.extraPrison);assert.equal(n.turns,12);assert.equal(n.target,1104n);
});
