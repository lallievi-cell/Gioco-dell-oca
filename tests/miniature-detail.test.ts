import {test} from 'node:test';
import assert from 'node:assert/strict';
import {DETAIL_DESIGNS,miniatureDesign,MINIATURE_FINISHES,miniatureFinish} from '../src/ui/miniature-detail.ts';
test('all six sculpted designs are distinct, bounded and use only local static detail',()=>{
 assert.equal(DETAIL_DESIGNS.length,6);assert.equal(new Set(DETAIL_DESIGNS.map(d=>d.name)).size,6);
 for(let id=1;id<=6;id++){
  const design=miniatureDesign(id);assert.ok(design.details.length>=10&&design.details.length<=20);
  let budget=0;
  for(const p of design.details){
   assert.ok(p.position.every(v=>Number.isFinite(v)&&Math.abs(v)<1));
   assert.ok(p.size.every(v=>Number.isFinite(v)&&v>0&&v<=.25));
   assert.ok(Number.isFinite(p.rz));budget+=p.shape==='box'?12:168;
  }
  assert.ok(budget<=3000);
 }
 assert.equal(miniatureDesign(NaN).name,'ivory-plumage');
});

test('six original finishes retain physically bounded opaque material values',()=>{
 assert.equal(MINIATURE_FINISHES.length,6);assert.equal(new Set(MINIATURE_FINISHES.map(f=>f.name)).size,6);
 assert.equal(new Set(MINIATURE_FINISHES.map(f=>f.cloak)).size,6);
 for(let id=1;id<=6;id++){const f=miniatureFinish(id);assert.ok(f.roughness>=.4&&f.roughness<=.9);assert.ok(f.metalness>=0&&f.metalness<=.1);for(const c of [f.cloak,f.cloth,f.leather,f.steel])assert.ok(Number.isInteger(c)&&c>=0&&c<=0xffffff);}
 assert.equal(miniatureFinish(NaN),MINIATURE_FINISHES[0]);assert.equal(miniatureFinish(99),MINIATURE_FINISHES[5]);
});

import {SILHOUETTE_FINISHES,silhouetteFinish,silhouettePigment,pigmentLuma,mixPigment,landmarkPigments} from '../src/ui/miniature-detail.ts';
import {BOARD_ART} from '../src/ui/board-art.ts';
test('all six authored silhouettes use bounded pigment contrast across eight worlds',()=>{
 assert.equal(SILHOUETTE_FINISHES.length,6);assert.equal(new Set(SILHOUETTE_FINISHES.map(s=>s.name)).size,6);
 for(const a of BOARD_ART){const ground=parseInt(a.ground.slice(1),16);for(let id=1;id<=6;id++){
  const p=silhouetteFinish(id,ground),f=miniatureFinish(id);assert.ok(p.roughness>=.4&&p.roughness<=.9);assert.equal(p.leather,f.leather);assert.equal(p.steel,f.steel);
  assert.ok(pigmentLuma(p.cloak)>=pigmentLuma(f.cloak)-.00001);
  if(id===1)assert.equal(p.cloth,f.cloth);
 }const m=landmarkPigments(ground);assert.equal(m.ivory,0xe5d9bb);assert.ok(pigmentLuma(m.iron)>=pigmentLuma(0x48514c)-.00001);}
});
test('pigment separation preserves already strong contrast and does not add emissive lighting',()=>{
 assert.equal(mixPigment(0x000000,0xffffff,0),0);assert.equal(mixPigment(0,0xffffff,1),0xffffff);
 assert.equal(silhouettePigment(0xffffff,0x222222,0xffffff),0xffffff);
 const c=silhouettePigment(0x666666,0x666666,0xaaaaaa,.25);assert.ok(pigmentLuma(c)>pigmentLuma(0x666666));assert.ok(pigmentLuma(c)<pigmentLuma(0xaaaaaa));
});
