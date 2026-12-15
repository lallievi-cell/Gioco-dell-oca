import {impactPulse} from './dice-feedback.ts';
import {BOARD,tileAt} from '../engine/board.ts';
import {gestureFromSamples,normalizedHold,gripVelocity,DEFAULT_THROW} from './throw-gesture.ts';
import type {ThrowGesture,HoldInput,SwipeSample} from './throw-gesture.ts';
import {FEATHER_COPY,RULE_COPY,PAWN_COPY,CHALLENGE_COPY,DIFFICULTY_COPY,MATERIAL_COPY,SPECIAL_FACE_COPY,CONTRACT_COPY,rollBlock,blowBlock,featherDescription,sealDescription,talismanDescription,featherProgress} from './player-copy.ts';
import {BOARD_WIDTH,BOARD_HEIGHT,boardPoint,pawnPoint,routePoints,routePath,cameraPose,pavingJoints} from './board-layout.ts';
import {Soundscape,readAudio,normalizeAudio,DEFAULT_AUDIO,AUDIO_KEY} from '../audio/sound.ts';
import type {AudioPrefs,Sound} from '../audio/sound.ts';
import {chapterTheme} from '../audio/music.ts';
import type {Theme} from '../audio/music.ts';
import {turnFeedback,countAt,traceOf,activatedRelics,rewardTiming,rewardProgress} from './feedback.ts';
import {routeLookahead} from './camera-layout.ts';
import {motionBeats,beatTimeline,CUE_COPY,CUE_DETAIL,journeyPose,journeyDelta,encounterLog,journeyWatchdogMs,recoveredJourneyTime,journeyReadout,journeyCompletion,journeySafety} from './cinematic.ts';
import {artForRound} from './board-art.ts';
import {LESSONS,newTutorial,selectDie,ready,perform,advanceLesson} from '../tutorial/lesson.ts';
import type {Tutorial} from '../tutorial/lesson.ts';
import {PASSAGES,newStory,loadStory,saveStory,discover,unread,readPassage,passage,contextual} from '../story/story.ts';
import {newRun,startRoll,chooseWild,confirmRoll,choose,nextRound,useBlow,buyFeather,buySeal,sellFeather,reorderFeathers,forge,rerollShop,selectionLimit,buyTalisman,useTalisman,pawnOf,baroFlip,upcomingRule,levelOf,merchandisePrice,sealCost,talismanCapacity,standardCell,startChallenge,startDaily,continueEndless,maxRounds,baroAvailable,requiredDice,milestoneReward,exchangeFeather} from '../engine/run.ts';
import type {Run,TalismanTarget} from '../engine/run.ts';
import {previewAdjustment} from '../engine/adjust-forecast.ts';
import {adjustmentText,adjustmentDelta} from './adjust-copy.ts';
import {forecastChoices} from '../engine/choice-forecast.ts';
import {choiceCopy,CHOICE_LABELS,gardenCopy} from './choice-copy.ts';
import {buildGuide,featherFamily} from './build-guide.ts';
import {forgeComparison} from './forge-guide.ts';
import {sealPlacement,suppressedNext,logicalKind} from './seal-guide.ts';
import {renewalGuide} from './market-guide.ts';
import {pawnGuide} from './pawn-guide.ts';
import {bossGuide,bossCue,canUseBossCloak,finalTimeline} from './boss-guide.ts';
import {journeyGuide} from './journey-guide.ts';
import {exchangeGuide} from './exchange-guide.ts';
import {displayedPosition,encounterJourney} from './encounter-journey.ts';
import {contractOdds,contractRelief,waiveImpossibleContract} from '../engine/contracts.ts';
import {feather,seal,talisman} from '../engine/content.ts';
import type {FeatherId,SealId,TalismanId} from '../engine/content.ts';
import {CHALLENGES,dailySeed} from '../engine/modes.ts';
import type {ChallengeId} from '../engine/modes.ts';
import {ASCENSIONS} from '../engine/ascension.ts';
import {difficultyGuide} from './difficulty-guide.ts';
import {movementPreview} from '../engine/preview.ts';
import {cachedForecast,compassSummary,compassTargets,eventRange,probability} from './tactical-copy.ts';
import {screenTransition,mayRetainBoard} from './screen-transition.ts';
import {interfaceGlyph} from './interface-art.ts';
import {journeySummary} from './ending.ts';
import type {ScreenSnapshot} from './screen-transition.ts';
import {rollPresentation,impactGlow} from './roll-presentation.ts';
import {ruleInfo,threat} from '../engine/rules.ts';
import {load,save,clear} from '../persist/save.ts';
import {PAWNS,pawn,featherSlots,talismanSlots,sealPrice} from '../engine/pawns.ts';
import type {PawnId} from '../engine/pawns.ts';
import {newProfile,loadProfile,saveProfile,credit,unlocked,maxAscension,challengesUnlocked,dailyAvailable,markDaily} from '../persist/profile.ts';
const app=document.querySelector<HTMLElement>('#app')!;
const debugRenderer=new URLSearchParams(location.search).get('debugRenderer');
import {qualityFromSearch} from './graphics-quality.ts';
// Migrate legacy forced-light retry links without deleting the saved game.
const legacyQualityURL=new URL(location.href);if(legacyQualityURL.searchParams.get('quality')==='light'&&legacyQualityURL.searchParams.get('qualityChoice')!=='explicit'){legacyQualityURL.searchParams.delete('quality');history.replaceState(history.state,'',legacyQualityURL.href);}
import {objectiveStatus,launchStatus} from './hud-objective.ts';
import type {GraphicsQuality} from './graphics-quality.ts';
let graphicsOpen=false,diagnosticRecording=false,diagnosticReport='';
const threeMode=debugRenderer!=='svg'&&debugRenderer!=='pixi';
let boardFocus=threeMode,cinemaCamera=false;
const cameraMode=()=>cinemaCamera?'cinema':boardFocus?'focus':'overview';
type BoardRenderer=typeof import('./pixi-scene.js')|typeof import('./three-board.js');
let gpu:BoardRenderer|null=null,gpuLoad:Promise<BoardRenderer>|null=null;
function requestBoardRenderer(){
 if(gpu)return Promise.resolve(gpu);
 if(!gpuLoad){const pending=threeMode?import('./three-board-0531.js'):import('./pixi-scene.js');gpuLoad=pending;void pending.then(m=>{gpu=m;},()=>{if(gpuLoad===pending)gpuLoad=null;});}
 return gpuLoad!;
}

app.addEventListener('atlas-orbit-focus',()=>{boardFocus=true;cinemaCamera=false;for(const button of app.querySelectorAll<HTMLButtonElement>('.camera-option')){const chosen=button.dataset.action==='board-focus';button.classList.toggle('chosen',chosen);button.setAttribute('aria-pressed',String(chosen));}});
function setBoardCamera(wrap:HTMLElement,svg:SVGSVGElement,x:number,y:number){
 const pose=cameraPose({x,y},svg.clientWidth,svg.clientHeight,boardFocus&&wrap.classList.contains('playable-board')?1.7:1);
 wrap.style.setProperty('--board-zoom',String(pose.scale));wrap.style.setProperty('--board-pan-x',pose.x+'px');wrap.style.setProperty('--board-pan-y',pose.y+'px');wrap.dataset.camera=threeMode?cameraMode():pose.scale>1?'focus':'overview';if(gpu&&'setCamera' in gpu&&gpu.active(svg)){const current=Number(svg.getAttribute('data-current-position')??'0'),ground=boardPoint(current,svg.getAttribute('data-mirror')==='true');gpu.setCamera(cameraMode(),ground.x,ground.y);}
}
function refreshBoardCamera(){const wrap=app.querySelector<HTMLElement>('.board-wrap'),svg=wrap?.querySelector<SVGSVGElement>('svg.board');if(!wrap||!svg)return;const pos=svg.getAttribute('data-current-position')??'0',anchor=svg.querySelector('[data-anchor="'+pos+'"]');if(anchor)setBoardCamera(wrap,svg,Number(anchor.getAttribute('data-x')),Number(anchor.getAttribute('data-y')));}
window.addEventListener('resize',()=>{if(!motionBusy)refreshBoardCamera();});
let restoreThrowCamera=false;
/** The public experience is 3D only. Keep the SVG as an invisible scene map
 * and deterministic recovery clock, never as the visible substitute. */
const boardWatchdogs=new WeakMap<HTMLElement,number>();
function boardStatus(wrap:HTMLElement,state:'loading'|'ready'|'failed'|'recovering'){
 if(!threeMode)return;
 wrap.classList.add('three-required');wrap.dataset.boardStatus=state;
 const old=boardWatchdogs.get(wrap);if(old!==undefined)clearTimeout(old);boardWatchdogs.delete(wrap);
 if(state==='loading'||state==='recovering')boardWatchdogs.set(wrap,window.setTimeout(()=>{if(wrap.isConnected&&wrap.dataset.boardStatus!=='ready'&&!motionBusy){wrap.dataset.rendererFailure='startup-timeout';boardStatus(wrap,'failed');}},12000));
 let status=wrap.querySelector<HTMLElement>('.board-3d-status');
 if(state==='ready'){status?.remove();return;}
 if(!status){status=document.createElement('div');status.className='board-3d-status';status.setAttribute('role','status');wrap.append(status);}
 const title=state==='loading'?'Apertura della plancia 3D…':state==='recovering'?'Ripristino della scena 3D…':'Plancia 3D non disponibile';
 const text=state==='loading'?'Preparazione del libro e delle miniature.':state==='recovering'?'Il viaggio continua: i tuoi progressi sono al sicuro.':'La partita resta salvata. Riprova con la qualità scelta; la modalità leggera è facoltativa.';
 status.innerHTML='<div class="board-3d-card"><span class="board-3d-emblem" aria-hidden="true">✦</span><strong>'+title+'</strong><small>'+text+'</small>'+(state==='failed'?btn('Riprova 3D','retry-board',false,'primary')+btn('Usa qualità leggera','retry-board-light'):state==='loading'?btn('Riprova 3D','retry-board',false,'primary'):'')+'</div>';
}
async function loadBoard3D(wrap:HTMLElement,svg:SVGSVGElement,m:BoardRenderer){
 try{await m.sync(wrap,svg);if(!wrap.isConnected||!svg.isConnected)return;if(m.active(svg))boardStatus(wrap,'ready');else if(wrap.dataset.boardStatus!=='recovering')boardStatus(wrap,'failed');}
 catch(e){console.warn('Board initialization',e);if(wrap.isConnected)boardStatus(wrap,'failed');}
}
function syncBoard(retainInfo=false){
 refreshBoardCamera();const wrap=app.querySelector<HTMLElement>('.board-wrap'),svg=wrap?.querySelector<SVGSVGElement>('svg.board');
 if(!wrap||!svg){gpu?.detach();return;}
 if((!threeMode&&(tutorial?.run??run)?.phase==='adjust')||debugRenderer==='svg'){gpu?.detach();wrap.dataset.renderer='svg';return;}
 if(threeMode)boardStatus(wrap,'loading');
 if(gpu){
  const stage=throwOpen?'grip':(tutorial?.run??run)?.phase==='adjust'?'roll':restoreThrowCamera?'prep':null;restoreThrowCamera=false;
  if(threeMode&&'reattachForModal' in gpu&&stage&&gpu.reattachForModal(wrap,svg,stage)){boardStatus(wrap,'ready');return;}
  if(threeMode&&!stage&&(retainInfo||['prep','choice'].includes((tutorial?.run??run)?.phase??''))&&'reattachForReading' in gpu&&gpu.reattachForReading(wrap,svg)){boardStatus(wrap,'ready');return;}
  if(threeMode)void loadBoard3D(wrap,svg,gpu);else void gpu.sync(wrap,svg);return;
 }
 void requestBoardRenderer().then(m=>{if(wrap.isConnected&&svg.isConnected){if(threeMode)void loadBoard3D(wrap,svg,m);else void m.sync(wrap,svg);}}).catch(e=>{console.warn('Renderer import',e);if(wrap.isConnected){wrap.dataset.renderer='svg';boardStatus(wrap,'failed');}});
}
/** One automatic rebuild per mounted board; no reload loop, no engine writes.
 * A committed journey owns its clock and will rebuild when its final render runs. */
function recoverBoard(wrap:HTMLElement){
 if(!wrap.isConnected)return;
 if(motionBusy){boardStatus(wrap,'recovering');return;}
 if(wrap.dataset.autoRetry){boardStatus(wrap,'failed');return;}
 wrap.dataset.autoRetry='scheduled';boardStatus(wrap,'recovering');
 window.setTimeout(()=>{
  if(!wrap.isConnected)return;
  if(motionBusy){delete wrap.dataset.autoRetry;return;}
  const svg=wrap.querySelector<SVGSVGElement>('svg.board');
  if(svg&&gpu?.active(svg)){boardStatus(wrap,'ready');return;}
  wrap.dataset.autoRetry='attempted';syncBoard();
 },350);
}
app.addEventListener('board-renderer-failure',e=>{const wrap=e.target;if(threeMode&&wrap instanceof HTMLElement&&wrap.isConnected)recoverBoard(wrap);});

let audioPrefs:AudioPrefs=DEFAULT_AUDIO,audioOpen=false;
try{audioPrefs=readAudio(localStorage);}catch{}
const soundscape=new Soundscape(audioPrefs);
const sound=(cue:Sound)=>soundscape.play(cue);
let haptics=false,lastHaptic=-Infinity;const HAPTIC_KEY='spirale63.haptic.v1';try{haptics=localStorage.getItem(HAPTIC_KEY)==='on';}catch{}
const diceImpact=(hit:import('./dice-physics.ts').DiceImpact)=>{soundscape.diceImpact(hit.strength,hit.kind,hit.material);if(!haptics||document.hidden||matchMedia('(prefers-reduced-motion: reduce)').matches||typeof navigator.vibrate!=='function')return;const pulse=impactPulse(hit.strength,hit.kind),now=performance.now();if(pulse&&now-lastHaptic>=95){lastHaptic=now;try{navigator.vibrate(pulse);}catch{}}};
function storeAudio(){soundscape.update(audioPrefs);try{localStorage.setItem(AUDIO_KEY,JSON.stringify(audioPrefs));}catch{}}
document.addEventListener('visibilitychange',()=>soundscape.setHidden(document.hidden));
let recentDie:string|null=null;
let run:Run|null=null,saved:Run|null=null,selected:string[]=[],error='',help=false,showHome=true,sealPick:SealId|null=null,talPick:TalismanId|null=null;
let renewalOpen=false;
let profile=newProfile(),choosePawn=false,showChallenges=false,dailyBusy=false;
let activePawn:PawnId='P01';let portraitIds=new Set<string>();
let coverPath='./assets/cover.svg',paintedCover=false;
const tileKeys=["grain","water","fire","stone","goose","bridge","inn","well","maze","prison","skeleton","garden"];
let landscapeArt=new Set<string>(),miniatureArt=new Set<string>();
let tileArt=new Set<string>(),diceArt=new Set<string>(),featherArt=new Set<string>(),sealArt=new Set<string>(),talismanArt=new Set<string>(),ruleArt=new Set<string>();
let encounterOpen=false,storyOpen=false,storyId='';
let story=newStory();
let tutorial:Tutorial|null=null,tutorialFinished=false,tutorialComplete=false;
try{tutorialComplete=localStorage.getItem('spirale63.tutorial.v1')==='done';}catch{}
let exchangePick:FeatherId|null=null,exchangeOut:FeatherId|null=null;
let featherPick:FeatherId|null=null,shopTab:'feathers'|'seals'|'talismans'|'forge'='feathers',extraPage=false;
let forgeMode:'face'|'material'|'buy'|'destroy'='face',forgeDie='',forgeIndex=0,forgeOffer=0,forgeMat=0;
const diceKeys=["wood","brass","glass","lead","ivory","jade"];
let motionBusy=false,revealRoll=false,skipMotion:(()=>void)|null=null,turnDetail=false;
let chapterSkip:(()=>void)|null=null;
let throwOpen=false,throwGesture:ThrowGesture|undefined;
let diceScene:ReturnType<typeof import('./dice-scene.js').mountDice>|null=null,diceEpoch=0,diceRolling=false,diceTimeout=0;
let gripTransfer:{host:HTMLElement;scene:NonNullable<typeof diceScene>}|null=null;
function dropGrip(){gripTransfer?.scene.dispose();gripTransfer=null;}
function clearDiceScene(){++diceEpoch;clearTimeout(diceTimeout);diceScene?.dispose();diceScene=null;diceRolling=false;}
function atlasDiceMode(){return threeMode&&!tutorial&&new URLSearchParams(location.search).get('dice')!=='canvas'&&new URLSearchParams(location.search).get('dice')!=='flat';}
async function mountGameDice(host:HTMLElement,data:Parameters<typeof import('./dice-scene.js').mountDice>[1],animate:boolean,done:()=>void,impact:Parameters<typeof import('./dice-scene.js').mountDice>[4],gesture?:ThrowGesture,interactive=false){
 const epoch=diceEpoch,module=await import('./dice-scene.js?v=0531');const valid=()=>host.isConnected&&epoch===diceEpoch&&host.dataset.diceRenderer!=='fallback';if(!valid())return null;
 if(!atlasDiceMode())return module.mountDice(host,data,animate,done,impact,gesture,interactive);
 const start=performance.now();while(valid()&&performance.now()-start<5000){
  const svg=app.querySelector<SVGSVGElement>('.playable-board svg.board');if(svg&&gpu?.active(svg)&&'mountDiceField' in gpu){const field=gpu.mountDiceField();if(field)return module.mountAtlasDice(host,field,data,animate,done,impact,gesture,interactive);}
  await new Promise<void>(resolve=>requestAnimationFrame(()=>resolve()));
 }
 if(valid()){host.dataset.diceRenderer='fallback';done();}return null;
}
/** Reuse the established dice controls, but place grip on the actual atlas and
 * the result/adjustments in a compact non-modal HUD dock. */
function installAtlasDiceHUD(){
 if(!atlasDiceMode()||(!throwOpen&&run?.phase!=='adjust'))return;
 const shell=app.querySelector<HTMLElement>('.royal-hud'),board=shell?.querySelector<HTMLElement>('.playable-board'),bottom=shell?.querySelector<HTMLElement>('.hud-bottom'),top=shell?.querySelector<HTMLElement>('.hud-top');if(!shell||!board||!bottom)return;
 const source=[...shell.querySelectorAll<HTMLElement>('.modal')].find(el=>el.querySelector(throwOpen?'.throw-pad':'.dice-stage'));if(!source)return;
 const panel=source.querySelector<HTMLElement>('.panel');if(!panel)return;
 const dock=document.createElement('section');dock.className='atlas-roll-dock panel';dock.dataset.rollHud='stage-first-v3';dock.setAttribute('aria-label',throwOpen?'Lancio sulla plancia':'Risultato del lancio');
 if(throwOpen){const pad=panel.querySelector<HTMLElement>('.throw-pad')!;pad.classList.add('atlas-grip');pad.setAttribute('aria-label','Tieni premuto sulla plancia, trascina e rilascia per lanciare');board.append(pad);pad.querySelector('.throw-engraving')?.remove();const actions=panel.querySelector('.throw-actions');dock.innerHTML='<div class="atlas-roll-heading"><span>PREPARA IL LANCIO</span><small>'+selected.length+' '+(selected.length===1?'dado':'dadi')+'</small></div><p class="atlas-roll-instruction">Tieni premuto, trascina e rilascia.</p>';if(actions){const cancel=actions.querySelector('[data-action="cancel-throw"]'),launch=actions.querySelector('[data-action="accessible-throw"]');if(cancel)cancel.textContent='Annulla';if(launch)launch.textContent='Lancia ora';dock.append(actions);}}
 else{const stage=panel.querySelector<HTMLElement>('.dice-stage')!;stage.classList.add('atlas-dice-stage');stage.setAttribute('aria-label','Dadi sulla plancia tridimensionale');board.append(stage);const header=document.createElement('div');header.className='atlas-result-head';const status=panel.querySelector('.dice-stage-status'),chips=panel.querySelector('.rolled-dice'),skip=panel.querySelector('[data-action="skip-dice"]'),choices=panel.querySelector<HTMLElement>('.choices');if(status)header.append(status);if(chips)header.append(chips);if(skip)header.append(skip);dock.append(header);if(choices){const confirm=choices.querySelector('[data-action="confirm"]'),options=document.createElement('div');options.className='atlas-result-options';for(const el of [...choices.children])if(el!==confirm)options.append(el);choices.append(options);if(confirm){const footer=document.createElement('div');footer.className='atlas-result-footer';footer.append(confirm);choices.append(footer);}dock.append(choices);}dock.classList.add('dice-director');dock.dataset.rollHudPhase=revealRoll?'rolling':'result';}
 source.remove();bottom.append(dock);shell.classList.add('atlas-roll-active');shell.dataset.diceAtelier='atlas-world-v1';shell.dataset.rollHud='stage-first-v3';if(top&&run){const strip=document.createElement('div');strip.className='atlas-roll-strip';strip.innerHTML='<div class="atlas-roll-chapter"><small>GIRO '+run.round+'</small><strong>'+esc(artForRound(run.round).name)+'</strong></div><div class="atlas-roll-resource"><small>CASELLA</small><strong>'+displayedPosition(run)+'</strong></div><div class="atlas-roll-resource"><small>TURNI</small><strong>'+run.turns+'</strong></div>';top.prepend(strip);}
 if(!shell.querySelector('.modal')){bottom.inert=false;if(top)top.inert=true;}
}
function showDiceScene(){
 const active=tutorial?.run??run,p=active?.pending;let host=app.querySelector<HTMLElement>('.dice-stage');if(!host||!p||(!tutorial&&showHome)||active?.phase!=='adjust'){dropGrip();return;}
 const transfer=gripTransfer;gripTransfer=null;
 if(transfer){const old=transfer.host;old.className=host.className;old.setAttribute('aria-label',host.getAttribute('aria-label')??'Dadi sulla plancia tridimensionale');host.replaceWith(old);host=old;}
 let gesture=throwGesture;throwGesture=undefined;
 if(gesture?.held){const ordered=p.input.roll.map(d=>gesture!.held!.find(x=>x.id===d.id));gesture={...gesture,held:ordered.every(Boolean)?ordered as NonNullable<ThrowGesture['held']>:undefined};}
 const stamp=diceEpoch,reduced=matchMedia('(prefers-reduced-motion: reduce)').matches,animate=revealRoll&&!reduced&&new URLSearchParams(location.search).get('dice')!=='flat';
 const panel=host.closest<HTMLElement>('.panel')??app.querySelector<HTMLElement>('.atlas-roll-dock'),status=panel?.querySelector<HTMLElement>('.dice-stage-status')??host.parentElement?.querySelector<HTMLElement>('.dice-stage-status');
 panel?.classList.add('dice-director');panel?.setAttribute('data-roll-presentation',animate?'rolling':'ready');host.dataset.rollArt=atlasDiceMode()?'atlas-world-v1':'gilded-table-v1';
 const glint=document.createElement('span');glint.className='dice-impact-glint';glint.setAttribute('aria-hidden','true');host.append(glint);
 let finished=false,glow:Animation|null=null;
 if(status&&animate)status.textContent='I dadi rotolano…';if(panel?.classList.contains('atlas-roll-dock')){panel.dataset.rollHudPhase=animate?'rolling':'result';const skip=panel.querySelector('[data-action="skip-dice"]');if(skip)skip.textContent='Mostra risultato';}
 const impact=(hit:import('./dice-physics.ts').DiceImpact)=>{
  diceImpact(hit);
  if(reduced||!animate||finished||!host.isConnected||host.dataset.diceSpace==='atlas-world-v1')return;
  const opacity=impactGlow(hit.strength,hit.kind);if(opacity===0)return;
  try{glow?.cancel();glow=glint.animate([{opacity},{opacity:0}],{duration:190,easing:'ease-out'});}catch{}
 };
 const finish=()=>{
  if(finished||stamp!==diceEpoch||!host.isConnected)return;finished=true;glow?.cancel();clearTimeout(diceTimeout);diceRolling=false;panel?.classList.remove('dice-is-rolling');if(panel?.classList.contains('atlas-roll-dock')){panel.dataset.rollHudPhase='result';const option=panel.querySelector<HTMLElement>('.atlas-result-options');if(option){option.scrollTop=0;option.scrollLeft=0;}}const controls=panel?.querySelector<HTMLElement>('.choices')??host.parentElement?.querySelector<HTMLElement>('.choices');if(controls)controls.inert=false;(panel??host.parentElement)?.querySelector('[data-action="skip-dice"]')?.remove();
  panel?.setAttribute('data-roll-presentation','settled');if(animate&&host.dataset.diceSpace==='atlas-world-v1'&&host.dataset.diceSettled==='true')soundscape.diceSettled();const game=host.closest<HTMLElement>('.royal-hud');if(game)game.dataset.hudContext='result';if(gpu&&'markDiceResult' in gpu)gpu.markDiceResult();
  if(status){
   if(tutorial){status.textContent='Risultato del lancio';}
   else{const result=rollPresentation(p.input.roll,p.unresolved);status.textContent=result.label;status.dataset.rollKind=result.kind;if(result.movement!==null)status.dataset.rollMovement=String(result.movement);status.title='Movimento dei dadi, prima di regole, effetti e caselle speciali';}
  }
 };
 diceRolling=animate;if(animate){panel?.classList.add('dice-is-rolling');const controls=panel?.querySelector<HTMLElement>('.choices')??host.parentElement?.querySelector<HTMLElement>('.choices');if(controls)controls.inert=true;}
 const data=p.input.roll.map(x=>({id:x.id,faces:x.faces??active!.bag.dice[x.id].faces,index:x.index??(x.faces??active!.bag.dice[x.id].faces).indexOf(x.face),material:x.material}));
 if(new URLSearchParams(location.search).get('dice')==='flat'){transfer?.scene.dispose();host.dataset.diceRenderer='fallback';finish();return;}
 diceTimeout=window.setTimeout(()=>{if(stamp!==diceEpoch)return;if(document.hidden){diceTimeout=window.setTimeout(()=>{if(stamp===diceEpoch&&host.isConnected&&!finished){diceScene?.skip();if(!finished){host.dataset.diceRenderer='fallback';diceScene?.dispose();diceScene=null;finish();}}},18000);return;}host.dataset.diceError='Animation timeout';if(diceScene){try{diceScene.skip();if(host.dataset.diceSettled==='true')return;}catch{}}host.dataset.diceRenderer='fallback';diceScene?.dispose();diceScene=null;finish();},16000);
 if(transfer){diceScene=transfer.scene;try{if(diceScene.launch(data,gesture,animate,finish,impact)){host.dataset.continuousThrow='true';return;}}catch(e){console.warn('Continuous launch fallback',e);}diceScene.dispose();diceScene=null;delete host.dataset.diceRenderer;}
 void mountGameDice(host,data,animate,finish,impact,gesture).then(handle=>{if(stamp!==diceEpoch||!host.isConnected||host.dataset.diceRenderer==='fallback'){handle?.dispose();return;}diceScene=handle;}).catch(e=>{host.dataset.diceError=String(e);console.warn('Dice import fallback',e);host.dataset.diceRenderer='fallback';finish();});
}
let inspectCell:number|null=null,oddsOpen=false,nextRuleOpen=false,diceGuideOpen=false,contractOpen=false;
// Optional art manifests must never leave the startup screen waiting indefinitely.
async function optionalManifest(path:string){const c=new AbortController(),timer=setTimeout(()=>c.abort(),1800);try{const r=await fetch(path,{signal:c.signal,cache:'no-cache'});return r.ok?await r.json():null;}catch{return null;}finally{clearTimeout(timer);}}
const [initialArt,initialPawns]=await Promise.all([optionalManifest('./assets/art.json'),optionalManifest('./assets/pawns.json')]);
try{if(initialArt){const art=initialArt;if(art.cover==='cover.webp'){coverPath='./assets/cover.webp';paintedCover=true;}if(Array.isArray(art.miniatures))miniatureArt=new Set(art.miniatures.filter((id:unknown)=>typeof id==='string'&&['goose','bridge','inn','well','maze','prison','skeleton','garden'].includes(id)));if(Array.isArray(art.landscapes))landscapeArt=new Set(art.landscapes.filter((id:unknown)=>typeof id==='string'&&/^R0[1-8]$/.test(id)));if(Array.isArray(art.tiles))tileArt=new Set(art.tiles.filter((id:unknown)=>typeof id==='string'&&tileKeys.includes(id)));if(Array.isArray(art.dice))diceArt=new Set(art.dice.filter((id:unknown)=>typeof id==='string'&&diceKeys.includes(id)));if(Array.isArray(art.feathers))featherArt=new Set(art.feathers.filter((id:unknown)=>typeof id==='string'&&/^F(?:00[1-9]|0[1-7][0-9]|080)$/.test(id)));if(Array.isArray(art.seals))sealArt=new Set(art.seals.filter((id:unknown)=>typeof id==='string'&&/^S(?:0[1-9]|1[0-2])$/.test(id)));if(Array.isArray(art.talismans))talismanArt=new Set(art.talismans.filter((id:unknown)=>typeof id==='string'&&/^T(?:0[1-9]|1[0-5])$/.test(id)));if(Array.isArray(art.rules))ruleArt=new Set(art.rules.filter((id:unknown)=>typeof id==='string'&&/^R(?:0[1-9]|1[0-9]|20)$/.test(id)));}}catch{}
try{if(initialPawns){const ids=initialPawns;if(Array.isArray(ids))portraitIds=new Set(ids.filter(id=>typeof id==='string'&&/^P0[1-6]$/.test(id)));}}catch{}
// Warm only the likely next board and never allocate a second WebGL context.
let preloadEpoch=0,preloadKey='',preloadTimer=0;
function scheduleBoardPreload(){
 clearTimeout(preloadTimer);const epoch=++preloadEpoch;
 if(!threeMode||new URLSearchParams(location.search).get('preload')==='off'||document.hidden)return;
 const target=showHome?(choosePawn?null:saved):run?.phase==='roundWon'?run:null;
 if(!showHome&&run?.phase!=='roundWon')return;
 const round=Math.max(1,Math.min(8,showHome?(target?.round??1):(target?.round??1)+1));
 const pawnId=showHome&&choosePawn?activePawn:target?pawnOf(target):activePawn;
 const landscape='R0'+round,urls=[...(landscapeArt.has(landscape)?['./assets/landscapes/'+landscape+'.webp']:[]),...['grain','water','fire','stone'].filter(k=>tileArt.has(k)).map(k=>'./assets/tiles/'+k+'.webp'),...(portraitIds.has(pawnId)?['./assets/pawns/'+pawnId+'.webp']:[])];
 const key=urls.join('|');if(key===preloadKey)return;
 const allowed=()=>epoch===preloadEpoch&&!document.hidden&&(showHome||run?.phase==='roundWon')&&!motionBusy;
 preloadTimer=window.setTimeout(()=>{if(!allowed())return;
  app.dataset.boardPreload='module';
  void requestBoardRenderer().then(m=>{if(!allowed()||!('preloadBoardArt' in m))return;app.dataset.boardPreload='images';
   return m.preloadBoardArt(urls,allowed).then(n=>{if(allowed()){preloadKey=key;app.dataset.boardPreload='ready';app.dataset.preloadedImages=String(n);}});
  }).catch(()=>{if(allowed())app.dataset.boardPreload='deferred';});
 },900);
}
function portrait(id:PawnId,cls=''){return portraitIds.has(id)?'<img class="'+cls+'" src="./assets/pawns/'+id+'.webp" alt="" draggable="false">':'<span class="portrait-placeholder '+cls+'" aria-hidden="true">'+id.slice(1)+'</span>';}
const utcDay=()=>new Date().toISOString().slice(0,10);
try{profile=loadProfile(localStorage);}catch{}
try{saved=load(localStorage);}catch{error='Salvataggio locale non disponibile.';}
try{story=discover(loadStory(localStorage),saved,profile);saveStory(localStorage,story);}catch{}
const esc=(x:unknown)=>String(x).replace(/[&<>"']/g,c=>({'&':'&amp;','<':'&lt;','>':'&gt;','"':'&quot;',"'":'&#39;'}[c]!));
const num=(x:bigint)=>x.toLocaleString('it-IT');
const formatFactor=(x:string)=>{const [n,d]=x.split('/').map(BigInt);if(d===0n)return '–';const scaled=n*100n/d;return (scaled/100n).toString()+','+(scaled%100n).toString().padStart(2,'0');};
const face=(x:unknown)=>x==='goose'?'Oca':x==='wild'?'★':String(x);
const mats={wood:'Legno',brass:'Ottone',glass:'Vetro',lead:'Piombo',ivory:'Avorio',jade:'Giada'};
function dieArt(material:string,cls:string){return diceArt.has(material)?'<img class="'+cls+'" src="./assets/dice/'+material+'.webp" alt="" draggable="false">':'';}
const encounterQuotes:Record<string,string>={"R01":"«Il vento non sceglie chi ostacolare. Scegli tu quanto sfidarlo.»","R02":"«Anche il grano ha un prezzo, lungo questa strada.»","R03":"«Quando il sentiero scompare, conserva il fiato.»","R04":"«La pioggia scolora perfino le incisioni più profonde.»","R05":"«D'inverno, ogni moneta vale un poco di calore.»","R06":"«Il cammino si stringe. La mira da sola non basta.»","R07":"«Da lontano, le campane guidano appena lo stormo.»","R08":"«L'ottone brilla, ma il fabbro non lavora gratis.»","R09":"«Anche le ali dimenticano la strada, quando il silenzio scende.»","R10":"«Una mano sola non regge il peso della fortuna.»","R11":"«Non ripetere il tuo passo. Ho già letto quella confessione.»","R12":"«La mia cera oscura le incisioni. Trova un'altra via.»","R13":"«Oggi nessun mercante risponderà al tuo richiamo.»","R14":"«Due facce uguali non valgono una promessa mantenuta.»","R15":"«Al terzo rintocco, la pietra dimentica il proprio valore.»","R16":"«Puoi sfidare la corrente, ma ogni passo indietro ha un prezzo.»","R17":"«Ogni passo lascia un segno. Io cancello quelli che restano indietro.»","R18":"«Non basta arrivare al centro. Devi ricomporre ciò che hai spezzato.»","R19":"«La fortuna non è una scusa. Dimostrami che conosci la misura.»","R20":"«La prima impressione è un'opera. La seconda è soltanto una copia.»"};
function ruleDescription(rule:Run['rule']){const x=ruleInfo(rule);return x?RULE_COPY[Number(x.id.slice(1))-1]??'Regola speciale del Giro.':'Nessuna penalità speciale.';}
const ruleLabel=(rule:Run['rule'])=>{const x=ruleInfo(rule);return x?x.name+' · '+ruleDescription(rule):'Nessuna regola';};
function ruleImage(rule:Run['rule'],cls:string){const x=ruleInfo(rule);return x&&ruleArt.has(x.id)?'<img class="'+cls+'" src="./assets/rules/'+x.id+'.webp" alt="" draggable="false">':'<div class="'+cls+' encounter-fallback" aria-hidden="true">✦</div>';}
function bossCueView(r:Run){const c=bossCue(r);return c?'<small class="boss-cue" data-tone="'+c.tone+'">'+esc(c.text)+'</small>':'';}
function bossTacticsView(r:Run,upcoming=false){
 const g=bossGuide(r,upcoming);if(!g)return '';
 const checkpoints=finalTimeline(r,upcoming),timeline=checkpoints.length?'<div class="boss-timeline" aria-label="Prossimi sei lanci">'+checkpoints.map(x=>'<div class="boss-beat'+(x.danger?' dangerous':'')+'"><b>'+x.roll+'°</b><small>'+esc(x.text)+(x.act&&x.limit!==null?' · ≤'+x.limit:'')+'</small></div>').join('')+'</div><p class="mini">Calendario della regola senza Mantello; non prevede i risultati dei dadi.</p>':'';
 const act=g.judgeAct?'<div class="boss-act" data-act="'+g.judgeAct.number+'"><strong>ATTO '+(g.judgeAct.number===1?'I · La Prova':'II · Il Verdetto')+'</strong><span>Movimento oltre '+g.judgeAct.limit+': fattore ×0,75</span><small>'+(g.judgeAct.next?'Il Verdetto comincia al lancio 6.':'Il Verdetto è in corso.')+'</small></div>':'';
 const pulse=g.pulse?'<p class="boss-timing">'+(g.pulse.active?(r.phase==='adjust'||r.phase==='choice'?'Penalità attiva nel lancio in corso.':'Penalità attiva al prossimo lancio.'):g.cloakActive?'Penalità neutralizzata dal Mantello.':'Prossima penalità periodica al lancio '+g.pulse.next+'.')+'</p>':'';
 const cloak=g.cloak?'<p class="boss-counter">'+(g.cloakActive?'Mantello attivo per il prossimo lancio.':g.cloakOwned?'Mantello in inventario: può neutralizzare il malus del lancio.':'Contromisura possibile: Mantello, se disponibile.')+'</p>':'<p class="boss-counter">Il Mantello non neutralizza questa regola.</p>';
 return '<details class="boss-tactics" data-boss-rule="'+g.rule+'"><summary>Contromisure e preparazione</summary><div class="boss-tactics-body"><p><strong>Strategia:</strong> '+esc(g.plan)+'</p>'+act+pulse+g.alerts.map(a=>'<p class="boss-alert">'+esc(a)+'</p>').join('') +timeline+cloak+(!upcoming&&canUseBossCloak(r)?btn('Usa Mantello · 1 consumabile','boss-cloak',false,'boss-cloak-action'):'')+'</div></details>';
}
function encounterModal(r:Run){
 const x=ruleInfo(r.rule);if(!x)return '';
 const final=x.tier==='Finale',boss=x.tier==='Boss';
 return '<div class="modal encounter-modal"><section class="encounter-panel '+(final?'final-encounter':'')+'" role="dialog" aria-modal="true" aria-label="'+esc(x.name)+'"><div class="encounter-heading"><span>GIRO '+r.round+'</span><span>'+(final?'BOSS FINALE':boss?'BOSS':'REGOLA DEL GIRO')+'</span></div><div class="encounter-artwork">'+ruleImage(r.rule,'encounter-art')+'<div class="encounter-title"><h2>'+esc(x.name)+'</h2></div></div><div class="encounter-copy">'+(encounterQuotes[x.id]?'<p class="encounter-quote">'+esc(encounterQuotes[x.id])+'</p>':'')+'<div class="encounter-goal"><span>SOGLIA DEL GIRO</span><strong>'+num(r.target)+'</strong></div><p>'+esc(bossGuide(r)?.judgeAct?bossGuide(r)!.warning:ruleDescription(r.rule))+'</p>'+bossTacticsView(r)+'</div>'+btn(r.rollNumber?'Torna al viaggio':'Affronta il Giro','close-encounter',false,'primary encounter-continue')+'</section></div>';
}
const marks={standard:'',goose:'O',bridge:'P',inn:'L',well:'W',maze:'M',prison:'Pr',skeleton:'S',garden:'★'};
const signNames={grain:'Grano',water:'Acqua',fire:'Fuoco',stone:'Pietra'};
const signMarks={grain:'G',water:'A',fire:'F',stone:'R'};
const names={standard:'Sentiero',goose:'Oca',bridge:'Ponte',inn:'Locanda',well:'Pozzo',maze:'Labirinto',prison:'Prigione',skeleton:'Scheletro',garden:'Giardino'};
function btn(label:string,action:string,disabled=false,cls=''){return '<button class="'+cls+'" data-action="'+esc(action)+'" '+(disabled?'disabled':'')+'>'+esc(label)+'</button>';}
function storeStory(){try{saveStory(localStorage,story);}catch{/* Narrative storage never blocks gameplay. */}}
function persist(){if(!run)return;try{save(localStorage,run);saved=run;profile=credit(profile,run);saveProfile(localStorage,profile);}catch{error='Impossibile salvare su questo dispositivo.';}
 story=discover(story,run,profile);storeStory();
}
function openStory(id?:string){
 const next=id&&story.unlocked.includes(id)?id:unread(story)[0]??story.unlocked.at(-1)??'';
 storyId=next;storyOpen=true;if(next){story=readPassage(story,next);storeStory();}render();
}
function storyModal(){
 const p=passage(storyId),index=story.unlocked.indexOf(storyId),total=story.unlocked.length;
 const lines=p?p.lines.map(([speaker,words])=>'<div class="story-line"><strong>'+esc(speaker)+'</strong><p>'+esc(words)+'</p></div>').join(''):'<p>Le pagine sono ancora bianche. Inizia una partita classica per scoprire la storia.</p>';
 return '<div class="modal story-modal"><section class="story-panel" role="dialog" aria-modal="true" aria-label="Libro delle Spirali"><div class="story-head"><div class="eyebrow">MEMORIE DEL VIANDANTE</div><h2>Il Libro delle Spirali</h2><p>'+total+' / '+PASSAGES.length+' frammenti · '+unread(story).length+' da leggere</p></div><div class="story-select">'+(total?'<label class="mini" for="story-entry">Frammento</label><select id="story-entry">'+story.unlocked.map(id=>'<option value="'+esc(id)+'" '+(id===storyId?'selected':'')+'>'+(!story.read.includes(id)?'• ':'')+esc(passage(id)?.title??id)+'</option>').join('')+'</select>':'')+'</div><div class="story-page">'+(p?'<div class="story-page-heading">'+(p.pawn?portrait(p.pawn,'story-portrait'):'<span class="story-emblem" aria-hidden="true">✦</span>')+'<div><div class="eyebrow">'+esc(p.kind)+'</div><h3>'+esc(p.title)+'</h3></div></div>':'')+lines+'</div><div class="story-nav">'+btn('←','story-prev',index<=0)+btn('→','story-next',index<0||index>=total-1)+btn(story.quiet?'Mostra battute':'Nascondi battute','story-quiet')+'</div>'+btn('Chiudi il Libro','story-close',false,'primary')+'</section></div>';
}
function storyTeaser(r:Run){const p=contextual(story,r);return p?'<button class="story-teaser" data-action="story:'+p.id+'"><span>'+esc(p.title)+'</span><span>Leggi il ricordo</span></button>':'';}
function audioTheme():Theme{
 if(tutorial||tutorialFinished)return 'journey';
 if(showHome||!run||run.phase==='won'||run.phase==='lost')return 'home';
 if(run.phase==='roundWon')return 'shop';
 return chapterTheme(run.round);
}
function graphicsModal(){
 const current=qualityFromSearch(location.search);
 const modes:readonly [GraphicsQuality,string,string][]=[['full','HD','Qualità originale, risoluzione fino a 1,7×, bordi levigati e riflessi.'],['ultra','Ultra','Fino a 2,25× e migliore filtro delle texture. Più impegnativa per la GPU.'],['light','Leggera','Solo per difficoltà di caricamento: risoluzione 1× e ombre ridotte.']];
 const live=app.querySelector<HTMLElement>('.playable-board')?.dataset.boardQuality;
 return modal('Qualità grafica','<div class="graphics-options">'+modes.map(([id,name,description])=>'<button class="graphics-option '+(id===current?'selected':'')+'" data-action="graphics-quality:'+id+'" aria-pressed="'+(id===current)+'"><span><b>'+name+'</b><small>'+esc(description)+'</small></span><i aria-hidden="true">'+(id===current?'✓':'›')+'</i></button>').join('')+'</div><p class="mini">La plancia resta sempre 3D. Cambiare profilo ricarica il libro, senza cancellare la partita.'+(live?' Qualità attiva: '+(live==='full'?'HD':live==='ultra'?'Ultra':'Leggera')+'.':'')+'</p><div class="graphics-diagnostics"><h3>Diagnostica 3D</h3><p class="mini">Registra durante il gioco: esplora la mappa, lancia i dadi e muovi la telecamera. I dati restano sul dispositivo.</p>'+btn(diagnosticRecording?'Termina e genera report':'Avvia registrazione','graphics-diagnostic',!diagnosticRecording&&(!gpu||!('startPerformanceAudit' in gpu)||!app.querySelector('.playable-board')))+(!diagnosticRecording&&diagnosticReport?'<textarea class="graphics-report" readonly aria-label="Report prestazioni">'+esc(diagnosticReport)+'</textarea>'+btn('Copia report','graphics-copy'):'')+'</div>'+btn('Chiudi','graphics-close',false,'primary'));
}
function audioModal(){
 return modal('Suono e musica','<p>Otto musiche dei Giri, temi di menu e mercante, e suoni distinti per le caselle speciali. L’audio parte soltanto con il tuo consenso.</p><div class="audio-controls">'+btn(audioPrefs.enabled?'Disattiva audio':'Attiva audio','audio-toggle',!soundscape.available,'primary')+'<label for="music-volume">Musica <output id="music-output">'+audioPrefs.music+'%</output></label><input id="music-volume" type="range" min="0" max="100" value="'+audioPrefs.music+'"><label for="effects-volume">Effetti <output id="effects-output">'+audioPrefs.effects+'%</output></label><input id="effects-volume" type="range" min="0" max="100" value="'+audioPrefs.effects+'">'+btn('Prova un suono','audio-preview',!audioPrefs.enabled||!audioPrefs.effects)+(soundscape.available?'':'<p class="mini">Audio non supportato da questo browser.</p>')+'</div><div class="haptic-pref">'+btn(haptics?'Vibrazioni: attive':'Vibrazioni: disattivate','haptic-toggle',typeof navigator.vibrate!=='function')+'<small>Impulsi brevi durante gli impatti dei dadi.</small></div>'+btn('Chiudi','audio-close',false,'primary'));
}
function apply(fn:()=>Run,opening=false){
 if(motionBusy)return;
 try{
  const before=run,after=fn();run=after;error='';selected=[];persist();
  if(before?.phase==='prep'&&after.phase==='adjust')sound('dice');
  else if(before&&before.blows>after.blows&&before.round===after.round)sound('blow');
  else if(before&&before.phase==='roundWon'&&after.phase==='roundWon'&&before.coins!==after.coins)sound(before.shop?.forged!==after.shop?.forged?'forge':'coin');
  if(before&&after.round!==before.round&&ruleInfo(after.rule)?.tier!=='Lieve'&&after.rule!=='none')sound('boss');
  const info=ruleInfo(after.rule);
  if(after.phase==='prep'&&(!before||before.seed!==after.seed||before.round!==after.round))encounterOpen=!!info&&info.tier!=='Lieve';
  if(before&&before.seed===after.seed&&before.round===after.round&&(after.phase==='choice'||(after.last&&after.last!==before.last))&&!showHome&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&animateTurn(before,after))return;
  revealRoll=before?.phase==='prep'&&after.phase==='adjust';render();revealRoll=false;
  if(opening&&after.phase==='prep'&&threeMode&&!showHome&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&showCodexSequence(after,undefined))return;
  if(before&&before.seed===after.seed&&before.round!==after.round&&after.phase==='prep'&&threeMode&&!showHome&&!matchMedia('(prefers-reduced-motion: reduce)').matches&&showCodexSequence(after,before))return;
  if(before){showTurnFeedback(before,after);if(after.phase==='prep'&&before.seed===after.seed&&before.round!==after.round&&!encounterOpen&&!showHome)showChapterArrival(after);}
 }catch(e){motionBusy=false;skipMotion=null;error=e instanceof Error?e.message:'Azione non valida';render();}
}
function showCodexSequence(after:Run,before?:Run){
 const shell=app.querySelector<HTMLElement>('.atlas-hud-v2'),svg=shell?.querySelector<SVGSVGElement>('svg.board');
 if(!shell||!svg)return false;
 const opening=!before,kind=opening?'opening':'chapter';
 const layer=document.createElement('div');layer.className='codex-transition'+(opening?' codex-opening':'');layer.setAttribute('role','status');
 const landscapeId='R0'+Math.min(8,Math.max(1,after.round)),chapterArt=landscapeArt.has(landscapeId)?'<div class="codex-illustration" aria-hidden="true"><img src="./assets/landscapes/'+landscapeId+'.webp" alt=""></div>':'';
 layer.innerHTML='<div class="codex-veil"></div><div class="codex-leaf-fallback"></div><div class="codex-chapter-title">'+chapterArt+'<span>'+(opening?'IL LIBRO SI RISVEGLIA':'CAPITOLO '+after.round)+'</span><strong>'+esc(artForRound(after.round).name)+'</strong><small>Verso il Giardino · '+num(after.target)+' punti</small></div>'+btn('Salta','skip-chapter',false,'codex-skip');
 shell.classList.add('chapter-turning');shell.dataset.chapterTransition='pending';shell.dataset.chapterTransitionRound=String(after.round);shell.dataset.codexKind=kind;shell.append(layer);motionBusy=true;
 // Retain a diagnostic on the app itself if a DOM redraw replaces the shell.
 app.dataset.codexKind=kind;app.dataset.codexRound=String(after.round);app.dataset.codexState='pending';app.dataset.codexMode='pending';
 let done=false,cancel:(()=>void)|null=null,poll=0,deadline=0;
 const finish=()=>{if(done)return;done=true;cancelAnimationFrame(poll);clearTimeout(deadline);const stop=cancel;cancel=null;stop?.();layer.remove();shell.classList.remove('chapter-turning');shell.dataset.chapterTransition='complete';app.dataset.codexState='complete';motionBusy=false;chapterSkip=null;if(shell.isConnected){const board=shell.querySelector<HTMLElement>('.board-wrap');if(board?.dataset.boardStatus==='recovering'&&!board.dataset.autoRetry)recoverBoard(board);if(!encounterOpen)showChapterArrival(after);}};
 chapterSkip=finish;sound('page');
 const start=performance.now(),loadingLimit=18000;
 const board=shell.querySelector<HTMLElement>('.playable-board');
 const subtitle=layer.querySelector<HTMLElement>('.codex-chapter-title small'),arrivalText=subtitle?.textContent??'';
 if(subtitle)subtitle.textContent='Preparazione del libro 3D…';
 const mark=(mode:string)=>{shell.dataset.chapterTransitionMode=mode;app.dataset.codexMode=mode;};
 const wait=(now:number)=>{if(done)return;if(!shell.isConnected){finish();return;}
  if(gpu&&gpu.active(svg)){
   layer.classList.add('codex-live');
   try{if(opening&&'awakenCodex' in gpu)cancel=gpu.awakenCodex(finish);
   else if(before&&'turnPage' in gpu)cancel=gpu.turnPage(before.round,finish);}catch(e){console.warn('Codex sequence',e);mark('unavailable');finish();return;}
   if(cancel){mark('three');if(subtitle)subtitle.textContent=arrivalText;clearTimeout(deadline);deadline=window.setTimeout(finish,opening?18000:10000);return;}layer.classList.remove('codex-live');
  }
  if(board?.dataset.boardStatus==='failed'){mark('unavailable');finish();return;}
  if(now-start<loadingLimit){poll=requestAnimationFrame(wait);return;}
  // No fake 2D cover: let the genuine renderer finish or show its recovery card.
  mark('unavailable');finish();if(board?.isConnected&&board.dataset.boardStatus!=='ready'&&board.dataset.boardStatus!=='recovering')boardStatus(board,'failed');
 };
 deadline=window.setTimeout(()=>{mark('unavailable');finish();if(board?.isConnected&&board.dataset.boardStatus!=='ready'&&board.dataset.boardStatus!=='recovering')boardStatus(board,'failed');},loadingLimit+1000);poll=requestAnimationFrame(wait);return true;
}
function showChapterArrival(r:Run){
 const shell=app.querySelector('.shell');if(!shell)return;const node=document.createElement('div');node.className='chapter-arrival';node.setAttribute('role','status');
 node.innerHTML='<span class="chapter-roman">GIRO '+r.round+'</span><strong>'+esc(artForRound(r.round).name)+'</strong><span>Verso il Giardino · '+num(r.target)+' punti</span>';
 shell.append(node);setTimeout(()=>node.remove(),1800);
}
function animateTurn(before:Run,after:Run):boolean{
 const svg=app.querySelector<SVGSVGElement>('svg.board'),wrap=app.querySelector<HTMLElement>('.board-wrap'),segment=encounterJourney(before,after);
 if(!svg||!wrap||!segment||!segment.beats.length)return false;
 const ns='http://www.w3.org/2000/svg';
 const point=(p:number)=>{
  const anchor=svg.querySelector<SVGGElement>('[data-anchor="'+p+'"]');
  if(!anchor)return null;
  return {x:Number(anchor.getAttribute('data-x')),y:Number(anchor.getAttribute('data-y'))};
 };
 const from=point(segment.from);if(!from)return false;
 const steps=beatTimeline(segment.beats).flatMap(beat=>{const q=point(beat.position);return q?[{...q,...beat,cell:beat.position}]:[];});
 if(!steps.length)return false;
 motionBusy=true;
 clearDiceScene();app.querySelectorAll('.modal,.atlas-roll-dock,.atlas-dice-stage,.atlas-grip,.atlas-roll-strip').forEach(x=>x.remove());app.querySelector('.atlas-roll-active')?.classList.remove('atlas-roll-active');
 if(threeMode&&gpu&&!gpu.active(svg))void gpu.sync(wrap,svg);
 svg.querySelectorAll('.atlas-pawn').forEach(x=>x.setAttribute('visibility','hidden'));
 const token=document.createElementNS(ns,'g');token.setAttribute('class','motion-token');
 const halo=document.createElementNS(ns,'circle');halo.setAttribute('r','12');halo.setAttribute('class','pawn-halo');token.append(halo);
 if(portraitIds.has(pawnOf(after))){const art=document.createElementNS(ns,'image');art.setAttribute('href','./assets/pawns/'+pawnOf(after)+'.webp');art.setAttribute('x','-12');art.setAttribute('y','-13');art.setAttribute('width','24');art.setAttribute('height','24');token.append(art);}
 else{const glyph=document.createElementNS(ns,'use');glyph.setAttribute('href','#glyph-goose');glyph.setAttribute('x','-9');glyph.setAttribute('y','-9');glyph.setAttribute('width','18');glyph.setAttribute('height','18');glyph.setAttribute('class','pawn-glyph');token.append(glyph);}
 svg.append(token);token.setAttribute('transform','translate('+from.x+' '+from.y+')');
 const overlay=document.createElement('div');overlay.className='motion-stage journey-stage journey-polished';overlay.dataset.arrived='false';overlay.dataset.cue='step';overlay.dataset.hudStage='travel';
 overlay.innerHTML='<div class="motion-chapter"><div class="journey-illustration" hidden><img alt=""></div><div class="journey-copy"><div class="journey-kicker"><span class="journey-kicker-text">IL CAMMINO</span><span class="journey-step-count"></span></div><span class="motion-label">In viaggio</span><span class="motion-caption"></span><small class="journey-detail" aria-live="polite"></small><div class="journey-progress" role="progressbar" aria-label="Avanzamento del viaggio" aria-valuemin="0" aria-valuemax="100" aria-valuenow="0"><i></i></div></div></div>'+btn('Salta','skip-motion',false,'motion-skip');
 const cinemaFrame=document.createElement('div');cinemaFrame.className='journey-cinema-frame';cinemaFrame.setAttribute('aria-hidden','true');cinemaFrame.dataset.cue='step';wrap.append(cinemaFrame,overlay);const shell=wrap.closest<HTMLElement>('.immersive-shell'),dock=shell?.querySelector<HTMLElement>('.hud-bottom');shell?.classList.add('journey-active');if(shell){shell.dataset.hudContext='journey';const top=shell.querySelector<HTMLElement>('.hud-top');if(top)top.inert=true;}
 // Replace the occupied command area without changing the stage size or camera.
 if(dock&&shell?.dataset.gameScreen==='chapter-stage-v1'){dock.inert=false;for(const child of [...dock.children])if(child instanceof HTMLElement)child.inert=true;dock.append(overlay);overlay.classList.add('journey-docked');dock.dataset.journeyDock='active';}const kicker=overlay.querySelector<HTMLElement>('.journey-kicker-text')!,stepCount=overlay.querySelector<HTMLElement>('.journey-step-count')!;
 const label=overlay.querySelector<HTMLElement>('.motion-label')!,caption=overlay.querySelector<HTMLElement>('.motion-caption')!,detail=overlay.querySelector<HTMLElement>('.journey-detail')!,illustration=overlay.querySelector<HTMLElement>('.journey-illustration')!,image=illustration.querySelector('img')!,bar=overlay.querySelector<HTMLElement>('.journey-progress i')!;
 const groundSteps=steps.map(s=>({x:s.x,y:s.y+(s.cell===0?0:11),cue:s.cue,jump:s.jump}));
 const lookaheads=groundSteps.map((_,i)=>routeLookahead({x:from.x,y:from.y+(segment.from===0?0:11)},groundSteps,i));
 const finalBeat=steps.at(-1)!,hold=finalBeat.cue==='step'?420:220,duration=Math.max(300,finalBeat.end+hold);let progressPercent=-1;
 let raf=0,recoveryTimer=0,watchdog=0,ended=false,previous=-1,previousCell=segment.from,elapsed=0,lastFrame=performance.now(),visibleWall=0,lastWatch=lastFrame,stalled=0,observedElapsed=0;
 let useGpu=!!gpu?.active(svg),cancelGpu:(()=>void)|null=null,recovering=false;
 app.dataset.journeyState='running';app.dataset.journeyFrom=String(segment.from);app.dataset.journeyTo=String(segment.to);app.dataset.journeyCheckpoint=segment.checkpoint??'settlement';app.dataset.journeyRenderer=useGpu?(threeMode?'three':'pixi'):'svg';app.dataset.journeyRecovery='none';app.dataset.journeyScheduler=useGpu?'raf':'timer';
 const compatible=(reason:string)=>{
  useGpu=false;recovering=true;try{cancelGpu?.();gpu?.detach();}catch{}cancelGpu=null;
  visibleWall=0;stalled=0;observedElapsed=elapsed;lastWatch=performance.now();app.dataset.journeyScheduler='timer';
  wrap.classList.remove('three-ready','gpu-ready');wrap.dataset.renderer='svg';boardStatus(wrap,'recovering');
  app.dataset.journeyRenderer='svg';app.dataset.journeyRecovery=reason;
  // Always keep the already rendered SVG and animated token available.
 };
 if(!useGpu)compatible('initial-svg');
 else if(gpu&&'beginJourney' in gpu)cancelGpu=gpu.beginJourney();
 const finish=(reason='complete')=>{
  if(ended)return;ended=true;cancelAnimationFrame(raf);clearTimeout(recoveryTimer);clearTimeout(watchdog);document.removeEventListener('visibilitychange',resetClock);try{if(reason==='complete'&&useGpu&&gpu&&'captureArrival' in gpu&&(after.phase==='prep'||after.phase==='choice'))gpu.captureArrival(segment.to);cancelGpu?.();}catch{}
  shell?.classList.remove('journey-active');skipMotion=null;motionBusy=false;app.dataset.journeyState=reason;
  // The actual turn was persisted before playback. Never resolve it again here.
  render();showTurnFeedback(before,after);
 };
 skipMotion=()=>finish('skipped');
 const showBeat=(b:typeof steps[number],index:number)=>{
  overlay.dataset.beat=String(index);overlay.dataset.cue=b.cue;overlay.dataset.cell=String(b.cell);overlay.dataset.arrived='true';cinemaFrame.dataset.cue=b.cue;kicker.textContent=b.cue==='step'?'IL CAMMINO':b.cue==='garden'?'IL GIARDINO':b.cue==='danger'?'PERICOLO':'INCONTRO';stepCount.textContent=(index+1)+' / '+steps.length;
  const readout=journeyReadout(b,index,steps.length,true,previousCell);overlay.dataset.hudStage=readout.stage;overlay.dataset.outcome=b.facts?.length?'true':'false';if(b.cue==='step'&&b.facts?.length)kicker.textContent='ESITO';label.textContent=readout.title;
  caption.textContent=b.cue==='step'?(b.facts?.length?'Casella '+b.cell:'Casella raggiunta'):('Casella '+b.cell+(b.cue==='goose'?' · '+b.geese+' '+(b.geese===1?'Oca':'Oche')+' nella catena':''));
  detail.textContent=readout.detail;
  const glyph=svg.querySelector('[data-position="'+b.cell+'"]')?.getAttribute('data-glyph')??'',art=b.cue==='step'?'':miniatureArt.has(glyph)?'./assets/miniatures/'+glyph+'.webp':tileArt.has(glyph)?'./assets/tiles/'+glyph+'.webp':'';
  illustration.hidden=!art;if(art&&image.getAttribute('src')!==art)image.src=art;
  if(b.cue!=='step'){soundscape.encounter(b.cue);if(useGpu&&gpu&&'celebrate' in gpu){try{gpu.celebrate(b.x,b.y+(b.cell===0?0:11),b.cue,b.cell,b.end-b.arrive);}catch{compatible('effect-error');}}}
  else if(steps.length<=18||index%2===0)sound('step');
 };
 function frame(time:number){
  if(ended)return;
  elapsed=Math.max(0,Math.min(duration,time));const fraction=elapsed/duration;
  const next=steps.findIndex(b=>elapsed<b.end),index=next<0?steps.length-1:next,b=steps[index],a=index===0?from:steps[index-1],pose=journeyPose(b,elapsed,Math.hypot(a.x-b.x,a.y-b.y)<.01);
  const x=a.x+(b.x-a.x)*pose.travel,y=a.y+(b.y-a.y)*pose.travel;
  token.setAttribute('transform','translate('+x+' '+(y-pose.hop)+')');token.setAttribute('opacity',String(pose.alpha));
  if(useGpu&&!gpu?.active(svg))compatible('renderer-detached');
  if(useGpu&&gpu){try{if('celebrate' in gpu)gpu.move(x,y-pose.hop,pose.alpha,pose.hop,index!==previous,{x:b.x,y:b.y+(b.cell===0?0:11),special:b.cue!=='step',settled:pose.settled,cell:b.cell,jump:b.jump,cue:b.cue,holdMs:Math.max(0,elapsed-b.arrive),remainingMs:Math.max(0,(index===steps.length-1?duration:b.end)-elapsed),lookahead:lookaheads[index],groundY:y+(index===0?segment.from===0?0:11:steps[index-1].cell===0?0:11)*(1-pose.travel)+(b.cell===0?0:11)*pose.travel});else gpu.move(x,y-pose.hop,pose.alpha,pose.hop,index!==previous);}catch{compatible('render-error');}}
  if(!useGpu&&boardFocus&&(!recovering||index!==previous||pose.settled&&overlay.dataset.beat!==String(index)))setBoardCamera(wrap,svg,x,y);
  if(index!==previous){overlay.dataset.outcome='false';overlay.dataset.hudStage='travel';if(previous>=0)svg.querySelector('[data-position="'+steps[previous].cell+'"]')?.classList.remove('motion-visit');overlay.dataset.arrived='false';previous=index;cinemaFrame.dataset.cue='step';kicker.textContent='IL CAMMINO';stepCount.textContent=(index+1)+' / '+steps.length;
   const readout=journeyReadout(b,index,steps.length,false,previousCell);overlay.dataset.cue='step';label.textContent=readout.title;caption.textContent='Da '+readout.from+' a '+readout.to;detail.textContent='';illustration.hidden=true;
  }
  if(pose.settled&&overlay.dataset.beat!==String(index)){showBeat(b,index);svg.querySelector('[data-position="'+previousCell+'"]')?.classList.remove('motion-visit');svg.querySelector('[data-position="'+b.cell+'"]')?.classList.add('motion-visit');previousCell=b.cell;}
  const pct=Math.floor(journeyCompletion(elapsed,duration)*100);if(pct!==progressPercent){progressPercent=pct;bar.style.width=pct+'%';bar.parentElement?.setAttribute('aria-valuenow',String(pct));}
  if(fraction>=1){finish();return;}
 }
 // One UI-owned clock survives context loss and renderer detach. It preserves
 // encounter reading windows; the watchdog is only an emergency escape.
 // One pending callback, even when switching from RAF to timer. SVG recovery
 // must not depend on GPU frames arriving; each tick still respects boundaries.
 function resetClock(){lastFrame=lastWatch=performance.now();}
 function schedule(){if(ended)return;if(recovering)recoveryTimer=window.setTimeout(()=>tick(performance.now()),document.hidden?250:32);else raf=requestAnimationFrame(tick);}
 function tick(now:number){
  raf=0;recoveryTimer=0;
  if(ended)return;if(!wrap.isConnected){finish('interrupted');return;}
  const delta=now-lastFrame;lastFrame=now;
  if(!document.hidden){
   try{if(useGpu&&!gpu?.active(svg))compatible('renderer-detached');frame(recovering?recoveredJourneyTime(elapsed,delta,steps,duration):elapsed+journeyDelta(delta));}
   catch(e){console.warn('Journey recovery',e);finish('recovered');}
  }
  schedule();
 }
 const check=()=>{
  if(ended)return;const now=performance.now(),delta=Math.min(1500,Math.max(0,now-lastWatch));lastWatch=now;
  if(!document.hidden){
   visibleWall+=delta;
   if(elapsed>observedElapsed){observedElapsed=elapsed;stalled=0;}else stalled+=delta;
   if(useGpu&&!gpu?.active(svg)||journeySafety(visibleWall,stalled,duration,useGpu)==='fallback'){
    const reason=gpu?.active(svg)?'slow-renderer':'renderer-detached';
    cancelAnimationFrame(raf);clearTimeout(recoveryTimer);raf=0;recoveryTimer=0;compatible(reason);lastFrame=performance.now();schedule();
   }else if(journeySafety(visibleWall,stalled,duration,useGpu)==='stop'){finish('watchdog');return;}
  }
  watchdog=window.setTimeout(check,750);
 };
 document.addEventListener('visibilitychange',resetClock);schedule();watchdog=window.setTimeout(check,750);
 return true;
}

function start(id:PawnId,level=0){if(!unlocked(profile,id)||!Number.isInteger(level)||level<0||level>maxAscension(profile,id))return;if(saved&&!['lost','won'].includes(saved.phase)&&!window.confirm('Iniziare una nuova partita? La precedente verrà sostituita.'))return;showHome=false;choosePawn=false;help=false;sealPick=null;apply(()=>newRun(crypto.randomUUID?.()??String(Date.now()),id,level,'gradual','guided-v1','galeotto-v1','judge-act-v1','milestones-v1'),true);}
const boardDefs="<defs><symbol id=\"glyph-grain\" viewBox=\"0 0 24 24\"><path d=\"M12 22V2M12 18Q2 17 4 11Q12 11 12 18M12 13Q21 12 20 6Q12 6 12 13M12 8Q5 7 6 2Q12 2 12 8M12 21Q20 21 21 15Q13 15 12 21\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"glyph-water\" viewBox=\"0 0 24 24\"><path d=\"M12 2C9 7 5 11 5 15a7 7 0 0 0 14 0c0-4-4-8-7-13Z M8 16q1 4 4 4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"glyph-fire\" viewBox=\"0 0 24 24\"><path d=\"M12 2c2 6 7 7 7 14a7 7 0 0 1-14 0c0-5 4-8 4-11 0 4 3 6 3 6s2-4 0-9Z M12 14c-3 3-3 6 0 8 3-2 3-5 0-8Z\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"glyph-stone\" viewBox=\"0 0 24 24\"><path d=\"m3 17 3-9 7-5 7 6 2 9-9 4z M6 8l7 6 7-5M13 14v8\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"glyph-goose\" viewBox=\"0 0 24 24\"><path d=\"M4 16q-3-3-2-6l6 3q5 1 7-3l1-5q1-4 4-3l3 2-3 2-1 7q0 7-9 8-6 0-6-5Z M6 16q5 4 10-1 M10 21v2m4-2v2\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"glyph-bridge\" viewBox=\"0 0 24 24\"><path d=\"M2 8h20M2 11h20M3 19V8m18 11V8M5 19q0-8 7-8t7 8M2 21h20\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"glyph-inn\" viewBox=\"0 0 24 24\"><path d=\"M3 10 12 2l9 8M5 9v13h14V9M10 22v-8h4v8M7 12h2m6 0h2M16 5V2h3v6\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"glyph-well\" viewBox=\"0 0 24 24\"><path d=\"M3 20h18v-6H3z M5 14V5h14v9M2 5l10-4 10 4M12 5v6m-2 0h4v4h-4z M4 17h16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"glyph-maze\" viewBox=\"0 0 24 24\"><path d=\"M3 3h18v18H3z M7 3v14h10V7H11v6h3 M3 21h4m10 0h4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"glyph-prison\" viewBox=\"0 0 24 24\"><path d=\"M4 22V10a8 8 0 0 1 16 0v12z M8 5v17m4-20v20m4-17v17M4 13h16\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"glyph-skeleton\" viewBox=\"0 0 24 24\"><path d=\"M5 10a7 7 0 0 1 14 0q0 5-4 6v4H9v-4q-4-1-4-6Z M8 11h2m4 0h2m-5 3 1-2 1 2M10 17v3m4-3v3 M3 22l18-4M3 18l18 4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol><symbol id=\"glyph-garden\" viewBox=\"0 0 24 24\"><path d=\"M3 22V7h18v15M1 7l11-6 11 6M8 22V13a4 4 0 0 1 8 0v9M3 11h3m12 0h3M3 17h3m12 0h3M12 1v4\" fill=\"none\" stroke=\"currentColor\" stroke-width=\"1.55\" stroke-linecap=\"round\" stroke-linejoin=\"round\"/></symbol></defs>";
function cellKind(r:Run,p:number){
 const t=tileAt(p);return r.extraGeese?.includes(p)?'goose':r.extraMazes?.includes(p)?'maze':p===r.extraPrison?'prison':pawnOf(r)==='P05'&&p===35?'skeleton':t.kind;
}
function cellInfo(r:Run,p:number){
 const t=tileAt(p),kind=cellKind(r,p),glyph=kind==='standard'?t.sign??'stone':kind,s=r.seals[p];
 const details:Record<string,string>={standard:'Una casella normale: il suo Segno può attivare Piume e altri effetti.',goose:'Ripeti il movimento appena fatto e aumenta il moltiplicatore del 50% (salvo Regole speciali).',bridge:'Ottieni 30 punti base e vai alla casella 12.',inn:'Puoi proseguire oppure spendere lanci per ottenere Ducati o un bonus al moltiplicatore.',well:'Ricevi una sfida da completare con il prossimo lancio (ad esempio ottenere 7).',maze:'Torni indietro di 3 caselle e ottieni +4 al moltiplicatore.',prison:'Accetta un contratto oppure paga per uscire, se hai abbastanza Ducati.',skeleton:'Torni alla casella 1 e recuperi lanci. Puoi rinascere al massimo due volte per Giro.',garden:'Se hai abbastanza punti, puoi completare il Giro. Altrimenti il cancello ti respinge.'};
 return modal('Casella '+p+' · '+names[kind],'<div class="cell-inspect">'+(tileArt.has(glyph)?'<img class="inspect-painted-tile" src="./assets/tiles/'+glyph+'.webp" alt="Illustrazione della casella">':'')+'<div><strong>'+esc(kind==='standard'&&t.sign?signNames[t.sign]:names[kind])+'</strong><div class="codex-cell-value"><small>PUNTI BASE</small><strong>'+t.value+'</strong></div><p>'+esc(details[kind])+'</p></div></div>'+(s?'<div class="cell-inspect-seal">'+sealImage(s,'relic-thumb')+'<div><strong>'+esc(seal(s).name)+'</strong><p>'+esc(sealDescription(s))+'</p>'+(r.rule==='blackWax'&&p%2===0?'<p>Sigillo inattivo per la regola del Giro.</p>':'')+'</div></div>':'')+''+(kind!=='standard'&&miniatureArt.has(glyph)?'<div class="inspect-miniature-plate"><img src="./assets/miniatures/'+glyph+'.webp" alt="Studio artistico della miniatura"><span>Miniatura · '+esc(names[kind])+'</span></div>':'')+'<label for="inspect-position" class="mini codex-route-label">Esplora il percorso · '+p+' / 63</label><div class="codex-route-nav">'+btn('‹','inspect-prev',p<=1,'codex-route-prev')+'<select id="inspect-position">'+BOARD.map(t=>'<option value="'+t.position+'" '+(t.position===p?'selected':'')+'>'+t.position+' · '+esc(names[cellKind(r,t.position)])+'</option>').join('')+'</select>'+btn('›','inspect-next',p>=63,'codex-route-next')+'</div>'+btn('Chiudi','close-cell',false,'primary'));
}
function oddsModal(r:Run){
 const f=cachedForecast(r,selected);
 if(!f)return modal('Bussola tattica','<p>'+esc(rollBlock(r,selected)??'Seleziona i dadi disponibili per consultare gli esiti.')+'</p>'+btn('Chiudi','close-odds',false,'primary'));
 const rows=[['Oca attivata',f.goose],['Pozzo, Prigione, Labirinto o Scheletro',f.trap],...(r.contract?[['Contratto riuscito',f.contract] as const]:[]),['Giardino raggiunto',f.gate],['Ingresso nel Giardino',f.entry],['Sconfitta in questo lancio',f.loss]] as const;
 const combined=new Map<number,{settled:number;choice:number}>();
 for(const c of f.checkpoints){const v=combined.get(c.position)??{settled:0,choice:0};v[c.kind]+=c.count;combined.set(c.position,v);}
 const max=Math.max(0,...[...combined.values()].map(x=>x.settled+x.choice));
 const top=[...combined].filter(([,v])=>v.settled+v.choice===max).map(([p])=>p);
 const outcomes=[...combined].sort((a,b)=>a[0]-b[0]).map(([p,v])=>'<div class="odds-row'+(v.settled+v.choice===max?' odds-peak':'')+'" data-checkpoint="'+p+'" data-settled="'+v.settled+'" data-choice="'+v.choice+'"><strong>'+p+'</strong><span class="odds-bar tactical-bar"><i style="width:'+100*v.settled/f.total+'%"></i><i class="tactical-choice-bar" style="width:'+100*v.choice/f.total+'%"></i></span><span>'+probability(v.settled+v.choice,f.total)+'</span></div>').join('');
 const score=f.score?'<div class="tactical-score"><small>PUNTI DEL LANCIO · '+probability(f.settled,f.total)+' DI ESITI RISOLTI</small><strong>'+num(f.score.min)+(f.score.min===f.score.max?'':' – '+num(f.score.max))+'</strong><p class="mini">Intervallo dei soli esiti senza decisioni pendenti.</p></div>':'<p class="mini">I punti dipendono da una scelta: nessun intervallo risolto.</p>';
 return modal('Bussola tattica','<div class="tactical-forecast" data-tactical-forecast="checkpoint-v1" data-total="'+f.total+'" data-settled="'+f.settled+'" data-choice="'+f.choice+'" data-wild="'+f.wild+'"><div class="odds-overview"><div><small>SCENARI DEL LANCIO</small><strong>'+f.total+'</strong></div><div><small>CASSELLE PIÙ PROBABILI*</small><strong>'+esc(top.join(', ')||'—')+'</strong></div></div><div class="tactical-events">'+rows.map(([label,value])=>'<div class="tactical-event"><span>'+esc(label)+'</span><strong>'+eventRange(value)+'</strong></div>').join('')+'</div>'+score+'<h3>Arrivi e punti di scelta</h3><div class="tactical-legend"><span>■ Arrivo risolto</span><span>◆ Decisione sulla casella</span></div><div class="odds-list" aria-label="Distribuzione degli arrivi e delle scelte">'+(outcomes||'<p class="mini">Nessun arrivo calcolato prima della scelta del Jolly.</p>')+'</div>'+((f.wild||f.choice)?'<div class="tactical-conditional">'+(f.wild?'<p>Jolly da scegliere: <strong>'+probability(f.wild,f.total)+'</strong></p>':'')+(f.choice?'<p>Decisione lungo il percorso: <strong>'+probability(f.choice,f.total)+'</strong></p>':'')+'<p class="mini">Gli intervalli indicano il minimo confermato e il massimo teorico non escluso prima della scelta, non una previsione esatta dell’esito finale.</p></div>':'')+'<p class="mini">*Tra gli scenari senza Jolly irrisolto. Tiene conto di regole, Piume, Sigilli e incontri. Non anticipa i risultati casuali effettivi né la rottura del Vetro dopo il lancio.</p></div>'+btn('Chiudi','close-odds',false,'primary'));
}

const atlasDefs='<defs><radialGradient id="atlas-wood" cx="48%" cy="47%" r="75%"><stop stop-color="#544332"/><stop offset=".65" stop-color="#30271e"/><stop offset="1" stop-color="#1b1917"/></radialGradient><linearGradient id="atlas-brass" x2="0" y2="1"><stop stop-color="#e6c88c"/><stop offset=".47" stop-color="#947047"/><stop offset="1" stop-color="#5a402a"/></linearGradient><radialGradient id="atlas-halo"><stop stop-color="#ffebb0" stop-opacity=".85"/><stop offset="1" stop-color="#e8b650" stop-opacity="0"/></radialGradient><pattern id="atlas-grain" width="17" height="13" patternUnits="userSpaceOnUse"><path d="M0 4 Q8 2 17 4 M0 10 Q7 12 17 10" fill="none" stroke="#d6b883" stroke-opacity=".055" stroke-width=".6"/></pattern></defs>';
function board(r:Run,targets:number[]=[]){
 const mirror=r.challengeId==='C02',points=routePoints(mirror),route=routePath(points),progress=routePath(points.slice(0,r.position+1));
 const landscapeId='R0'+Math.min(8,Math.max(1,r.round)),landscape=landscapeArt.has(landscapeId)?landscapeId:landscapeArt.has('R01')?'R01':'';
 const joints=pavingJoints(points).map(j=>'<path class="paving-joint" d="M'+j.a.x+' '+j.a.y+' L'+j.b.x+' '+j.b.y+'"/>').join('');
 const arrows=points.slice(1).map((p,i)=>{if(i%6!==0)return '';const a=points[i],x=(p.x+a.x)/2,y=(p.y+a.y)/2,angle=Math.atan2(p.y-a.y,p.x-a.x)*180/Math.PI;return '<path class="atlas-arrow" d="M-2.8 -3 L2.8 0 -2.8 3" transform="translate('+x+' '+y+') rotate('+angle+')"/>';}).join('');
 const cells=BOARD.map(t=>{
  const kind=cellKind(r,t.position),p=boardPoint(t.position,mirror),token=pawnPoint(t.position,mirror);
  const active=t.position===r.position,possible=targets.includes(t.position),sealed=!!r.seals[t.position],front=threat(r.rule,r.rollNumber??0),danger=front!==null&&t.position<=front;
  const sign=kind==='standard'?t.sign:null,glyph=kind==='standard'?(sign??'stone'):kind,painted=tileArt.has(glyph),special=kind!=='standard',garden=kind==='garden';
  const miniature=special&&miniatureArt.has(glyph),miniSize=garden?39:kind==='goose'?25:32;
  const size=garden?32:special?28:23,inner=size-3,x=p.x-size/2,y=p.y-size/2,rx=size/2,clip='atlas-cell-'+t.position;
  const state=(active?' active':'')+(possible?' possible':'')+(sealed?' sealed':'')+(danger?' threatened':'')+(sealed&&r.rule==='blackWax'&&t.position%2===0?' dormant':'');
  const title=t.position+' · '+names[kind]+(sign?' · '+signNames[sign]:'')+(sealed?' · '+seal(r.seals[t.position]!).name:'');
  return '<g data-position="'+t.position+'" data-anchor="'+t.position+'" data-x="'+token.x+'" data-y="'+token.y+'" data-glyph="'+glyph+'" class="cell atlas-cell '+(special?'landmark ':'waypoint ')+(miniature?'miniature-cell ':'')+(sign??'')+(painted?' painted':'')+'"><title>'+esc(title)+'</title>'+
   '<rect class="atlas-hit" x="'+(p.x-15)+'" y="'+(p.y-15)+'" width="30" height="30" rx="15"/>'+
   (garden?'<circle class="garden-glow" cx="'+p.x+'" cy="'+(p.y-2)+'" r="31"/>':'')+
   '<rect class="tile '+kind+state+'" x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" rx="'+rx+'"/>'+
   (miniature?'<ellipse class="miniature-shadow" cx="'+p.x+'" cy="'+(p.y+5)+'" rx="'+(miniSize*.43)+'" ry="4"/><image class="landmark-miniature" href="./assets/miniatures/'+glyph+'.webp" x="'+(p.x-miniSize/2)+'" y="'+(p.y+5-miniSize)+'" width="'+miniSize+'" height="'+miniSize+'"/><ellipse class="miniature-ring'+state+'" cx="'+p.x+'" cy="'+(p.y+5)+'" rx="'+(miniSize*.46)+'" ry="4"/>':painted?'<clipPath id="'+clip+'"><rect x="'+(x+2)+'" y="'+(y+2)+'" width="'+inner+'" height="'+inner+'" rx="'+Math.max(3,rx-2)+'"/></clipPath><image class="tile-art" href="./assets/tiles/'+glyph+'.webp" x="'+(x+2)+'" y="'+(y+2)+'" width="'+inner+'" height="'+inner+'" preserveAspectRatio="xMidYMid slice" clip-path="url(#'+clip+')"/>':'<use class="tile-glyph" href="#glyph-'+glyph+'" x="'+(p.x-10)+'" y="'+(p.y-12)+'" width="20" height="20"/>')+
   '<rect class="tile-outline'+state+'" x="'+x+'" y="'+y+'" width="'+size+'" height="'+size+'" rx="'+rx+'"/>'+
   '<rect class="'+(painted?'tile-number-plate':'atlas-number-plate')+'" x="'+(p.x-10)+'" y="'+(p.y+1)+'" width="20" height="14" rx="7"/><text class="num" x="'+p.x+'" y="'+(p.y+12.1)+'" text-anchor="middle">'+t.position+'</text>'+
   (sealed?(sealArt.has(r.seals[t.position]!)?'<image class="seal-medallion'+(r.rule==='blackWax'&&t.position%2===0?' dormant-medallion':'')+'" href="./assets/seals/'+r.seals[t.position]+'.webp" x="'+(p.x+8)+'" y="'+(p.y+4)+'" width="14" height="14"/>':'<path class="seal-badge" d="M'+(p.x+15)+' '+(p.y+5)+'l5 5 -5 5 -5 -5z"/>'):'')+'</g>';
 }).join('');
 const start=points[0],token=pawnPoint(r.position,mirror);
 const pawnArt=portraitIds.has(pawnOf(r))?'<image class="pawn-art" href="./assets/pawns/'+pawnOf(r)+'.webp" x="-12" y="-13" width="24" height="24"/>':'<use class="pawn-glyph" href="#glyph-goose" x="-9" y="-9" width="18" height="18"/>';
 return '<svg class="board atlas-board '+(landscape?'scenic-board':'')+'" data-round="'+r.round+'" data-mirror="'+mirror+'" viewBox="0 0 '+BOARD_WIDTH+' '+BOARD_HEIGHT+'" data-current-position="'+r.position+'" role="img" aria-label="Percorso a spirale, posizione '+r.position+' di 63">'+boardDefs+atlasDefs+
 '<rect class="atlas-back" x="1" y="1" width="518" height="418" rx="12"/>'+(landscape?'<image class="atlas-landscape" href="./assets/landscapes/'+landscape+'.webp" x="3" y="3" width="514" height="414" preserveAspectRatio="xMidYMid slice"/><rect class="atlas-scenic-shade" x="3" y="3" width="460" height="359" rx="10"/>':'<rect x="3" y="3" width="460" height="359" rx="10" fill="url(#atlas-grain)"/>')+'<rect class="atlas-frame" x="5" y="5" width="510" height="410" rx="9"/><rect class="atlas-inner-frame" x="9" y="9" width="502" height="402" rx="6"/>'+
 '<g class="atlas-route" aria-hidden="true"><path class="route-shadow" d="'+route+'"/><path class="route-wall" transform="translate(0 3.5)" d="'+route+'"/><path class="route-edge" d="'+route+'"/><path class="route-bed" d="'+route+'"/>'+joints+'<path class="route-progress" d="'+progress+'"/>'+arrows+'</g>'+
 '<g data-anchor="0" data-x="'+start.x+'" data-y="'+start.y+'"><circle class="atlas-start" cx="'+start.x+'" cy="'+start.y+'" r="7"/><path class="atlas-start-mark" d="M'+(start.x-3)+' '+(start.y-3)+'l5 3 -5 3z"/></g>'+cells+
 '<g class="atlas-pawn" transform="translate('+token.x+' '+token.y+')" pointer-events="none"><circle class="pawn-rim" r="15"/><circle class="pawn-halo" r="12"/>'+pawnArt+'</g>'+
 '<g class="atlas-footer" aria-hidden="true"><text x="19" y="405">INGRESSO</text><text x="260" y="405" text-anchor="middle">✦  IL CAMMINO DEL VIANDANTE  ✦</text><text x="501" y="405" text-anchor="end">'+r.position+' / 63</text></g></svg>';
}
function diceGuide(r:Run|null){
 const live=r?Object.values(r.bag.dice).filter(d=>!r.bag.destroyed.includes(d.id)):[],counts=Object.fromEntries(Object.keys(mats).map(m=>[m,live.filter(d=>d.material===m).length]));
 return modal('Guida ai dadi','<div class="dice-guide"><p>Ogni dado ha sei facce. Tocca quelli che vuoi lanciare. I dadi usati tornano nel sacchetto quando finiscono quelli disponibili.</p><h3>Materiali</h3>'+Object.entries(MATERIAL_COPY).map(([m,description])=>'<div class="material-guide-row">'+dieArt(m,'material-guide-art')+'<div><strong>'+esc(mats[m as keyof typeof mats])+(r?' · '+counts[m]+' nel sacchetto e in mano':'')+'</strong><p>'+esc(description)+'</p></div></div>').join('')+'<h3>Facce speciali</h3>'+SPECIAL_FACE_COPY.map(([name,description])=>'<div class="special-face-row"><strong>'+esc(name)+'</strong><p>'+esc(description)+'</p></div>').join('')+'<h3>Cambiare i dadi</h3><p>Il Soffio rimette i dadi selezionati tra gli scarti e pesca dal sacchetto senza consumare un lancio. Se il sacchetto si esaurisce, gli scarti vengono mescolati: potresti ritrovare lo stesso dado. Conserva i Soffi per un contratto o un arrivo decisivo.</p></div>'+btn('Chiudi','close-dice-guide',false,'primary'));
}
function contractGuide(r:Run){
 const c=r.contract;if(!c)return '';
 const copy=CONTRACT_COPY[c],odds=contractOdds(r),relief=contractRelief(r);
 const analysis=odds.length?'<div class="contract-analysis" data-contract-analysis="exact-v1"><h3>Probabilità con i dadi disponibili</h3>'+odds.map((x,i)=>'<div class="contract-odds-row'+(i===0?' contract-best':'')+'"><span>'+esc(x.ids.map(id=>id+' · '+r.bag.dice[id].faces.map(face).join('/')).join(' + '))+'</span><strong>'+probability(x.success,x.total)+'</strong></div>').join('')+'<p class="mini">Ogni faccia ha lo stesso peso. Se esce un Jolly, scegli il valore che completa il contratto. Non include altri Talismani, inversioni o cambi di dadi.</p></div>':'';
 const fallback=r.phase==='prep'?'<div class="contract-relief" data-relief-allowed="'+relief.allowed+'"><p class="mini">'+esc(relief.reason)+'</p>'+(relief.allowed?btn('Rinuncia al contratto · nessun premio','waive-contract',false,'primary'):'')+'</div>':'';
 return modal('Il tuo prossimo obiettivo','<div class="effect-copy"><div class="effect-kicker">AL PROSSIMO LANCIO</div><p class="effect-main">'+esc(copy.goal)+'</p><p><strong>Premio:</strong> '+esc(copy.reward)+'</p><p><strong>Se fallisci:</strong> '+(pawnOf(r)==='P03'?'il Galeotto conserva i punti ottenuti.':'non guadagni punti in questo lancio.')+'</p><p class="mini">Un dado d’Avorio o la Chiave di Rame completano automaticamente il contratto. Altre Regole possono ridurre il premio.</p></div>'+analysis+fallback+btn('Ho capito','close-contract-guide',false,'primary'));
}
function currentPreview(r:Run){
 if(r.phase!=='prep')return {text:'Completa il lancio',targets:[] as number[],ready:false};
 if(!selected.length)return {text:r.prepBonus?.lock?'Includi il dado della Bussola':requiredDice(r)?'Seleziona esattamente due dadi.':'Scegli fino a '+selectionLimit(r)+' dadi. Con uno solo ottieni il bonus del dado singolo.',targets:[] as number[],ready:false};
 const f=cachedForecast(r,selected);
 if(!f)return {text:rollBlock(r,selected)??'Selezione non disponibile',targets:[] as number[],ready:false};
 return {text:compassSummary(r,f),targets:compassTargets(f),ready:true};
}

function sourceLabel(source:string){
 if(/^F(?:00[1-9]|0[1-7][0-9]|080)$/.test(source))return feather(source as FeatherId).name;
 if(/^S(?:0[1-9]|1[0-2])$/.test(source))return seal(source as SealId).name;
 if(/^T(?:0[1-9]|1[0-5])$/.test(source))return talisman(source).name;
 return ({goose:'Oca',bounce:'Rimbalzo',maze:'Labirinto',single:'Un solo dado',double:'Doppio',mira:'Un solo dado',glass:'Vetro',contract:'Contratto',zero:'Faccia zero',lead:'Piombo',inn:'Locanda',feather:'Faccia Piuma',wild:'Jolly',jade:'Giada',ivory:'Avorio',Becchino:'Resurrezioni del Becchino'} as Record<string,string>)[source]??'Altro bonus';
}
function showTurnFeedback(before:Run,after:Run){
 const f=turnFeedback(before,after),shell=app.querySelector('.shell');if(!f||!shell||showHome)return;
 sound(f.tier==='victory'?'victory':f.tier==='clear'?'clear':f.tier==='lost'?'loss':f.tier==='grand'||f.tier==='combo'?'combo':'score');
 // The final screen itself is the reward, never obscure its buttons with a second toast.
 if(after.phase==='won'||after.phase==='lost')return;
 shell.querySelector('.turn-feedback')?.remove();const node=document.createElement('div');node.className='turn-feedback feedback-polished reward-theatre feedback-'+f.tier;node.setAttribute('role','status');node.dataset.rewardArt='laureate-v1';
 const dramatic=['grand','clear','victory','combo'].includes(f.tier);
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const relics=activatedRelics(after.last),last=after.last!,encounters=encounterLog(last.events),coinChange=after.coins-before.coins,timing=rewardTiming(f.tier,encounters.length,relics.length,reduced),reached=before.score<after.target&&after.score>=after.target;node.style.setProperty('--reward-count',timing.count+'ms');node.style.setProperty('--reward-delay',timing.delay+'ms');
 node.innerHTML='<div class="reward-crest" aria-hidden="true">'+interfaceMedal(dramatic?'triumph':'feather')+'</div><div class="feedback-caption">'+esc(f.title)+'</div><strong data-reward-score>+'+num(f.points)+'</strong><div class="feedback-equation"><span class="reward-base">'+esc(cleanFactor(last.passi))+' base</span><span>×</span><span class="reward-factor">'+esc(cleanFactor(last.factor))+'</span></div><div class="feedback-tags">'+f.tags.map(t=>'<span>'+esc(t)+'</span>').join('')+'</div><div class="feedback-arrival">Casella '+after.position+' · '+esc(after.position===0?'Partenza':names[cellKind(after,after.position)])+'</div><div class="feedback-balance"><span>'+hudGlyph('turns')+after.turns+' lanci rimasti</span>'+(coinChange?'<span>'+hudGlyph('coins')+(coinChange>0?'+':'')+coinChange+' Ducati</span>':'')+'</div>'+(encounters.length?'<div class="feedback-encounters">'+encounters.slice(-3).map(e=>'<span>'+e.cell+' · '+esc(e.label)+'</span>').join('')+'</div>':'')+''+(relics.length?'<div class="feedback-relics">'+relics.slice(0,timing.visibleRelics).map((id,i)=>'<div class="feedback-relic" style="--reveal:'+(timing.relicStart+i*90)+'ms" title="'+esc(sourceLabel(id))+'" aria-label="'+esc(sourceLabel(id))+'">'+effectIcon(id)+'</div>').join('')+'<span>'+relics.length+' Piume e Sigilli attivati</span></div>':'')+''+(!reduced&&dramatic?'<div class="feedback-sparks" aria-hidden="true">'+Array.from({length:12},(_,i)=>'<i style="--angle:'+i*30+'deg;--delay:'+(i%3)*45+'ms"></i>').join('')+'</div>':'');
 shell.append(node);
 const counter=shell.querySelector<HTMLElement>('[data-round-score]'),progress=shell.querySelector<HTMLElement>('.stats .progress span'),score=node.querySelector<HTMLElement>('[data-reward-score]'),stats=shell.querySelector<HTMLElement>('.stats');
 // One count-up, driven only by the committed result. Screen readers get the final result,
 // not dozens of intermediate live announcements. The card never captures touches.
 node.setAttribute('aria-label',f.title+' · '+num(f.points)+' punti · '+after.turns+' lanci rimasti');
 if(!reduced){
  const started=performance.now();
  if(counter)counter.textContent=num(f.from);if(stats?.querySelector('.hud-goal'))updateObjectiveHUD(stats,f.from,after.target);if(score){score.textContent='+0';score.setAttribute('aria-hidden','true');}
  const tick=(now:number)=>{
   if(!node.isConnected)return;
   const p=rewardProgress(now-started,timing.delay,timing.count),value=countAt(f.from,f.to,p);
   if(counter?.isConnected)counter.textContent=num(value);
   if(score)score.textContent='+'+num(countAt(0n,f.points,p));
   if(stats?.isConnected&&stats.querySelector('.hud-goal'))updateObjectiveHUD(stats,value,after.target);
   else if(progress?.isConnected){const pct=objectiveStatus(value,after.target).percent;progress.style.width=pct+'%';progress.parentElement?.setAttribute('aria-valuenow',String(pct));}
   if(p<1)requestAnimationFrame(tick);
   else{node.dataset.rewardSettled='true';stats?.classList.add('reward-settled');if(reached)stats?.classList.add('reward-threshold');}
  };requestAnimationFrame(tick);
 }else node.dataset.rewardSettled='true';
 setTimeout(()=>{node.remove();stats?.classList.remove('reward-settled','reward-threshold');},timing.hold);
}
function cleanFactor(x:string){return formatFactor(x).replace(/,00$/,'').replace(/(,\d)0$/,'$1');}
function effectIcon(source:string){
 if(/^F\d{3}$/.test(source))return featherImage(source as FeatherId,'factor-icon');
 if(/^S\d{2}$/.test(source))return sealImage(source as SealId,'factor-icon');
 return '';
}
function effectRow(source:string,detail:string,after=''){
 return '<div class="factor-row">'+effectIcon(source)+'<div class="factor-copy"><strong>'+esc(sourceLabel(source))+'</strong><span>'+esc(detail)+'</span></div>'+(after?'<strong class="factor-after">'+esc(after)+'</strong>':'')+'</div>';
}
function turnBreakdown(r:Run){
 const l=r.last;if(!l)return '';
 const trace=traceOf(l);
 const factorRows=trace.filter(x=>x.amount===undefined||x.amount!==(x.op==='add'?'0/1':'1/1')).map(x=>effectRow(x.source,x.amount?(x.op==='add'?'+':'×')+cleanFactor(x.amount)+' al moltiplicatore':'Moltiplicatore dopo il bonus','×'+cleanFactor(x.factor))).join('');
 const pointsRows=(l.relicTrace??[]).map(x=>{const parts=[];if(x.points!=='0')parts.push('+'+num(BigInt(x.points))+' punti base');if(x.valueMultiplier!=='1/1')parts.push('Valore casella ×'+cleanFactor(x.valueMultiplier));if(!l.defeated&&x.coins)parts.push('Genera '+x.coins+' Ducati prima dei limiti');if(!l.defeated&&x.futureFactor)parts.push('+'+x.futureFactor+' al moltiplicatore dei prossimi lanci');if(x.recover&&!l.defeated)parts.push('Recupera il primo dado se non si rompe');return parts.length?effectRow(x.source,parts.join(' · ')):'';}).join('');
 const sealRows=(l.sealTrace??[]).map(x=>{const parts=[];if(x.points!=='0')parts.push('+'+num(BigInt(x.points))+' punti base');if(x.coins)parts.push('+'+x.coins+' Ducati');if(x.turns)parts.push('+'+x.turns+' lanci');if(x.source==='S04')parts.push('Raddoppia il valore della casella finale');return effectRow(x.source,'Casella '+x.position+' · '+parts.join(' · '));}).join('');
 const growth=(l.growthTrace??[]).map(x=>effectRow(x.source,'Bonus permanente aumentato · '+(featherProgress(r,x.source)??'Vale dai prossimi lanci'))).join('');
 const changes=(l.settlementTrace??[]).map(x=>effectRow(x.source,({broken:'Un dado di Vetro si è rotto.',protected:'Il Sale ha salvato un dado di Vetro.',upgraded:'Una faccia del dado è aumentata di 1.',seal:'Installato un nuovo Sigillo Oca di Legno.'} as Record<string,string>)[x.detail]??'Effetto applicato')).join('');
 const section=(title:string,rows:string)=>rows?'<h3 class="audit-heading">'+title+'</h3>'+rows:'';
 const extra=pointsRows||sealRows||growth||changes,visits=encounterLog(l.events);const journeyRows=visits.length?'<section class="turn-journey-log"><h3 class="audit-heading">Caselle speciali e passaggi</h3>'+visits.map(e=>'<div class="journey-log-row"><strong>'+e.cell+' · '+esc(e.label)+'</strong><span>'+esc(CUE_DETAIL[e.cue])+'</span></div>').join('')+'</section>':'';
 return modal('Perché hai fatto questi punti','<div class="turn-equation"><div><small>PUNTI BASE</small><strong>'+esc(cleanFactor(l.passi))+'</strong></div><span>×</span><div><small>MOLTIPLICATORE</small><strong>'+esc(cleanFactor(l.factor))+'</strong></div><span>=</span><div><small>PUNTI</small><strong>'+num(l.score)+'</strong></div></div><p class="mini">'+(l.score===0n?'Nessun punto ottenuto: una penalità o il punteggio base può aver azzerato il risultato.':'I bonus + aumentano il moltiplicatore; quelli × lo moltiplicano. L’ordine conta.')+'</p><div class="factor-trace audit-trace">'+journeyRows+section('Come cresce il moltiplicatore',factorRows)+section('Altri bonus delle Piume',pointsRows)+((l.relicCoinsGranted??0)>0?'<p class="mini">Ducati effettivamente ricevuti dalle Piume: '+l.relicCoinsGranted+'</p>':'')+section('Bonus dei Sigilli',sealRows)+section('Piume che diventano più forti',growth)+section('Cambiamenti ai dadi e al tabellone',changes)+(!factorRows&&!extra?'<p class="mini">Nessun bonus registrato per questo lancio.</p>':'')+(!l.relicTrace?'<p class="mini">Questo lancio precede il nuovo riepilogo: alcuni effetti non sono disponibili.</p>':'')+'</div><p class="mini">Il risultato finale include le penalità del Giro. I contributi non sono quote separate del punteggio finale.</p>'+btn('Chiudi','close-turn-detail',false,'primary'));
}
function stats(r:Run){
 const pct=Number((r.score>=r.target?100n:r.score*100n/r.target));
 return '<div class="stats"><div class="stat"><small>Punti · Giro '+r.round+(r.mode==='endless'?' · Endless':'/'+maxRounds(r))+'</small><strong data-round-score>'+num(r.score)+'</strong><span class="mini"> / '+num(r.target)+'</span><div class="progress"><span style="width:'+pct+'%"></span></div></div><div class="stat"><small>Lanci</small><strong>'+r.turns+'</strong></div><div class="stat"><small>Ducati</small><strong>'+r.coins+'</strong></div></div>';
}
const rarityName={C:'Comune',U:'Non comune',R:'Rara',L:'Leggendaria'};
function featherImage(id:FeatherId,cls:string){return featherArt.has(id)?'<img class="'+cls+'" src="./assets/feathers/'+id+'.webp" alt="" draggable="false">':'<span class="'+cls+' relic-fallback" aria-hidden="true">✦</span>';}
function feathers(r:Run){
 return '<div class="feathers inventory-rack"><span class="rack-label">Piume<br><strong>'+r.feathers.length+'/'+featherSlots(pawnOf(r))+'</strong></span><div class="rack-slots" style="--slots:'+featherSlots(pawnOf(r))+'">'+Array.from({length:featherSlots(pawnOf(r))},(_,i)=>{const id=r.feathers[i],active=id&&activatedRelics(r.last).includes(id);return id?'<button class="feather relic-chip rarity-'+feather(id).rarity+(active?' relic-triggered':'')+'" data-action="feather:'+id+'" aria-label="'+esc(feather(id).name)+' · slot '+(i+1)+'">'+featherImage(id,'relic-thumb')+(active?'<span class="relic-trigger-mark" aria-label="Attivata nell’ultimo lancio">✦</span>':'')+'<small>'+String(i+1)+'</small></button>':'<span class="rack-empty" aria-label="Slot vuoto '+(i+1)+'">'+(i+1)+'</span>';}).join('')+'</div></div>';
}
function buildGuideView(r:Run,id:FeatherId){
 const g=buildGuide(r,id),p=g.purchase;
 return '<details class="build-guide"><summary>Strategia · '+esc(g.family.name)+(g.related.length?' · '+g.related.length+' sinergie possibili':'')+'</summary><p>'+esc(g.family.tip)+'</p>'+(g.specific?'<p>'+esc(g.specific)+'</p>':'')+'<p class="build-fit" data-fit="'+g.fit.state+'">'+esc(g.fit.message)+'</p>'+g.related.map(x=>'<p class="build-link"><b>'+esc(feather(x.id).name)+'</b> · '+esc(x.why)+'</p>').join('')+(p?'<p class="build-budget">Costo: '+p.price+' Ducati'+(p.after===null?'':' · Saldo dopo: '+p.after)+(p.blocked?' · '+esc(p.blocked):'')+'</p>':'')+'</details>';
}
function exchangeModal(r:Run,id:FeatherId){
 const offers=exchangeGuide(r,id),pick=offers.find(x=>x.outgoing===exchangeOut),f=feather(id);
 const candidates=offers.map(x=>'<button class="exchange-candidate '+(x.outgoing===exchangeOut?'selected':'')+'" data-action="exchange-select:'+x.outgoing+'" aria-pressed="'+(x.outgoing===exchangeOut)+'" '+(x.valid?'':'disabled')+'>'+featherImage(x.outgoing,'exchange-thumb')+'<span><b>'+esc(feather(x.outgoing).name)+'</b><small>Rimborso '+x.refund+' · '+(x.valid?'saldo '+x.after:'Ducati insufficienti')+'</small></span></button>').join('');
 const links=(a:typeof offers[number]['lost'])=>a.length?a.map(x=>esc(feather(x.id).name)).join(' · '):'Nessuna relazione catalogata';
 const details=pick?'<div class="exchange-summary"><b>Saldo dopo: '+pick.after+' Ducati</b><p>Perdi: '+esc(feather(pick.outgoing).name)+' (vendita definitiva).</p><p>Sinergie perse: '+links(pick.lost)+'</p><p>Sinergie ottenute: '+links(pick.gained)+'</p>'+(pick.incomingFit?'<p class="build-fit" data-fit="'+pick.incomingFit.state+'">Nuova Piuma: '+esc(pick.incomingFit.message)+'</p>':'')+'<p>Piuma rimossa: '+esc(pick.outgoingFit.message)+'</p>'+(pick.counter?'<p>Progressi persi: '+pick.counter+'</p>':'')+(pick.capacityLost?'<p>Perdi il terzo dado selezionabile e il quarto spazio del vassoio.</p>':'')+'<p>La nuova Piuma va in fondo all’ordine degli effetti.</p></div>':'<p class="mini">Scegli quale Piuma sostituire. Nessun acquisto finché non confermi.</p>';
 return modal('Scambia Piuma','<div class="exchange-incoming">'+featherImage(id,'exchange-thumb')+'<div><b>'+esc(f.name)+'</b><p>'+esc(FEATHER_COPY[id][0])+'</p><small>Costo '+merchandisePrice(r,f.price)+' Ducati</small></div></div><div class="exchange-options">'+candidates+'</div>'+details+'<div class="exchange-actions">'+btn('Annulla','exchange-cancel')+btn('Conferma scambio','exchange-confirm',!pick?.valid,'primary')+'</div>');
}
function featherModal(r:Run,id:FeatherId){
 const f=feather(id),i=r.feathers.indexOf(id),canMove=['prep','roundWon'].includes(r.phase);
 return '<div class="modal"><section class="panel relic-detail rarity-'+f.rarity+'" role="dialog" aria-modal="true" aria-label="'+esc(f.name)+'">'+featherImage(id,'relic-hero')+'<div class="rarity">'+rarityName[f.rarity]+'</div><h2>'+esc(f.name)+'</h2><div class="effect-copy"><div class="effect-kicker">COSA FA</div><p class="effect-main">'+esc(FEATHER_COPY[id][0])+'</p>'+(FEATHER_COPY[id][1]?'<p class="effect-detail">'+esc(FEATHER_COPY[id][1]!)+'</p>':'')+(featherProgress(r,id)?'<div class="effect-progress">'+esc(featherProgress(r,id)!)+'</div>':'')+'</div>'+buildGuideView(r,id)+(i>=0?'<p class="mini">Posizione '+(i+1)+' · L’ordine conta: metti i bonus + prima dei bonus × per ottenere spesso più punti.</p><div class="relic-move">'+btn('← Sposta','relic-left:'+id,!canMove||i===0)+btn('Sposta →','relic-right:'+id,!canMove||i===r.feathers.length-1)+'</div>':'')+(r.phase==='roundWon'&&i>=0?btn('Vendi Piuma','sell:'+id,false,'danger'):'')+btn('Chiudi','close-feather',false,'primary')+'</section></div>';
}
function modal(title:string,html:string){return '<div class="modal"><section class="panel" role="dialog" aria-modal="true" aria-label="'+esc(title)+'"><h2>'+esc(title)+'</h2>'+html+'</section></div>';}
function helpModal(){return modal('Come si gioca','<div class="plain-help"><h3>1. Raggiungi il Giardino</h3><p>Ottieni i punti richiesti e arriva alla casella 63 prima di finire i lanci. Se non hai abbastanza punti, il cancello ti respinge.</p><h3>2. Lancia e fai punti</h3><p>Un dado da solo dà +2 al moltiplicatore. Due numeri uguali danno +3. Fermarti su un’Oca ripete il movimento e aumenta il moltiplicatore.</p><div class="score-example"><strong>100 punti base × 3 = 300 punti</strong><small>I punti base arrivano dal percorso, dalla casella finale e dai bonus. Il moltiplicatore li rende più preziosi. +2 e ×2 non sono la stessa cosa!</small></div><h3>3. Diventa più forte</h3><p>Le Piume danno bonus a ogni lancio in cui si verifica la loro condizione. I Sigilli modificano le caselle. I Talismani si usano una volta sola. Nella Forgia puoi modificare i dadi.</p><p class="mini">Le caselle illuminate mostrano dove puoi arrivare con il primo movimento, prima dei salti e dei rimbalzi.</p></div>'+btn('Guida ai dadi','dice-guide')+btn('Tutorial interattivo','tutorial-start')+btn('Suono e musica','audio-settings')+(threeMode?btn('Qualità grafica','graphics-settings'):'')+btn('Torna al gioco','help',false,'primary'));}
function sealImage(id:SealId,cls:string){return sealArt.has(id)?'<img class="'+cls+'" src="./assets/seals/'+id+'.webp" alt="" draggable="false">':'<span class="'+cls+' seal-fallback" aria-hidden="true">◆</span>';}
function sealPlacementView(r:Run,id:SealId,p:number){
 const g=sealPlacement(r,id,p);if(!g)return '';
 return '<div class="seal-placement-title"><strong>Casella '+g.position+' · '+esc(g.label)+'</strong><span>Saldo dopo: '+(g.balance===null?'insufficiente':g.balance+' Ducati')+'</span></div>'+(g.nextWax?'<p class="seal-wax-warning">Prossimo Giro: Ceralacca nera disattiva i Sigilli pari (salvo eccezioni).</p>':'')+'<p>'+esc(g.trigger)+'</p>'+(g.specific?'<p>'+esc(g.specific)+'</p>':'')+(g.nearby.length?'<p>Sigilli vicini sul percorso: '+g.nearby.map(n=>n.position+' · '+esc(n.name)).join(', ')+'</p>':'')+(g.related.length?'<p>Piume pertinenti: '+g.related.map(esc).join(', ')+'</p>':'');
}
function sealInstaller(r:Run,id:SealId,targetOptions:string){
 const cells=BOARD.filter(t=>standardCell(r,t.position)&&!r.seals[t.position]);
 const initial=cells[0]?.position;
 const map=BOARD.map(t=>{
  const visual=r.challengeId==='C02'?BOARD[63-t.position]:t;
  const valid=standardCell(r,t.position)&&!r.seals[t.position],selected=t.position===initial;
  return '<button class="seal-map-cell '+(valid?'eligible':'unavailable')+(valid&&suppressedNext(r,t.position)?' wax-next':'')+(r.seals[t.position]?' engraved':'')+(selected?' chosen':'')+'" style="grid-column:'+(visual.x+1)+';grid-row:'+(visual.y+1)+'" data-action="seal-cell:'+t.position+'" aria-label="Casella '+t.position+(valid?' · '+esc(logicalKind(r,t.position))+(suppressedNext(r,t.position)?' · inattivo nel prossimo Giro':''):' non disponibile')+'" aria-pressed="'+selected+'" '+(valid?'':'disabled')+'>'+t.position+(r.seals[t.position]?'<span class="seal-map-mark" aria-hidden="true">◆</span>':'')+'</button>';
 }).join('');
 return '<div class="modal"><section class="panel seal-install" role="dialog" aria-modal="true" aria-label="Installa '+esc(seal(id).name)+'"><div class="seal-install-head">'+sealImage(id,'seal-install-art')+'<div><h2>'+esc(seal(id).name)+'</h2><p>'+esc(sealDescription(id))+'</p></div></div><p class="mini">Scegli una casella libera. ◆ = Sigillo installato'+(upcomingRule(r)==='blackWax'?' · tratteggio = inattivo nel prossimo Giro':'')+'.</p><div class="seal-map" aria-label="Mappa di installazione">'+map+'</div><label class="mini" for="seal-target">Casella selezionata</label><select id="seal-target" aria-label="Casella">'+targetOptions+'</select><div class="seal-placement" aria-live="polite">'+(initial?sealPlacementView(r,id,initial):'')+'</div><div class="seal-install-actions">'+btn('Annulla','cancel-seal')+btn('Installa · '+sealCost(r,seal(id).price),'confirm-seal',!cells.length||r.coins<sealCost(r,seal(id).price),'primary')+'</div></section></div>';
}
function bindForgePreview(){
 const host=app.querySelector<HTMLElement>('.forge-3d-stage');if(!host||!run||run.phase!=='roundWon'||!run.shop||showHome||shopTab!=='forge')return;
 const id=host.dataset.die!,die=run.bag.dice[id];if(!die||new URLSearchParams(location.search).get('dice')==='flat')return;
 const stamp=diceEpoch,index=forgeMode==='face'?forgeIndex:0,faces=[...die.faces];if(forgeMode==='face')faces[index]=run.shop.faceOffers[forgeOffer];
 const material=forgeMode==='material'?run.shop.materialOffers[forgeMat]:die.material;
 const data=[{id,faces,index,material}];
 void import('./dice-scene.js?v=0531').then(m=>{if(stamp!==diceEpoch||!host.isConnected)return;diceScene=m.mountDice(host,data,false,()=>{if(host.isConnected&&host.dataset.diceSettled==='true')host.classList.add('forge-rendered');},()=>{});}).catch(()=>{});
}
function forgeGuideView(r:Run,id:string,change:Parameters<typeof forgeComparison>[2],label:string){
 const g=forgeComparison(r,id,change);if(!g)return '';
 const pct=(n:number)=>new Intl.NumberFormat('it-IT',{maximumFractionDigits:1}).format(n/36*100)+'%';
 const odds=(o:{certain:number;possible:number})=>pct(o.certain)+(o.certain===o.possible?'':'–'+pct(o.possible));
 return '<details class="forge-guide"><summary>'+esc(label)+' · Probabilità e build</summary><div class="forge-guide-body"><p>Due dadi selezionati insieme, prima di modificatori o talismani. Il Jolly crea un intervallo di possibilità, non una probabilità casuale.</p><div class="forge-odds-table"><b>Con dado</b><b>Prima</b><b>Dopo</b>'+g.pairs.map(p=>'<span>'+esc(p.id)+'</span><span>'+odds(p.before)+'</span><strong>'+odds(p.after)+'</strong>').join('')+'</div><p>Facce 1–3: '+g.before.short+'/6 → '+g.after.short+'/6 · Negative: '+g.before.negative+'/6 → '+g.after.negative+'/6 · Speciali: '+g.before.special+'/6 → '+g.after.special+'/6.</p>'+(g.related.length?'<p>Piume da considerare: '+g.related.map(f=>esc(f.name)).join(', ')+'. Controlla le singole condizioni.</p>':'')+'<p>Costo: '+g.price+' Ducati'+(g.balance===null?' · Saldo insufficiente':' · Saldo dopo: '+g.balance)+'.</p></div></details>';
}
function forgeView(r:Run){
 const s=r.shop!,available=Object.keys(r.bag.dice).filter(id=>!r.bag.destroyed.includes(id)&&!r.bag.dice[id].loan);
 const id=available.includes(forgeDie)?forgeDie:available[0],die=id?r.bag.dice[id]:undefined,price=merchandisePrice(r,5);
 const blocked=s.forged||(r.challengeId==='C13'&&(r.forgeCount??0)>=1)||r.coins<price;
 const tabs=([['face','Incidi'],['material','Materiale'],['buy','Nuovo'],['destroy','Rimuovi']] as const).map(([k,label])=>btn(label,'forge-mode:'+k,false,forgeMode===k?'forge-mode current':'forge-mode')).join('');
 const diceSelect='<label class="forge-label" for="forge-die">Dado da modificare</label><select id="forge-die" aria-label="Dado">'+available.map(k=>'<option value="'+k+'" '+(k===id?'selected':'')+'>'+k+' · '+mats[r.bag.dice[k].material]+' · '+r.bag.dice[k].faces.map(face).join('/')+'</option>').join('')+'</select>';
 const faces=die?'<div class="forge-preview"><div class="forge-3d-stage" data-die="'+esc(die.id)+'" aria-label="Anteprima tridimensionale del dado dopo la modifica">'+dieArt(die.material,'forge-die-art')+'</div><div class="forge-preview-copy"><div class="forge-preview-kicker">'+(forgeMode==='face'||forgeMode==='material'?'ANTEPRIMA MODIFICA':'DADO ATTUALE')+'</div><strong>'+esc(mats[die.material])+' · '+esc(die.id)+'</strong><div class="forge-faces">'+die.faces.map((v,i)=>'<button data-action="forge-index:'+i+'" class="forge-face-chip '+(i===forgeIndex&&forgeMode==='face'?'current':'')+'" aria-label="Faccia '+(i+1)+': '+esc(face(v))+'" aria-pressed="'+(i===forgeIndex&&forgeMode==='face')+'" '+(forgeMode!=='face'?'disabled':'')+'>'+esc(face(v))+'</button>').join('')+'</div></div></div>':'';
 let editor='';
 if(forgeMode==='face'){
  editor=diceSelect+faces+'<div class="forge-fields"><label>Faccia<select id="forge-index" aria-label="Faccia">'+Array.from({length:6},(_,i)=>'<option value="'+i+'" '+(i===forgeIndex?'selected':'')+'>'+(i+1)+'</option>').join('')+'</select></label><label>Nuovo valore<select id="forge-face" aria-label="Nuovo valore">'+s.faceOffers.map((v,i)=>'<option value="'+i+'" '+(i===forgeOffer?'selected':'')+'>'+esc(face(v))+'</option>').join('')+'</select></label></div>'+(die?forgeGuideView(r,die.id,{kind:'face',index:forgeIndex,face:s.faceOffers[forgeOffer]},face(die.faces[forgeIndex])+' → '+face(s.faceOffers[forgeOffer])):'<p class="forge-change">Nessun dado disponibile</p>')+btn('Incidi · '+price+' Ducati','forge-face',blocked||!die||die.faces[forgeIndex]===s.faceOffers[forgeOffer],'primary');
 }else if(forgeMode==='material'){
  editor=diceSelect+faces+'<label class="forge-label" for="forge-material">Nuovo materiale</label><select id="forge-material" aria-label="Materiale">'+s.materialOffers.map((m,i)=>'<option value="'+i+'" '+(i===forgeMat?'selected':'')+'>'+mats[m]+'</option>').join('')+'</select><div class="forge-material-preview">'+dieArt(s.materialOffers[forgeMat],'forge-material-art')+'<strong>'+esc(mats[s.materialOffers[forgeMat]])+'</strong></div><p class="material-explanation">'+esc(MATERIAL_COPY[s.materialOffers[forgeMat]])+'</p>'+(die?forgeGuideView(r,die.id,{kind:'material',material:s.materialOffers[forgeMat]},'Analisi materiale'):'')+btn('Cambia materiale · '+price,'forge-material',blocked||!die||die.material===s.materialOffers[forgeMat],'primary');
 }else if(forgeMode==='buy'){
  editor='<div class="forge-buy-grid">'+([['classic','Classico','1 · 2 · 3 · 4 · 5 · 6'],['short','Corto','1 · 1 · 2 · 2 · 3 · 3'],['long','Lungo','4 · 4 · 5 · 5 · 6 · 6']] as const).map(([k,label,values])=>'<article>'+dieArt('wood','forge-buy-art')+'<strong>'+label+'</strong><small>'+values+'</small>'+btn('Compra · '+price,'forge-buy:'+k,blocked||available.length>=12,'primary')+'</article>').join('')+'</div>';
 }else{
  editor=diceSelect+faces+'<p class="mini">Rimozione permanente. Devi conservare almeno due dadi.</p>'+btn('Distruggi · '+price+' Ducati','forge-destroy',blocked||!die||available.length<=2,'danger');
 }
 return '<div class="forge-workbench"><div class="forge-heading"><div class="forge-workshop-title"><span>OFFICINA</span><strong>Banco del Fabbro</strong></div><span>'+available.length+'/12 dadi · '+(s.forged?'Operazione esaurita':price+' Ducati / operazione')+'</span></div><nav class="forge-modes" aria-label="Operazione di Forgia">'+tabs+'</nav><div class="forge-editor">'+editor+'</div>'+(blocked?'<p class="mini forge-blocked">'+(s.forged?'Hai già utilizzato la Forgia in questa Bottega.':r.challengeId==='C13'&&(r.forgeCount??0)>=1?'Limite della sfida raggiunto.':'Ducati insufficienti.')+'</p>':'')+'</div>';
}
/** The epilogue is a real summary of the saved run, not a second reward system. */
function endingView(r:Run){
 const s=journeySummary(r),id='R0'+Math.min(8,Math.max(1,r.round)),landscape=landscapeArt.has(id)?'<img class="ending-landscape" src="./assets/landscapes/'+id+'.webp" alt="" draggable="false">':'';
 const chapter=s.won?'Il Giardino è tuo':'Il sentiero si interrompe',subtitle=s.won?'La spirale custodirà il tuo nome.':'Ogni viaggio lascia una traccia nel Libro.';
 const count=s.cleared+(r.mode==='endless'?'':' / '+maxRounds(r)),stat=(label:string,value:string)=>'<div class="epilogue-stat"><small>'+esc(label)+'</small><strong>'+esc(value)+'</strong></div>';
 const milestones=r.mode==='endless'?Math.min(8,Math.max(1,r.completed.length+(!s.won?1:0))):maxRounds(r);
 const trail=Array.from({length:milestones},(_,i)=>'<i class="'+(i<s.cleared?'cleared':i===s.cleared&&!s.won?'stopped':'')+'" aria-hidden="true"></i>').join('');
 const metrics=[s.doubles===null?'':stat('Doppi',String(s.doubles)),s.contracts===null?'':stat('Contratti riusciti',String(s.contracts)),s.resets===null?'':stat('Resurrezioni',String(s.resets))].join('');
 return '<section class="landing run-ending triumph-ending '+(s.won?'ending-win':'ending-loss')+'" data-ending-art="triumph-v1"><div class="ending-art">'+landscape+'<div class="ending-art-shade"></div>'+portrait(pawnOf(r),'ending-portrait')+'<div class="ending-medallion" aria-hidden="true">'+interfaceMedal(s.won?'triumph':'memory')+'</div><div class="ending-art-caption">'+esc(pawn(pawnOf(r)).name)+' · '+esc(artForRound(r.round).name)+'</div></div><div class="epilogue-title"><span class="eyebrow">'+(s.won?'VIAGGIO COMPLETATO':'FINE DEL VIAGGIO')+'</span><h1>'+chapter+'</h1><p>'+subtitle+'</p></div><div class="epilogue-record"><div class="epilogue-total"><small>PUNTI DEL VIAGGIO</small><strong data-journey-total>'+num(s.total)+'</strong></div><div class="epilogue-trail" aria-label="'+s.cleared+' Giri completati">'+trail+'</div><div class="epilogue-stats">'+stat('Giri completati',count)+stat(s.won?'Miglior Giro':'Casella finale',s.won?num(s.best):String(s.position))+stat('Ducati rimasti',String(s.coins))+(!s.won?stat('Punti del Giro interrotto',num(s.unfinished)):'')+metrics+'</div></div><div class="epilogue-actions">'+(r.last?btn('Ultimo lancio · +'+num(r.last.score),'turn-detail'): '')+storyTeaser(r)+((r.mode??'classic')==='classic'&&r.phase==='won'&&r.round===8?btn('Prosegui in Endless','endless',false,'primary'):'')+btn('Nuova partita','new',false,'primary')+'<details class="epilogue-inventory"><summary>Le Piume del viaggio</summary>'+feathers(r)+'</details></div></section>';
}
function renewalModal(r:Run){
 const g=renewalGuide(r);if(!g)return '';
 return modal('Rinnova le offerte','<div class="renewal-guide"><div class="renewal-budget"><div><small>COSTO</small><strong>'+g.cost+' Ducati</strong></div><div><small>SALDO DOPO</small><strong>'+(g.balance===null?'Insufficiente':g.balance+' Ducati')+'</strong></div></div><p>Sostituisci tutte le offerte non acquistate: '+g.feathers+' Piume, '+g.seals+' Sigilli, '+g.talismans+' Talismani e le proposte della Forgia.</p><p>Le Piume e gli oggetti già acquistati restano tuoi. '+(g.forged?'La Forgia rimane esaurita.':'La Forgia resta disponibile.')+'</p>'+(g.freeSlots===0?'<p class="renewal-note">Non hai slot liberi per nuove Piume. Dovrai venderne una per acquistarne altre.</p>':'')+'<p class="mini">Le nuove offerte sono casuali. Il rinnovo successivo costerà '+g.nextCost+' Ducati.</p></div><div class="seal-install-actions">'+btn('Annulla','cancel-renewal')+btn('Rinnova · '+g.cost,'confirm-renewal',g.balance===null,'primary')+'</div>');
}
function journeyView(r:Run){
 const g=journeyGuide(r),n=g.next,b=g.build;
 const pct=g.growthBps===null?'':new Intl.NumberFormat('it-IT',{maximumFractionDigits:1,signDisplay:'always'}).format(Number(g.growthBps)/100)+'%';
 const cells=r.mode==='endless'?Array.from({length:Math.min(8,r.round+1)},(_,i)=>Math.max(1,r.round-6)+i):Array.from({length:g.total},(_,i)=>i+1);
 return '<div class="journey-overview"><div class="journey-steps" aria-label="Progressione dei Giri">'+cells.map(i=>'<div class="journey-step '+(i<=g.completed?'complete':i===n?.round?'next':'future')+'"><b>'+i+'</b><small>'+(i<=g.completed?'✓':i===n?.round?'Ora':'·')+'</small></div>').join('')+'</div>'+(n?'<div class="journey-next"><div><small>SOGLIA PROSSIMO GIRO</small><strong>'+num(n.target)+'</strong><span>'+esc(pct)+' rispetto al Giro '+r.round+'</span></div><div><small>LANCI INIZIALI</small><strong>'+n.turns+'</strong><span>'+esc(g.nextKind??'')+'</span></div></div>':'')+'<div class="journey-resources"><span>Piume <b>'+b.feathers+'/'+b.featherSlots+'</b></span><span>Sigilli <b>'+b.seals+'</b></span><span>Talismani <b>'+b.talismans+'/'+b.talismanSlots+'</b></span><span>Dadi speciali <b>'+b.specialDice+'/'+b.dice+'</b></span><span>Ducati <b>'+b.coins+'</b></span></div>'+(g.milestones.length?'<div class="journey-milestones">'+g.milestones.map(m=>'<span>Giro '+m.round+' · +'+m.reward+' Ducati <b>'+(m.claimed?'Ricevuti':'Da conquistare')+'</b></span>').join('')+'</div>':'')+'<details class="journey-history"><summary>Risultati dei Giri completati</summary>'+g.history.slice(-8).map(x=>'<div><span>Giro '+x.round+'</span><strong>'+num(x.score)+'</strong></div>').join('')+'</details></div>';
}
function shopView(r:Run){
 const s=r.shop!;
 const targetOptions=BOARD.filter(t=>standardCell(r,t.position)&&!r.seals[t.position]).map(t=>'<option value="'+t.position+'">'+t.position+' · '+(t.sign?signNames[t.sign]:'Sentiero')+'</option>').join('');
 const empty='<div class="shop-empty"><span aria-hidden="true">✦</span><strong>Offerte esaurite</strong><p>Rinnova le offerte oppure prosegui il viaggio.</p></div>';
 const talOffers=(s.talismans??[]).map(id=>{const f=talisman(id),price=merchandisePrice(r,f.price);return '<article class="offer talisman-card shop-feature">'+talismanImage(id,'talisman-card-art')+'<div class="talisman-card-copy"><div class="eyebrow">'+talismanTiming(id)+' · MONOUSO</div><strong>'+esc(f.name)+'</strong><p>'+esc(talismanDescription(id))+'</p>'+btn('Compra · '+price,'buy-tal:'+id,r.coins<price||(r.talismans??[]).length>=talismanCapacity(r),'primary')+'</div></article>';}).join('');
 const paged=s.feathers.length>2,visibleOffers=paged?(extraPage?s.feathers.slice(2):s.feathers.slice(0,2)):s.feathers;
 const offerPager=paged?'<nav class="offer-pager" aria-label="Offerte Piume">'+btn('Offerte · 2','offer-page:base',false,extraPage?'':'current')+btn('Terza offerta · 1','offer-page:extra',false,extraPage?'current':'')+'</nav>':'';
 const offers=visibleOffers.map(id=>{const f=feather(id),price=merchandisePrice(r,f.price);return '<article class="offer relic-card rarity-'+f.rarity+'"><button class="relic-art-button" data-action="feather:'+id+'" aria-label="Dettagli '+esc(f.name)+'">'+featherImage(id,'relic-art')+'</button><span class="rarity">'+rarityName[f.rarity]+' · '+esc(featherFamily(id).name)+(id===s.extraFeather?' · Extra':'')+'</span><strong>'+esc(f.name)+'</strong><button class="offer-description" data-action="feather:'+id+'">'+esc(FEATHER_COPY[id][0])+'<span class="offer-more">Leggi effetto completo ›</span></button>'+(r.feathers.length>=featherSlots(pawnOf(r))?btn('Scambia · '+price,'exchange:'+id,!exchangeGuide(r,id).some(x=>x.valid),'primary'):btn('Compra · '+price,'buy:'+id,r.coins<price,'primary'))+'</article>';}).join('');
 const seals=s.seals.map(id=>{const f=seal(id);return '<article class="offer seal-card shop-feature">'+sealImage(id,'seal-card-art')+'<div class="seal-card-copy"><div class="eyebrow">INCISIONE PERMANENTE</div><strong>'+esc(f.name)+'</strong><p>'+esc(sealDescription(id))+'</p>'+btn('Installa · '+sealCost(r,f.price),'seal:'+id,r.coins<sealCost(r,f.price)||!targetOptions,'primary')+'</div></article>';}).join('');
 const equipped='<div class="shop-equipped"><div class="mini">Le tue Piume · '+r.feathers.length+'/'+featherSlots(pawnOf(r))+' · Tocca per riordinare o vendere</div><div class="equipped-list" style="--slots:'+featherSlots(pawnOf(r))+'">'+Array.from({length:featherSlots(pawnOf(r))},(_,i)=>{const id=r.feathers[i];return id?'<div class="relic-equipped"><button class="equipped-slot rarity-'+feather(id).rarity+'" data-action="feather:'+id+'" aria-label="'+esc(feather(id).name)+'">'+featherImage(id,'relic-thumb')+'<small>'+(i+1)+'</small></button></div>':'<div class="equipped-empty">'+(i+1)+'</div>';}).join('')+'</div></div>';
 const upcoming=ruleInfo(upcomingRule(r));
 const next='<button class="shop-next-rule" data-action="next-rule" >'+(upcoming?ruleImage(upcomingRule(r),'upcoming-art'):'')+'<span><small>PROSSIMO GIRO</small><strong>'+esc(upcoming?.name??'Il tuo viaggio')+'</strong></span><span aria-hidden="true">ⓘ</span></button>';
 return '<section class="shop market"><div class="market-heading"><div class="market-title"><div class="eyebrow market-triumph-mark">'+hudGlyph('score')+' GIRO '+r.round+' COMPLETATO'+(milestoneReward(r)?' · +3 DUCATI TRAGUARDO':' · SOSTA')+'</div><h2>Locanda del Viandante</h2></div>'+next+'</div><nav class="shop-tabs" aria-label="Categorie della Bottega">'+([['feathers','Piume',s.feathers.length],['seals','Sigilli',s.seals.length],['talismans','Talismani',(s.talismans??[]).length],['forge','Forgia',s.forged?0:1]] as const).map(([id,label,n])=>'<button class="shop-tab '+(shopTab===id?'current':'')+'" data-action="shop-tab:'+id+'" aria-pressed="'+(shopTab===id)+'"><span class="shop-tab-emblem" aria-hidden="true">'+({feathers:'✦',seals:'◆',talismans:'✧',forge:'⚒'})[id]+'</span><span>'+label+'</span><small>'+n+'</small></button>').join('')+'</nav><div class="shop-page market-page">'+(shopTab==='feathers'?offerPager+'<div class="shopgrid market-offers'+(paged&&extraPage?' extra-offer-page':'')+'">'+(offers||empty)+'</div>'+equipped:shopTab==='seals'?'<div class="shopgrid market-offers">'+(seals||empty)+'</div>':shopTab==='talismans'?'<div class="shopgrid market-offers">'+(talOffers||empty)+'</div><div class="mini">Inventario · '+(r.talismans??[]).length+'/'+talismanCapacity(r)+'</div>'+talismanInventory(r):forgeView(r))+'</div>'+storyTeaser(r)+'</section><div class="shopfooter market-footer">'+btn('Rinnova · '+(merchandisePrice(r,3)+s.rerolls),'reroll',r.coins<merchandisePrice(r,3)+s.rerolls)+btn('Prossimo Giro','next',false,'primary')+'</div>'+(sealPick?sealInstaller(r,sealPick,targetOptions):'');
}
function talismanImage(id:TalismanId,cls:string){return talismanArt.has(id)?'<img class="'+cls+'" src="./assets/talismans/'+id+'.webp" alt="" draggable="false">':'<span class="'+cls+' talisman-fallback" aria-hidden="true">✦</span>';}
const talismanTiming=(id:TalismanId)=>talisman(id).phase==='PREP'?'Prima del lancio':'Dopo il lancio';
function talismanInventory(r:Run){return '<div class="talisman-inventory">'+Array.from({length:talismanCapacity(r)},(_,i)=>{const id=(r.talismans??[])[i];return id?'<div class="talisman-owned">'+talismanImage(id,'talisman-thumb')+'<span>'+esc(talisman(id).name)+'</span></div>':'<div class="talisman-owned empty">Slot libero</div>';}).join('')+'</div>';}
function talismanBar(r:Run,phase:'PREP'|'ADJUST'){
 if(r.rule==='emptyFair')return '<div class="mini">Fiera Vuota: non puoi usare Talismani</div>';
 const ids=(r.talismans??[]).filter(id=>talisman(id).phase===phase);
 return ids.length?'<div class="talisman-belt" aria-label="Inventario Talismani">'+ids.map(id=>{
 const available=phase==='PREP'?r.phase==='prep':!r.pending?.adjusted&&!r.pending?.unresolved.length;
 return '<button class="talisman-slot" data-action="tal:'+id+'" aria-label="'+esc(talisman(id).name+' · '+talismanTiming(id))+'" '+(available?'':'disabled')+'>'+talismanImage(id,'talisman-thumb')+'<span><strong>'+esc(talisman(id).name)+'</strong><small>'+talismanTiming(id)+'</small></span></button>';
 }).join('')+'</div>':'';
}
function talismanFeedback(id:TalismanId){
 sound('talisman');
 const reduced=matchMedia('(prefers-reduced-motion: reduce)').matches;
 const node=document.createElement('div');node.className='talisman-feedback talisman-polished'+(reduced?' talisman-static':'');node.setAttribute('role','status');
 node.innerHTML=talismanImage(id,'talisman-flash-art')+'<span><small>TALISMANO CONSUMATO</small><strong>'+esc(talisman(id).name)+'</strong><small>Effetto applicato</small></span>';
 app.querySelector('.shell')?.append(node);setTimeout(()=>node.remove(),2000);
}
function readTalismanTarget(root:ParentNode=document):TalismanTarget{
 const get=(k:string)=>root.querySelector<HTMLSelectElement>('#'+k)?.value;
 return {die:get('tal-die'),index:Number(get('tal-index')),amount:Number(get('tal-amount')),delta:Number(get('tal-delta')),from:Number(get('tal-from')),to:Number(get('tal-to'))};
}
function refreshAdjustmentComparison(){
 if(!run||!talPick||run.phase!=='adjust')return;
 const view=app.querySelector<HTMLElement>('.adjust-comparison'),panel=view?.closest('.panel');if(!view||!panel)return;
 const before=previewAdjustment(run),after=previewAdjustment(run,{kind:'talisman',id:talPick,target:readTalismanTarget(panel)});
 view.dataset.before=before.kind;view.dataset.after=after.kind;
 view.querySelector('.adjust-before')!.textContent=adjustmentText(before);
 view.querySelector('.adjust-after')!.textContent=adjustmentText(after);
 view.querySelector('.adjust-delta')!.textContent=after.kind==='invalid'?after.reason:adjustmentDelta(before,after);
 const confirm=panel.querySelector<HTMLButtonElement>('[data-action="confirm-tal"]');if(confirm)confirm.disabled=after.kind==='invalid';
}
function adjustmentButton(label:string,action:string,text:string){
 return '<button class="adjust-option" data-action="'+esc(action)+'"><strong>'+esc(label)+'</strong><small>'+esc(text)+'</small></button>';
}
function adjustmentControls(r:Run){
 const p=r.pending!,wild=p.unresolved[0],before=previewAdjustment(r);
 const summary='<div class="adjust-current" data-adjust-forecast="'+before.kind+'"><small>ESITO SENZA ALTRI INTERVENTI</small><strong>'+esc(adjustmentText(before))+'</strong></div>';
 if(wild)return summary+'<p class="mini">Scegli il valore del Jolly: l’anteprima non consuma risorse.</p><div class="wild-forecast-grid">'+Array.from({length:6},(_,i)=>adjustmentButton(String(i+1),'wild:'+wild+':'+(i+1),adjustmentText(previewAdjustment(r,{kind:'wild',die:wild,value:i+1})))).join('')+'</div>';
 const baro=baroAvailable(r)&&!p.adjusted?p.input.roll.map(d=>adjustmentButton('Baro · '+d.id,'baro:'+d.id,adjustmentText(previewAdjustment(r,{kind:'baro',die:d.id})))).join(''):'';
 return summary+talismanBar(r,'ADJUST')+(baro?'<div class="baro-forecast-grid">'+baro+'</div>':'');
}
function talismanModal(r:Run,id:TalismanId){
 const f=talisman(id);
 const select=(name:string,opts:[string,string][])=>'<select id="'+name+'" aria-label="'+name+'">'+opts.map(([v,l])=>'<option value="'+esc(v)+'">'+esc(l)+'</option>').join('')+'</select>';
 const dice=(r.phase==='adjust'?r.pending!.input.roll.map(d=>d.id):r.bag.tray).filter(d=>id!=='T12'||r.bag.dice[d].material==='glass');
 let fields='',valid=true;
 if(['T01','T04','T12','T13'].includes(id)){fields+=select('tal-die',dice.map(d=>[d,d+' · '+r.bag.dice[d].faces.map(face).join('/')]));valid=dice.length>0;}
 if(id==='T01')fields+=select('tal-index',Array.from({length:6},(_,i)=>[String(i),'Faccia '+(i+1)]));
 if(id==='T06'){fields+=select('tal-amount',Array.from({length:Math.min(10,r.coins)},(_,i)=>[String(i+1),(i+1)+' Ducati']));valid=r.coins>0;}
 if(id==='T07'||id==='T13')fields+=select('tal-delta',[['1','+1'],['-1','−1']]);
 if(id==='T15'){
  const from=Object.keys(r.seals).map(p=>[p,p+' · '+seal(r.seals[Number(p)]!).name] as [string,string]);
  const to=BOARD.filter(t=>standardCell(r,t.position)&&!r.seals[t.position]).map(t=>[String(t.position),String(t.position)] as [string,string]);
  fields+=select('tal-from',from)+select('tal-to',to);valid=!!from.length&&!!to.length;
 }
 const comparison=r.phase==='adjust'?'<div class="adjust-comparison" aria-live="polite"><div><small>SENZA TALISMANO</small><strong class="adjust-before"></strong></div><div><small>CON TALISMANO</small><strong class="adjust-after"></strong></div><p class="adjust-delta mini"></p><p class="mini">Il Talismano sarà consumato soltanto alla conferma. Punti e Ducati prima delle ricompense di fine Giro; Vetro e altri effetti casuali non anticipati.</p></div>':'';
 return modal(f.name,'<div class="talisman-detail">'+talismanImage(id,'talisman-hero')+'<div class="eyebrow">'+talismanTiming(id)+' · MONOUSO</div><p>'+esc(talismanDescription(id))+'</p></div><div class="choices">'+fields+comparison+btn('Usa Talismano','confirm-tal',!valid,'primary')+btn('Annulla','cancel-tal')+'</div>');
}
function tutorialView(){
 if(tutorialFinished)return '<div class="shell home-shell tutorial-shell"><section class="tutorial-end"><div class="eyebrow">LEZIONI CONCLUSE</div>'+portrait('P01','tutorial-hero')+'<h1>Il viaggio è tuo</h1><p>Ora sai come usare i dadi, superare il Giardino e costruire la tua strategia. Le partite vere usano dadi casuali e non hanno risultati predisposti.</p>'+btn('Torna al menu','tutorial-exit',false,'primary')+'</section></div>';
 const t=tutorial!,r=t.run,l=LESSONS[t.lesson];
 const targets=t.selected.length&&r.phase==='prep'&&t.lesson!==2&&!t.done?movementPreview(t.selected.map(id=>r.bag.dice[id])).outcomes.map(x=>r.position+x.movement).filter(x=>x>=1&&x<=63):[];
 const result=t.done?'<div class="tutorial-result" role="status"><strong>Ben fatto!</strong><p>'+esc(l.takeaway)+'</p>'+(r.last?'<div class="tutorial-score">+'+num(r.last.score)+' punti · '+r.last.gooseCount+' Oche · Moltiplicatore ×'+formatFactor(r.last.factor)+'</div>':'')+'</div>':'<div class="tutorial-task"><strong>OSTE</strong><p>'+esc(l.voice)+'</p><p class="tutorial-instruction">'+esc(l.task)+'</p></div>';
 const dice=r.bag.tray.map(id=>{const d=r.bag.dice[id];return '<button class="die '+(t.selected.includes(id)?'selected':'')+'" data-action="tutorial-die:'+id+'" aria-pressed="'+t.selected.includes(id)+'" '+(t.done||r.phase!=='prep'?'disabled':'')+'><span class="die-display">'+dieArt(d.material,'die-illustration')+'<span class="faces">'+d.faces.map(v=>'<span class="face-chip">'+esc(face(v))+'</span>').join('')+'</span></span><span class="material">'+mats[d.material]+'</span></button>';}).join('');
 const shop='<div class="tutorial-shop"><article class="offer relic-card rarity-'+feather('F001').rarity+'">'+featherImage('F001','tutorial-relic')+'<strong>'+esc(feather('F001').name)+'</strong><p>'+esc(featherDescription('F001'))+'</p></article></div>';
 const roll=r.phase==='adjust'?'':r.phase==='choice'?'<div class="tutorial-roll"><strong>Il cancello è aperto</strong>'+btn('Entra nel Giardino','tutorial-enter',false,'primary')+'</div>':'';
 let controls=t.done?btn(t.lesson===LESSONS.length-1?'Concludi il tutorial':'Prossima lezione','tutorial-next',false,'primary'):t.lesson===5?btn('Compra · '+merchandisePrice(r,feather('F001').price)+' Ducati','tutorial-buy',false,'primary'):r.phase==='prep'?btn(t.lesson===2?'Usa il Soffio':'Lancia '+t.selected.length+(t.selected.length===1?' dado':' dadi'),t.lesson===2?'tutorial-blow':'tutorial-roll',!ready(t),'primary'):roll;
 return '<div class="shell game-shell tutorial-shell"><header><div><div class="eyebrow">ALLENAMENTO · '+(t.lesson+1)+' / '+LESSONS.length+'</div><div class="brand">Scuola del viandante</div></div>'+btn('Esci','tutorial-exit',false,'iconbtn')+'</header><div class="tutorial-title"><h2>'+esc(l.title)+'</h2><div class="tutorial-dots">'+LESSONS.map((_,i)=>'<span class="'+(i===t.lesson?'current':i<t.lesson?'complete':'')+'"></span>').join('')+'</div><p>Dadi predisposti · nessun effetto sulla partita vera</p></div>'+stats(r)+result+(t.lesson===5?shop:'<div class="board-wrap">'+board(r,targets)+'</div>')+(!t.done&&r.phase==='prep'&&t.lesson!==5?'<div class="tray" style="grid-template-columns:repeat('+r.bag.tray.length+',minmax(0,1fr))">'+dice+'</div>':'')+'<div class="tutorial-controls">'+controls+'</div>'+(r.phase==='adjust'?modal('Il lancio','<div class="dice-stage" aria-label="Vassoio dei dadi tridimensionali"></div><div class="dice-stage-status" role="status">'+(revealRoll?'I dadi rotolano…':'Risultato del lancio')+'</div>'+(revealRoll?btn('Salta animazione','skip-dice',false,'dice-skip'):'')+'<div class="choices"><p class="mini">Risultato: '+r.pending!.input.roll.map(x=>esc(face(x.face))).join(' + ')+'</p>'+btn('Avanza','tutorial-confirm',false,'primary')+'</div>'):'')+'</div>';
}
function throwDialog(){
 const active=tutorial?.run??run,ids=tutorial?.selected??selected;if(!active||!ids.length)return '';
 return modal('Lancia i dadi','<div class="throw-pad throw-director" data-grip-state="ready" role="img" aria-label="Vassoio: tieni premuto, muovi i dadi e rilascia per lanciare"><div class="throw-preview"></div><div class="throw-engraving" aria-hidden="true"><i></i><i></i><i></i><i></i></div><div class="throw-stage-mark" aria-hidden="true">'+hudGlyph('roll')+'<span>'+ids.length+' '+(ids.length===1?'DADO':'DADI')+'</span></div><div class="throw-label">TIENI PREMUTO E LANCIA</div></div><p class="throw-instruction">Tieni premuto, muovi i dadi e rilascia il dito per lanciarli.</p><div class="throw-actions">'+btn('Indietro','cancel-throw')+btn('Lancia senza gesto','accessible-throw',false,'primary')+'</div>');
}
function commitGesture(g:ThrowGesture){
 if(!throwOpen)return;const host=app.querySelector<HTMLElement>('.throw-preview');if(host&&diceScene&&host.dataset.diceRenderer!=='fallback'&&(host.querySelector('canvas')||host.dataset.diceSpace==='atlas-world-v1')){gripTransfer={host,scene:diceScene};diceScene=null;}throwOpen=false;throwGesture=g;
 if(tutorial){const before=tutorial;tutorial=perform(tutorial,'roll');revealRoll=before!==tutorial&&tutorial.run.phase==='adjust';if(revealRoll)sound('dice');render();revealRoll=false;return;}
 if(run?.phase==='prep'&&!rollBlock(run,selected)){const r=run;apply(()=>startRoll(r,selected));}else render();
}
function bindThrowPad(){
 const pad=app.querySelector<HTMLElement>('.throw-pad'),host=pad?.querySelector<HTMLElement>('.throw-preview'),active=tutorial?.run??run,ids=tutorial?.selected??selected;if(!pad||!host||!active)return;
 const stamp=diceEpoch,data=ids.map(id=>({id,faces:active.bag.dice[id].faces,index:0,material:active.bag.dice[id].material}));
 const label=pad.querySelector<HTMLElement>('.throw-label')!;
 const instruction=app.querySelector<HTMLElement>('.atlas-roll-instruction');if(instruction)instruction.textContent='Preparazione dei dadi…';
 let pointer=-1,samples:SwipeSample[]=[],travel=0,held:HoldInput|null=null;
 void mountGameDice(host,data,false,()=>{},()=>{},undefined,true).then(handle=>{if(stamp===diceEpoch&&host.isConnected){diceScene=handle;host.dataset.gripReady=String(!!handle);if(instruction)instruction.textContent=handle?'Tieni premuto, trascina e rilascia.':'Usa Lancia ora per continuare.';if(held)diceScene?.hold(held);}else handle?.dispose();}).catch(()=>{if(host.isConnected&&instruction)instruction.textContent='Usa Lancia ora per continuare.';});
 const record=(e:PointerEvent)=>{
  const last=samples.at(-1),at=e.timeStamp;if(last)travel+=Math.hypot(e.clientX-last.x,e.clientY-last.y);
  samples.push({x:e.clientX,y:e.clientY,at});while(samples.length>3&&(at-samples[0].at>1000||samples.length>64))samples.shift();
 };
 const update=(e:PointerEvent)=>{
  const r=pad.getBoundingClientRect(),mapped=atlasDiceMode()&&gpu&&'diceFieldPointer' in gpu?gpu.diceFieldPointer(e.clientX,e.clientY):null;held={...normalizedHold(e.clientX-r.left,e.clientY-r.top,r.width,r.height,travel),...(mapped??{}),...gripVelocity(samples)};diceScene?.hold(held);
 };
 const reset=()=>{pointer=-1;held=null;samples=[];travel=0;pad.classList.remove('aiming');pad.dataset.gripState='ready';label.textContent='TIENI PREMUTO E LANCIA';if(instruction)instruction.textContent='Tieni premuto, trascina e rilascia.';host.dataset.grabbed='false';diceScene?.hold(null);};
 pad.addEventListener('pointerdown',e=>{if(pointer!==-1||!e.isPrimary||e.button!==0||(atlasDiceMode()&&!diceScene))return;e.preventDefault();pointer=e.pointerId;samples=[];travel=0;pad.setPointerCapture(pointer);pad.classList.add('aiming');pad.dataset.gripState='held';label.textContent='MUOVI I DADI · RILASCIA PER LANCIARE';if(instruction)instruction.textContent='Muovi i dadi, poi rilascia.';record(e);update(e);});
 pad.addEventListener('pointermove',e=>{if(e.pointerId!==pointer)return;const batch=e.getCoalescedEvents?.()??[];for(const sample of batch)record(sample);const last=batch.at(-1);if(!last||last.clientX!==e.clientX||last.clientY!==e.clientY||last.timeStamp!==e.timeStamp)record(e);update(e);});
 pad.addEventListener('pointercancel',reset);pad.addEventListener('lostpointercapture',()=>{if(pointer!==-1)reset();});
 pad.addEventListener('pointerup',e=>{if(e.pointerId!==pointer)return;record(e);const gesture=gestureFromSamples(samples,pad.clientWidth);if(!gesture){reset();return;}
  let release=gesture;if(atlasDiceMode()&&gpu&&'diceFieldPointer' in gpu){const a=gpu.diceFieldPointer(e.clientX,e.clientY,false),b=gpu.diceFieldPointer(e.clientX+gesture.x*40,e.clientY+gesture.z*40,false);if(a&&b){const x=(b.x-a.x)*3.04,z=(b.z-a.z)*1.92,n=Math.hypot(x,z);if(n>1e-6)release={...gesture,x:x/n,z:z/n};}}
  const poses=diceScene?.snapshot();pointer=-1;pad.classList.remove('aiming');if(poses?.length===ids.length)commitGesture({...release,held:poses});else commitGesture(release);});
}
/** Small engraved pictograms with consistent line weight. Text labels remain accessible. */
/** Authored raster ornament; the engraved line glyph is the fallback if an image fails. */
function interfaceMedal(kind:'triumph'|'memory'|'feather'){
 return '<span class="atelier-medal">'+hudGlyph(kind==='triumph'?'score':kind==='memory'?'book':'feather')+'<img src="./assets/interface/'+kind+'.png" alt="" draggable="false" width="96" height="96"></span>';
}
function hudGlyph(key:string){return interfaceGlyph(key);}
function decorateHudButton(button:HTMLButtonElement,key:string,iconOnly=false){
 const label=button.textContent?.trim()??'';button.setAttribute('aria-label',label==='?'?'Aiuto':label);
 button.innerHTML=hudGlyph(key)+(iconOnly?'':'<span class="hud-button-label">'+esc(label)+'</span>');
 if(iconOnly)button.title=button.getAttribute('aria-label')??label;
}
/** Maintain a single objective presentation for initial state and reward count-up. */
function updateObjectiveHUD(stats:HTMLElement,score:bigint,target:bigint){
 const goal=objectiveStatus(score,target),row=stats.querySelector<HTMLElement>('.hud-goal'),label=stats.querySelector<HTMLElement>('.hud-goal-label'),progress=stats.querySelector<HTMLElement>('.progress'),fill=progress?.querySelector<HTMLElement>('span');
 stats.classList.toggle('goal-reached',goal.reached);stats.dataset.goalState=goal.reached?'reached':'pending';
 if(row)row.dataset.state=goal.reached?'reached':'pending';
 if(label){label.textContent=goal.label;label.title=goal.reached?'Raggiungi il Giardino per completare il Giro.':goal.remaining.toLocaleString('it-IT')+' punti ancora necessari';}
 if(fill)fill.style.width=goal.percent+'%';
 progress?.setAttribute('aria-valuenow',String(goal.percent));
 progress?.setAttribute('aria-valuetext',goal.reached?'Soglia raggiunta':goal.label+' punti');
}
function objectiveHUD(stats:HTMLElement,r:Run){
 const score=stats.querySelector<HTMLElement>('.royal-stat-score'),progress=score?.querySelector<HTMLElement>('.progress');
 if(score&&progress){
  const title=score.querySelector('small'),value=score.querySelector('strong'),target=score.querySelector<HTMLElement>('.mini');
  if(title){title.innerHTML=hudGlyph('score')+'<span>Obiettivo</span>';}
  if(value&&target){const numbers=document.createElement('div');numbers.className='hud-score-values';score.insertBefore(numbers,value);numbers.append(value,target);target.classList.add('hud-score-target');target.title='Punteggio richiesto: '+num(r.target);}
  const row=document.createElement('div');row.className='hud-goal';const label=document.createElement('span');label.className='hud-goal-label';progress.before(row);row.append(progress,label);
  progress.setAttribute('role','progressbar');progress.setAttribute('aria-label','Progresso verso il punteggio obiettivo');progress.setAttribute('aria-valuemin','0');progress.setAttribute('aria-valuemax','100');
 }
 const turns=stats.querySelector<HTMLElement>('.royal-stat-turns');
 if(turns){turns.dataset.launchState=launchStatus(r.turns);turns.setAttribute('aria-label',r.turns+' lanci rimasti');const label=turns.querySelector('small');if(label&&r.turns===1)label.innerHTML=hudGlyph('turns')+'<span>Ultimo lancio</span>';}
 stats.classList.toggle('turns-low',r.turns<=3);updateObjectiveHUD(stats,r.score,r.target);
}
function immersiveHUD(){
 const shell=app.querySelector<HTMLElement>('.game-shell:not(.tutorial-shell)'),board=shell?.querySelector<HTMLElement>('.playable-board');if(!threeMode||!shell||!board)return;
 shell.classList.add('immersive-shell','atlas-hud-v2','royal-hud');shell.dataset.hud='royal-v1';shell.dataset.hudPolish='gilded-v2';shell.dataset.hudFinish='atelier-final-v1';shell.dataset.hudLayout='player-first-v1';shell.dataset.hudObjective='objective-v1';shell.dataset.gameScreen='chapter-stage-v1';shell.dataset.diceAtelier='felt-tray-v1';shell.dataset.codexPanels='folio-panels-v1';shell.dataset.playerAudit='adaptive-layout-v1';shell.dataset.hudContext=throwOpen?'grip':run?.phase==='adjust'?'roll':run?.phase==='choice'?'choice':'prep';
 const top=document.createElement('div'),bottom=document.createElement('div');top.className='hud-top';bottom.className='hud-bottom';
 const header=shell.querySelector('header'),pawnLabel=shell.querySelector('.pawn-run-label'),statsPanel=shell.querySelector('.stats'),rack=shell.querySelector('.inventory-rack'),rule=shell.querySelector('.rule-strip');
 if(header){
  header.classList.add('hud-titlebar');const identity=header.firstElementChild;
  if(identity){identity.classList.add('hud-identity');const eyebrow=identity.querySelector('.eyebrow');if(eyebrow&&run)eyebrow.textContent='SPIRALE 63 · GIRO '+run.round+(run.mode==='endless'?'':'/'+maxRounds(run));if(run){const brand=identity.querySelector('.brand');if(brand){brand.textContent=artForRound(run.round).name;const location=document.createElement('span');location.className='hud-location';const pos=displayedPosition(run);location.textContent=String(pos);location.setAttribute('aria-label','Casella '+pos);location.title=pos===0?'Partenza':names[cellKind(run,pos)];brand.append(location);}}if(pawnLabel)identity.append(pawnLabel);}
  const actions=header.querySelector('.row');if(actions){const explore=document.createElement('button');explore.className='hud-explore iconbtn';explore.dataset.action='hud-explore';explore.setAttribute('aria-pressed','false');explore.setAttribute('aria-label','Esplora la plancia a tutto schermo');explore.innerHTML=hudGlyph('explore');explore.title='Esplora la plancia';actions.prepend(explore);for(const button of actions.querySelectorAll<HTMLButtonElement>('button:not(.hud-explore)')){const key=({story:'book',help:'help',home:'menu'} as Record<string,string>)[button.dataset.action??''];if(key)decorateHudButton(button,key,key==='help');}}
  top.append(header);
 }
 if(statsPanel){const keys=['score','turns','coins'];for(const [i,stat] of [...statsPanel.querySelectorAll<HTMLElement>('.stat')].entries()){stat.classList.add('royal-stat','royal-stat-'+keys[i]);const label=stat.querySelector('small');if(label)label.insertAdjacentHTML('afterbegin',hudGlyph(keys[i]));}if(run)objectiveHUD(statsPanel as HTMLElement,run);top.append(statsPanel);}
 // The resource row stays accessible without consuming a permanent row of empty slots.
 const resources=document.createElement('div');resources.className='hud-resources';
 if(rack){
  const inv=document.createElement('details');inv.className='hud-inventory';const summary=document.createElement('summary');summary.innerHTML=hudGlyph('feather')+'<span>Piume '+(run?.feathers.length??0)+'/'+(run?featherSlots(pawnOf(run)):0)+'</span>';summary.setAttribute('aria-label','Inventario piume');const ledger=document.createElement('div');ledger.className='inventory-ledger';ledger.innerHTML='<div class="inventory-ledger-heading">'+hudGlyph('feather')+'<strong>Le tue Piume</strong><small>'+String(run?.feathers.length??0)+' / '+String(run?featherSlots(pawnOf(run)):0)+'</small></div>';ledger.append(rack);const note=document.createElement('p');note.className='inventory-ledger-note';note.textContent=run?.feathers.length?'Tocca una Piuma per leggerne il potere e cambiarne l’ordine.':'Trova nuove Piume alla Locanda, dopo aver completato il Giro.';ledger.append(note);inv.append(summary,ledger);resources.append(inv);
 }
 if(rule&&rule.querySelector('button'))resources.append(rule);else rule?.remove();
 if(resources.childElementCount)top.append(resources);
 for(const el of [...shell.children]){if(el===board||el.classList.contains('modal'))continue;if(el.classList.contains('error'))top.append(el);else bottom.append(el);}
 const lastTurn=bottom.querySelector('.turn-summary .last-turn-button');if(lastTurn){lastTurn.classList.add('hud-last-turn');const arrival=lastTurn.querySelector('.last-arrival');if(arrival){lastTurn.title=arrival.textContent??'';arrival.classList.add('hud-arrival-detail');}resources.append(lastTurn);}
 const initial=bottom.querySelector('.turn-summary>.mini');if(initial){initial.classList.add('hud-objective');resources.append(initial);}
 const cameras=bottom.querySelector('.camera-controls');if(cameras){
  for(const button of cameras.querySelectorAll<HTMLButtonElement>('button')){button.setAttribute('aria-pressed',String(button.classList.contains('chosen')));const key=({'board-overview':'atlas','board-focus':'focus','board-cinema':'cinema'} as Record<string,string>)[button.dataset.action??''];if(key)decorateHudButton(button,key);}
  cameras.classList.add('hud-camera-dock');cameras.setAttribute('aria-label','Telecamera: Viandante ricentra sulla pedina');const recenter=cameras.querySelector<HTMLButtonElement>('[data-action="board-focus"]');if(recenter)recenter.title='Ricentra sulla pedina e ripristina lo zoom';
 }
 const preview=bottom.querySelector<HTMLElement>('.preview-summary .selected-label');if(preview&&run){const full=preview.textContent??'';preview.title=full;preview.setAttribute('aria-label',full);const ready=selected.length>0&&!rollBlock(run,selected);preview.dataset.ready=String(ready);if(!selected.length&&!run.prepBonus?.lock)preview.textContent=requiredDice(run)?'Scegli 2 dadi':'Scegli fino a '+selectionLimit(run)+' dadi';else if(full.startsWith('Possibili spostamenti: '))preview.textContent=full.replace('Possibili spostamenti: ','Passi: ').replace(' · Se esce un Jolly, scegli tu il numero',' · Jolly: scegli tu');}
 const tray=bottom.querySelector<HTMLElement>('.tray');if(tray&&run){
  const limit=selectionLimit(run),ready=selected.length>0&&!rollBlock(run,selected),needed=requiredDice(run)?2:1;
  const commandState=run.phase!=='prep'?'locked':ready?'ready':selected.length?'incomplete':'empty';
  bottom.dataset.commandState=commandState;tray.dataset.commandState=commandState;
  tray.dataset.selectionCount=String(selected.length);tray.dataset.selectionLimit=String(limit);tray.dataset.launchReady=String(ready);tray.dataset.diceCount=String(run.bag.tray.length);tray.setAttribute('role','group');tray.setAttribute('aria-label','Dadi disponibili per il lancio');
  const previewRow=bottom.querySelector('.preview-summary');
  if(previewRow){const meter=document.createElement('span');meter.className='dice-selection-meter';meter.dataset.state=commandState;meter.setAttribute('aria-label',selected.length+' di '+limit+' dadi selezionati');meter.innerHTML='<span class="dice-selection-count">'+selected.length+'/'+limit+'</span>'+Array.from({length:limit},(_,i)=>'<i class="'+(i<selected.length?'filled':'')+'" aria-hidden="true"></i>').join('');previewRow.prepend(meter);}
  for(const die of tray.querySelectorAll<HTMLButtonElement>('.die')){
   const id=die.dataset.action?.slice(4)??'',material=die.querySelector('.material')?.textContent??'',values=[...die.querySelectorAll('.face-chip')].map(e=>e.textContent).join(', '),order=selected.indexOf(id);
   die.setAttribute('aria-label',material+', facce: '+values+(order>=0?', selezionato '+(order+1):', non selezionato'));
   const display=die.querySelector('.die-display'),image=display?.querySelector('.die-illustration');
   if(display&&image){const cradle=document.createElement('span');cradle.className='dice-cradle';display.prepend(cradle);cradle.append(image);}
   for(const chip of die.querySelectorAll<HTMLElement>('.face-chip'))if(!/^\d+$/.test(chip.textContent??''))chip.classList.add('special-face');
   if(order>=0){die.dataset.selectionOrder=String(order+1);const mark=die.querySelector('.die-check');if(mark)mark.textContent=String(order+1);if(id===recentDie)die.dataset.justSelected='true';}
  }
  const roll=bottom.querySelector<HTMLButtonElement>('.rollbar [data-action="roll"]');if(roll){roll.dataset.launchReady=String(ready);roll.dataset.selectionCount=String(selected.length);if(run.phase==='prep'&&!ready){roll.textContent=!selected.length?(needed===2?'Seleziona 2 dadi':'Seleziona i dadi'):needed===2&&selected.length===1?'Manca 1 dado':'Lancio non disponibile';roll.title=rollBlock(run,selected)??'';}else if(ready){roll.title='Lancia direttamente sulla plancia con un gesto';}}
 }
 for(const button of bottom.querySelectorAll<HTMLButtonElement>('.rollbar button')){if(button.dataset.action==='blow'){button.dataset.commandRole='secondary';if(run){const reason=blowBlock(run,selected);button.title=reason??'Cambia i dadi disponibili';}}else button.dataset.commandRole='primary';decorateHudButton(button,button.dataset.action==='roll'?'roll':'blow');}
 const utilities:Record<string,string>={'inspect-cell':'map',odds:'compass','dice-guide':'guide'};for(const button of bottom.querySelectorAll<HTMLButtonElement>('.action-summary button')){const key=utilities[button.dataset.action??''];if(key){button.classList.add('engraved-utility');decorateHudButton(button,key);}}
 const actionHint=bottom.querySelector<HTMLElement>('.action-hint');if(actionHint&&run&&!selected.length&&!run.prepBonus?.lock){actionHint.classList.add('hud-initial-hint');}
 const location=top.querySelector<HTMLElement>('.hud-location');if(location&&run){const current=document.createElement('div');current.className='hud-current-cell';const caption=document.createElement('span');caption.className='hud-cell-caption';const pos=displayedPosition(run);caption.textContent=pos===0?'Partenza':names[cellKind(run,pos)];current.append(location,caption);resources.prepend(current);}
 const hint=document.createElement('span');hint.className='hud-orbit-hint';hint.textContent='Ruota con un dito · zoom con due';bottom.prepend(hint);
 shell.prepend(top);shell.insertBefore(bottom,shell.querySelector('.modal'));if(shell.querySelector('.modal')){top.inert=true;bottom.inert=true;}
}
function toggleExplore(){
 const shell=app.querySelector<HTMLElement>('.atlas-hud-v2'),button=shell?.querySelector<HTMLButtonElement>('.hud-explore');if(!shell||!button)return;
 const on=shell.classList.toggle('map-only');button.innerHTML=hudGlyph(on?'return':'explore')+(on?'<span class="hud-button-label">Torna al gioco</span>':'');button.setAttribute('aria-pressed',String(on));button.setAttribute('aria-label',on?'Ripristina i comandi di gioco':'Esplora la plancia a tutto schermo');
 // Layout observer on Three.js adjusts the projection, not the world. No scene rebuild.
}

/** Secondary screens share the live game's brass/green visual language.
 * Keep the existing action IDs and engine state; decorate only the rendered DOM. */
function royalInterface(){
 const shell=app.querySelector<HTMLElement>('.shell');if(!shell||shell.classList.contains('tutorial-shell'))return;
 shell.dataset.interfaceArt='royal-codex-v1';shell.dataset.interfaceAssets='atelier-raster-v1';shell.dataset.interfaceSymbols='engraved-v2';if(shell.querySelector('.triumph-ending'))shell.classList.add('triumph-shell');
 const embellish=(button:HTMLButtonElement,key:string)=>{const label=button.textContent?.trim()??'';button.insertAdjacentHTML('afterbegin',hudGlyph(key));button.setAttribute('aria-label',label);button.classList.add('royal-command');};
 if(shell.classList.contains('home-shell')){
  shell.classList.add('royal-home');
  const keys:Record<string,string>={resume:'book',new:'journey',challenges:'challenge',daily:'calendar','tutorial-start':'guide'};
  for(const button of shell.querySelectorAll<HTMLButtonElement>('.home-actions button')){const key=keys[button.dataset.action??''];if(key)embellish(button,key);}
  const resume=shell.querySelector<HTMLElement>('.home-actions [data-action="resume"]');
  if(resume&&saved&&!['won','lost'].includes(saved.phase)){
   const meta=document.createElement('span');meta.className='resume-meta';meta.textContent=pawn(pawnOf(saved)).name+' · Casella '+saved.position+' · '+saved.turns+' lanci';resume.append(meta);
  }
  const cover=shell.querySelector('.cover');if(cover){const stamp=document.createElement('span');stamp.className='royal-cover-stamp';stamp.setAttribute('aria-hidden','true');stamp.innerHTML='LXIII <i>✦</i>';cover.append(stamp);}
 }
 const picker=shell.querySelector<HTMLElement>('.pawn-panel');
 if(picker){
  picker.classList.add('royal-pawn-panel');const info=picker.querySelector('.pawn-info');
  const available=unlocked(profile,activePawn),p=pawn(activePawn);
  const marker=document.createElement('span');marker.className='pawn-availability';marker.textContent=available?'VIANDANTE DISPONIBILE':'DA SBLOCCARE';info?.prepend(marker);
  for(const tab of picker.querySelectorAll<HTMLButtonElement>('.pawn-tab')){const id=tab.dataset.action?.split(':')[1] as PawnId;if(!id)continue;const isOpen=unlocked(profile,id);tab.title=pawn(id).name+(isOpen?'':' · Da sbloccare');tab.setAttribute('aria-label',tab.title);if(!isOpen){const lock=document.createElement('i');lock.className='pawn-lock-mark';lock.textContent='◆';lock.setAttribute('aria-hidden','true');tab.append(lock);}}
  const play=picker.querySelector<HTMLButtonElement>('.pawn-play');if(play&&available)embellish(play,'journey');
 }
 if(shell.classList.contains('market-shell')){
  shell.classList.add('royal-market');
  const tabs:Record<string,string>={feathers:'feather',seals:'seal',talismans:'talisman',forge:'forge'};
  for(const tab of shell.querySelectorAll<HTMLButtonElement>('.shop-tab')){const key=tabs[tab.dataset.action?.split(':')[1]??''];const emblem=tab.querySelector('.shop-tab-emblem');if(key&&emblem)emblem.innerHTML=hudGlyph(key);}
  const footer=shell.querySelector('.market-footer');if(footer){
   for(const button of footer.querySelectorAll<HTMLButtonElement>('button'))embellish(button,button.dataset.action==='next'?'journey':'refresh');
   const coin=document.createElement('div');coin.className='market-purse';coin.innerHTML=hudGlyph('coins')+'<strong>'+num(BigInt(run?.coins??0))+'</strong><span>Ducati</span>';footer.prepend(coin);
  }
 }
 if(shell.classList.contains('triumph-shell')){for(const button of shell.querySelectorAll<HTMLButtonElement>('.epilogue-actions button:not(.story-teaser)')){const key=({new:'journey',endless:'endless','turn-detail':'book'} as Record<string,string>)[button.dataset.action??''];if(key)embellish(button,key);}}
 const storyPanel=shell.querySelector('.story-panel');if(storyPanel)storyPanel.classList.add('royal-story');
 decorateCodexPanels(shell);
 // Shared surface roles, deliberately limited to authored controls. Never restyle dice, physics or map layers.
 shell.dataset.designSystem='illuminated-codex-v1';shell.dataset.typeSystem='codex-type-v1';
 const primary='.home-actions .primary,.pawn-play,.rollbar .primary,.market-footer>.primary,.epilogue-actions .primary';
 const secondary='.home-actions .secondary,.home-modes button,.tutorial-entry,.rollbar [data-command-role=secondary],.epilogue-actions button:not(.primary),.hud-titlebar .iconbtn';
 for(const el of shell.querySelectorAll<HTMLButtonElement>(primary))el.dataset.codexCommand='primary';
 for(const el of shell.querySelectorAll<HTMLButtonElement>(secondary))if(!el.dataset.codexCommand)el.dataset.codexCommand='secondary';
 for(const el of shell.querySelectorAll<HTMLElement>('.panel[data-codex-panel]'))el.dataset.codexSurface='paper';
}
/** Informational folios only: leave physics, complex story/picker and forge layouts intact. */
function decorateCodexPanels(shell:HTMLElement){
 for(const panel of shell.querySelectorAll<HTMLElement>('.modal > .panel')){
  const kind=panel.querySelector('.cell-inspect')?'route':panel.querySelector('.odds-list')?'odds':panel.classList.contains('relic-detail')?'relic':panel.querySelector('.choice-explanation')?'choice':panel.querySelector('.dice-guide')?'guide':panel.querySelector('.plain-help')?'help':panel.querySelector('.audit-trace')?'turn':null;
  if(!kind)continue;
  panel.dataset.codexPanel=kind;const heading=panel.querySelector<HTMLElement>('h2');if(heading){const labels={route:'ATLANTE · CASSELLE',odds:'BUSSOLA DEL VIANDANTE',relic:'INVENTARIO DEL VIANDANTE',choice:'IL TUO CAMMINO',guide:'MANUALE DEL VIANDANTE',help:'REGOLE DEL CAMMINO',turn:'CRONACA DEL LANCIO'};heading.dataset.folioLabel=labels[kind];}
  for(const button of panel.querySelectorAll<HTMLButtonElement>('.codex-route-prev,.codex-route-next')){const prev=button.classList.contains('codex-route-prev');button.setAttribute('aria-label',prev?'Casella precedente':'Casella successiva');button.innerHTML=hudGlyph(prev?'prev':'next');}
  const close=Array.from(panel.children).reverse().find(el=>el instanceof HTMLButtonElement&&/^(close-|help$)/.test(el.dataset.action??''));if(close)close.classList.add('codex-close');
 }
}
/** Snapshot the rendered screen rather than mutable run state. The turn is
 * already committed before render, so run.phase is not the previous screen. */
function screenSnapshot():ScreenSnapshot{
 const shell=app.querySelector('.shell');
 const screen=!shell?'none':shell.classList.contains('tutorial-shell')?'other':shell.classList.contains('market-shell')?'market':shell.classList.contains('home-shell')?'home':shell.querySelector('.playable-board')?'board':shell.querySelector('.run-ending')?'ending':'other';
 const folio=shell?.querySelector<HTMLElement>('.panel[data-codex-panel]:not([data-codex-panel=choice])');
 const overlay=shell?.querySelector('.throw-pad,.dice-stage')?'dice':shell?.querySelector('.story-panel')?'book':shell?.querySelector('.relic-detail')?'relic':folio?'folio':shell?.querySelector('.modal')?'other':'none';
 const page=overlay==='folio'?(folio?.dataset.codexPanel??'')+':'+(folio?.querySelector<HTMLSelectElement>('#inspect-position')?.value??''):shell?.querySelector<HTMLSelectElement>('#story-entry')?.value??'';
 return {screen,overlay,page,tab:shell?.querySelector('.shop-tab.current')?.getAttribute('data-action')?.slice(9)??''};
}
function stageScreenTransition(before:ScreenSnapshot){
 const shell=app.querySelector<HTMLElement>('.shell');if(!shell)return;
 const transition=screenTransition(before,screenSnapshot());shell.dataset.screenTransition=transition;
 if(transition==='none'||matchMedia('(prefers-reduced-motion: reduce)').matches)return;
 // Only animate visual DOM fragments, never the shell, a canvas, the camera,
 // or a modal's layout/visibility. Existing controls remain immediately usable.
 shell.dataset.screenArt='seamless-v1';
 shell.dataset.transitionMotion='ornament-only-v2';
 if(transition==='book-open'||transition==='book-page'){
  const page=shell.querySelector('.story-page');
  const ornament=document.createElement('span');ornament.className='codex-page-edge';ornament.setAttribute('aria-hidden','true');page?.append(ornament);
 }else if(transition==='folio-open'||transition==='folio-page'){
  const title=shell.querySelector('.panel[data-codex-panel] h2');const ink=document.createElement('span');ink.className='folio-ink-rule';ink.setAttribute('aria-hidden','true');title?.append(ink);
 }else if(transition==='market-enter'){
  const heading=shell.querySelector('.market-heading');
  const ribbon=document.createElement('span');ribbon.className='market-entry-ribbon';ribbon.setAttribute('aria-hidden','true');heading?.append(ribbon);
 }
}
function difficultyView(id:PawnId,level:number){
 const g=difficultyGuide(id,level);
 return '<div class="difficulty-numbers"><span>Primo Giro <b>'+num(g.target)+'</b></span><span>Soffi <b>'+g.blows+'</b></span><span>Finale base <b>'+num(g.finalTarget)+'</b></span></div><small class="difficulty-note">Il boss Spirale Spezzata può alzare la soglia finale.</small><details class="difficulty-penalties"><summary>Penalità cumulative · '+g.penalties.length+'</summary>'+(g.penalties.length?g.penalties.map(x=>'<p>'+x.level+' · '+esc(x.text)+'</p>').join(''):'<p>Nessuna penalità.</p>')+'</details>';
}
function pawnStrategyView(id:PawnId){
 const g=pawnGuide(id,0,'galeotto-v1');
 return '<div class="pawn-role">'+esc(g.role)+'</div><div class="pawn-resource-line" aria-label="Risorse iniziali al Piumaggio selezionato"><span><b>'+g.turns+'</b> lanci</span><span><b>'+g.featherSlots+'</b> Piume</span><span><b>'+g.talismanSlots+'</b> Talismani</span></div><details class="pawn-strategy"><summary>Strategia e Piume consigliate</summary><p>'+esc(g.play)+'</p><p>'+esc(g.risk)+'</p><p>Da cercare: '+g.examples.map(f=>esc(f.name)).join(' · ')+'</p></details>';
}
function render(){
 if(chapterSkip)chapterSkip();const previousScreen=screenSnapshot();clearDiceScene();const theme=audioTheme();soundscape.setTheme(theme);app.dataset.audioTheme=theme;
 if(tutorial||tutorialFinished){app.innerHTML=tutorialView();if(throwOpen)app.querySelector('.shell')?.insertAdjacentHTML('beforeend',throwDialog());syncBoard();showDiceScene();bindThrowPad();return;}
 let body='<div class="shell '+(showHome||!run?'home-shell'+(paintedCover?' painted-home':''):'game-shell'+(run.phase==='roundWon'?' market-shell':''))+'"><header><div><div class="eyebrow">Il libro delle spirali · Alpha 0.53.1</div><div class="brand">SPIRALE 63</div></div><div class="row">'+btn('Libro'+(unread(story).length?' · '+unread(story).length:''),'story',false,'iconbtn story-button')+btn('?','help',false,'iconbtn')+(showHome?'':btn('Menu','home',false,'iconbtn'))+'</div></header>';
 if(error)body+='<div class="error" role="alert">'+esc(error)+'</div>';
 if(showHome||!run){
  body+='<section class="landing home"><div class="cover"><div class="cover-kicker">L’ATLANTE DELL’INCISORE</div><h1>SPIRALE <span>63</span></h1><div class="cover-sub">Il libro delle spirali</div><img class="cover-art" src="'+coverPath+'" alt="" draggable="false" fetchpriority="high"><div class="cover-caption"><span>FORTUNA</span><span>✦</span><span>INGEGNO</span></div></div><div class="home-actions">'+(saved&&!['won','lost'].includes(saved.phase)?btn('Riprendi il viaggio · Giro '+saved.round,'resume',false,'primary')+btn('Nuova partita','new',false,'secondary'):btn('Inizia il viaggio','new',false,'primary')+(saved?btn('Ultimo viaggio','resume',false,'secondary'):''))+'<div class="home-modes">'+btn('Sfide · '+Object.keys(profile.challenges??{}).length+'/15','challenges')+btn('Sfida del giorno','daily',dailyBusy||!dailyAvailable(profile,utcDay()))+'</div>'+btn(tutorialComplete?'Ripeti il tutorial':'Impara a giocare','tutorial-start',false,'tutorial-entry')+'</div><footer class="home-footer"><span>8 TAVOLE · 63 CASELLE</span><span>ALPHA 0.53.1</span></footer></section>';
 }else{
  const r=run;if(r.phase!=='won'&&r.phase!=='lost')body+='<div class="mini pawn-run-label">'+(portraitIds.has(pawnOf(r))?portrait(pawnOf(r),'pawn-hud'):'')+esc(pawn(pawnOf(r)).name)+' · '+(r.mode==='daily'?'Giornaliera locale, non classificata':r.mode==='challenge'?'Sfida '+r.challengeId:r.mode==='endless'?'Endless':'Piumaggio '+levelOf(r))+'</div>'+stats(r)+feathers(r);
  if(r.phase==='roundWon')body+=shopView(r);
  else if(r.phase==='won'||r.phase==='lost')body+=endingView(r);
  else{
   const p=currentPreview(r);
   const last=r.last?'Ultimo tiro: +'+num(r.last.score)+' punti · '+r.last.gooseCount+' Oche · '+r.last.distance+' caselle percorse · Moltiplicatore ×'+formatFactor(r.last.factor):'Partenza: raggiungi il giardino.';
   body+='<div class="rule-strip">'+(r.rule!=='none'?'<button class="rule-open" data-action="show-encounter" aria-label="Dettagli della regola del Giro">'+(ruleInfo(r.rule)&&ruleArt.has(ruleInfo(r.rule)!.id)?ruleImage(r.rule,'rule-thumb'):'')+'<span>'+esc(ruleInfo(r.rule)?.name??'Regola')+'</span>'+bossCueView(r)+'<span aria-hidden="true">ⓘ</span></button>':'<span class="mini">Nessuna penalità speciale</span>')+(r.contract?btn('Contratto: '+({single:'un dado',even:'movimento pari',seven:'somma 7',double:'due uguali'})[r.contract]+' ⓘ','contract-guide',false,'contract-button'):'')+'</div><div class="board-wrap playable-board">'+board(r.phase==='choice'?{...r,position:displayedPosition(r)}:r,p.targets)+'</div>'+talismanBar(r,'PREP')+'<div class="status action-summary"><div class="turn-summary">'+(r.last?'<button class="last-turn-button" data-action="turn-detail">Ultimo lancio <strong>+'+num(r.last.score)+'</strong> <span aria-hidden="true">ⓘ</span><small class="last-arrival">Casella '+r.position+' · '+esc(r.position===0?'Partenza':names[cellKind(r,r.position)])+'</small></button>':'<span class="mini">Raggiungi la soglia e il Giardino</span>')+(threeMode?'<div class="camera-controls" aria-label="Telecamera">'+btn('Atlante','board-overview',false,'camera-option '+(!boardFocus?'chosen':''))+btn('Viandante','board-focus',false,'camera-option '+(boardFocus&&!cinemaCamera?'chosen':''))+btn('Cinema','board-cinema',false,'camera-option '+(cinemaCamera?'chosen':''))+'</div>':btn(boardFocus?'Panorama':'Zoom','board-focus',false,'map-open camera-button'))+btn('Mappa','inspect-cell',false,'map-open')+'</div><div class="preview-summary"><span class="selected-label" data-tactical-preview="'+(p.ready?'checkpoint-v1':'inactive')+'">'+esc(p.text)+'</span>'+btn('Bussola','odds',!p.ready,'odds-open')+btn('Dadi ⓘ','dice-guide',false,'map-open')+'</div></div><div class="tray" style="grid-template-columns:repeat('+r.bag.tray.length+',minmax(0,1fr))">'+r.bag.tray.map(id=>{const d=r.bag.dice[id];return '<button class="die material-'+d.material+' '+(selected.includes(id)?'selected':'')+'" data-action="die:'+id+'" aria-pressed="'+selected.includes(id)+'" '+(r.phase!=='prep'?'disabled':'')+'><span class="die-display">'+dieArt(d.material,'die-illustration')+'<span class="faces">'+d.faces.map(f=>'<span class="face-chip">'+esc(face(f))+'</span>').join('')+'</span></span><span class="material">'+mats[d.material]+'</span><span class="die-check" aria-hidden="true">'+(selected.includes(id)?'✓':'')+'</span></button>';}).join('')+'</div><div class="rollbar">'+btn('Cambia dadi · '+r.blows,'blow',!!blowBlock(r,selected))+btn(selected.length?'Lancia '+selected.length+(selected.length===1?' dado':' dadi'):'Scegli i dadi','roll',!!rollBlock(r,selected),'primary')+'</div>'+(r.phase==='prep'&&(rollBlock(r,selected)||blowBlock(r,selected)&&selected.length)?'<p class="action-hint" role="status">'+esc(rollBlock(r,selected)??blowBlock(r,selected)??'')+'</p>':'');
   if(r.phase==='adjust'){
    const p=r.pending!;const wild=p.unresolved[0];
    body+=modal('Il lancio','<div class="dice-stage" aria-label="Vassoio dei dadi tridimensionali"></div><div class="dice-stage-status" role="status">'+(revealRoll?'I dadi rotolano…':'Risultato del lancio')+'</div>'+(revealRoll?btn('Salta animazione','skip-dice',false,'dice-skip'):'')+'<div class="rolled-dice">'+p.input.roll.map((x,i)=>'<div class="rolled-die" style="--die-index:'+i+'">'+dieArt(x.material,'rolled-art')+'<strong class="rolled-value">'+esc(face((x.face==='wild'&&!p.unresolved.includes(x.id))||(typeof x.face==='number'&&x.resolved!==x.face)?x.resolved:x.face))+'</strong><span class="rolled-material">'+mats[x.material]+' · '+esc(x.id)+'</span></div>').join('')+'</div><div class="choices">'+adjustmentControls(r)+btn('Avanza','confirm',!!wild,'primary')+'</div>');
   }
   if(r.phase==='choice'){
    const c=r.choice!,forecasts=forecastChoices(r),garden=c.kind==='gate'?gardenCopy(r,forecasts):null;
    const prize=garden?'<div class="garden-reward" data-garden-prize="'+garden.payout+'"><div class="garden-reward-head"><strong>Premio entrando ora</strong><strong>'+garden.payout+' Ducati</strong></div><div class="garden-reward-parts">'+garden.items.map(([name,value])=>'<span>'+esc(name)+' <b>'+value+'</b></span>').join('')+'</div><p class="mini">'+esc(garden.next)+' Margine bonus Overkill: +'+garden.headroom+' Ducati.</p><p class="mini">'+esc(garden.warning)+'</p></div>':'';
    const options=forecasts.map(x=>{const view=choiceCopy(r,x);return '<button class="choice-forecast-option" data-choice-state="'+view.status+'" data-action="choice:'+esc(x.option)+'"><strong>'+esc(CHOICE_LABELS[x.option]??x.option)+'</strong><span class="choice-result">'+esc(view.headline)+'</span><small>'+esc(view.detail)+'</small></button>';}).join('');
    body+=modal(({gate:'Il cancello è aperto',inn:'La Locanda',prison:'La Prigione',fork:'Il Bivio'})[c.kind],'<p class="choice-explanation">'+esc(({gate:'Hai raggiunto i punti richiesti. Confronta il premio se entri con le conseguenze del rimbalzo.',inn:'Puoi proseguire senza spendere nulla oppure scambiare lanci per ricompense.',prison:pawnOf(r)==='P03'?'Come Galeotto puoi accettare il contratto senza perdere i punti del prossimo lancio se fallisci. Pagare ti evita comunque il vincolo del contratto.':'Paga per uscire subito oppure accetta un contratto: ottieni due numeri uguali al prossimo lancio.',fork:'Il Sigillo Bivio ti permette di fermarti oppure proseguire di altre due caselle.'})[c.kind])+'</p>'+prize+'<div class="choice-forecast" data-choice-forecast="resolver-v1" data-encounter-position="'+displayedPosition(r)+'"><div class="choice-forecast-caption">CASELLA '+displayedPosition(r)+' · CONSEGUENZE DELLA SCELTA</div><div class="choices">'+options+'</div><p class="mini">Punti di questo lancio, lanci e Ducati dopo la risoluzione. Le altre scelte e gli effetti casuali sui dadi restano da risolvere.</p></div>');
   }
  }
 }
 if(renewalOpen&&run?.phase==='roundWon'&&!showHome)body+=renewalModal(run);
 if(run&&talPick&&!showHome)body+=talismanModal(run,talPick);
 if(run&&featherPick&&!showHome)body+=featherModal(run,featherPick);
 if(run&&exchangePick&&!showHome)body+=exchangeModal(run,exchangePick);
 if(run&&encounterOpen&&!showHome&&run.rule!=='none')body+=encounterModal(run);
 if(showChallenges&&showHome)body+=modal('Quindici sfide',challengesUnlocked(profile)?'<div class="pawnlist">'+CHALLENGES.map(c=>'<article class="offer"><strong>'+esc(c.name)+(profile.challenges?.[c.id]?' ✓':'')+'</strong><p>'+c.rounds+' Giri · '+esc(CHALLENGE_COPY[c.id])+'</p>'+btn('Gioca','challenge:'+c.id,false,'primary')+'</article>').join('')+'</div>'+btn('Indietro','cancel-challenges'):'<p>Completa cinque partite classiche o vinci una partita per sbloccare le sfide.</p>'+btn('Indietro','cancel-challenges'));
 if(choosePawn&&showHome){
 const p=pawn(activePawn),available=unlocked(profile,p.id),progress=p.metric?Math.min(profile.metrics[p.metric],p.goal):0;
 const unlockLabels={doubles:'Realizza 5 Doppi',contracts:'Completa 3 contratti',seals:'Installa 5 Sigilli',resets:'Effettua 3 resurrezioni',glass:'Rompi 3 dadi di Vetro'};
 body+='<div class="modal pawn-modal"><section class="pawn-panel" role="dialog" aria-modal="true" aria-label="Scegli la tua pedina"><div class="pawn-head"><div class="eyebrow">I VIANDANTI</div><h2>Scegli la tua pedina</h2>'+btn('×','cancel-pawn',false,'pawn-close')+'</div><div class="pawn-stage '+(available?'':'locked')+'"><div class="portrait-disc"></div>'+portrait(p.id,'pawn-hero')+'<div class="pawn-index">'+p.id.slice(1)+' / 06</div></div><div class="pawn-info"><h3>'+esc(p.name)+'</h3><p>'+esc(PAWN_COPY[p.id])+'</p>'+pawnStrategyView(p.id)+(available?'<label class="asc-label" for="asc-'+p.id+'">Difficoltà (Piumaggio)</label><select class="asc-select" id="asc-'+p.id+'">'+ASCENSIONS.slice(0,maxAscension(profile,p.id)+1).map((a,i)=>'<option value="'+i+'">'+i+' · '+esc(a[0]+' — '+DIFFICULTY_COPY[i])+'</option>').join('')+'</select><div class="difficulty-preview">'+difficultyView(p.id,0)+'</div>':'<div class="pawn-lock">'+esc(p.metric?unlockLabels[p.metric]:'')+' · '+progress+'/'+p.goal+'<div class="progress"><span style="width:'+100*progress/p.goal+'%"></span></div></div>')+'</div><div class="pawn-roster">'+PAWNS.map(x=>'<button class="pawn-tab '+(activePawn===x.id?'current':'')+' '+(unlocked(profile,x.id)?'':'locked')+'" data-action="inspect-pawn:'+x.id+'" aria-label="'+esc(x.name)+'" aria-pressed="'+(activePawn===x.id)+'">'+portrait(x.id,'pawn-thumb')+'<span>'+x.id.slice(1)+'</span></button>').join('')+'</div>'+btn(available?'Inizia il viaggio':'Pedina bloccata','pawn:'+p.id,!available,'primary pawn-play')+'</section></div>';
 }
 if(help)body+=helpModal();
 if(storyOpen)body+=storyModal();
 if(turnDetail&&run&&!showHome&&run.last)body+=turnBreakdown(run);
 if(inspectCell!==null&&run&&!showHome)body+=cellInfo(run,inspectCell);
 if(oddsOpen&&run&&!showHome)body+=oddsModal(run);
 if(diceGuideOpen)body+=diceGuide(showHome?null:run);
 if(contractOpen&&run?.contract&&!showHome)body+=contractGuide(run);
 if(nextRuleOpen&&run?.phase==='roundWon'){const next=upcomingRule(run),info=ruleInfo(next);body+=modal('Il tuo viaggio',journeyView(run)+(info?'<details class="journey-encounter"><summary>'+esc(info.name)+' · Prossima regola</summary>'+ruleImage(next,'next-rule-hero')+'<p>'+esc(bossGuide(run,true)?.judgeAct?bossGuide(run,true)!.warning:ruleDescription(next))+'</p>'+bossTacticsView(run,true)+'</details>':'')+btn('Chiudi','close-next-rule',false,'primary'));}
 if(audioOpen)body+=audioModal();
 if(graphicsOpen)body+=graphicsModal();
 app.innerHTML=body+(throwOpen?throwDialog():'')+'</div>';royalInterface();immersiveHUD();installAtlasDiceHUD();refreshAdjustmentComparison();syncBoard(mayRetainBoard(previousScreen,screenSnapshot()));showDiceScene();bindThrowPad();bindForgePreview();stageScreenTransition(previousScreen);scheduleBoardPreload();
}
const val=(id:string)=>(document.getElementById(id) as HTMLSelectElement).value;
app.addEventListener('input',e=>{
 const target=e.target;
 if(!audioOpen||!(target instanceof HTMLInputElement)||!['music-volume','effects-volume'].includes(target.id))return;
 const key=target.id==='music-volume'?'music':'effects';
 audioPrefs=normalizeAudio({...audioPrefs,[key]:Number(target.value)});storeAudio();
 const output=app.querySelector('#'+key+'-output');if(output)output.textContent=audioPrefs[key]+'%';
 const preview=app.querySelector<HTMLButtonElement>('[data-action="audio-preview"]');if(preview)preview.disabled=!audioPrefs.enabled||!audioPrefs.effects;
});
app.addEventListener('change',e=>{
 const target=e.target;
 if(target instanceof HTMLSelectElement&&target.classList.contains('asc-select')&&choosePawn){const level=Number(target.value);if(Number.isInteger(level)&&level>=0&&level<=maxAscension(profile,activePawn)){const g=difficultyGuide(activePawn,level),resource=app.querySelector('.pawn-resource-line'),preview=app.querySelector('.difficulty-preview');if(resource)resource.innerHTML='<span><b>'+g.turns+'</b> lanci</span><span><b>'+g.feathers+'</b> Piume</span><span><b>'+g.talismans+'</b> Talismani</span>';if(preview)preview.innerHTML=difficultyView(activePawn,level);}return;}
 if(target instanceof HTMLSelectElement&&talPick&&run?.phase==='adjust'&&['tal-die','tal-delta'].includes(target.id)){refreshAdjustmentComparison();return;}
 if(target instanceof HTMLSelectElement&&run?.phase==='roundWon'&&shopTab==='forge'&&['forge-die','forge-index','forge-face','forge-material'].includes(target.id)){
  if(target.id==='forge-die')forgeDie=target.value;else if(target.id==='forge-index')forgeIndex=Number(target.value);else if(target.id==='forge-face')forgeOffer=Number(target.value);else forgeMat=Number(target.value);
  render();return;
 }
 if(target instanceof HTMLSelectElement&&target.id==='inspect-position'&&inspectCell!==null){const p=Number(target.value);if(Number.isInteger(p)&&p>=1&&p<=63){inspectCell=p;render();}return;}
 if(target instanceof HTMLSelectElement&&target.id==='story-entry'&&storyOpen){openStory(target.value);return;}
 if(!(target instanceof HTMLSelectElement)||target.id!=='seal-target')return;
 app.querySelectorAll<HTMLButtonElement>('.seal-map-cell').forEach(cell=>{
  const chosen=cell.dataset.action==='seal-cell:'+target.value;
  cell.classList.toggle('chosen',chosen);cell.setAttribute('aria-pressed',String(chosen));
 });
 const details=app.querySelector('.seal-placement');if(details&&run&&sealPick)details.innerHTML=sealPlacementView(run,sealPick,Number(target.value));
});
app.addEventListener('click',e=>{
 const origin=e.target as Element;
 const target=origin.closest<HTMLButtonElement>('button[data-action]');
 if(!target){const cell=origin.closest('.playable-board .cell');if(cell&&run&&!showHome&&run.phase==='prep'&&!motionBusy&&!app.querySelector('.modal')){inspectCell=Number(cell.getAttribute('data-position'));render();}return;}
 if(target.disabled)return;
 const [action,a,b]=target.dataset.action!.split(':');
 if(action==='retry-board'||action==='retry-board-light'){if(!motionBusy){const url=new URL(location.href);if(action==='retry-board-light'){url.searchParams.set('quality','light');url.searchParams.set('qualityChoice','explicit');}url.searchParams.set('v','0531');url.searchParams.delete('debugRenderer');if(url.href===location.href)location.reload();else location.href=url.href;}return;}
 if(chapterSkip){if(action==='skip-chapter')chapterSkip();return;}
 if(throwOpen){if(action==='cancel-throw'){throwOpen=false;restoreThrowCamera=true;render();restoreThrowCamera=false;}else if(action==='accessible-throw')commitGesture(DEFAULT_THROW);return;}
 if(diceRolling){if(action==='skip-dice'){if(diceScene)diceScene.skip();else{clearDiceScene();render();}}return;}
 if(audioOpen){
  if(action==='audio-close'){audioOpen=false;render();}
  else if(action==='audio-toggle'){audioPrefs={...audioPrefs,enabled:!audioPrefs.enabled};storeAudio();if(audioPrefs.enabled)void soundscape.unlock().then(ok=>{if(ok)sound('tap');});render();}
  else if(action==='haptic-toggle'){haptics=!haptics;try{localStorage.setItem(HAPTIC_KEY,haptics?'on':'off');if(haptics&&!matchMedia('(prefers-reduced-motion: reduce)').matches)navigator.vibrate?.(12);}catch{}render();}
  else if(action==='audio-preview'){void soundscape.unlock().then(ok=>{if(ok)sound('combo');});}
  return;
 }
 if(action==='hud-explore'&&!motionBusy&&run?.phase==='prep'&&!app.querySelector('.modal')){toggleExplore();return;}
 if(audioPrefs.enabled&&soundscape.state!=='running')void soundscape.unlock();
 if(action==='graphics-settings'&&!motionBusy){help=false;graphicsOpen=true;render();return;}
 if(graphicsOpen){if(action==='graphics-diagnostic'&&gpu&&'startPerformanceAudit' in gpu){if(diagnosticRecording){diagnosticReport=gpu.finishPerformanceAudit();diagnosticRecording=false;render();}else{diagnosticReport='';diagnosticRecording=true;gpu.startPerformanceAudit();graphicsOpen=false;render();}return;}else if(action==='graphics-copy'){const area=app.querySelector<HTMLTextAreaElement>('.graphics-report');if(area){area.focus();area.select();const copied=()=>{target.textContent='Copiato';};if(navigator.clipboard)void navigator.clipboard.writeText(area.value).then(copied,()=>{try{if(document.execCommand('copy'))copied();}catch{}});else{try{if(document.execCommand('copy'))copied();}catch{}}}return;}else if(action==='graphics-close'){graphicsOpen=false;render();}else if(action==='graphics-quality'&&['full','ultra','light'].includes(a)){const url=new URL(location.href);if(a==='full'){url.searchParams.delete('quality');url.searchParams.delete('qualityChoice');}else{url.searchParams.set('quality',a);url.searchParams.set('qualityChoice','explicit');}url.searchParams.set('v','0531');url.searchParams.delete('debugRenderer');if(url.href===location.href)location.reload();else location.href=url.href;}return;}
 if(action==='audio-settings'&&!motionBusy){help=false;audioOpen=true;render();return;}
 if(action==='die'||action==='tutorial-die'||action==='shop-tab'||action==='inspect-pawn')sound('tap');
 if(tutorial||tutorialFinished){
  if(action==='tutorial-exit'){tutorial=null;tutorialFinished=false;render();return;}
  if(!tutorial)return;
  if(action==='tutorial-roll'){if(ready(tutorial)){throwOpen=true;render();}return;}
  if(action==='tutorial-die')tutorial=selectDie(tutorial,a);
  else if(action==='tutorial-next'){
   const next=advanceLesson(tutorial);
   if(!next){tutorial=null;tutorialFinished=true;tutorialComplete=true;try{localStorage.setItem('spirale63.tutorial.v1','done');}catch{}}
   else tutorial=next;
  }else if(['tutorial-roll','tutorial-confirm','tutorial-enter','tutorial-blow','tutorial-buy'].includes(action)){const before=tutorial;tutorial=perform(tutorial,action.slice(9) as Parameters<typeof perform>[1]);if(tutorial!==before)sound(action==='tutorial-roll'?'dice':action==='tutorial-blow'?'blow':action==='tutorial-buy'?'coin':action==='tutorial-enter'?'clear':'score');}
  revealRoll=action==='tutorial-roll'&&tutorial?.run.phase==='adjust';render();revealRoll=false;return;
 }
 if(action==='tutorial-start'&&!motionBusy&&!encounterOpen&&!storyOpen){tutorial=newTutorial();tutorialFinished=false;help=false;render();return;}
 if(motionBusy){if(action==='skip-motion')skipMotion?.();return;}
 if(nextRuleOpen){if(action==='close-next-rule'){nextRuleOpen=false;render();}return;}
 if(action==='next-rule'&&run?.phase==='roundWon'){nextRuleOpen=true;render();return;}
 if(inspectCell!==null){if(action==='close-cell'){inspectCell=null;render();}else if(action==='inspect-prev'||action==='inspect-next'){inspectCell=Math.max(1,Math.min(63,inspectCell+(action==='inspect-prev'?-1:1)));render();}return;}
 if(diceGuideOpen){if(action==='close-dice-guide'){diceGuideOpen=false;render();}return;}
 if(contractOpen){if(action==='close-contract-guide'){contractOpen=false;render();}else if(action==='waive-contract'&&run){contractOpen=false;const current=run;apply(()=>waiveImpossibleContract(current));}return;}
 if(action==='dice-guide'){diceGuideOpen=true;render();return;}
 if(action==='contract-guide'&&run?.contract){contractOpen=true;render();return;}
 if(oddsOpen){if(action==='close-odds'){oddsOpen=false;render();}return;}
 if(['board-overview','board-focus','board-cinema'].includes(action)&&run&&run.phase==='prep'){if(action==='board-overview'){boardFocus=false;cinemaCamera=false;}else if(action==='board-cinema'){boardFocus=true;cinemaCamera=true;}else{boardFocus=threeMode?true:!boardFocus;cinemaCamera=false;}const svg=app.querySelector<SVGSVGElement>('.playable-board svg.board');if(threeMode&&gpu&&'setCamera' in gpu&&svg&&gpu.active(svg)){const p=boardPoint(run.position,svg.getAttribute('data-mirror')==='true');gpu.setCamera(cameraMode(),p.x,p.y,true);for(const button of app.querySelectorAll<HTMLButtonElement>('.camera-option')){const chosen=button.dataset.action===action;button.classList.toggle('chosen',chosen);button.setAttribute('aria-pressed',String(chosen));}return;}render();return;}
 if(action==='inspect-cell'&&run&&run.phase==='prep'){inspectCell=Math.max(1,run.position);render();return;}
 if(action==='odds'&&run?.phase==='prep'&&selected.length){oddsOpen=true;render();return;}
 if(turnDetail){if(action==='close-turn-detail'){turnDetail=false;render();}return;}
 if(action==='turn-detail'&&run?.last){turnDetail=true;render();return;}
 if(encounterOpen){if(action==='close-encounter'){encounterOpen=false;render();}else if(action==='boss-cloak'&&run&&canUseBossCloak(run)){encounterOpen=false;const before=run;apply(()=>useTalisman(before,'T11'));if(run!==before)talismanFeedback('T11');}return;}
 if(storyOpen){
  if(action==='story-close'){storyOpen=false;render();}
  else if(action==='story-prev'||action==='story-next'){const i=story.unlocked.indexOf(storyId)+(action==='story-prev'?-1:1);if(i>=0&&i<story.unlocked.length)openStory(story.unlocked[i]);}
  else if(action==='story-quiet'){story={...story,quiet:!story.quiet};storeStory();render();}
  return;
 }
 if(action==='story'){openStory(a);return;}
 if(action==='show-encounter'&&run&&run.rule!=='none'){encounterOpen=true;render();return;}
 if(action==='help'){help=!help;render();return;}
 if(action==='challenges'){showChallenges=true;render();return;}
 if(action==='cancel-challenges'){showChallenges=false;render();return;}
 if(action==='challenge'){if(!challengesUnlocked(profile))return;if(saved&&!['lost','won'].includes(saved.phase)&&!window.confirm('Sostituire la partita salvata?'))return;showChallenges=false;showHome=false;apply(()=>startChallenge(crypto.randomUUID?.()??String(Date.now()),a as ChallengeId));return;}
 if(action==='daily'){const date=utcDay();if(dailyBusy||!dailyAvailable(profile,date))return;if(saved&&!['lost','won'].includes(saved.phase)&&!window.confirm('Sostituire la partita salvata? La sfida giornaliera consente un solo tentativo.'))return;dailyBusy=true;render();dailySeed(date).then(seed=>{profile=markDaily(profile,date);saveProfile(localStorage,profile);showHome=false;apply(()=>startDaily(seed,date));}).catch(()=>{error='Impossibile avviare la sfida giornaliera.';render();}).finally(()=>{dailyBusy=false;render();});return;}
 if(action==='new'){choosePawn=true;activePawn='P01';showHome=true;render();return;}
 if(action==='inspect-pawn'){if(PAWNS.some(x=>x.id===a)){activePawn=a as PawnId;render();}return;}
 if(action==='cancel-pawn'){choosePawn=false;render();return;}
 if(action==='pawn'){start(a as PawnId,Number((document.getElementById('asc-'+a) as HTMLSelectElement|null)?.value??0));return;}
 if(action==='resume'&&saved){run=saved;showHome=false;selected=[];extraPage=false;encounterOpen=false;render();return;}
 if(action==='home'){showHome=true;selected=[];sealPick=null;featherPick=null;exchangePick=null;exchangeOut=null;renewalOpen=false;render();return;}
 if(!run)return;const r=run;
 switch(action){
 case 'die':if(r.phase!=='prep')return;if(selected.includes(a))selected=selected.filter(x=>x!==a);else if(selected.length<selectionLimit(r)){selected.push(a);recentDie=a;}else{selected=[...selected.slice(1),a];recentDie=a;}render();recentDie=null;break;
 case 'baro':apply(()=>baroFlip(r,a));break;
 case 'roll':if(!rollBlock(r,selected)){throwOpen=true;render();}break;
 case 'blow':apply(()=>useBlow(r,selected));break;
 case 'wild':apply(()=>chooseWild(r,a,Number(b)));break;
 case 'confirm':apply(()=>confirmRoll(r));break;
 case 'choice':apply(()=>choose(r,r.choice!.id,a));break;
 case 'endless':apply(()=>continueEndless(r));break;
 case 'next':extraPage=false;shopTab='feathers';featherPick=null;forgeMode='face';forgeDie='';forgeIndex=forgeOffer=forgeMat=0;apply(()=>nextRound(r));break;
 case 'buy-tal':apply(()=>buyTalisman(r,a as TalismanId));break;
 case 'tal':talPick=a as TalismanId;render();break;
 case 'cancel-tal':talPick=null;render();break;
 case 'confirm-tal':{const id=talPick!;const target=readTalismanTarget();talPick=null;apply(()=>useTalisman(r,id,target));if(run!==r&&(run?.talismans??[]).length<(r.talismans??[]).length)talismanFeedback(id);break;}
 case 'exchange':if(r.phase==='roundWon'&&r.shop?.feathers.includes(a as FeatherId)){featherPick=null;exchangePick=a as FeatherId;exchangeOut=null;render();}break;
 case 'exchange-select':if(exchangePick&&exchangeGuide(r,exchangePick).some(x=>x.outgoing===a&&x.valid)){exchangeOut=a as FeatherId;render();}break;
 case 'exchange-cancel':exchangePick=null;exchangeOut=null;render();break;
 case 'exchange-confirm':if(exchangePick&&exchangeOut&&exchangeGuide(r,exchangePick).some(x=>x.outgoing===exchangeOut&&x.valid)){const incoming=exchangePick,outgoing=exchangeOut;exchangePick=null;exchangeOut=null;extraPage=false;apply(()=>exchangeFeather(r,outgoing,incoming));}break;
 case 'buy':extraPage=false;apply(()=>buyFeather(r,a as FeatherId));break;
 case 'sell':if(r.phase==='roundWon'&&r.feathers.includes(a as FeatherId)&&window.confirm('Vendere '+feather(a as FeatherId).name+'?')){featherPick=null;apply(()=>sellFeather(r,a as FeatherId));}break;
 case 'up':{const ids=[...r.feathers],i=ids.indexOf(a as FeatherId);if(i>0){[ids[i-1],ids[i]]=[ids[i],ids[i-1]];apply(()=>reorderFeathers(r,ids));}break;}
 case 'feather':featherPick=a as FeatherId;render();break;
 case 'close-feather':featherPick=null;render();break;
 case 'relic-left':
 case 'relic-right':{const ids=[...r.feathers],i=ids.indexOf(a as FeatherId),j=i+(action==='relic-left'?-1:1);if(i>=0&&j>=0&&j<ids.length){[ids[i],ids[j]]=[ids[j],ids[i]];apply(()=>reorderFeathers(r,ids));}break;}
 case 'offer-page':extraPage=a==='extra';render();break;
 case 'shop-tab':if(['feathers','seals','talismans','forge'].includes(a)){shopTab=a as typeof shopTab;render();}break;
 case 'seal':sealPick=a as SealId;render();break;
 case 'seal-cell':{const select=app.querySelector<HTMLSelectElement>('#seal-target');if(select&&standardCell(r,Number(a))&&!r.seals[Number(a)]){select.value=a;select.dispatchEvent(new Event('change',{bubbles:true}));}break;}
 case 'cancel-seal':sealPick=null;render();break;
 case 'confirm-seal':{const id=sealPick!,p=Number(val('seal-target'));sealPick=null;apply(()=>buySeal(r,id,p));break;}
 case 'reroll':if(r.phase==='roundWon'){renewalOpen=true;render();}break;
 case 'cancel-renewal':renewalOpen=false;render();break;
 case 'confirm-renewal':if(renewalOpen){renewalOpen=false;extraPage=false;apply(()=>rerollShop(r));}break;
 case 'forge-mode':if(['face','material','buy','destroy'].includes(a)){forgeMode=a as typeof forgeMode;render();}break;
 case 'forge-index':if(Number.isInteger(Number(a))&&Number(a)>=0&&Number(a)<6){forgeIndex=Number(a);render();}break;
 case 'forge-face':apply(()=>forge(r,{kind:'face',id:val('forge-die'),index:Number(val('forge-index')),face:r.shop!.faceOffers[Number(val('forge-face'))]}));break;
 case 'forge-material':apply(()=>forge(r,{kind:'material',id:val('forge-die'),material:r.shop!.materialOffers[Number(val('forge-material'))]}));break;
 case 'forge-buy':apply(()=>forge(r,{kind:'buy',style:a as 'classic'|'short'|'long'}));break;
 case 'forge-destroy':if(window.confirm('Distruggere questo dado?'))apply(()=>forge(r,{kind:'destroy',id:val('forge-die')}));break;
 }
});
render();
