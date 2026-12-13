import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,startChallenge,startDaily,continueEndless,nextRound,selectionLimit,requiredDice,startRoll,forge,baroAvailable} from '../src/engine/run.ts';
import {CHALLENGES,modeTarget,dailySeed,endlessRule} from '../src/engine/modes.ts';
import {newProfile,credit,markDaily,dailyAvailable,challengesUnlocked} from '../src/persist/profile.ts';
import {encode,decode} from '../src/persist/save.ts';
import {assertBag} from '../src/engine/bag.ts';
import {resolveTurn} from '../src/engine/turn.ts';
test('all 15 challenge setups deterministic and serializable',()=>{
 assert.equal(CHALLENGES.length,15);
 for(const c of CHALLENGES){const r=startChallenge('challenge:'+c.id,c.id);assertBag(r.bag);assert.deepEqual(r,startChallenge('challenge:'+c.id,c.id));assert.deepEqual(decode(encode(r)),r);assert.equal(r.mode,'challenge');assert.equal(r.ruleSchedule!.length,c.rounds);}
 assert.equal(Object.values(startChallenge('a','C01').bag.dice).filter(d=>d.material==='glass').length,6);
 assert.equal(startChallenge('a','C03').extraGeese!.length,13);
 assert.ok(startChallenge('a','C04').bag.tray.includes('d5'));
 assert.equal(selectionLimit(startChallenge('a','C05')),1);
 assert.equal(requiredDice(startChallenge('a','C06')),2);
 assert.equal(Object.keys(startChallenge('a','C07').seals).length,8);
 assert.deepEqual(startChallenge('a','C08').extraMazes,[16,47]);
 assert.equal(startChallenge('a','C09').turns,8);
 assert.equal(startChallenge('a','C10').coins,0);
 assert.equal(startChallenge('a','C11').coins,25);
 assert.equal(startChallenge('a','C14').ruleSchedule![3],'reaper');
 assert.equal(modeTarget(1,0,'none','C11'),455n);
});
test('challenge special movement and exact two requirement',()=>{
 const base={position:1,score:0n,target:100000n,turns:3,coins:0,roundBonus:0,resets:0,contract:null,roll:[{id:'d',face:2,resolved:2,material:'wood' as const,maximum:6,loan:false}]};
 const g=resolveTurn({...base,extraGeese:[3]});assert.equal(g.kind,'done');if(g.kind==='done')assert.ok(g.gooseCount>=1);
 const r=startChallenge('a','C06');assert.throws(()=>startRoll(r,[r.bag.tray[0]]));
 const c=startChallenge('a','C04');assert.ok(baroAvailable({...c,baroCount:1}));assert.ok(!baroAvailable({...c,baroCount:2}));
});
test('endless opens shop, preserves classic score, round nine save',()=>{
 const r=newRun('end');const win={...r,phase:'won' as const,round:8,position:63,completed:Array(8).fill(100n)};
 const e=continueEndless(win);assert.equal(e.mode,'endless');assert.ok(e.shop);const n=nextRound(e);assert.equal(n.round,9);assert.equal(n.target,390000n);assert.deepEqual(n.completed,win.completed);assert.deepEqual(decode(encode(n)),n);
 assert.equal(endlessRule('x',9),'none');
});
test('mode records separate and daily attempt locked',async()=>{
 const p=newProfile(),date='2026-12-13',seed=await dailySeed(date);assert.match(seed,/^[0-9a-f]{64}$/);assert.equal(seed,await dailySeed(date));
 const x=markDaily(p,date);assert.ok(!dailyAvailable(x,date));assert.throws(()=>markDaily(x,date));
 const r=startDaily(seed,date);const a=credit(x,{...r,phase:'won',completed:[100n]});assert.equal(a.wins,0);assert.equal(a.dailyResults![date].score,'100');
 const c=credit(a,{...startChallenge('c','C01'),phase:'won'});assert.equal(c.challenges!.C01,1);assert.equal(c.finished.length,0);assert.ok(!challengesUnlocked(c));
});
