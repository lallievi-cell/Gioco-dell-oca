import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Quaternion,Vector3} from 'three';
import {NORMALS,topIndex,faceOffset,simulateThrow,restingQuaternion,playbackFraction} from '../src/ui/dice-physics.ts';
test('all six fixed faces preserve opposite index, and exact result is visible',()=>{
 for(let i=0;i<6;i++){assert.deepEqual(NORMALS[i].map(v=>v===0?0:-v),[...NORMALS[5-i]]);assert.equal(topIndex(restingQuaternion(i)),i);
 for(let j=0;j<6;j++){const q=new Quaternion().setFromUnitVectors(new Vector3(...NORMALS[j]),new Vector3(0,1,0));assert.equal(topIndex(q.clone().multiply(faceOffset(q,i))),i);}}
});
test('real physics simulation lands on each requested face without changing the trajectory',()=>{
 for(const wanted of [[0],[5,2],[4,1,3]]){const sim=simulateThrow(wanted,9137);assert.ok(sim,'settled physical simulation');assert.deepEqual(sim.topIndices,wanted);
 assert.ok(sim.frames.length>100);const end=sim.frames.at(-1)!;
 for(let i=0;i<wanted.length;i++){assert.equal(topIndex(new Quaternion(...end[i].quaternion).multiply(sim.offsets[i])),wanted[i]);assert.ok(end[i].position[1]<.56);}
 }
});

test('first animation frame can predate the playback start without a negative index',()=>{assert.equal(playbackFraction(90,100,1900),0);assert.equal(playbackFraction(100,100,1900),0);assert.equal(playbackFraction(1050,100,1900),.5);assert.equal(playbackFraction(3000,100,1900),1);});

import {gestureFromSwipe} from '../src/ui/throw-gesture.ts';
test('short taps do not throw; swipe direction and speed determine impulse',()=>{assert.equal(gestureFromSwipe(2,3,200,300),null);const fast=gestureFromSwipe(110,-40,100,300)!,slow=gestureFromSwipe(110,-40,700,300)!;assert.ok(fast.x>0&&fast.z<0&&fast.strength>slow.strength);assert.ok(Math.abs(Math.hypot(fast.x,fast.z)-1)<1e-10);const sim=simulateThrow([2],9137,fast);assert.ok(sim);assert.deepEqual(sim.topIndices,[2]);});
