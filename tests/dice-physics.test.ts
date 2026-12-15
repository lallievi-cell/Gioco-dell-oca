import {test} from 'node:test';
import assert from 'node:assert/strict';
import {Quaternion,Vector3} from 'three';
import {NORMALS,topIndex,faceOffset,simulateThrow,restingQuaternion,playbackFraction,impactBetween} from '../src/ui/dice-physics.ts';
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

import {gestureFromSamples,normalizedHold,gripVelocity} from '../src/ui/throw-gesture.ts';
import {heldPoses,playbackPose} from '../src/ui/dice-physics.ts';
test('last swipe reverses previous shake and stationary release cancels',()=>{const samples=[{x:0,y:0,at:0},{x:120,y:0,at:250},{x:60,y:0,at:330}];assert.ok(gestureFromSamples(samples,300)!.x<0);assert.equal(gestureFromSamples([...samples,{x:60,y:0,at:900}],300),null);});
test('held cube centers move within tray and release starts from held pose',()=>{const ids=['a','b','c'];for(const x of [0,150,300]){const poses=heldPoses(ids,normalizedHold(x,0,300,200,75));assert.ok(poses.every(p=>Math.abs(p.position[0])<=2.89&&Math.abs(p.position[2])<=1.43&&p.position[1]>1));}const held=heldPoses(['a'],normalizedHold(180,100,300,200,100));const gesture={x:1,z:0,strength:.6,spin:.5,held};const sim=simulateThrow([3],9137,gesture)??simulateThrow([3],9137);assert.ok(sim);const first=playbackPose(sim,0,0,held[0]);assert.deepEqual(first.position.toArray(),held[0].position);assert.ok(Math.abs(first.quaternion.dot(new Quaternion(...held[0].quaternion)))>0.99999);assert.equal(topIndex(playbackPose(sim,0,1,held[0]).quaternion),3);});

test('slow renderer does not swallow a final flick with a duplicate pointerup',()=>{const samples=[{x:0,y:0,at:0},{x:80,y:0,at:550},{x:80,y:0,at:760}];assert.ok(gestureFromSamples(samples,300)?.x===1);assert.equal(gestureFromSamples([...samples,{x:80,y:0,at:1100}],300),null);});


test('collision timeline records physical hits and catches skipped playback frames',()=>{const sim=simulateThrow([2,4],9137);assert.ok(sim);assert.ok(sim.impacts.length>0);assert.ok(sim.impacts.some(h=>h.kind==='floor'));for(const h of sim.impacts){assert.ok(h.frame>0&&h.frame<sim.frames.length);assert.ok(h.strength>0&&h.strength<=1);}const h=sim.impacts[0],f=h.frame/(sim.frames.length-1);assert.ok(impactBetween(sim,Math.max(0,f-.02),f+1e-8));assert.equal(impactBetween(sim,1,1),undefined);assert.deepEqual(sim.topIndices,[2,4]);});


test('grip responds to recent direction and ignores stale travel',()=>{const left=gripVelocity([{x:100,y:50,at:0},{x:70,y:50,at:30}]),right=gripVelocity([{x:70,y:50,at:0},{x:100,y:50,at:30}]);assert.ok(left.vx<0&&right.vx>0);assert.deepEqual(gripVelocity([{x:0,y:0,at:0},{x:100,y:100,at:300}]),{vx:0,vz:0});const input=normalizedHold(150,100,300,200,40),a=heldPoses(['a'],{...input,...left})[0],b=heldPoses(['a'],{...input,...right})[0];assert.notDeepEqual(a.quaternion,b.quaternion);});
test('release preserves the simulated translation instead of easing away launch momentum',()=>{const held=heldPoses(['a'],{...normalizedHold(150,100,300,200,30),vx:.7,vz:0});const sim=simulateThrow([3],9137,{x:1,z:0,strength:.6,spin:.5,held});assert.ok(sim);const f=2/(sim.frames.length-1),pose=playbackPose(sim,0,f,held[0]);assert.ok(pose.position.distanceTo(new Vector3(...sim.frames[2][0].position))<1e-8);assert.ok(Math.abs(playbackPose(sim,0,0,held[0]).quaternion.dot(new Quaternion(...held[0].quaternion)))>.99999);assert.equal(topIndex(playbackPose(sim,0,1,held[0]).quaternion),3);});

test('high-frequency subpixel touch motion accumulates into a valid flick',()=>{
 const samples=Array.from({length:61},(_,i)=>({x:100+i*.5,y:80,at:i*2}));
 const gesture=gestureFromSamples(samples,300);
 assert.ok(gesture&&gesture.x>.99);
});
test('tiny release reversal is ignored but intentional reversal still controls launch',()=>{
 const forward=[{x:0,y:0,at:0},{x:40,y:0,at:45},{x:80,y:0,at:90}];
 assert.ok(gestureFromSamples([...forward,{x:78.5,y:0,at:100}],300)!.x>.99);
 assert.ok(gestureFromSamples([...forward,{x:40,y:0,at:145}],300)!.x<-.99);
 assert.equal(gestureFromSamples([...forward,{x:78.5,y:0,at:700}],300),null);
 assert.equal(gestureFromSamples([{x:0,y:0,at:0},{x:1,y:1,at:100}],300),null);
});
