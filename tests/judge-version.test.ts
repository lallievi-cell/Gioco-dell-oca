import {test} from 'node:test';
import assert from 'node:assert/strict';
import {finalPattern,FINAL_RULES} from '../src/engine/rules.ts';
import {newRun,startDaily,startChallenge,buildTurnInput,useTalisman} from '../src/engine/run.ts';
import {bossGuide,bossCue,finalTimeline} from '../src/ui/boss-guide.ts';
import {encode,decode} from '../src/persist/save.ts';
test('released variant changes Judge alone, matches full experiment for Judge',()=>{for(const r of FINAL_RULES)for(let n=1;n<=24;n++)assert.deepEqual(finalPattern(r,n,'judge-act-v1'),finalPattern(r,n,r==='judge'?'two-act-v1':undefined));});
test('new classic run carries released boss version through save and input; daily/challenge legacy',()=>{const a=newRun('v','P01',0,'gradual','guided-v1','galeotto-v1','judge-act-v1');assert.equal(decode(encode(a)).bossVersion,'judge-act-v1');assert.equal(buildTurnInput(a,[]).bossVersion,'judge-act-v1');assert.equal(newRun('v').bossVersion,undefined);assert.equal(startDaily('v','2026-12-15').bossVersion,undefined);assert.equal(startChallenge('v','C01').bossVersion,undefined);});
test('Judge dossier, HUD, timeline and cloak follow actual act and irregular cadence',()=>{const r={...newRun('v','P01',0,'gradual','guided-v1','galeotto-v1','judge-act-v1'),rule:'judge' as const,rollNumber:1,talismans:['T11'] as const};assert.equal(bossGuide(r)?.pulse?.active,false);assert.equal(bossGuide(r)?.pulse?.next,3);assert.equal(bossGuide(r)?.judgeAct?.limit,11);const b={...r,rollNumber:5};assert.equal(bossGuide(b)?.judgeAct?.number,2);assert.equal(bossGuide(b)?.judgeAct?.limit,8);assert.equal(bossGuide(b)?.pulse?.active,true);assert.match(bossCue(b)!.text,/Atto II/);assert.equal(finalTimeline(b)[0].limit,8);assert.equal(bossCue(useTalisman(b,'T11'))?.text,'Protetto');});
