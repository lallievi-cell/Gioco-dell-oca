import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,nextRound,startRoll,confirmRoll,choose,buyFeather,buySeal,sellFeather,selectionLimit} from '../src/engine/run.ts';
import {stock} from '../src/engine/shop.ts';
import {resolveTurn} from '../src/engine/turn.ts';
import {featherEffects} from '../src/engine/modifiers.ts';
import {FEATHERS,SEALS} from '../src/engine/content.ts';
import type {Run} from '../src/engine/run.ts';
import type {TurnInput} from '../src/engine/turn.ts';
const base:TurnInput={position:10,score:0n,target:100000n,turns:10,coins:0,roundBonus:0,resets:0,contract:null,roll:[{id:'d1',face:-3,resolved:-3,material:'wood',maximum:6,loan:false}]};
test('catalog 80 unique feathers and twelve seals',()=>{assert.equal(new Set(FEATHERS.map(f=>f.id)).size,80);assert.equal(SEALS.length,12);});
test('backward movement facts and factors',()=>{
 const x=resolveTurn({...base,feathers:['F051','F058']});assert.equal(x.kind,'done');
 if(x.kind==='done'){assert.equal(x.position,7);assert.equal(x.score,442n);assert.equal(x.events.filter(e=>e.type==='step'&&e.detail==='-1').length,3);}
});
test('clockmaker allows four in tray and three selected after next round',()=>{
 const a=newRun('clock'),s=stock(a.rng.shop,[],[]);
 let r:Run={...a,phase:'roundWon',position:63,coins:100,shop:{...s.shop,feathers:['F020']}};
 r=buyFeather(r,'F020');r=nextRound(r);assert.equal(r.bag.tray.length,4);assert.equal(selectionLimit(r),3);
 r=startRoll(r,r.bag.tray.slice(0,3));assert.equal(r.pending?.input.roll.length,3);
});
test('cumulative counters advance only after committed turn',()=>{
 let r:Run={...newRun('counter'),feathers:['F018']};r=startRoll(r,r.bag.tray.slice(0,1));assert.equal(r.counters?.F018,undefined);
 r=confirmRoll(r);while(r.phase==='choice')r=choose(r,r.choice!.id,r.choice!.options[0]);
 assert.equal(r.counters?.F018,1);
});
test('mecenate counts purchases not itself and sale removes counter',()=>{
 const a=newRun('patron'),s=stock(a.rng.shop,[],[]);
 let r:Run={...a,phase:'roundWon',position:63,coins:100,shop:{...s.shop,feathers:['F079','F001'],seals:['S08']}};
 r=buyFeather(r,'F079');assert.equal(r.counters?.F079,undefined);r=buyFeather(r,'F001');r=buySeal(r,'S08',3);
 assert.equal(r.counters?.F079,2);r=sellFeather(r,'F079');assert.equal(r.counters?.F079,undefined);
});
test('wood goose moves half rounded up, necromancer adds ten turns',()=>{
 const x=resolveTurn({...base,position:0,roll:[{...base.roll[0],face:3,resolved:3}],seals:{3:'S01'}});
 assert.equal(x.kind,'done');if(x.kind==='done'){assert.equal(x.position,7);assert.equal(x.distance,7);}
 const y=resolveTurn({...base,position:57,roll:[{...base.roll[0],face:1,resolved:1}],feathers:['F048'],turns:0});
 assert.equal(y.kind,'done');if(y.kind==='done'){assert.equal(y.position,1);assert.equal(y.turns,10);}
});
test('geometer reads actual face multiplicity',()=>{
 const x=featherEffects({...base,roll:[{...base.roll[0],face:2,resolved:2,faces:[1,2,2,2,3,4]}],feathers:['F019']},[],3,2,0);
 assert.deepEqual(x.effects[0].amount,{n:7n,d:4n});
});
