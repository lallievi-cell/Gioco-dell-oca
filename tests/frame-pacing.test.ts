import test from 'node:test';
import assert from 'node:assert/strict';
import {cinematicFrameDue,cinematicDelta} from '../src/ui/frame-pacing.ts';
test('cinematic frame budget supports 60Hz without double draws on 120Hz',()=>{
 assert.equal(cinematicFrameDue(0,-1),true);
 assert.equal(cinematicFrameDue(8.33,0),false);
 assert.equal(cinematicFrameDue(16.1,0),true);
 assert.equal(cinematicFrameDue(16.67,0),true);
});
test('motion clock excludes hidden time and bounds stalls',()=>{
 assert.equal(cinematicDelta(100,0,true),0);
 assert.equal(cinematicDelta(100,-1),0);
 assert.equal(cinematicDelta(500,0),100);
 assert.equal(cinematicDelta(16.5,0),16.5);
 assert.equal(cinematicDelta(0,10),0);
});
