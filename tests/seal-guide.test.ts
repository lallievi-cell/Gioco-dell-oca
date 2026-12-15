import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,buySeal} from '../src/engine/run.ts';
import type {Run} from '../src/engine/run.ts';
import {stock} from '../src/engine/shop.ts';
import {sealPlacement,logicalKind,suppressedNext} from '../src/ui/seal-guide.ts';
import {SEALS} from '../src/engine/content.ts';
function market(patch:Partial<Run>={}):Run{const r=newRun('seal-guide');return {...r,phase:'roundWon',coins:30,shop:{...stock(r.rng.shop,[],[]).shop,seals:['S08']},...patch};}
test('all seal types describe actual trigger and purchase matches live price',()=>{const r=market();for(const s of SEALS)assert.ok(sealPlacement(r,s.id,3)?.trigger);assert.equal(sealPlacement(r,'S08',3)?.balance,buySeal(r,'S08',3).coins);});
test('black wax warns only on even positions and does not disallow legal purchase',()=>{const r=market({ruleSchedule:['none','blackWax']});assert.equal(suppressedNext(r,2),true);assert.equal(sealPlacement(r,'S08',2)?.nextWax,true);assert.equal(sealPlacement(r,'S08',3)?.nextWax,false);assert.equal(buySeal(r,'S08',2).seals[2],'S08');});
test('special cells and occupied cells are excluded including scenario overrides',()=>{const r=market({extraGeese:[3],extraMazes:[4],seals:{2:'S03'}});for(const p of [2,3,4,5,63,0])assert.equal(sealPlacement(r,'S08',p),null);assert.equal(logicalKind(r,3),'Oca');});
test('local placement identifies nearby seals and relevant equipped feathers without mutation',()=>{const r=market({seals:{2:'S03'},feathers:['F034','F001']});const before=structuredClone(r),g=sealPlacement(r,'S05',3)!;assert.match(g.specific!,/2, 4/);assert.equal(g.nearby[0].position,2);assert.equal(g.related.length,1);assert.deepEqual(r,before);});
