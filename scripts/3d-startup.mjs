import {chromium} from 'playwright';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const server=spawn('python3',['-m','http.server','4176','--directory','dist'],{stdio:'ignore'});let browser;
try{
 for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4176/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width:411,height:892},deviceScaleFactor:3,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 await page.goto('http://127.0.0.1:4176/');await page.locator('.cover-art').waitFor();
 await page.evaluate(async()=>{const {newRun}=await import('./src/engine/run.js'),{save}=await import('./src/persist/save.js');save(localStorage,newRun('mobile-startup'));});
 await page.reload();await page.locator('.cover-art').waitFor();
 await page.goto('http://127.0.0.1:4176/?preload=off');await page.locator('.cover-art').waitFor();
 const saved=await page.evaluate(()=>JSON.stringify({...localStorage}));
 const module='**/src/ui/three-board-0517.js';await page.route(module,route=>route.abort('failed'));
 await page.locator('[data-action="resume"]').click();
 const board=page.locator('.playable-board');await page.waitForFunction(()=>document.querySelector('.playable-board')?.getAttribute('data-board-status')==='failed',{},{timeout:20000});
 assert.equal(await board.locator('svg.board').evaluate(el=>getComputedStyle(el).opacity),'0');
 assert.equal(await page.evaluate(()=>JSON.stringify({...localStorage})),saved);
 await page.unroute(module);await page.locator('[data-action="retry-board"]').click();
 await page.locator('[data-action="resume"]').click();
 await page.waitForFunction(()=>{const b=document.querySelector('.playable-board');return b?.dataset.boardStatus==='ready'&&b.dataset.boardQuality==='full';},{},{timeout:35000});
 assert.equal(await board.getAttribute('data-board-dpr'),'1.7');assert.equal(await board.getAttribute('data-board-antialias'),'true');
 await page.goto('http://127.0.0.1:4176/?quality=light&v=0501');await page.locator('[data-action="resume"]').click();
 await page.waitForFunction(()=>document.querySelector('.playable-board')?.getAttribute('data-board-status')==='ready',{},{timeout:35000});assert.equal(await board.getAttribute('data-board-quality'),'full');assert.equal(new URL(page.url()).searchParams.has('quality'),false);
 await page.goto('http://127.0.0.1:4176/?quality=light&qualityChoice=explicit');
 await page.locator('[data-action="resume"]').click();
 await page.waitForFunction(()=>{const b=document.querySelector('.playable-board');return b?.dataset.boardStatus==='ready'&&b.dataset.renderer==='three-webgl'&&b.dataset.first3dFrame==='true';},{},{timeout:35000});
 assert.equal(await board.getAttribute('data-board-quality'),'mobile');assert.equal(await board.getAttribute('data-board-environment'),'direct');assert.equal(await board.getAttribute('data-mesh-cells'),'63');
 assert.equal(await board.locator('svg.board').evaluate(el=>getComputedStyle(el).opacity),'0');
 assert.ok(await board.locator('.three-board-canvas').isVisible());
 const pixels=await board.locator('.three-board-canvas').evaluate(c=>({w:c.width,h:c.height,cw:c.clientWidth,ch:c.clientHeight}));assert.ok(pixels.w<=pixels.cw+1&&pixels.h<=pixels.ch+1);
 assert.equal(await page.evaluate(()=>JSON.stringify({...localStorage})),saved);
 // Default high-definition profile must not inherit the emergency downgrade.
 await page.goto('http://127.0.0.1:4176/');await page.waitForFunction(()=>document.querySelector('#app')?.getAttribute('data-board-preload')==='ready',{},{timeout:20000});assert.ok(Number(await page.locator('#app').getAttribute('data-preloaded-images'))>=5);assert.equal(await page.locator('.three-board-canvas').count(),0);await page.locator('[data-action="resume"]').click();
 await page.waitForFunction(()=>{const b=document.querySelector('.playable-board');return b?.dataset.boardStatus==='ready'&&b.dataset.first3dFrame==='true';},{},{timeout:35000});
 assert.equal(await board.getAttribute('data-board-quality'),'full');
 assert.equal(await board.getAttribute('data-board-antialias'),'true');
 assert.equal(await board.getAttribute('data-board-dpr'),'1.7');assert.equal(await board.getAttribute('data-preloaded-folio'),'true');
 assert.equal(await board.getAttribute('data-mesh-cells'),'63');
 await page.waitForFunction(()=>document.querySelector('.playable-board')?.getAttribute('data-board-environment')==='room',{},{timeout:45000});
 assert.equal(await page.evaluate(()=>JSON.stringify({...localStorage})),saved);
 // Optional local performance report: no save mutations and no quality change.
 await page.locator('[data-action="help"]').click();await page.locator('[data-action="graphics-settings"]').click();await page.locator('[data-action="graphics-diagnostic"]').click();await page.locator('[data-action="board-overview"]').click();await page.waitForFunction(()=>!!document.querySelector('.perf-indicator'),{},{timeout:10000});await page.locator('[data-action="board-focus"]').click();await page.locator('[data-action="help"]').click();await page.locator('[data-action="graphics-settings"]').click();await page.locator('[data-action="graphics-diagnostic"]').click();const report=await page.locator('.graphics-report').inputValue();assert.match(report,/Profilo attivo: full/);assert.match(report,/Canvas: \d+ × \d+/);assert.match(report,/CPU p95/);assert.equal(await page.evaluate(()=>JSON.stringify({...localStorage})),saved);await page.locator('[data-action="graphics-close"]').click();
 // Ultra is opt-in via the actual graphics settings, not a debug-only URL.
 await page.locator('[data-action="help"]').click();await page.locator('[data-action="graphics-settings"]').click();
 assert.equal(await page.locator('[data-action="graphics-quality:full"]').getAttribute('aria-pressed'),'true');
 await page.locator('[data-action="graphics-quality:ultra"]').click();
 await page.locator('[data-action="resume"]').click();
 await page.waitForFunction(()=>{const b=document.querySelector('.playable-board');return b?.dataset.boardStatus==='ready'&&b.dataset.boardQuality==='ultra';},{},{timeout:35000});
 assert.equal(await board.getAttribute('data-board-dpr'),'2.25');assert.equal(await board.getAttribute('data-board-antialias'),'true');
 assert.equal(await page.evaluate(()=>JSON.stringify({...localStorage})),saved);
 console.log('Mobile startup: real first frame, HD recovery, explicit light, HD deferred reflections, optional Ultra; save unchanged');
}finally{await browser?.close();server.kill();}
