import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BOARD,tileAt,tileValue} from '../src/engine/board.ts';
import {seedRng,createStreams,nextUint32,bounded,shuffle} from '../src/engine/rng.ts';
import {rat,add,mul,floor,ceil,encodeRat,decodeRat} from '../src/engine/rational.ts';
import {score,roundTarget,reward} from '../src/engine/score.ts';
import {startingBag,draw,blow,rollDice,settle,ensureMinimum,resetBag,assertBag,opposite} from '../src/engine/bag.ts';
import {movementPreview,resolveMovement} from '../src/engine/preview.ts';

test('63-cell clockwise board, counts and adjacency',()=>{
  assert.equal(BOARD.length,63);
  assert.equal(new Set(BOARD.map(t=>t.x+','+t.y)).size,63);
  assert.equal(BOARD.filter(t=>t.kind==='goose').length,13);
  assert.equal(BOARD.filter(t=>t.kind==='standard').length,43);
  assert.equal(tileAt(63).kind,'garden');assert.equal(tileValue(0),0);
  assert.deepEqual([tileAt(63).x,tileAt(63).y],[5,3]);
  for(let i=1;i<63;i++)assert.equal(Math.abs(BOARD[i].x-BOARD[i-1].x)+Math.abs(BOARD[i].y-BOARD[i-1].y),1);
  assert.deepEqual(['grain','water','fire','stone'].map(s=>BOARD.filter(t=>t.sign===s).length),[11,11,11,10]);
});
test('xoshiro vector, seed replay, streams and no mutation',()=>{
  const state=[1,2,3,4] as const;
  assert.deepEqual(nextUint32(state),{value:11520,state:[7,0,1026,12288]});
  assert.deepEqual(state,[1,2,3,4]);
  assert.deepEqual(seedRng('seed','roll'),seedRng('seed','roll'));
  const streams=createStreams('seed');
  assert.equal(new Set(Object.values(streams).map(x=>x.join(','))).size,5);
  assert.throws(()=>nextUint32([0,0,0,0]));assert.throws(()=>bounded(state,0));
  let a=streams.roll,b=streams.roll;
  for(let i=0;i<10000;i++){const x=bounded(a,6),y=bounded(b,6);assert.deepEqual(x,y);assert.ok(x.value>=0&&x.value<6);a=x.state;b=y.state;}
  assert.deepEqual(shuffle([1,2,3,4],a),shuffle([1,2,3,4],a));
});
test('exact arithmetic, negative rounding and serialization',()=>{
  assert.deepEqual(add(rat(1n,3n),rat(1n,6n)),rat(1n,2n));
  assert.deepEqual(mul(rat(3n,2n),rat(2n,3n)),rat(1n));
  assert.equal(floor(rat(-3n,2n)),-2n);assert.equal(ceil(rat(-3n,2n)),-1n);
  assert.deepEqual(decodeRat(encodeRat(rat(10n**300n,7n))),rat(10n**300n,7n));
  assert.throws(()=>rat(1n,0n));
});
test('score golden values and feather order (isolated scoring)',()=>{
  const addF=(n:bigint)=>({op:'add' as const,amount:rat(n),source:'test'});
  const mult=(n:bigint,d=1n)=>({op:'multiply' as const,amount:rat(n,d),source:'test'});
  assert.equal(score({position:63,distance:63,nonFeather:Array.from({length:6},()=>mult(3n,2n))}).total,1902n);
  assert.equal(score({position:3,distance:3,nonFeather:[addF(2n)]}).total,51n);
  assert.equal(score({position:60,distance:6,nonFeather:[addF(2n),addF(2n)]}).total,260n);
  assert.equal(score({position:5,distance:0,nonFeather:[addF(2n),addF(4n),mult(3n,2n)]}).total,126n);
  assert.deepEqual(score({position:3,distance:0,roundBase:rat(3n),feathers:[addF(5n),mult(2n)]}).factor,rat(16n));
  assert.deepEqual(score({position:3,distance:0,roundBase:rat(3n),feathers:[mult(2n),addF(5n)]}).factor,rat(11n));
  assert.equal(score({position:3,distance:3,zero:true}).total,0n);
});
test('round targets and single precision payout',()=>{
  assert.equal(roundTarget(8,10,true),258750n);
  assert.equal(roundTarget(9),390000n);
  assert.equal(roundTarget(10),1014000n);
  assert.equal(reward(5,24,4,true,150n,100n).total,19);
  assert.equal(reward(5,100,24,false,400n,100n,9).total,23);
});
test('bag lifecycle, uniqueness, roll and reset',()=>{
  let s=seedRng('bag-test','bag');let start=startingBag(s);let b=start.bag;s=start.state;
  let rolls=seedRng('bag-test','roll');
  for(let i=0;i<1000;i++){const d=draw(b,s);b=d.bag;s=d.state;assert.equal(b.tray.length,3);const ids=b.tray.slice(0,2);const r=rollDice(b,rolls,ids);rolls=r.state;assert.equal(r.results.length,2);b=settle(b,ids);assertBag(b);}
  const before=JSON.stringify(b);assert.throws(()=>rollDice(b,rolls,['missing']));assert.equal(JSON.stringify(b),before);
  let d=draw(b,s);const changed=blow(d.bag,d.state,[d.bag.tray[0]]);assertBag(changed.bag);
  const reset=resetBag(changed.bag,changed.state);assert.equal(reset.bag.bag.length,6);assert.equal(reset.bag.tray.length,0);
  assert.equal(opposite(0),5);assert.equal(opposite(2),3);
});
test('glass destroyed die cannot be recovered; loans avoid empty bag',()=>{
  let {bag:b,state:s}=startingBag(seedRng('glass','bag'));const d=draw(b,s);b=d.bag;s=d.state;
  const id=b.tray[0];b={...b,dice:{...b.dice,[id]:{...b.dice[id],material:'glass'}}};
  b=settle(b,[id],[id],id);assert.ok(b.destroyed.includes(id));assert.ok(!b.tray.includes(id));
  const depleted={...b,bag:[],tray:[],discard:[],destroyed:Object.keys(b.dice)};
  const rescued=ensureMinimum(depleted);assert.equal(rescued.bag.length,2);assert.ok(rescued.bag.every(id=>rescued.dice[id].loan));assertBag(rescued);
});
test('preview exact probabilities, special values and conditional wild',()=>{
  const {bag:b}=startingBag(seedRng('preview','bag'));
  const p=movementPreview([b.dice.d1,b.dice.d2]);
  assert.equal(p.total,36);assert.equal(p.outcomes.find(x=>x.movement===9)?.count,4);
  assert.equal(p.outcomes.reduce((s,x)=>s+x.count,0),36);
  const wild={...b.dice.d1,faces:['wild',1,2,3,4,5] as const};
  const q=movementPreview([wild,b.dice.d2]);assert.equal(q.conditionalCount,6);
  assert.equal(q.outcomes.reduce((s,x)=>s+x.count,0),30);
  assert.equal(resolveMovement([3,'2x']),6);assert.equal(resolveMovement([-4,1],1),-4);
  assert.equal(resolveMovement(['goose','2x']),6);assert.throws(()=>resolveMovement(['wild']));
});
