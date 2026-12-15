import test from 'node:test';
import assert from 'node:assert/strict';
import {DICE_FIELD,obstructsDiceField,collisionInk,dieContactStyle} from '../src/ui/dice-field-layout.ts';
const bounds=(x:number,y:number,z:number,r=.1,h=.1)=>({min:{x:x-r,y,z:z-r},max:{x:x+r,y:y+h,z:z+r}});
test('mask preserves low geometry and distant architecture, but catches overlapping protrusions',()=>{
 assert.equal(obstructsDiceField(bounds(0,.15,0,.4,.16)),false);
 assert.equal(obstructsDiceField(bounds(0,.4,0,.4,.8)),true);
 assert.equal(obstructsDiceField(bounds(3.6,.1,0,.2,1.3)),false);
 assert.equal(obstructsDiceField(bounds(3.25,.1,0,.18,1.3)),true);
 assert.equal(obstructsDiceField(bounds(0,.1,2.4,.2,1.3)),false);
});
test('ink and collision wall share the same dimensions',()=>{
 const p=collisionInk(1024,656);assert.ok(p.x>0&&p.y>0);
 assert.ok(Math.abs((.5-p.x/1024)*DICE_FIELD.leafWidth-DICE_FIELD.halfX)<1e-10);
 assert.ok(Math.abs((.5-p.y/656)*DICE_FIELD.leafDepth-DICE_FIELD.halfZ)<1e-10);
});
test('contact shadow stays attached to the lowest cube corner and softens in the air',()=>{
 const q={x:0,y:0,z:0,w:1},rest=dieContactStyle(.5,q),air=dieContactStyle(1.7,q);
 assert.equal(rest.gap,0);assert.ok(air.opacity<rest.opacity&&air.size>rest.size&&air.offset>0);
 const tilt={x:0,y:0,z:Math.sin(Math.PI/8),w:Math.cos(Math.PI/8)};
 assert.ok(dieContactStyle(Math.SQRT1_2,tilt).gap<1e-10);
});
