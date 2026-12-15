import test from 'node:test';
import assert from 'node:assert/strict';
import {DAWN_COURT,dawnGroundWeights,dawnCourtSegments} from '../src/ui/dawn-ground.ts';
import {composeScenicSites,scenicSites} from '../src/ui/board-art.ts';
import {routePoints,routeSamples} from '../src/ui/board-layout.ts';
test('ceremonial clearings taper before the playable route in both orientations',()=>{
 for(const mirror of [false,true]){const route=routeSamples(routePoints(mirror)),sites=composeScenicSites(scenicSites(route,1),1);
 assert.equal(dawnGroundWeights(sites[0].x,sites[0].y,sites).hero,1);
 for(const p of route)assert.equal(dawnGroundWeights(p.x,p.y,sites).clearing,0);
 for(const p of sites)assert.equal(dawnGroundWeights(p.x,p.y,sites).clearing,1);
 }
});
test('radial paving is bounded and closes exactly',()=>{
 const segments=dawnCourtSegments();assert.equal(segments.length,24);assert.equal(segments.filter(s=>s.accent).length,4);assert.equal(segments[0].start,0);assert.ok(Math.abs(segments.at(-1)!.end-2*Math.PI)<1e-10);assert.ok(DAWN_COURT.outer<1&&DAWN_COURT.inner<DAWN_COURT.outer);
});

import {dawnCourtCoping} from '../src/ui/dawn-ground.ts';
test('dressed stone perimeter leaves both ceremonial approaches open',()=>{const p=dawnCourtCoping();assert.equal(p.length,18);for(const q of p){assert.ok(q.radius<1);assert.ok(Math.abs(Math.cos(q.angle))>.49);assert.ok(p.some(b=>Math.abs(Math.cos(b.angle)+Math.cos(q.angle))<1e-8&&Math.abs(Math.sin(b.angle)+Math.sin(q.angle))<1e-8));}});
