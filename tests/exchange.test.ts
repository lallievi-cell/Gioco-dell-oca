import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,exchangeFeather,sellFeather,buyFeather} from '../src/engine/run.ts';
import type {Run} from '../src/engine/run.ts';
import {stock} from '../src/engine/shop.ts';
import {exchangeGuide} from '../src/ui/exchange-guide.ts';
import {encode,decode} from '../src/persist/save.ts';
function fixture():Run{const r=newRun('exchange');return {...r,phase:'roundWon',coins:30,feathers:['F001','F002','F009','F020','F034'],counters:{F009:7},shop:{...stock(r.rng.shop,[],[]).shop,feathers:['F011','F021']}};}
test('atomic exchange exactly matches existing sell then buy and preserves RNG',()=>{const r=fixture(),before=structuredClone(r),g=exchangeGuide(r,'F011').find(x=>x.outgoing==='F009')!,x=exchangeFeather(r,'F009','F011');assert.deepEqual(x,buyFeather(sellFeather(r,'F009'),'F011'));assert.deepEqual(r,before);assert.equal(x.coins,g.after);assert.equal(g.counter,7);assert.equal(x.counters?.F009,undefined);assert.ok(x.retired.includes('F009'));assert.equal(x.feathers.at(-1),'F011');assert.deepEqual(x.rng,r.rng);assert.deepEqual(decode(encode(x)),x);assert.throws(()=>exchangeFeather(x,'F001','F011'));});
test('failed exchange does not sell outgoing feather or mutate inventory',()=>{const r={...fixture(),coins:0},before=structuredClone(r);assert.throws(()=>exchangeFeather(r,'F001','F011'));assert.deepEqual(r,before);assert.equal(exchangeGuide(r,'F011').find(x=>x.outgoing==='F001')?.valid,false);assert.throws(()=>exchangeFeather(r,'F009','F002'));assert.throws(()=>exchangeFeather({...r,phase:'prep'},'F009','F011'));});
