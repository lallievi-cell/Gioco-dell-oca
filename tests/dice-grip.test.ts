import test from 'node:test';
import assert from 'node:assert/strict';
import {DiceGripMotion,atlasGripTargets,springAxis} from '../src/ui/dice-grip.ts';
import {Quaternion} from 'three';
test('critically damped motion is frame-rate independent for a fixed target',()=>{
 const first=springAxis(0,0,1,25,.02),second=springAxis(first.value,first.velocity,1,25,.03),single=springAxis(0,0,1,25,.05);
 assert.ok(Math.abs(second.value-single.value)<1e-12);assert.ok(Math.abs(second.velocity-single.velocity)<1e-12);
});
test('light wood follows sooner than lead and snapshots do not jump to the target',()=>{
 const a=new DiceGripMotion([{id:'a',material:'wood'}]),b=new DiceGripMotion([{id:'a',material:'lead'}]),before=a.snapshot();
 const target={x:.8,z:.5,twist:2,lift:1,vx:.8,vz:.2};a.set(target);b.set(target);assert.deepEqual(a.snapshot(),before);
 a.step(.05);b.step(.05);assert.ok(a.snapshot()[0].position[0]>b.snapshot()[0].position[0]);assert.ok(a.snapshot()[0].position[0]<atlasGripTargets(['a'],target)[0].position[0]);
 const captured=a.snapshot();for(let i=0;i<60;i++)a.step(1/60);
 assert.notDeepEqual(a.snapshot(),captured);assert.deepEqual(a.snapshot()[0].position,atlasGripTargets(['a'],target)[0].position);
 assert.ok(Math.abs(new Quaternion(...a.snapshot()[0].quaternion).length()-1)<1e-10);
 a.set(null);for(let i=0;i<90;i++)a.step(1/60);assert.deepEqual(a.snapshot()[0].position,before[0].position);
});
test('three dice retain individual pose and stay within the physical floor through rapid reversals',()=>{
 const g=new DiceGripMotion([{id:'a',material:'wood'},{id:'b',material:'brass'},{id:'c',material:'lead'}]);
 for(let i=0;i<120;i++){const s=i%12<6?1:-1;g.set({x:s,z:-s,twist:i*.3,lift:1,vx:s,vz:-s});g.step(1/60);for(const p of g.snapshot()){assert.ok(Math.abs(p.position[0])<=2.88+1e-10&&Math.abs(p.position[2])<=1.43+1e-10&&p.position[1]>=.5&&p.position[1]<=1.7);assert.ok(Math.abs(new Quaternion(...p.quaternion).length()-1)<1e-10);}}
 assert.equal(new Set(g.snapshot().map(p=>p.quaternion.join(','))).size,3);const p=g.snapshot();for(let i=1;i<p.length;i++)assert.ok(p[i].position[0]-p[i-1].position[0]>=1.28-1e-9);
});
