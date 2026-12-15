import test from 'node:test';
import assert from 'node:assert/strict';
import {ROLL_LEAF,rollLeafLayout} from '../src/ui/roll-leaf.ts';
test('throwing folio has eight distinct identities and bounded peripheral decoration',()=>{
 const layouts=Array.from({length:8},(_,i)=>rollLeafLayout(i+1));
 assert.equal(new Set(layouts.map(x=>x.identity.motif)).size,8);
 assert.equal(new Set(layouts.map(x=>x.seed)).size,8);
 for(const l of layouts){assert.ok(Math.abs(l.w/l.h-ROLL_LEAF.width/ROLL_LEAF.depth)<.01);for(const [x,y] of l.corners){assert.ok(x>=32&&x<=l.w-32&&y>=32&&y<=l.h-32);}}
 assert.equal(rollLeafLayout(0).identity,layouts[0].identity);assert.equal(rollLeafLayout(9).identity,layouts[7].identity);
});
