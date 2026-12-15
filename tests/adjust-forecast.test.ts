import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,startRoll,chooseWild,baroFlip,useTalisman,confirmRoll} from '../src/engine/run.ts';
import type {Run} from '../src/engine/run.ts';
import {previewAdjustment} from '../src/engine/adjust-forecast.ts';
import {adjustmentText,adjustmentDelta} from '../src/ui/adjust-copy.ts';
import {resolveTurn} from '../src/engine/turn.ts';
function rollWith(faces:readonly (number|'wild'|'goose'|'2x')[],position=0,pawn:'P01'|'P02'='P01'):Run{
 let r={...newRun('adjust-proof',pawn),position,talismans:['T04','T07','T13'] as const};const id=r.bag.tray[0];
 return startRoll({...r,bag:{...r.bag,dice:{...r.bag.dice,[id]:{...r.bag.dice[id],faces}}}},[id]);
}
test('Jolly preview uses real decision and does not resolve or consume the live run',()=>{
 const r=rollWith(Array(6).fill('wild')),id=r.pending!.unresolved[0],before=structuredClone(r);
 assert.equal(previewAdjustment(r).kind,'wild');
 for(let v=1;v<=6;v++){
  const p=previewAdjustment(r,{kind:'wild',die:id,value:v}),chosen=chooseWild(r,id,v),actual=confirmRoll(chosen);
  assert.equal(p.kind,'done');if(p.kind==='done'){assert.equal(p.position,actual.position);assert.equal(p.points,actual.last!.score);}
 }
 assert.deepEqual(r,before);assert.equal(previewAdjustment(r,{kind:'wild',die:id,value:7}).kind,'invalid');
});
test('post-roll shift and calibration preview equal actual resolver and preserve inventory',()=>{
 const r=rollWith([3,3,3,3,3,3]),id=r.pending!.input.roll[0].id,before=structuredClone(r);
 for(const [t,target] of [['T07',{delta:1}],['T13',{die:id,delta:-1}],['T04',{die:id}]] as const){
  const prediction=previewAdjustment(r,{kind:'talisman',id:t,target}),candidate=useTalisman(r,t,target),actual=resolveTurn(candidate.pending!.input);
  assert.equal(prediction.kind,actual.kind);
  if(prediction.kind==='done'&&actual.kind==='done'){assert.equal(prediction.points,actual.score);assert.equal(prediction.position,actual.position);}
  assert.equal(candidate.talismans!.length,r.talismans!.length-1);
 }
 assert.deepEqual(r,before);const used=useTalisman(r,'T07',{delta:1});assert.equal(previewAdjustment(used,{kind:'talisman',id:'T13',target:{die:id,delta:1}}).kind,'invalid');
 assert.equal(previewAdjustment(rollWith(Array(6).fill(9)),{kind:'talisman',id:'T13',target:{die:id,delta:1}}).kind,'invalid');
});
test('Baro preview stops at choices and respects real one-intervention limit',()=>{
 const r=rollWith([1,1,1,1,1,1],18,'P02'),id=r.pending!.input.roll[0].id,before=structuredClone(r);
 const p=previewAdjustment(r,{kind:'baro',die:id});assert.deepEqual(p,{kind:'choice',position:19,choice:'inn'});assert.match(adjustmentText(p),/Locanda/);
 const n=baroFlip(r,id);assert.equal(previewAdjustment(n,{kind:'baro',die:id}).kind,'invalid');assert.deepEqual(r,before);
 assert.match(adjustmentDelta(previewAdjustment(r),p),/scelte/);
});
