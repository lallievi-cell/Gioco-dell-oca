import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,useBlow} from '../src/engine/run.ts';
import {chooseBlowCandidate} from '../scripts/blow-agent.mjs';
test('agent chooses an eligible replacement using only unordered inventory',()=>{const r=newRun('blow-test'),id=r.bag.tray[0],a={...r,turns:3},before=structuredClone(a);const evaluate=x=>x.bag.tray.includes(id)?0:100;const b=chooseBlowCandidate(a,evaluate);assert.equal(b.id,id);assert.deepEqual(a,before);const reordered={...a,bag:{...a.bag,bag:[...a.bag.bag].reverse(),discard:[...a.bag.discard].reverse()}};assert.deepEqual(chooseBlowCandidate(reordered,evaluate),b);const after=useBlow(a,[b.id]);assert.equal(after.blows,a.blows-1);assert.equal(after.turns,a.turns);assert.equal(chooseBlowCandidate(after,evaluate),null);});
test('agent respects locked dice, flint, zero supply and lack of useful improvement',()=>{const r={...newRun('blow-test'),turns:3};for(const patch of [{blows:0},{prepBonus:{flint:true}},{prepBonus:{lock:{id:r.bag.tray[0],index:0}}},{phase:'adjust'}])assert.equal(chooseBlowCandidate({...r,...patch},()=>100),null);assert.equal(chooseBlowCandidate(r,()=>100),null);});
