import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun} from '../src/engine/run.ts';
import {rollBlock,blowBlock,MATERIAL_COPY,CONTRACT_COPY,SPECIAL_FACE_COPY} from '../src/ui/player-copy.ts';
test('contextual disabled-action reasons match actual selection rules',()=>{
 const r=newRun('context');const id=r.bag.tray[0];
 assert.ok(rollBlock(r,[]));assert.equal(rollBlock(r,[id]),null);
 assert.ok(rollBlock({...r,rule:'heavy'},[id]));
 assert.equal(rollBlock({...r,rule:'heavy'},r.bag.tray.slice(0,2)),null);
 assert.ok(blowBlock({...r,blows:0},[id]));
 assert.ok(blowBlock({...r,prepBonus:{flint:true}},[id]));
 assert.ok(blowBlock({...r,prepBonus:{lock:{id,index:0}}},[id]));
 assert.equal(blowBlock(r,[id]),null);
 assert.equal(Object.keys(MATERIAL_COPY).length,6);assert.equal(Object.keys(CONTRACT_COPY).length,4);assert.equal(SPECIAL_FACE_COPY.length,6);
});
