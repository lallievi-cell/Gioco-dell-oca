import test from 'node:test';
import assert from 'node:assert/strict';
import {journeyShadowDue,openingShadowDue} from '../src/ui/shadow-schedule.ts';
const rest={x:1,y:0,z:1,alpha:1,settled:true,cell:4};
test('reuse a stationary shadow map independently of camera time',()=>{
 assert.equal(journeyShadowDue(1000,0,rest,rest,false),false);
 assert.equal(journeyShadowDue(1000,0,null,rest,false),true);
 assert.equal(journeyShadowDue(1000,0,rest,{...rest,x:1.04},false),true);
 assert.equal(journeyShadowDue(40,0,rest,{...rest,x:1.04},false),false);
 assert.equal(journeyShadowDue(40,0,{...rest,settled:false},rest,false),true);
 assert.equal(journeyShadowDue(100,0,rest,rest,true),true);
});
test('cover shadow refresh is bounded and the reveal invalidates immediately',()=>{
 assert.equal(openingShadowDue(1000,0,1,1,false,false),false);
 assert.equal(openingShadowDue(50,0,1,0,false,false),false);
 assert.equal(openingShadowDue(100,0,1,0,false,false),true);
 assert.equal(openingShadowDue(1,0,0,0,true,false),true);
});
