import test from 'node:test';
import assert from 'node:assert/strict';
import {DIE_PHYSICS,diePhysics,FOLIO_CONTACT,EDGE_CONTACT,atlasPlaybackDuration} from '../src/ui/dice-material-physics.ts';
import {heldPoses,simulateThrow,playbackPose,topIndex} from '../src/ui/dice-physics.ts';
test('authored material parameters create distinct, bounded contacts',()=>{
 assert.ok(DIE_PHYSICS.wood.mass<DIE_PHYSICS.brass.mass&&DIE_PHYSICS.brass.mass<DIE_PHYSICS.lead.mass);
 assert.ok(DIE_PHYSICS.glass.restitution>DIE_PHYSICS.lead.restitution);
 for(const p of Object.values(DIE_PHYSICS)){assert.ok(p.mass>0&&p.friction*FOLIO_CONTACT.friction<1&&p.restitution*EDGE_CONTACT.restitution<1);assert.ok(p.linearDamping>0&&p.angularDamping>0);}
 assert.equal(diePhysics().mass,1);
});
test('material-specific physics is reproducible and settles on the committed face',()=>{
 const a=simulateThrow([3],9137,undefined,['wood']),b=simulateThrow([3],9137,undefined,['lead']);
 assert.ok(a&&b);assert.equal(a.physicsProfile,'material-v1');assert.notDeepEqual(a.frames,b.frames);
 for(const sim of [a,b]){assert.deepEqual(sim.topIndices,[3]);const end=sim.frames.at(-1)![0];assert.ok(end.position[1]<.56&&Math.abs(end.position[0])<3.8&&Math.abs(end.position[2])<2.4);assert.equal(topIndex(playbackPose(sim,0,1).quaternion),3);}
 assert.deepEqual(simulateThrow([3],9137,undefined,['wood'])?.frames,a.frames);
});
test('different materials can collide and settle together from an actual held pose',()=>{
 const held=heldPoses(['a','b'],{x:0,z:0,lift:1,twist:.5,vx:.3,vz:.2}),g={x:.8,z:.6,strength:.5,spin:.4,held};
 const sim=simulateThrow([0,5],9137,g,['wood','brass']);assert.ok(sim);
 assert.deepEqual(sim.topIndices,[0,5]);for(let i=0;i<2;i++){assert.deepEqual(playbackPose(sim,i,0,held[i]).position.toArray(),held[i].position);assert.equal(topIndex(playbackPose(sim,i,1,held[i]).quaternion),[0,5][i]);}
});
test('long and short physics recordings get bounded but distinct durations',()=>{
 assert.equal(atlasPlaybackDuration(101),1750);assert.ok(atlasPlaybackDuration(180)>1750);assert.equal(atlasPlaybackDuration(361),3400);
});
