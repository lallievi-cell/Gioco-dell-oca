import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAWNS} from '../src/engine/pawns.ts';
import {newRun,talismanCapacity,merchandisePrice} from '../src/engine/run.ts';
import {difficultyGuide} from '../src/ui/difficulty-guide.ts';
test('all 66 pawn-level previews match actual new run',()=>{for(const p of PAWNS)for(let l=0;l<=10;l++){const r=newRun('difficulty',p.id,l,'gradual','guided-v1','galeotto-v1','judge-act-v1','milestones-v1'),g=difficultyGuide(p.id,l);assert.equal(g.turns,r.turns);assert.equal(g.blows,r.blows);assert.equal(g.target,r.target);assert.equal(g.talismans,talismanCapacity(r));assert.equal(g.surcharge,merchandisePrice(r,5)-5);assert.equal(g.penalties.length,l);}});
test('highest level is cumulative, including compounded target and fewer turns',()=>{const g=difficultyGuide('P03',10);assert.equal(g.turns,11);assert.equal(g.target,828n);assert.equal(g.finalTarget,24840n);assert.equal(g.blows,1);assert.equal(g.talismans,1);assert.deepEqual(g.overkill,[1656n,2484n,3312n]);assert.throws(()=>difficultyGuide('P01',11));});
