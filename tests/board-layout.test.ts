import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boardPoint,pawnPoint,routePoints,routePath,routeSamples,BOARD_WIDTH,BOARD_HEIGHT} from '../src/ui/board-layout.ts';
test('organic spiral has 63 distinct evenly spaced waypoints and mirrored order',()=>{
 for(const mirror of [false,true]){
  const p=routePoints(mirror);assert.equal(p.length,64);
  assert.equal(new Set(p.map(x=>x.x+','+x.y)).size,64);
  for(let i=2;i<p.length;i++){const d=Math.hypot(p[i].x-p[i-1].x,p[i].y-p[i-1].y);assert.ok(d>28&&d<38);}
  for(let i=1;i<64;i++)for(let j=i+1;j<64;j++)assert.ok(Math.hypot(p[i].x-p[j].x,p[i].y-p[j].y)>30);
  for(let i=0;i<64;i++){const a=pawnPoint(i,mirror);assert.ok(a.x>=0&&a.x<=BOARD_WIDTH&&a.y>=0&&a.y<=BOARD_HEIGHT);}
  assert.ok(routePath(p).includes('C'));const samples=routeSamples(p);assert.deepEqual(samples[0],p[0]);assert.ok(Math.hypot(samples.at(-1)!.x-p[63].x,samples.at(-1)!.y-p[63].y)<1e-8);
 }
 assert.deepEqual(boardPoint(1,true),boardPoint(63,false));assert.throws(()=>boardPoint(64));
});
