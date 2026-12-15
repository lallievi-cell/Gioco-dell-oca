import test from 'node:test';
import assert from 'node:assert/strict';
import {DAWN_CROWNS,dawnPlantingFactor} from '../src/ui/dawn-botany.ts';
import {composeScenicSites,composePlanting,scenicSites,vegetationLayout,biomeForRound,numberPlaques,botanicalForRound,botanicalMesh} from '../src/ui/board-art.ts';
import {routePoints,routeSamples} from '../src/ui/board-layout.ts';
test('dawn oak has seven distinct crowns inside the reserved radius',()=>{
 assert.equal(DAWN_CROWNS.length,7);
 for(const p of DAWN_CROWNS)assert.ok(Math.hypot(p.x,p.z)+.15*1.13*Math.max(p.sx,p.sz)<=.30);
});
test('authored foreground does not expand plants or move any accepted positions',()=>{
 for(const mirror of [false,true]){const points=routePoints(mirror),route=routeSamples(points),sites=composeScenicSites(scenicSites(route,1),1),base=vegetationLayout(route,sites,biomeForRound(1),numberPlaques(points)),layout=composePlanting(base,sites,1);
 for(const key of ['trees','understory'] as const){assert.equal(layout[key].length,base[key].length);layout[key].forEach((p,i)=>{const a=base[key][i];assert.equal(p.x,a.x);assert.equal(p.y,a.y);assert.ok(p.radius<=a.radius&&p.scale>=a.scale*.68-1e-10);assert.ok(dawnPlantingFactor(a,sites[0],key==='understory')<=1);});}
 }
 const m=botanicalMesh(botanicalForRound(1));assert.ok(m.triangles<=100&&m.triangles>65);
});
