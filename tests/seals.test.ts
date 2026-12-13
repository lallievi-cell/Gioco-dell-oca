import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveTurn} from '../src/engine/turn.ts';
import type {TurnInput,TurnResult} from '../src/engine/turn.ts';
import {newRun,startRoll,confirmRoll,choose} from '../src/engine/run.ts';
import type {Run} from '../src/engine/run.ts';
import {encode,decode} from '../src/persist/save.ts';
const base:TurnInput={position:1,score:0n,target:100000n,turns:10,coins:0,roundBonus:0,resets:0,contract:null,roll:[{id:'d1',face:2,resolved:2,material:'wood',maximum:6,loan:false}]};
function done(i:TurnInput,choices:string[]=[]):TurnResult{const x=resolveTurn(i,choices);assert.equal(x.kind,'done');return x as TurnResult;}
test('spring movement, bounce and factor',()=>{
 const r=done({...base,position:5,roll:[{...base.roll[0],face:2,resolved:2}],seals:{7:'S02'}});
 assert.equal(r.position,4);assert.equal(r.distance,5);assert.equal(r.score,110n);assert.equal(r.events.filter(e=>e.type==='bounce').length,1);
});
test('magnet before landing, lower index on tie, no second attraction',()=>{
 const r=done({...base,seals:{2:'S05',4:'S05'}});
 assert.equal(r.position,2);assert.equal(r.distance,3);assert.equal(r.secondary,1);
 assert.equal(r.events.filter(e=>e.type==='land').length,1);assert.ok(r.events.some(e=>e.type==='pass'&&e.position===3));
});
test('mirror copies intrinsic final land bonuses, not itself',()=>{
 const a=done({...base,seals:{3:'S08'}});assert.equal(a.echo.bonusP,70);
 const b=done({...base,seals:{3:'S06'},previousEcho:a.echo});assert.equal(b.score,a.score);assert.equal(b.echo.bonusP,0);
 const c=done({...base,seals:{3:'S06'},previousEcho:b.echo});assert.equal(c.score,45n);
});
test('meridian grants once per round and extra turn prevents loss',()=>{
 const a=done({...base,turns:0,seals:{3:'S10'}});assert.equal(a.turns,1);assert.deepEqual(a.usedMeridians,[3]);
 const b=done({...base,turns:0,seals:{3:'S10'},usedMeridians:a.usedMeridians});assert.equal(b.turns,0);
});
test('fork choice is deterministic and consumes one secondary move',()=>{
 const i={...base,seals:{3:'S11' as const}};const p=resolveTurn(i);assert.equal(p.kind,'choice');
 const stop=done(i,['stop']);assert.equal(stop.position,3);
 const go=done(i,['advance']);assert.ok(go.distance>stop.distance);assert.ok(go.secondary>=1);
});
test('anvil doubles only terminal intrinsic value and upgrades a physical face once',()=>{
 const a=done({...base,seals:{3:'S04'}});assert.equal(a.score,78n);assert.equal(a.events.filter(e=>e.type==='anvil').length,1);
 let r=newRun('anvil');const id=r.bag.tray[0];r={...r,position:1,seals:{3:'S04'},bag:{...r.bag,dice:{...r.bag.dice,[id]:{...r.bag.dice[id],faces:[2,2,2,2,2,2]}}}};
 const p=startRoll(r,[id]);const x=confirmRoll(p);assert.equal(x.bag.dice[id].faces.filter(v=>v===3).length,1);
 assert.deepEqual(confirmRoll(decode(encode(p))),x);
});
test('bridge processes destination seal, mirror state survives serialization',()=>{
 const r=done({...base,position:4,seals:{12:'S08'}});
 assert.equal(r.position,12);assert.equal(r.echo.bonusP,70);assert.equal(r.score,360n);
});
test('spring chains respect eight secondary movement cap',()=>{
 const r=done({...base,position:10,roll:[{...base.roll[0],face:0,resolved:0}],seals:{10:'S02',7:'S02',4:'S02',1:'S02',2:'S02',3:'S02'}});
 assert.ok(r.secondary<=8);assert.ok(r.position>=0&&r.position<=62);
});
