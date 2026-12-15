import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
await mkdir('reports/worlds',{recursive:true});
const server=spawn('python3',['-m','http.server','4174','--directory','dist'],{stdio:'ignore'});
const expected=['sun-gate','emerald-pergola','silver-pavilion','amber-watchtower','mist-cairn','cinder-forge','lunar-observatory','stellar-altar'];
const reports=[];let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4174/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const width=Number(process.env.WORLD_WIDTH||390),height=Number(process.env.WORLD_HEIGHT||844);
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 await page.goto('http://127.0.0.1:4174/?renderer=three');
 for(let round=1;round<=8;round++){
  await page.evaluate(async round=>{const {newRun}=await import('./src/engine/run.js'),{save}=await import('./src/persist/save.js');const r=newRun('worlds-audit-'+round);save(localStorage,{...r,round,completed:Array(round-1).fill(100n),position:0});},round);
  await page.reload();await page.locator('[data-action="resume"]').click();
  await page.waitForFunction(()=>{const b=document.querySelector('.playable-board');return b?.getAttribute('data-renderer')==='three-webgl'&&Number(b.dataset.renderTriangles)>0;},{},{timeout:30000});
  const board=page.locator('.playable-board');
  const data=await board.evaluate(b=>Object.fromEntries(Object.entries(b.dataset)));
  assert.equal(data.chapterVista,expected[round-1]);if(round===1){assert.equal(data.dawnHero,'sun-sanctuary-v1');assert.equal(data.dawnGround,'radial-ivory-court-v1');assert.equal(data.dawnBotany,'ceremonial-oak-garden-v1');assert.equal(data.dawnLight,'honey-morning-v1');assert.equal(data.dawnFolio,'illuminated-sun-v1');assert.ok(Number(data.atmosphereParticles)<=28);assert.equal(data.dawnArchStones,'11');assert.equal(data.dawnRosetteRays,'12');assert.ok(Number(data.dawnHeroParts)>60);assert.equal(data.dawnPolish,'carved-court-v1');assert.equal(data.dawnCoping,'18');assert.ok(Number(data.dawnHeroBatches)>0&&Number(data.dawnHeroBatches)<=5);assert.ok(Number(data.dawnHeroTriangles)>0&&Number(data.dawnHeroTriangles)<=22000);}else{assert.equal(data.dawnHero,undefined);assert.equal(data.dawnGround,undefined);assert.equal(data.dawnBotany,undefined);assert.equal(data.dawnLight,undefined);assert.equal(data.dawnFolio,undefined);assert.equal(data.dawnPolish,undefined);}assert.equal(data.worldAudit,'bounded-motion-v1');
  assert.equal(data.meshCells,'63');assert.equal(data.chapterIdentity,['sunburst','ivy','ripples','oak','peaks','flame','crescent','constellation'][round-1]);assert.match(data.chapterPaper,/^#[0-9a-f]{6}$/i);assert.equal(data.cellBatchArt,'opaque-instance-v1');assert.ok(Number(data.cellBatchSources)>=126);assert.ok(Number(data.cellBatchSavings)>=110);assert.equal(data.numberPlaques,'63');assert.equal(data.lightCount,'4');assert.equal(data.shadowCasters,'1');assert.equal(data.shadowPolicy,'caster-dirty-v1');assert.ok(Number(data.shadowPasses)>=1);assert.equal(data.chapterVistaCount,'1');
  assert.equal(data.dioramaBatches,'0');assert.equal(data.dioramaOrnaments,'0');
  assert.ok(Number(data.botanicalTriangles)>0&&Number(data.botanicalTriangles)<=100);assert.ok(Number(data.atmosphereParticles)>0&&Number(data.atmosphereParticles)<=36);assert.ok(Number(data.vegetationBatches)<=4);
  for(const key of ['renderCalls','renderTriangles','renderTextures','renderGeometries','renderPixels'])assert.ok(Number.isFinite(Number(data[key]))&&Number(data[key])>0,key);
  const metrics={round,width,height,vista:data.chapterVista,composition:data.chapterComposition,botany:data.botanicalArt,atmosphere:data.atmosphereLayer,calls:Number(data.renderCalls),triangles:Number(data.renderTriangles),textures:Number(data.renderTextures),geometries:Number(data.renderGeometries),pixels:Number(data.renderPixels),cellBatchSources:Number(data.cellBatchSources),cellBatchCount:Number(data.cellBatchCount),cellBatchSavings:Number(data.cellBatchSavings),...(round===1?{heroBatches:Number(data.dawnHeroBatches),heroTriangles:Number(data.dawnHeroTriangles)}:{})};
  reports.push(metrics);console.log(JSON.stringify(metrics));
  await page.locator('[data-action="board-overview"]').click();await page.waitForFunction(()=>document.querySelector('.playable-board')?.getAttribute('data-camera')==='overview');
  await page.screenshot({path:'reports/worlds/chapter-'+round+'-'+width+'x'+height+'.png'});
  if(round===1){assert.ok(metrics.calls<=145,'dawn focus draw calls budget');assert.ok(metrics.triangles<=310000,'dawn focus triangle budget');}
  assert.equal(await board.getAttribute('data-shadow-passes'),data.shadowPasses,'camera-only change reused shadow map');assert.ok(Number(await board.getAttribute('data-shadow-reuses'))>=Number(data.shadowReuses));
  assert.equal(await page.locator('.three-board-canvas').count(),1);
  assert.deepEqual(errors,[]);
 }
 assert.equal(new Set(reports.map(r=>r.composition)).size,8);
 await page.close();
 // Motion-enabled scene: the existing idle clock must advance, then freeze during grip.
 const live=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'no-preference'});
 await live.goto('http://127.0.0.1:4174/?renderer=three');await live.evaluate(async()=>{const {newRun}=await import('./src/engine/run.js'),{save}=await import('./src/persist/save.js');save(localStorage,newRun('worlds-motion-audit'));});await live.reload();await live.locator('[data-action="resume"]').click();
 await live.waitForFunction(()=>Number(document.querySelector('.playable-board')?.dataset.dioramaTick)>100,{},{timeout:30000});
 await live.locator('[data-action^="die:"]').first().click();await live.waitForFunction(()=>Number(document.querySelector('.playable-board')?.dataset.dioramaTick)>100,{},{timeout:30000});
 await live.locator('[data-action="roll"]').click();
 const b=live.locator('.playable-board');assert.equal(await b.getAttribute('data-turn-camera'),'grip');const frozen=await b.getAttribute('data-diorama-tick');
 await live.waitForTimeout(500);assert.equal(await b.getAttribute('data-diorama-tick'),frozen);
 await live.locator('[data-action="cancel-throw"]').click();await live.waitForFunction(t=>Number(document.querySelector('.playable-board')?.dataset.dioramaTick)>Number(t),frozen,{timeout:15000});
 await live.close();
}finally{await writeFile('reports/worlds/metrics.json',JSON.stringify(reports,null,2));await browser?.close();server.kill();}
