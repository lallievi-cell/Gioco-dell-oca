import {test} from 'node:test';
import assert from 'node:assert/strict';
import {RULES,threat} from '../src/engine/rules.ts';
import {newRun} from '../src/engine/run.ts';
import {bossGuide} from '../src/ui/boss-guide.ts';
test('every encounter has a plan and correct cloak eligibility',()=>{const r=newRun('boss');for(const x of RULES){const g=bossGuide({...r,rule:x.key})!;assert.equal(g.rule,x.key);assert.ok(g.plan.length>20);assert.equal(g.cloak,!['fog','heavy','emptyFair','reaper'].includes(x.key));}assert.equal(bossGuide(r),null);});
test('cadence and cloak respect next roll, and upcoming does not inherit current state',()=>{const r={...newRun('boss'),rule:'brokenSpiral' as const,rollNumber:2,prepBonus:{cloak:true},ruleSchedule:['none','chimes'] as const};assert.equal(bossGuide(r)?.pulse?.active,false);assert.equal(bossGuide({...r,prepBonus:{}})?.pulse?.active,true);assert.equal(bossGuide(r,true)?.roll,1);assert.equal(bossGuide(r,true)?.pulse?.next,3);assert.equal(bossGuide(r,true)?.cloakActive,false);});
test('black wax counts actual eligible seals, reaper uses real engine frontier',()=>{const r={...newRun('boss'),rule:'blackWax' as const,seals:{2:'S08' as const,3:'S03' as const,4:'S09' as const},extraGeese:[4]};assert.match(bossGuide(r)!.alerts[0],/1 Sigilli pari inattivi: 2/);assert.match(bossGuide({...r,prepBonus:{cloak:true}})!.alerts[0],/Nessun/);for(let n=0;n<15;n++){const x={...r,rule:'reaper' as const,rollNumber:n,position:30};assert.equal(bossGuide(x)?.front,threat('reaper',n+1));assert.equal(bossGuide(x)?.cloak,false);}});
