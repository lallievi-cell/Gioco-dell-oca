import {test} from 'node:test';
import assert from 'node:assert/strict';
import {rollPresentation,impactGlow} from '../src/ui/roll-presentation.ts';
import type {RollFace} from '../src/engine/turn.ts';
const d=(id:string,resolved:RollFace['resolved'],material:RollFace['material']='wood',face:RollFace['face']=resolved):RollFace=>({id,resolved,face,material,maximum:6,loan:false});
test('roll presentation uses committed faces and actual lead and multiplier rules',()=>{
 assert.deepEqual(rollPresentation([d('a',3),d('b','2x')],[]),{kind:'result',label:'+6 caselle dai dadi',movement:6});
 assert.equal(rollPresentation([d('a',3,'lead'),d('b',2)],[]).movement,4);
 assert.equal(rollPresentation([d('a',0,'lead'),d('b',0,'lead')],[]).movement,-2);
 assert.equal(rollPresentation([d('a',1)],[]).label,'+1 casella dai dadi');
 assert.equal(rollPresentation([d('a',0)],[]).movement,0);
 assert.equal(rollPresentation([d('a',1,'wood','wild')],['a']).kind,'choice');
});
test('impact accent is bounded and ignores noise',()=>{
 assert.equal(impactGlow(NaN,'floor'),0);assert.equal(impactGlow(.04,'dice'),0);
 assert.ok(impactGlow(.8,'floor')>0);assert.ok(impactGlow(99,'rim')<=.6);
});
