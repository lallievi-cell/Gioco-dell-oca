import {test} from 'node:test';
import assert from 'node:assert/strict';
import {journeySummary} from '../src/ui/ending.ts';
import {newRun} from '../src/engine/run.ts';
test('epilogue never double counts a completed final round or drops an unfinished one',()=>{
 const r=newRun('epilogue'),won={...r,phase:'won' as const,round:2,completed:[100n,200n],score:200n,position:63};
 assert.equal(journeySummary(won).total,300n);assert.equal(journeySummary(won).unfinished,0n);
 const lost={...r,phase:'lost' as const,round:2,completed:[100n],score:150n,position:40,turns:0};
 assert.equal(journeySummary(lost).total,250n);assert.equal(journeySummary(lost).unfinished,150n);assert.equal(journeySummary(lost).cleared,1);
 assert.equal(journeySummary({...lost,metrics:undefined}).doubles,null);
 const copy=structuredClone(lost);journeySummary(lost);assert.deepEqual(lost,copy);
});
test('score arithmetic is exact for large Endless scores',()=>{
 const r=newRun('epilogue-big'),huge=10n**400n;
 const s=journeySummary({...r,phase:'lost',round:2,completed:[huge],score:huge-1n,target:huge});
 assert.equal(s.total,huge*2n-1n);assert.equal(s.goalPercent,99);
});
