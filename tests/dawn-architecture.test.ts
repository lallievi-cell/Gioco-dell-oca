import test from 'node:test';
import assert from 'node:assert/strict';
import {DAWN_GATE,dawnArchStones,dawnRosetteRays} from '../src/ui/dawn-architecture.ts';
import {scenicSites,composeScenicSites,numberPlaques} from '../src/ui/board-art.ts';
import {routePoints,routeSamples} from '../src/ui/board-layout.ts';
test('ceremonial arch has open passage and symmetric segmented voussoirs',()=>{
 const d=DAWN_GATE,stones=dawnArchStones();assert.equal(stones.length,11);assert.equal(stones.filter(s=>s.keystone).length,1);assert.ok(d.columnX-d.shaftRadius>=d.archInner);assert.ok(stones.every((s,i)=>s.start<s.end&&(i===0||s.start>stones[i-1].end)));assert.equal(dawnRosetteRays().length,12);assert.ok(Math.hypot(d.baseWidth/2,d.baseDepth/2)<d.footprint);assert.ok(d.rosetteY+d.rosetteRadius+.025<=d.maximumHeight);assert.ok(d.crestDepth>d.archDepth/2+.004);
});
test('hero footprint fits both route orientations without changing gameplay cells',()=>{
 for(const mirror of [false,true]){const points=routePoints(mirror),route=routeSamples(points),site=composeScenicSites(scenicSites(route,1),1)[0],r=site.radius*DAWN_GATE.footprint;
 assert.ok(route.every(p=>Math.hypot(p.x-site.x,p.y-site.y)>r+20));assert.ok(numberPlaques(points).every(p=>Math.hypot(p.x-site.x,p.y-site.y)>r+4));}
});
