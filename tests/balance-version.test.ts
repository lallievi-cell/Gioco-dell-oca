import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,nextRound,startChallenge,continueEndless} from '../src/engine/run.ts';
import {roundTarget,TARGETS} from '../src/engine/score.ts';
import {modeTarget} from '../src/engine/modes.ts';
import {stock} from '../src/engine/shop.ts';
import {encode,decode} from '../src/persist/save.ts';
test('gradual targets and exact cumulative multipliers',()=>{
 assert.deepEqual(TARGETS.gradual,[600n,950n,1550n,2500n,4000n,6500n,10500n,18000n]);
 assert.equal(roundTarget(8,10,true,'gradual'),31050n);
 assert.equal(roundTarget(9,0,false,'gradual'),46800n);
 assert.equal(roundTarget(9),390000n);
 assert.equal(modeTarget(1,0,'none','C11','gradual'),780n);
 assert.equal(startChallenge('new','C11').target,780n);
});
test('new and old runs preserve difficulty through saved round transition',()=>{
 const r=newRun('v');assert.equal(r.target,600n);assert.equal(r.balanceVersion,'gradual');
 const s=stock(r.rng.shop,[],[]);const ready={...r,phase:'roundWon' as const,shop:s.shop};
 assert.equal(nextRound(decode(encode(ready))).target,950n);
 const {balanceVersion,...old}=ready;
 assert.equal(nextRound(decode(encode({...old,target:350n}))).target,800n);
 const oldWin={...old,phase:'won' as const,round:8,position:63,completed:Array(8).fill(150000n)};
 assert.equal(nextRound(continueEndless(oldWin)).target,390000n);
});
