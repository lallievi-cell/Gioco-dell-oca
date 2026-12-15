import {test} from 'node:test';
import assert from 'node:assert/strict';
import {PAWNS,featherSlots} from '../src/engine/pawns.ts';
import {newRun,talismanCapacity} from '../src/engine/run.ts';
import {pawnGuide} from '../src/ui/pawn-guide.ts';
import {chooseBaro} from '../scripts/pawn-agent.mjs';
import {startRoll} from '../src/engine/run.ts';
test('every pawn guide reports real starting resources at each ascension',()=>{for(const p of PAWNS)for(let l=0;l<=10;l++){const r=newRun('pawn-guide',p.id,l),g=pawnGuide(p.id,l);assert.equal(g.turns,r.turns);assert.equal(g.featherSlots,featherSlots(p.id));assert.equal(g.talismanSlots,talismanCapacity(r));assert.ok(g.examples.length>=3&&g.risk.length>20);}});
test('agent only uses legal revealed opposite face, without consuming RNG or mutating snapshot',()=>{const r=newRun('baro-guide','P02'),id=r.bag.tray[0],a=startRoll({...r,position:62,score:r.target,bag:{...r.bag,dice:{...r.bag.dice,[id]:{...r.bag.dice[id],faces:[1,1,1,1,1,1]}}}},[id]);const before=structuredClone(a);assert.deepEqual(chooseBaro(a),a);assert.deepEqual(a,before);const b={...a,pending:{...a.pending!,input:{...a.pending!.input,roll:a.pending!.input.roll.map(x=>({...x,index:0,face:2,resolved:2}))}},bag:{...a.bag,dice:{...a.bag.dice,[id]:{...a.bag.dice[id],faces:[2,2,2,2,2,1]}}}};const x=chooseBaro(b);assert.equal(x.baroCount,1);assert.equal(x.pending!.input.roll[0].resolved,1);assert.deepEqual(x.rng,b.rng);assert.equal(chooseBaro(x),x);});
