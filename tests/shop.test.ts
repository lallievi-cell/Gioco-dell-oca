import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,buyFeather,buySeal,sellFeather,reorderFeathers,forge,rerollShop,nextRound,useBlow} from '../src/engine/run.ts';
import type {Run} from '../src/engine/run.ts';
import {stock} from '../src/engine/shop.ts';
import {resolveTurn} from '../src/engine/turn.ts';
import type {TurnInput,TurnResult} from '../src/engine/turn.ts';
import {FEATHERS,SEALS} from '../src/engine/content.ts';
const input:TurnInput={position:1,score:0n,target:100000n,turns:10,coins:10,roundBonus:0,resets:0,contract:null,roll:[{id:'d1',face:2,resolved:2,material:'wood',maximum:6,loan:false}]};
function done(i:TurnInput){const x=resolveTurn(i);assert.equal(x.kind,'done');return x as TurnResult;}
function shopRun():Run{const r=newRun('shop');const s=stock(r.rng.shop,[],[]);return {...r,phase:'roundWon',position:63,coins:100,shop:{...s.shop,feathers:['F013','F015'],seals:['S08','S03'],faceOffers:[9,0,'wild'],materialOffers:['glass','lead','jade']},rng:{...r.rng,shop:s.state}};}
test('catalog unique and deterministic shop stock',()=>{
 assert.equal(new Set(FEATHERS.map(f=>f.id)).size,80);assert.equal(SEALS.length,12);
 const r=newRun('stock');assert.deepEqual(stock(r.rng.shop,[],[]),stock(r.rng.shop,[],[]));
 const s=stock(r.rng.shop,FEATHERS.map(f=>f.id),[]);assert.equal(s.shop.feathers.length,0);
});
test('purchase, ordering, sale, retired pool, and seal location',()=>{
 let r=shopRun();r=buyFeather(r,'F013');assert.equal(r.coins,96);assert.throws(()=>buyFeather(r,'F013'));
 r=buyFeather(r,'F015');r=reorderFeathers(r,['F015','F013']);assert.deepEqual(r.feathers,['F015','F013']);
 assert.throws(()=>buySeal(r,'S08',5));r=buySeal(r,'S08',3);assert.equal(r.seals[3],'S08');
 assert.throws(()=>buySeal(r,'S03',3));r=sellFeather(r,'F013');assert.ok(r.retired.includes('F013'));
 r=rerollShop(r);assert.ok(!r.shop!.feathers.includes('F013'));assert.equal(r.shop!.rerolls,1);
 r=nextRound(r);assert.equal(r.shop,null);assert.equal(r.seals[3],'S08');assert.deepEqual(r.feathers,['F015']);
});
test('forge changes exact face, once per shop; reroll does not reset',()=>{
 let r=shopRun();r=forge(r,{kind:'face',id:'d1',index:0,face:9});assert.equal(r.bag.dice.d1.faces[0],9);
 assert.equal(r.coins,95);r=rerollShop(r);assert.throws(()=>forge(r,{kind:'buy',style:'short'}));
 let b=shopRun();b=forge(b,{kind:'buy',style:'short'});assert.equal(Object.keys(b.bag.dice).length,7);
});
test('feathers slot order and permanent seals affect actual turn',()=>{
 const a=done({...input,feathers:['F013','F015']});
 const b=done({...input,feathers:['F015','F013']});
 assert.equal(a.score,192n);assert.equal(b.score,147n);
 const s=done({...input,seals:{3:'S08'}});assert.equal(s.score,255n);
 const m=done({...input,seals:{3:'S03'}});assert.equal(m.coins,14);
});
test('gate preview incorporates scoring feather exactly once',()=>{
 const i={...input,position:60,roll:[{...input.roll[0],face:3,resolved:3}],target:200n,feathers:['F013' as const]};
 const p=resolveTurn(i);assert.equal(p.kind,'choice');
 const x=resolveTurn(i,['enter']);assert.equal(x.kind,'done');if(x.kind==='done')assert.equal(x.score,376n);
});
test('blow spends one token and does not advance roll stream',()=>{
 const r=newRun('blow');const n=useBlow(r,[r.bag.tray[0]]);
 assert.equal(n.blows,1);assert.deepEqual(n.rng.roll,r.rng.roll);assert.equal(n.bag.tray.length,3);
});
