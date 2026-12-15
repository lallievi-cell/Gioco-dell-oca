import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAWNS,featherSlots} from '../src/engine/pawns.ts';
import {newRun,talismanCapacity} from '../src/engine/run.ts';
import {pawnGuide} from '../src/ui/pawn-guide.ts';
import {chooseBaro,galeottoChoice} from '../scripts/pawn-agent.mjs';
import {startRoll} from '../src/engine/run.ts';
test('every pawn guide reports real starting resources at each ascension',()=>{for(const p of PAWNS)for(let l=0;l<=10;l++){const r=newRun('pawn-guide',p.id,l),g=pawnGuide(p.id,l);assert.equal(g.turns,r.turns);assert.equal(g.featherSlots,featherSlots(p.id));assert.equal(g.talismanSlots,talismanCapacity(r));assert.ok(g.examples.length>=3&&g.risk.length>20);}});
test('agent only uses legal revealed opposite face, without consuming RNG or mutating snapshot',()=>{
 const r=newRun('baro-guide','P02'),id=r.bag.tray[0];
 const fixture=(faces:readonly number[])=>startRoll({...r,position:61,score:r.target,bag:{...r.bag,dice:{...r.bag.dice,[id]:{...r.bag.dice[id],faces}}}},[id]);
 const a=fixture([2,2,2,2,2,2]),before=structuredClone(a);assert.deepEqual(chooseBaro(a),a);assert.deepEqual(a,before);
 const revealed=a.pending!.input.roll[0].index!,faces=Array(6).fill(-4);faces[5-revealed]=2;
 const b=fixture(faces),bBefore=structuredClone(b);assert.equal(b.pending!.input.roll[0].resolved,-4);
 const x=chooseBaro(b);assert.equal(x.baroCount,1);assert.equal(x.pending!.input.roll[0].resolved,2);assert.deepEqual(x.rng,b.rng);assert.deepEqual(b,bBefore);assert.equal(chooseBaro(x),x);
});
test('Galeotto prison policy prefers a legal contract only for that pawn',()=>{const c={kind:'prison',options:['contract','bail']};assert.equal(galeottoChoice(newRun('g','P03'),c,'bail'),'contract');assert.equal(galeottoChoice(newRun('g','P01'),c,'bail'),'bail');assert.equal(galeottoChoice(newRun('g','P03'),{kind:'inn',options:['rest']},'rest'),'rest');});
