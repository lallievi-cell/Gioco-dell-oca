import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FEATHERS} from '../src/engine/content.ts';
import {featherEffects} from '../src/engine/modifiers.ts';
import {resolveTurn} from '../src/engine/turn.ts';
import type {TurnInput,TurnEvent,RollFace} from '../src/engine/turn.ts';
import type {FeatherId} from '../src/engine/content.ts';
const d=(n:number,id='d1',material:RollFace['material']='wood'):RollFace=>({id,face:n,resolved:n,material,maximum:6,loan:false});
const base:TurnInput={position:1,score:0n,target:100000n,turns:10,coins:40,roundBonus:0,resets:0,contract:null,roll:[d(2)]};
const events:TurnEvent[]=[{type:'land',position:3,detail:'standard'},{type:'pass',position:4},{type:'land',position:5,detail:'goose'},{type:'goose_hop',position:5},{type:'goose_hop',position:9},{type:'bounce',position:63},{type:'bounce',position:63},{type:'teleport',position:1,detail:'skeleton'}];
function effect(id:FeatherId,over:Partial<TurnInput>={},end=3,movement=2,count=2){return featherEffects({...base,...over,feathers:[id]},events,end,movement,count);}
test('all released feathers have explicit handlers and pure output',()=>{
 for(const {id} of FEATHERS){const a=effect(id),b=effect(id);assert.deepEqual(a,b);assert.ok(a.bonusP>=0n);assert.ok(a.coins>=0);}
});
test('new goose and permanent effects',()=>{
 assert.equal(effect('F003').bonusP,35n);assert.equal(effect('F007').coins,1);
 assert.deepEqual(effect('F008').effects[0].amount,{n:2n,d:1n});
 assert.equal(effect('F010').roundBonus,2);assert.equal(effect('F010').coins,6);
 const i={...base,position:0,roll:[d(3),d(6,'d2')],target:350n,feathers:['F010' as const]};
 const p=resolveTurn(i);assert.equal(p.kind,'choice');const r=resolveTurn(i,['enter']);assert.equal(r.kind,'done');
 if(r.kind==='done'){assert.equal(r.score,1902n);assert.equal(r.roundBonus,6);assert.equal(r.coins,55);}
});
test('double, materials, signs, economy and bounce interactions',()=>{
 const double=[d(6),d(6,'d2','glass')];assert.equal(effect('F024',{roll:double}).coins,2);
 assert.deepEqual(effect('F025',{roll:double}).effects[0].amount,{n:9n,d:5n});
 assert.equal(effect('F026',{roll:double}).effects.length,0);
 assert.equal(effect('F027',{roll:double}).bonusP,90n);
 assert.equal(effect('F030',{roll:double}).effects[0].amount.n,3n);
 assert.equal(effect('F039',{seals:{3:'S07',4:'S08'}}).effects.length,4);
 assert.equal(effect('F040',{seals:{3:'S07',4:'S08'}}).effects.length,2);
 assert.equal(effect('F047').coins,4);
 assert.deepEqual(effect('F060').effects[0].amount,{n:3n,d:1n});
 assert.equal(effect('F062',{roll:double}).effects[0].amount.n,2n);
 assert.equal(effect('F070',{roll:double}).effects[0].amount.n,2n);
 assert.equal(effect('F075',{coins:100}).bonusP,200n);
 assert.deepEqual(effect('F078',{coins:60}).effects[0].amount,{n:4n,d:1n});
});
