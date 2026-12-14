import {test} from 'node:test';
import assert from 'node:assert/strict';
import {BOARD_ART,artForRound,terrainElevation} from '../src/ui/board-art.ts';
import {routePoints,routeSamples} from '../src/ui/board-layout.ts';
test('eight distinct art directions without changing route',()=>{assert.equal(BOARD_ART.length,8);assert.equal(new Set(BOARD_ART.map(x=>x.ground)).size,8);assert.equal(artForRound(1).name,'Alba dorata');assert.equal(artForRound(99),BOARD_ART[7]);});
test('terrain is flat on and near the exact game route',()=>{for(const mirror of [false,true]){const route=routeSamples(routePoints(mirror));for(const p of route)assert.equal(terrainElevation(p.x,p.y,route,.4),0);for(const [x,y] of [[0,0],[520,420],[260,210]]){const h=terrainElevation(x,y,route,.4);assert.ok(h>=0&&h<=.4);}}});
