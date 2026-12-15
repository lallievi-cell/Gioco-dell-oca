import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FEATHERS} from '../src/engine/content.ts';
import {newRun,buyFeather} from '../src/engine/run.ts';
import {stock} from '../src/engine/shop.ts';
import {buildGuide,featherFamily} from '../src/ui/build-guide.ts';
import type {Run} from '../src/engine/run.ts';
function market(patch:Partial<Run>={}):Run{const r=newRun('build-guide');return {...r,phase:'roundWon',coins:30,shop:{...stock(r.rng.shop,[],[]).shop,feathers:['F001','F076']},...patch};}
test('all 80 feathers have eight complete family labels',()=>{const counts=new Map<string,number>();for(const f of FEATHERS){const g=featherFamily(f.id);assert.ok(g.tip.length>20);counts.set(g.name,(counts.get(g.name)??0)+1);}assert.equal(counts.size,8);assert.ok([...counts.values()].every(n=>n===10));});
test('curated links are symmetric and only shown for owned partners',()=>{const r=market({feathers:['F002','F011']});const before=structuredClone(r);assert.deepEqual(buildGuide(r,'F001').related.map(x=>x.id),['F002']);assert.deepEqual(buildGuide(market({feathers:['F001']}),'F002').related.map(x=>x.id),['F001']);assert.deepEqual(buildGuide(r,'F012').related,[]);assert.deepEqual(r,before);});
test('purchase projection agrees with actual purchase and capacity',()=>{const r=market();const g=buildGuide(r,'F001');assert.equal(g.purchase?.after,buyFeather(r,'F001').coins);assert.equal(g.purchase?.blocked,null);assert.equal(buildGuide(market({coins:0}),'F001').purchase?.after,null);assert.ok(buildGuide(market({feathers:['F002','F003','F004','F005','F006']}),'F001').purchase?.blocked);assert.equal(buildGuide(r,'F012').purchase,null);});
test('contextual prerequisites report actual inventory without asserting future activation',()=>{const r=market();assert.match(buildGuide(r,'F034').specific!,/installati: 0/);assert.match(buildGuide(r,'F061').specific!,/disponibili: 0/);assert.match(buildGuide(r,'F076').specific!,/25 Ducati/);});
