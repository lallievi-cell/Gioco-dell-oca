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
