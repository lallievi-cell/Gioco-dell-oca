import {test} from 'node:test';
import assert from 'node:assert/strict';
import {resolveTurn} from '../src/engine/turn.ts';
import type {TurnInput,RollFace,TurnResult} from '../src/engine/turn.ts';
import {newRun,startRoll,confirmRoll,choose,nextRound} from '../src/engine/run.ts';
import {assertBag} from '../src/engine/bag.ts';
const face=(n:number|'2x',id='d1'):RollFace=>({id,face:n,resolved:n,material:'wood',maximum:6,loan:false});
const base=(position:number,roll:RollFace[],extra:Partial<TurnInput>={}):TurnInput=>({position,roll,score:0n,target:100000n,turns:10,coins:4,roundBonus:0,resets:0,contract:null,...extra});
function done(i:TurnInput,choices:string[]=[]):TurnResult{const r=resolveTurn(i,choices);assert.equal(r.kind,'done');return r as TurnResult;}
test('G01 six goose hops and gate checkpoint',()=>{
  const i=base(0,[face(3),face(6,'d2')],{target:350n});
  const p=resolveTurn(i);assert.equal(p.kind,'choice');
  const r=done(i,['enter']);assert.equal(r.position,63);assert.equal(r.gooseCount,6);assert.equal(r.distance,63);assert.equal(r.score,1902n);assert.equal(r.exact,true);
});
test('G02–G09 movement and scoring vectors',()=>{
  assert.equal(done(base(0,[face(3)])).score,51n);
  let r=done(base(60,[face(3)]));assert.equal(r.position,60);assert.equal(r.distance,6);assert.equal(r.score,260n);
  r=done(base(62,[face(2)]));assert.equal(r.position,62);assert.equal(r.score,225n);
  r=done(base(60,[face(3)],{score:100000n,turns:0}));assert.equal(r.entered,true);
  r=done(base(0,[face(3),face('2x','d2')]));assert.equal(r.position,12);assert.equal(r.score,58n);
  r=done(base(5,[face(0)]));assert.equal(r.position,5);assert.equal(r.score,126n);assert.equal(r.secondary,0);
  r=done(base(2,[face(-4)]));assert.equal(r.position,2);assert.equal(r.score,57n);
  r=done(base(40,[face(2)]));assert.equal(r.position,39);assert.equal(r.score,273n);assert.equal(r.gooseCount,0);
});
test('skeleton, contracts, inn and prison',()=>{
  let r=done(base(57,[face(1)],{turns:0}));assert.equal(r.position,1);assert.equal(r.turns,6);assert.equal(r.resets,1);
  r=done(base(57,[face(1)],{resets:2}));assert.equal(r.position,58);assert.equal(r.resets,2);
  r=done(base(30,[face(1)]));assert.equal(r.contract,'single');
  r=done(base(31,[face(2)],{contract:'single',turns:0}));assert.equal(r.turns,1);assert.ok(r.score>0n);
  r=done(base(31,[face(1),face(2,'d2')],{contract:'single'}));assert.equal(r.score,0n);
  r=done(base(18,[face(1)],{turns:2}),['both']);assert.equal(r.turns,0);assert.equal(r.coins,9);assert.equal(r.roundBonus,1);
  r=done(base(51,[face(1)],{coins:5}),['bail']);assert.equal(r.coins,0);assert.equal(r.contract,null);
  r=done(base(51,[face(1)]),['contract']);assert.equal(r.contract,'double');
});
test('gate bounce crossing threshold is not retroactive',()=>{
  const r=done(base(60,[face(3)],{target:200n}));
  assert.equal(r.entered,false);assert.equal(r.score,260n);
});
test('choice replay has no duplicate benefits and validates stale options',()=>{
  const i=base(18,[face(1)]);
  const p=resolveTurn(i);assert.equal(p.kind,'choice');
  assert.deepEqual(resolveTurn(i),p);
  assert.throws(()=>resolveTurn(i,['bad']));
  assert.deepEqual(done(i,['coins']),done(i,['coins']));
});
test('10000 generated turn resolutions respect bounds',()=>{
  for(let n=0;n<10000;n++){
    const p=n%63,a=(Math.floor(n/63)%14)-4,b=(Math.floor(n/882)%14)-4;
    const i=base(p,n%2?[face(a)]:[face(a),face(b,'d2')],{target:350n+BigInt(n),turns:n%13});
    let choices:string[]=[],r=resolveTurn(i,choices);
    while(r.kind==='choice'){choices.push(r.choice.options[0]);r=resolveTurn(i,choices);}
    assert.ok(r.position>=0&&r.position<=63);assert.ok(r.score>=0n);assert.ok(r.secondary<=8);assert.ok(r.distance<=512);assert.ok(r.turns>=0&&r.turns<=24);assert.ok(r.coins>=0);
  }
});
test('run deterministic commands and bag invariants',()=>{
  function play(seed:string){
    let s=newRun(seed);
    for(let n=0;n<300&&s.phase!=='won'&&s.phase!=='lost';n++){
      if(s.phase==='prep')s=startRoll(s,s.bag.tray.slice(0,2));
      else if(s.phase==='adjust')s=confirmRoll(s);
      else if(s.phase==='choice')s=choose(s,s.choice!.id,s.choice!.options[0]);
      else if(s.phase==='roundWon')s=nextRound(s);
      assertBag(s.bag);
    }
    return s;
  }
  for(let i=0;i<30;i++)assert.deepEqual(play('run'+i),play('run'+i));
});
