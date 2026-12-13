import {test} from 'node:test';
import assert from 'node:assert/strict';
import {boardPoint,pawnPoint,routePoints,routePath,BOARD_WIDTH,BOARD_HEIGHT} from '../src/ui/board-layout.ts';
test('all 63 board centres are unique and consecutive positions remain adjacent',()=>{
 for(const mirror of [false,true]){
  const p=routePoints(mirror);assert.equal(p.length,64);assert.equal(new Set(p.map(x=>x.x+','+x.y)).size,64);
  for(let i=2;i<p.length;i++)assert.equal(Math.abs(p[i].x-p[i-1].x)+Math.abs(p[i].y-p[i-1].y),48);
  for(let i=0;i<64;i++){const a=pawnPoint(i,mirror);assert.ok(a.x>=0&&a.x<=BOARD_WIDTH&&a.y>=0&&a.y<=BOARD_HEIGHT);}
  assert.ok(routePath(p).startsWith('M'));assert.ok(routePath(p).includes('Q'));
 }
 assert.deepEqual(boardPoint(1,true),boardPoint(63,false));
 assert.throws(()=>boardPoint(64));
});
