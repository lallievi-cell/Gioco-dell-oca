import test from 'node:test';
import assert from 'node:assert/strict';
import {edgeLaunchScale,insideField,orderRelease,supportedHeight} from '../src/ui/dice-release.ts';
import {heldPoses,simulateThrow,playbackPose,topIndex} from '../src/ui/dice-physics.ts';
test('release follows die IDs even when engine order differs',()=>{
 const held=heldPoses(['a','b'],{x:.4,z:.1,lift:1,twist:.5}),g={x:1,z:0,strength:.8,spin:.5,held};
 const ordered=orderRelease(['b','a'],g)!;assert.equal(ordered.held?.[0].id,'b');assert.deepEqual(ordered.held?.[1],held[0]);assert.equal(ordered.strength,g.strength);
 assert.deepEqual(orderRelease(['a','b'],{x:1,z:0,strength:.8,spin:.5},held)?.held,held);
});
test('outward release is softened near the wall, inward and central release stay unchanged',()=>{
 assert.equal(edgeLaunchScale(0,0,4,0),1);assert.equal(edgeLaunchScale(2.85,0,-5,0),1);
 assert.ok(edgeLaunchScale(2.85,0,5,0)<.5);assert.ok(edgeLaunchScale(0,-1.4,0,-5)<.5);
 assert.equal(insideField(4,.5,0),false);assert.equal(insideField(0,-.2,0),false);assert.equal(insideField(0,.5,0),true);
});
test('cube support prevents tilted corners entering the parchment',()=>{
 const q={x:0,y:0,z:Math.sin(Math.PI/8),w:Math.cos(Math.PI/8)};
 assert.ok(Math.abs(supportedHeight(.5,q)-Math.SQRT1_2)<1e-10);assert.equal(supportedHeight(1,q),1);
});
test('mixed-material recording preserves committed faces and remains within the floor',()=>{
 const held=heldPoses(['a','b'],{x:0,z:0,lift:1,twist:.5,vx:.3,vz:.2}),g={x:.8,z:.6,strength:.5,spin:.4,held};
 const sim=simulateThrow([0,5],9137,g,['wood','brass']);assert.ok(sim);
 for(const frame of sim.frames)for(const p of frame)assert.ok(insideField(...p.position));
 for(let i=0;i<2;i++){assert.deepEqual(playbackPose(sim,i,0,held[i]).position.toArray(),held[i].position);assert.equal(topIndex(playbackPose(sim,i,1,held[i]).quaternion),[0,5][i]);}
});
