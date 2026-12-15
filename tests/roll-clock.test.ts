import test from 'node:test';
import assert from 'node:assert/strict';
import {RollClock,fitOrderedGrip} from '../src/ui/roll-clock.ts';
test('visible playback clock does not jump after tab suspension or a frame stall',()=>{
 const clock=new RollClock();assert.equal(clock.advance(100),0);assert.equal(clock.advance(116),16);assert.equal(clock.advance(1000),96);assert.equal(clock.advance(5000,true),96);assert.equal(clock.advance(6000),96);assert.equal(clock.advance(6016),112);
 assert.equal(clock.report().slow,1);assert.equal(clock.report().intervals,3);
});
test('mixed-weight dice retain order and a minimum centre separation',()=>{
 for(const xs of [[2.88,-1,0],[2.8,2.8,2.8],[-2.88,-2.88,-2.88],[0],[-1.28,0,1.28]]){const a=fitOrderedGrip(xs);assert.equal(a.length,xs.length);assert.ok(a.every(x=>Math.abs(x)<=2.88+1e-10));for(let i=1;i<a.length;i++)assert.ok(a[i]-a[i-1]>=1.28-1e-10);}
 assert.deepEqual(fitOrderedGrip([-1.28,0,1.28]),[-1.28,0,1.28]);
});
