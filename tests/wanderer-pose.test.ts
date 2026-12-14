import {test} from 'node:test';
import assert from 'node:assert/strict';
import {wandererPose,WANDERER_PROFILES,wandererProfile} from '../src/ui/wanderer-pose.ts';
import type {PoseInput} from '../src/ui/wanderer-pose.ts';
const base:PoseInput={id:1,time:.75,stride:1.3,moving:true,hop:2,alpha:1,reaction:null,reactionAge:-1,landingAge:-1,reduced:false};
test('six existing miniatures have distinct motion signatures',()=>{
 assert.equal(WANDERER_PROFILES.length,6);
 assert.equal(new Set(WANDERER_PROFILES.map(p=>p.name)).size,6);
 const poses=WANDERER_PROFILES.map((_,i)=>wandererPose({...base,id:i+1}));
 assert.equal(new Set(poses.map(p=>JSON.stringify(p))).size,6);
 assert.equal(wandererProfile(NaN).name,'goose-waddle');
 assert.ok(poses[0].wing>0);
});
test('reactions are bounded, short and specific to the accessory',()=>{
 const idle={...base,moving:false,hop:0,reactionAge:.425};
 const goose=wandererPose({...idle,reaction:'garden'}),rogue=wandererPose({...idle,id:2,reaction:'seal'}),keeper=wandererPose({...idle,id:5,reaction:'resurrection'});
 assert.equal(goose.mode,'celebrate');assert.ok(goose.wing>.5);
 assert.ok(rogue.armRight<rogue.armLeft);assert.ok(keeper.armLeft<keeper.armRight);
 assert.equal(wandererPose({...idle,reaction:'prison'}).mode,'wary');
 assert.equal(wandererPose({...idle,reaction:'garden',reactionAge:1}).mode,'idle');
 assert.equal(wandererPose({...idle,reaction:null,landingAge:.11}).mode,'land');
 for(const id of [1,2,3,4,5,6])for(const reaction of ['goose','garden','prison','resurrection','danger'] as const)for(let i=0;i<20;i++){
  const p=wandererPose({...idle,id,reaction,reactionAge:i/20});for(const [k,v] of Object.entries(p))if(k!=='mode')assert.ok(Number.isFinite(v)&&Math.abs(v as number)<1.5);
 }
});
test('reduced motion is static even on hops, impacts and celebrations',()=>{
 const p=wandererPose({...base,reduced:true,reaction:'garden',reactionAge:.4,landingAge:.1});
 assert.deepEqual(p,{mode:'rest',bodyY:0,bodyX:0,bodyZ:0,leg:0,armLeft:0,armRight:0,spread:.23,wing:0});
});
