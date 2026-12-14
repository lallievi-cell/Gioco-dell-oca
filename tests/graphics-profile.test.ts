import {test} from 'node:test';
import assert from 'node:assert/strict';
import {GRAPHICS_TIERS,pixelRatio,qualitySample,initialTier} from '../src/ui/graphics-profile.ts';
import type {QualityState,GraphicsTier} from '../src/ui/graphics-profile.ts';
test('drawing-buffer budgets bound ordinary mobile and desktop dimensions',()=>{
 for(const tier of [0,1,2] as GraphicsTier[])for(const [w,h] of [[360,640],[390,844],[918,411],[1920,1080],[3840,2160]]){
  const d=pixelRatio(tier,w,h,3);assert.ok(d<=GRAPHICS_TIERS[tier].dpr);
  assert.ok(w*h*d*d<=GRAPHICS_TIERS[tier].maxPixels+1);
 }
 assert.equal(initialTier(2,8),0);assert.equal(initialTier(8,8),1);
});
test('adaptive quality needs sustained samples and recovers conservatively',()=>{
 let q:QualityState={tier:2,slow:0,fast:0};
 for(let i=0;i<9;i++)q=qualitySample(q,65);assert.equal(q.tier,2);
 q=qualitySample(q,65);assert.equal(q.tier,1);
 for(let i=0;i<10;i++)q=qualitySample(q,70);assert.equal(q.tier,0);
 for(let i=0;i<179;i++)q=qualitySample(q,16);assert.equal(q.tier,0);
 q=qualitySample(q,16);assert.equal(q.tier,1);
 assert.equal(qualitySample(q,5000).tier,1);
});
