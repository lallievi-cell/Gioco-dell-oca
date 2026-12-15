import test from 'node:test';
import assert from 'node:assert/strict';
import {FACE_PIXELS,FACE_GUTTER,FACE_ATLAS,faceTile} from '../src/ui/dice-atlas.ts';
test('six face atlas tiles preserve full 512px art and correct flipped canvas UVs',()=>{
 assert.equal(FACE_PIXELS,512);
 const tiles=Array.from({length:6},(_,i)=>faceTile(i));
 for(const t of tiles){assert.ok(t.x>=FACE_GUTTER&&t.y>=FACE_GUTTER);assert.ok(t.x+FACE_PIXELS<=FACE_ATLAS.width-FACE_GUTTER&&t.y+FACE_PIXELS<=FACE_ATLAS.height-FACE_GUTTER);assert.ok(Math.abs((t.u1-t.u0)*FACE_ATLAS.width-512)<1e-10);assert.ok(Math.abs((t.v1-t.v0)*FACE_ATLAS.height-512)<1e-10);}
 for(let i=0;i<6;i++)for(let j=i+1;j<6;j++){const a=tiles[i],b=tiles[j];assert.ok(Math.abs(a.x-b.x)>=FACE_PIXELS+FACE_GUTTER||Math.abs(a.y-b.y)>=FACE_PIXELS+FACE_GUTTER);}
 assert.ok(tiles[0].v0>tiles[3].v1);assert.throws(()=>faceTile(6));
});
