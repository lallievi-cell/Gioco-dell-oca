import {chromium} from 'playwright';
import {mkdir,writeFile} from 'node:fs/promises';
import {spawn} from 'node:child_process';
import assert from 'node:assert/strict';
const width=Number(process.env.PLAYER_WIDTH||390),height=Number(process.env.PLAYER_HEIGHT||844);
const suffix=width+'x'+height,report='reports/player';
await mkdir(report,{recursive:true});
const server=spawn('python3',['-m','http.server','4175','--directory','dist'],{stdio:'ignore'});
let browser;const records=[];
try{
 for(let i=0;i<60;i++){try{if((await fetch('http://127.0.0.1:4175/')).ok)break;}catch{}await new Promise(r=>setTimeout(r,100));}
 browser=await chromium.launch({args:['--use-angle=swiftshader','--enable-unsafe-swiftshader']});
 const page=await browser.newPage({viewport:{width,height},deviceScaleFactor:1,isMobile:true,hasTouch:true,reducedMotion:'reduce'});
 const errors=[];page.on('pageerror',e=>errors.push(String(e)));
 const check=async(name,selectors)=>{
  const failures=[];const rects={};
  for(const selector of selectors){
   const el=page.locator(selector);assert.ok(await el.count()>0,name+' missing '+selector);
   for(let i=0;i<await el.count();i++){
    const node=el.nth(i);if(!await node.isVisible()){failures.push(selector+' hidden');continue;}
    const r=await node.boundingBox();if(!r||r.width<=0||r.height<=0||r.x< -1||r.y< -1||r.x+r.width>width+1||r.y+r.height>height+1)failures.push(selector+' outside viewport '+JSON.stringify(r));
    rects[selector+'#'+i]=r;
   }
  }
  const metrics=await page.locator('.shell').evaluate(s=>({scrollX:s.scrollWidth-s.clientWidth,scrollY:s.scrollHeight-s.clientHeight,stage:s.querySelector('.playable-board')?.getBoundingClientRect().toJSON()??null}));
  records.push({name,metrics,rects,failures});await page.screenshot({path:report+'/'+name+'-'+suffix+'.png'});
  assert.deepEqual(failures,[],name);assert.ok(metrics.scrollX<=2&&metrics.scrollY<=2,name+' shell overflows '+JSON.stringify(metrics));
 };
 const act=id=>page.locator('[data-action="'+id+'"]');
 const load=async()=>{await page.reload();await act('resume').click();};
 const board=page.locator('.playable-board');
 const ready=()=>page.waitForFunction(()=>document.querySelector('.playable-board')?.getAttribute('data-renderer')==='three-webgl',{},{timeout:30000});
 await page.goto('http://127.0.0.1:4175/?renderer=three');await page.locator('.cover-art').waitFor();
 await check('home',['.home-actions','.home-footer']);
 await page.evaluate(async()=>{const {newRun}=await import('./src/engine/run.js'),{save}=await import('./src/persist/save.js');save(localStorage,newRun('player-layout-audit'));});
 await load();await ready();assert.equal(await page.locator('.immersive-shell').getAttribute('data-player-audit'),'adaptive-layout-v1');
 await check('prep',['.hud-top','.hud-bottom','.playable-board','.hud-camera-dock','.tray .die','.rollbar button']);
 const geometry=await board.evaluate(b=>{const r=b.getBoundingClientRect(),s=b.closest('.shell'),t=s.querySelector('.hud-top').getBoundingClientRect(),d=s.querySelector('.hud-bottom').getBoundingClientRect();return {board:r.toJSON(),top:t.toJSON(),bottom:d.toJSON()};});
 if(height>width){assert.ok(Math.abs(geometry.board.top-geometry.top.bottom)<2&&Math.abs(geometry.board.bottom-geometry.bottom.top)<2);assert.ok(geometry.board.height>=100);}
 else assert.ok(geometry.bottom.left-geometry.top.right>=width*.30,'landscape central scene too narrow');
 await act('hud-explore').click();await check('explore',['.playable-board','.hud-explore','.hud-camera-dock']);await act('hud-explore').click();
 await page.locator('.hud-inventory summary').click();await check('inventory',['.inventory-ledger','.rack-slots']);await page.locator('.hud-inventory summary').click();
 await act('inspect-cell').click();await page.locator('#inspect-position').selectOption('6');await check('route',['.panel','.codex-route-nav','.codex-close']);await act('inspect-next').click();assert.equal(await page.locator('#inspect-position').inputValue(),'7');await act('close-cell').click();
 await page.locator('.tray .die').first().click();await ready();await check('selected',['.dice-selection-meter','.tray .die','.rollbar button']);await act('odds').click();assert.equal(await page.locator('.tactical-forecast').getAttribute('data-tactical-forecast'),'checkpoint-v1');await check('odds',['.panel','.codex-close']);await act('close-odds').click();
 await act('roll').click();await check('grip',['.panel','.throw-pad','.throw-actions button']);await act('cancel-throw').click();assert.equal(await page.locator('.hud-bottom').evaluate(el=>el.inert),false);
 await page.evaluate(async()=>{const {newRun,startRoll}=await import('./src/engine/run.js'),{save}=await import('./src/persist/save.js');const r=newRun('player-adjust-audit'),id=r.bag.tray[0];save(localStorage,startRoll({...r,talismans:['T07'],bag:{...r.bag,dice:{...r.bag.dice,[id]:{...r.bag.dice[id],faces:[3,3,3,3,3,3]}}}},[id]));});
 await load();await page.locator('.adjust-current').waitFor();await page.waitForFunction(()=>document.querySelector('.dice-director')?.getAttribute('data-roll-presentation')==='settled');const savedBefore=await page.evaluate(()=>JSON.stringify({...localStorage}));await act('tal:T07').click();const compare=page.locator('.adjust-comparison');await compare.waitFor();assert.equal(await compare.getAttribute('data-after'),'done');const plus=await compare.locator('.adjust-after').textContent();await page.locator('#tal-delta').selectOption('-1');assert.notEqual(await compare.locator('.adjust-after').textContent(),plus);assert.equal(await page.evaluate(()=>JSON.stringify({...localStorage})),savedBefore);await check('adjust-compare',['.modal:last-child>.panel','.adjust-comparison']);await act('cancel-tal').click();assert.equal(await act('tal:T07').count(),1);
 await page.evaluate(async()=>{const {newRun,startRoll,confirmRoll}=await import('./src/engine/run.js'),{save}=await import('./src/persist/save.js');const r={...newRun('player-choice-audit'),position:18,turns:3},id=r.bag.tray[0];save(localStorage,confirmRoll(startRoll({...r,bag:{...r.bag,dice:{...r.bag.dice,[id]:{...r.bag.dice[id],faces:[1,1,1,1,1,1]}}}},[id])));});
 await load();await page.locator('.choice-forecast').waitFor();assert.equal(await page.locator('.choice-forecast-option').count(),4);assert.equal(await act('choice:both').getAttribute('data-choice-state'),'loss');await check('encounter-choice',['.panel','.choice-forecast-option']);const choiceSave=await page.evaluate(async()=>{const {load}=await import('./src/persist/save.js');const r=load(localStorage);return {phase:r.phase,position:r.position,turns:r.turns};});assert.equal(choiceSave.phase,'choice');assert.equal(choiceSave.position,18);assert.equal(choiceSave.turns,2);assert.equal(await page.locator('svg.board').getAttribute('data-current-position'),'19');assert.equal(await page.locator('.choice-forecast').getAttribute('data-encounter-position'),'19');
 await page.evaluate(async()=>{const {newRun}=await import('./src/engine/run.js'),{save}=await import('./src/persist/save.js');const r={...newRun('player-contract-audit'),contract:'double',challengeId:'C05',blows:0};save(localStorage,r);});
 await load();await act('contract-guide').click();assert.equal(await page.locator('.contract-analysis').getAttribute('data-contract-analysis'),'exact-v1');assert.equal(await page.locator('.contract-relief').getAttribute('data-relief-allowed'),'true');await act('waive-contract').click();const waived=await page.evaluate(async()=>{const {load}=await import('./src/persist/save.js');const r=load(localStorage);return {contract:r.contract,score:r.score.toString(),coins:r.coins,metrics:r.metrics.contracts};});assert.deepEqual(waived,{contract:null,score:'0',coins:4,metrics:0});
 await page.evaluate(async()=>{const {newRun}=await import('./src/engine/run.js'),{stock}=await import('./src/engine/shop.js'),{save}=await import('./src/persist/save.js');const r=newRun('player-audit-market'),x=stock(r.rng.shop,[],[]);save(localStorage,{...r,phase:'roundWon',position:63,score:r.target,completed:[r.target],shop:x.shop});});
 await load();await check('market',['.shop-tabs','.market-footer']);await act('next-rule').click();assert.match(await page.locator('.journey-next').textContent(),/950/);assert.equal(await page.locator('.journey-step.complete').count(),1);await check('journey',['.panel','.journey-next']);await act('close-next-rule').click();await act('shop-tab:seals').click();await check('market-seals',['.shop-tabs','.market-footer']);
 await page.evaluate(async()=>{const {newRun}=await import('./src/engine/run.js'),{stock,extraStock}=await import('./src/engine/shop.js'),{save}=await import('./src/persist/save.js');const r=newRun('player-audit-extra','P01',0,'gradual','guided-v1'),x=stock(r.rng.shop,['F001'],[]),shop=extraStock(x.shop,r.seed,1,['F001'],[]);save(localStorage,{...r,phase:'roundWon',position:63,score:r.target,completed:[r.target],coins:100,feathers:['F001'],shop});});
 await load();await act('shop-tab:feathers').click();await check('market-three-base',['.offer-pager','.market-footer','.relic-card .primary']);await act('offer-page:extra').click();assert.equal(await page.locator('.relic-card').count(),1);await check('market-three-extra',['.offer-pager','.market-footer','.relic-card .primary']);await act('offer-page:base').click();assert.equal(await page.locator('.relic-card').count(),2);
 await page.evaluate(async()=>{const {newRun}=await import('./src/engine/run.js'),{save}=await import('./src/persist/save.js');const r={...newRun('player-boss-cloak'),rule:'chimes',rollNumber:2,talismans:['T11']};save(localStorage,r);});
 await load();await ready();assert.equal(await page.locator('.boss-cue').textContent(),'Malus ora');await act('show-encounter').click();await page.locator('.boss-tactics summary').click();await act('boss-cloak').click();await ready();assert.equal(await page.locator('.boss-cue').textContent(),'Protetto');const protectedRun=await page.evaluate(async()=>{const {load}=await import('./src/persist/save.js');const r=load(localStorage);return {cloak:r.prepBonus.cloak,talismans:r.talismans,roll:r.rollNumber};});assert.deepEqual(protectedRun,{cloak:true,talismans:[],roll:2});await check('boss-protected',['.hud-top','.boss-cue','.hud-bottom']);
 await page.evaluate(async()=>{const {newRun}=await import('./src/engine/run.js'),{save}=await import('./src/persist/save.js');const r={...newRun('player-judge','P01',0,'gradual','guided-v1','galeotto-v1','judge-act-v1'),rule:'judge',rollNumber:5};save(localStorage,r);});
 await load();await ready();assert.match(await page.locator('.boss-cue').textContent(),/Atto II/);await act('show-encounter').click();await page.locator('.boss-tactics summary').click();assert.equal(await page.locator('.boss-act').getAttribute('data-act'),'2');assert.match(await page.locator('.boss-act').textContent(),/oltre 8/);assert.equal(await page.locator('.boss-beat').count(),6);await check('judge-act-two',['.encounter-continue','.encounter-panel']);await act('close-encounter').click();
 await page.evaluate(async()=>{const {newRun}=await import('./src/engine/run.js'),{save}=await import('./src/persist/save.js');const r=newRun('player-audit-ending');save(localStorage,{...r,phase:'lost',round:2,completed:[100n],score:150n,position:40,turns:0});});
 await load();await check('ending',['.epilogue-actions']);
 assert.deepEqual(errors,[]);await page.close();
}finally{await writeFile(report+'/layout-'+suffix+'.json',JSON.stringify(records,null,2));await browser?.close();server.kill();}
