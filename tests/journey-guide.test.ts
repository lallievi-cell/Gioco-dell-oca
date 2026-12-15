import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,nextRound,startChallenge} from '../src/engine/run.ts';
import type {Run} from '../src/engine/run.ts';
import {stock} from '../src/engine/shop.ts';
import {journeyGuide} from '../src/ui/journey-guide.ts';
function won(r:Run):Run{return {...r,phase:'roundWon',completed:[r.target],score:r.target,position:63,shop:stock(r.rng.shop,r.feathers,r.retired).shop};}
test('next target and starting turns match actual nextRound for classic, ascension and challenge',()=>{for(const r of [newRun('journey'),newRun('journey','P03',10,'gradual','guided-v1','galeotto-v1','judge-act-v1'),startChallenge('journey','C08')]){const a=won(r),before=structuredClone(a),g=journeyGuide(a),n=nextRound(a);assert.equal(g.next?.target,n.target);assert.equal(g.next?.turns,n.turns);assert.equal(g.next?.rule,n.rule);assert.deepEqual(a,before);assert.equal(g.history[0].score,r.target);}});
test('broken spiral and endless use exact target; last classic has no next',()=>{const r=won({...newRun('journey'),round:7,ruleSchedule:['none','wind','fog','heavy','bells','notary','chimes','brokenSpiral']});assert.equal(journeyGuide(r).next?.target,nextRound(r).target);const b={...r,round:8};assert.equal(journeyGuide(b).next,null);const e={...b,mode:'endless' as const};assert.equal(journeyGuide(e).next?.target,nextRound(e).target);});
test('journey guide reveals actual history and only one upcoming rule',()=>{const r=won(newRun('journey')),g=journeyGuide(r);assert.equal(g.history.length,1);assert.equal(g.build.feathers,0);assert.equal(g.build.coins,r.coins);assert.equal(g.build.dice,Object.values(r.bag.dice).filter(d=>!d.loan&&!r.bag.destroyed.includes(d.id)).length);assert.equal(Object.hasOwn(g,'ruleSchedule'),false);});
