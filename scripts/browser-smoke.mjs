import {chromium} from 'playwright';
import {mkdir} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
await mkdir('reports/screenshots',{recursive:true});
const server=spawn('python3',['-m','http.server','4173','--directory','dist'],{stdio:'ignore'});
let browser;
try{
 for(let i=0;i<50;i++){try{if((await fetch('http://127.0.0.1:4173/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 for(const [width,height] of [[390,844],[360,640]]){
  const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true});
  const errors=[];page.on('pageerror',e=>errors.push(String(e)));
  await page.goto('http://127.0.0.1:4173/');await page.locator('.cover-art').waitFor();
  await page.locator('.cover-art').evaluate(i=>i.decode());
  const art=await page.evaluate(async()=>await (await fetch('./assets/art.json')).json());
  assert.equal(await page.locator('.cover-art').getAttribute('src'),'./assets/'+art.cover);
  assert.equal(await page.locator('.painted-home').count(),art.cover==='cover.webp'?1:0);
  const home=await page.locator('.home-actions').boundingBox();assert.ok(home&&home.y+home.height<=height+1,'home controls clipped');
  await page.screenshot({path:'reports/screenshots/home-'+width+'x'+height+'.png'});
  // Audio preferences are independent and require a user gesture.
  await page.locator('[data-action="help"]').click();
  await page.locator('[data-action="audio-settings"]').click();
  assert.equal(await page.locator('[data-action="audio-toggle"]').textContent(),'Attiva audio');
  await page.locator('[data-action="audio-toggle"]').click();
  assert.equal(await page.locator('[data-action="audio-toggle"]').textContent(),'Disattiva audio');
  await page.locator('#music-volume').fill('20');
  await page.locator('#effects-volume').fill('40');
  await page.locator('[data-action="audio-preview"]').click();
  assert.equal(await page.locator('#music-output').textContent(),'20%');
  await page.screenshot({path:'reports/screenshots/audio-'+width+'x'+height+'.png'});
  await page.locator('[data-action="audio-toggle"]').click();
  await page.locator('[data-action="audio-close"]').click();
  await page.reload();
  await page.locator('[data-action="help"]').click();
  await page.locator('[data-action="audio-settings"]').click();
  assert.equal(await page.locator('[data-action="audio-toggle"]').textContent(),'Attiva audio');
  assert.equal(await page.locator('#effects-volume').inputValue(),'40');
  await page.locator('[data-action="audio-close"]').click();
  // Tutorial must not write a real run/profile/story. Only its completion flag may change.
  const realBefore=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k!=='spirale63.tutorial.v1').map(k=>[k,localStorage.getItem(k)])));
  await page.locator('[data-action="tutorial-start"]').click();
  for(let lesson=0;lesson<6;lesson++){
    assert.ok(await page.locator('.tutorial-title h2').isVisible());
    const controls=await page.locator('.tutorial-controls').boundingBox();
    assert.ok(controls&&controls.y+controls.height<=height+1,'tutorial controls clipped');
    if(lesson===5)await page.locator('[data-action="tutorial-buy"]').click();
    else{
      await page.locator('[data-action^="tutorial-die:"]').first().click();
      if(lesson===1)await page.locator('[data-action^="tutorial-die:"]').nth(1).click();
      if(lesson===2)await page.locator('[data-action="tutorial-blow"]').click();
      else{await page.locator('[data-action="tutorial-roll"]').click();await page.locator('[data-action="tutorial-confirm"]').click();if(lesson===4)await page.locator('[data-action="tutorial-enter"]').click();}
    }
    assert.ok(await page.locator('.tutorial-result').isVisible());
    await page.screenshot({path:'reports/screenshots/tutorial-'+lesson+'-'+width+'x'+height+'.png'});
    await page.locator('[data-action="tutorial-next"]').click();
  }
  assert.ok(await page.locator('.tutorial-end').isVisible());
  await page.locator('[data-action="tutorial-exit"]').click();
  const realAfter=await page.evaluate(()=>Object.fromEntries(Object.keys(localStorage).filter(k=>k!=='spirale63.tutorial.v1').map(k=>[k,localStorage.getItem(k)])));
  assert.deepEqual(realBefore,realAfter);
  assert.equal(await page.locator('[data-action="tutorial-start"]').textContent(),'Ripeti il tutorial');
  await page.locator('[data-action="new"]').click();
  assert.equal(await page.locator('.pawn-tab').count(),6);
  await page.locator('[data-action="inspect-pawn:P02"]').click();assert.ok(await page.locator('[data-action="pawn:P02"]').isDisabled());
  await page.locator('[data-action="inspect-pawn:P01"]').click();
  const panel=await page.locator('.pawn-panel').boundingBox(),play=await page.locator('.pawn-play').boundingBox();
  assert.ok(panel&&play&&play.y+play.height<=height+1,'pawn controls clipped');
  const ids=await page.evaluate(async()=>await (await fetch('./assets/pawns.json')).json());
  assert.equal(await page.locator('.pawn-thumb:not(.portrait-placeholder)').count(),ids.length);
  for(const image of await page.locator('.pawn-panel img').all())await image.evaluate(i=>i.decode());
  await page.screenshot({path:'reports/screenshots/pawns-'+width+'x'+height+'.png'});
  await page.locator('[data-action="pawn:P01"]').click();
  assert.equal(await page.locator('.tile').count(),63);
  assert.equal(await page.locator('.atlas-route .route-bed').count(),1);
  assert.equal(await page.locator('.atlas-arrow').count(),11);
  assert.equal(await page.locator('.atlas-cell.landmark').count(),20);
  assert.equal(await page.locator('.atlas-cell.waypoint').count(),43);
  assert.equal(await page.locator('.atlas-pawn').count(),1);
  await page.waitForFunction(()=>document.querySelector('.playable-board')?.getAttribute('data-renderer')==='pixi-webgl',{},{timeout:20000});
  assert.equal(await page.locator('.pixi-board-canvas').count(),1);
  const miniCount=await page.locator('.landmark-miniature').count();
  assert.equal(Number(await page.locator('.playable-board').getAttribute('data-miniatures')),miniCount);
  if(art.miniatures.length===8)assert.equal(miniCount,20);
  for(const key of art.miniatures)await page.evaluate(async k=>{const img=new Image();img.src='./assets/miniatures/'+k+'.webp';await img.decode();if(img.naturalWidth!==384||img.naturalHeight!==384)throw Error('wrong miniature dimensions '+k);},key);
  assert.equal(await page.locator('.playable-board').getAttribute('data-scenery'),art.landscapes.includes('R01')?'painted':'engraved');
  if(art.landscapes.includes('R01'))assert.equal(await page.locator('.atlas-landscape').getAttribute('href'),'./assets/landscapes/R01.webp');
  for(const key of art.landscapes)await page.evaluate(async k=>{const img=new Image();img.src='./assets/landscapes/'+k+'.webp';await img.decode();if(img.naturalWidth!==1398||img.naturalHeight!==1095)throw Error('wrong landscape dimensions '+k);},key);
  const gpuInfo=await page.locator('.pixi-board-canvas').evaluate(c=>({width:c.width,height:c.height,webgl:!!(c.getContext('webgl2')||c.getContext('webgl'))}));
  assert.ok(gpuInfo.webgl&&gpuInfo.width>=520&&gpuInfo.height>=420,'expected real GPU renderer');
  assert.equal(await page.locator('[data-anchor="0"]').count(),1);
  const atlas=await page.locator('.atlas-board').boundingBox();
  assert.ok(atlas&&atlas.width>=280&&atlas.height>=170&&atlas.y+atlas.height<=height+1,'atlas too small or clipped');
  const expected=await page.locator('.cell').evaluateAll((nodes,keys)=>nodes.filter(n=>!n.classList.contains('miniature-cell')&&keys.includes(n.getAttribute('data-glyph'))).length,art.tiles);
  assert.equal(await page.locator('.tile-art').count(),expected);
  assert.equal(await page.locator('.atlas-cell .num').count(),63);
  assert.equal(await page.locator('.tile-number-plate,.atlas-number-plate').count(),63);
  for(const key of art.tiles)await page.evaluate(async k=>{const img=new Image();img.src='./assets/tiles/'+k+'.webp';await img.decode();if(img.naturalWidth!==256||img.naturalHeight!==256)throw Error('wrong tile dimensions '+k);},key);
  await page.screenshot({path:'reports/screenshots/board-'+width+'x'+height+'.png'});
  for(const key of art.feathers)await page.evaluate(async k=>{const img=new Image();img.src='./assets/feathers/'+k+'.webp';await img.decode();if(img.naturalWidth!==384||img.naturalHeight!==320)throw Error('wrong feather dimensions '+k);},key);
  for(const key of art.seals)await page.evaluate(async k=>{const img=new Image();img.src='./assets/seals/'+k+'.webp';await img.decode();if(img.naturalWidth!==256||img.naturalHeight!==256)throw Error('wrong seal dimensions '+k);},key);
  for(const key of art.talismans)await page.evaluate(async k=>{const img=new Image();img.src='./assets/talismans/'+k+'.webp';await img.decode();if(img.naturalWidth!==320||img.naturalHeight!==320)throw Error('wrong talisman dimensions '+k);},key);
  for(const key of art.rules)await page.evaluate(async k=>{const img=new Image();img.src='./assets/rules/'+k+'.webp';await img.decode();if(img.naturalWidth!==768||img.naturalHeight!==576)throw Error('wrong rule dimensions '+k);},key);
  for(const key of art.dice)await page.evaluate(async k=>{const img=new Image();img.src='./assets/dice/'+k+'.webp';await img.decode();if(img.naturalWidth!==256||img.naturalHeight!==256)throw Error('wrong die dimensions '+k);},key);
  await page.locator('[data-action="inspect-cell"]').click();
  await page.locator('#inspect-position').selectOption('5');
  assert.ok(await page.locator('.cell-inspect').isVisible());
  assert.ok((await page.locator('.panel h2').textContent()).includes('5'));
  await page.locator('[data-action="close-cell"]').click();
  await page.locator('[data-action^="die:"]').first().click();
  await page.locator('[data-action="odds"]').click();
  assert.ok(await page.locator('.odds-row').count()>0);
  await page.screenshot({path:'reports/screenshots/odds-'+width+'x'+height+'.png'});
  await page.locator('[data-action="close-odds"]').click();
  assert.equal(await page.locator('.tray .die.selected').count(),1);
  await page.locator('[data-action="roll"]').click();
  assert.equal(await page.locator('.rolled-value').count(),1);
  await page.screenshot({path:'reports/screenshots/roll-'+width+'x'+height+'.png'});
  await page.locator('[data-action="confirm"]').click();
  await page.waitForFunction(()=>!document.querySelector('.motion-stage'));
  for(let i=0;i<8;i++){const choice=page.locator('[data-action^="choice:"]').first();if(!await choice.count())break;await choice.click();await page.waitForFunction(()=>!document.querySelector('.motion-stage'));}
  await page.screenshot({path:'reports/screenshots/game-'+width+'x'+height+'.png'});
  // Wait for cosmetic count-up, then compare the DOM to the persisted real score.
  await page.waitForFunction(()=>!document.querySelector('.turn-feedback'));
  const actualScore=await page.evaluate(async()=>{const {load}=await import('./src/persist/save.js');return load(localStorage).score.toLocaleString('it-IT');});
  assert.equal(await page.locator('[data-round-score]').textContent(),actualScore);
  if(await page.locator('[data-action="turn-detail"]').count()){
   await page.locator('[data-action="turn-detail"]').click();
   assert.ok(await page.locator('.turn-equation').isVisible());
   await page.screenshot({path:'reports/screenshots/turn-breakdown-'+width+'x'+height+'.png'});
   await page.locator('[data-action="close-turn-detail"]').click();
  }
  if(await page.locator('.rollbar').count()){const b=await page.locator('.rollbar').boundingBox();assert.ok(b&&b.y+b.height<=height+1,'roll controls clipped');}
  // A deterministic shop fixture uses real engine creation and save functions.
  // Never touches a player's real storage: this page has an isolated browser context.
  await page.evaluate(async()=>{
    const {newRun}=await import('./src/engine/run.js');
    const {stock}=await import('./src/engine/shop.js');
    const {save}=await import('./src/persist/save.js');
    const r=newRun('browser-shop-v1'),x=stock(r.rng.shop,['F001','F002'],[]);
    save(localStorage,{...r,phase:'roundWon',position:63,score:r.target,completed:[r.target],coins:100,feathers:['F001','F002'],shop:{...x.shop,feathers:['F011','F020'],seals:['S08'],talismans:['T03']}});
  });
  await page.reload();
  await page.locator('[data-action="resume"]').click();
  assert.equal(await page.locator('.relic-card').count(),2);
  assert.equal(await page.locator('.shop-tab').count(),4);
  const footer=await page.locator('.shopfooter').boundingBox();
  assert.ok(footer&&footer.y+footer.height<=height+1,'shop footer clipped');
  await page.locator('[data-action="shop-tab:seals"]').click();
  assert.ok(await page.locator('[data-action="seal:S08"]').isVisible());
  await page.locator('[data-action="shop-tab:talismans"]').click();
  assert.ok(await page.locator('[data-action="buy-tal:T03"]').isVisible());
  await page.locator('[data-action="shop-tab:forge"]').click();
  assert.ok(await page.locator('#forge-die').isVisible());
  await page.locator('[data-action="forge-index:2"]').click();
  assert.equal(await page.locator('#forge-index').inputValue(),'2');
  await page.locator('[data-action="forge-mode:material"]').click();
  assert.ok(await page.locator('#forge-material').isVisible());
  await page.locator('[data-action="forge-mode:buy"]').click();
  assert.equal(await page.locator('[data-action^="forge-buy:"]').count(),3);
  await page.locator('[data-action="forge-mode:destroy"]').click();
  assert.ok(await page.locator('[data-action="forge-destroy"]').isVisible());
  await page.locator('[data-action="forge-mode:face"]').click();
  assert.equal(await page.locator('#forge-index').inputValue(),'2');
  await page.screenshot({path:'reports/screenshots/forge-'+width+'x'+height+'.png'});
  await page.locator('[data-action="shop-tab:feathers"]').click();
  await page.screenshot({path:'reports/screenshots/shop-'+width+'x'+height+'.png'});
  for(const action of ['buy:F011','buy:F020']){const b=await page.locator('[data-action="'+action+'"]').boundingBox();assert.ok(b&&b.y+b.height<=height+1,'offer purchase clipped');}
  await page.locator('[data-action="buy:F011"]').click();
  assert.equal(await page.locator('[data-action="buy:F011"]').count(),0);
  await page.locator('.relic-equipped [data-action="feather:F001"]').click();
  assert.ok(await page.locator('.relic-detail').isVisible());
  await page.screenshot({path:'reports/screenshots/relic-'+width+'x'+height+'.png'});
  await page.locator('[data-action="relic-right:F001"]').click();
  await page.locator('[data-action="close-feather"]').click();
  const saved=await page.evaluate(async()=>{
    const {load}=await import('./src/persist/save.js');
    const r=load(localStorage);return {coins:r.coins,feathers:r.feathers};
  });
  assert.deepEqual(saved,{coins:96,feathers:['F002','F001','F011']});
  await page.reload();await page.locator('[data-action="resume"]').click();
  assert.equal(await page.locator('.relic-equipped').count(),3);
  await page.locator('[data-action="shop-tab:seals"]').click();
  await page.locator('[data-action="seal:S08"]').click();
  assert.equal(await page.locator('.seal-map-cell').count(),63);
  assert.ok(await page.locator('[data-action="seal-cell:5"]').isDisabled());
  await page.locator('[data-action="seal-cell:3"]').click();
  assert.equal(await page.locator('#seal-target').inputValue(),'3');
  assert.equal(await page.locator('.seal-map-cell.chosen').getAttribute('data-action'),'seal-cell:3');
  await page.screenshot({path:'reports/screenshots/seal-install-'+width+'x'+height+'.png'});
  await page.locator('[data-action="confirm-seal"]').click();
  const sealSaved=await page.evaluate(async()=>{const {load}=await import('./src/persist/save.js');const r=load(localStorage);return {coins:r.coins,seal:r.seals[3]};});
  assert.deepEqual(sealSaved,{coins:93,seal:'S08'});
  await page.locator('[data-action="shop-tab:talismans"]').click();
  await page.locator('[data-action="buy-tal:T03"]').click();
  assert.equal(await page.locator('.talisman-owned:not(.empty)').count(),1);
  await page.locator('[data-action="next"]').click();
  const beforeTal=await page.evaluate(async()=>{const {load}=await import('./src/persist/save.js');return load(localStorage).turns;});
  await page.locator('[data-action="tal:T03"]').click();
  await page.screenshot({path:'reports/screenshots/talisman-'+width+'x'+height+'.png'});
  await page.locator('[data-action="confirm-tal"]').click();
  const afterTal=await page.evaluate(async()=>{const {load}=await import('./src/persist/save.js');const r=load(localStorage);return {turns:r.turns,talismans:r.talismans,coins:r.coins};});
  assert.equal(afterTal.turns,beforeTal+2);assert.deepEqual(afterTal.talismans,[]);assert.equal(afterTal.coins,89);
  assert.equal(await page.locator('[data-action="tal:T03"]').count(),0);
  assert.equal(await page.locator('[data-position="3"] '+(art.seals.includes('S08')?'.seal-medallion':'.seal-badge')).count(),1);
  // A separate real engine round transition to the final boss.
  await page.evaluate(async()=>{
    const {newRun}=await import('./src/engine/run.js');
    const {stock}=await import('./src/engine/shop.js');
    const {save}=await import('./src/persist/save.js');
    const r=newRun('browser-final-boss'),x=stock(r.rng.shop,[],[]);
    save(localStorage,{...r,round:7,phase:'roundWon',position:63,score:r.target,completed:Array(7).fill(r.target),rule:'heavy',ruleSchedule:['none','wind','fog','silence','narrow','notary','heavy','reaper'],shop:x.shop});
  });
  await page.reload();await page.locator('[data-action="resume"]').click();
  await page.locator('[data-action="next"]').click();
  assert.ok(await page.locator('.final-encounter').isVisible());
  assert.equal(await page.locator('.encounter-title h2').textContent(),"Mietitore d'Inchiostro");
  assert.equal(await page.locator('.encounter-art:is(img)').count(),art.rules.includes('R17')?1:0);
  const control=await page.locator('.encounter-continue').boundingBox();
  assert.ok(control&&control.y+control.height<=height+1,'encounter control clipped');
  const before=await page.evaluate(async()=>{const {load}=await import('./src/persist/save.js');const r=load(localStorage);return {rollNumber:r.rollNumber,turns:r.turns,position:r.position,round:r.round};});
  await page.screenshot({path:'reports/screenshots/final-boss-'+width+'x'+height+'.png'});
  await page.locator('[data-action="close-encounter"]').click();
  await page.locator('[data-action="show-encounter"]').click();
  await page.locator('[data-action="close-encounter"]').click();
  const after=await page.evaluate(async()=>{const {load}=await import('./src/persist/save.js');const r=load(localStorage);return {rollNumber:r.rollNumber,turns:r.turns,position:r.position,round:r.round};});
  assert.equal(after.round,8);assert.deepEqual(before,after);
  await page.locator('[data-action="story"]').click();
  assert.ok(await page.locator('.story-panel').isVisible());
  const storyClose=await page.locator('[data-action="story-close"]').boundingBox();
  assert.ok(storyClose&&storyClose.y+storyClose.height<=height+1,'story controls clipped');
  assert.ok(await page.locator('#story-entry option').count()>=8);
  await page.locator('#story-entry').selectOption('chapter-1');
  assert.equal(await page.locator('.story-page-heading h3').textContent(),'Il Sentiero');
  await page.locator('[data-action="story-quiet"]').click();
  await page.screenshot({path:'reports/screenshots/story-'+width+'x'+height+'.png'});
  await page.locator('[data-action="story-close"]').click();
  const storySaved=await page.evaluate(async()=>{const {loadStory}=await import('./src/story/story.js');return loadStory(localStorage);});
  assert.ok(storySaved.quiet&&storySaved.read.includes('chapter-1'));
  await page.reload();await page.locator('[data-action="story"]').click();
  assert.equal(await page.locator('[data-action="story-quiet"]').textContent(),'Mostra battute');
  await page.locator('[data-action="story-close"]').click();
  await page.goto('http://127.0.0.1:4173/?renderer=svg');
  await page.locator('[data-action="resume"]').click();
  assert.equal(await page.locator('.pixi-board-canvas').count(),0);
  assert.equal(await page.locator('.playable-board').getAttribute('data-renderer'),'svg');
  assert.deepEqual(errors,[]);await page.close();
 }
}finally{await browser?.close();server.kill();}
