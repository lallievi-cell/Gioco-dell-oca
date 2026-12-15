import test from 'node:test';
import assert from 'node:assert/strict';
import {dawnIntroShot,coverFitZoom} from '../src/ui/dawn-intro.ts';
test('four camera beats join at identical endpoints and finish on gameplay',()=>{
 assert.deepEqual(dawnIntroShot(0),{from:'cover',to:'cover',t:0});
 assert.deepEqual(dawnIntroShot(.43),{from:'wide',to:'wide',t:0});
 assert.deepEqual(dawnIntroShot(.79),{from:'sanctuary',to:'sanctuary',t:0});
 assert.equal(dawnIntroShot(1).to,'gameplay');assert.ok(Math.abs(dawnIntroShot(1).t-1)<1e-10);
 for(const p of [.07,.43,.60,.79,.83]){const a=dawnIntroShot(p-1e-6),b=dawnIntroShot(p+1e-6);assert.equal(a.to,b.from);assert.ok(a.from===a.to||a.t>.999);assert.ok(b.t<.001);}
});
test('closed book fit respects both portrait and landscape extents',()=>{
 for(const [x,y] of [[.45,.65],[.9,.4],[1.3,.8],[.2,.3]]){const z=coverFitZoom(x,y);assert.ok(z<=1.7);assert.ok(Math.max(x,y)*z<=.86+1e-10);}
});
