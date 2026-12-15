import {createStreams,bounded,shuffle} from './rng.ts';
import type {Streams} from './rng.ts';
import {startingBag,draw,rollDice,settle,ensureMinimum,resetBag,assertBag} from './bag.ts';
import type {Bag,Face,Material} from './bag.ts';
import {blow,opposite} from './bag.ts';
import {BOARD,tileAt} from './board.ts';
import {feather,seal,talisman,SEALS,TALISMANS} from './content.ts';
import type {FeatherId,SealId,Seals,TalismanId} from './content.ts';
import {stock,extraStock} from './shop.ts';
import {challenge,challengeRules,modeTarget,endlessRule,dailyPawn} from './modes.ts';
import type {ChallengeId,Mode} from './modes.ts';
import {schedule,roundBlows,cloakEligible,finalPattern} from './rules.ts';
import type {BossVersion} from './rules.ts';
import {validateAscension,priceAt,sealPriceAt,turnsAt,blowsAt,slotsAt} from './ascension.ts';
import {pawn,baseTurns,featherSlots,talismanSlots,sealPrice,emptyMetrics} from './pawns.ts';
import type {PawnId,Metrics,PawnVersion} from './pawns.ts';
import type {Shop} from './shop.ts';
import {roundTarget,reward} from './score.ts';
import type {BalanceVersion} from './score.ts';
import {resolveTurn} from './turn.ts';
import type {TurnInput,TurnResult,TurnPending,RollFace,Contract,LandEcho} from './turn.ts';

type Rule=NonNullable<TurnInput['rule']>;
export type PrepBonus=NonNullable<TurnInput['talismanBonus']>&Readonly<{lock?:{id:string;index:number};used?:readonly TalismanId[];blew?:boolean}>;
type Pending=Readonly<{adjusted?:boolean;input:TurnInput;choices:readonly string[];unresolved:readonly string[]}>;
export type Run=Readonly<{seed:string;phase:'prep'|'adjust'|'choice'|'roundWon'|'won'|'lost';round:number;position:number;score:bigint;target:bigint;turns:number;coins:number;roundBonus:number;resets:number;contract:Contract|null;previousMovement:number|null;rule:Rule;bag:Bag;rng:Streams;completed:readonly bigint[];pending:Pending|null;choice:TurnPending['choice']|null;last:TurnResult|null;feathers:readonly FeatherId[];retired:readonly FeatherId[];seals:Seals;shop:Shop|null;blows:number;counters?:Readonly<Partial<Record<FeatherId,number>>>;usedMeridians?:readonly number[];previousEcho?:LandEcho;talismans?:readonly TalismanId[];prepBonus?:PrepBonus;pawn?:PawnId;metrics?:Metrics;baroUsed?:boolean;runResets?:number;ruleSchedule?:readonly Rule[];rollNumber?:number;ascension?:number;extraPrison?:number;mode?:Mode;challengeId?:ChallengeId;dailyDate?:string;extraGeese?:readonly number[];extraMazes?:readonly number[];baroCount?:number;forgeCount?:number;balanceVersion?:BalanceVersion;marketVersion?:'guided-v1';pawnVersion?:PawnVersion;bossVersion?:BossVersion;journeyVersion?:'milestones-v1'}>;
export const trayCapacity=(run:Run)=>run.feathers.includes('F020')?4:3;
export const selectionLimit=(run:Run)=>run.challengeId==='C05'?1:run.rule==='heavy'||run.challengeId==='C06'?2:run.feathers.includes('F020')?3:2;
export const requiredDice=(run:Run)=>run.rule==='heavy'||run.challengeId==='C06'?2:0;
export const maxRounds=(run:Run)=>run.mode==='endless'?1000:run.challengeId?challenge(run.challengeId).rounds:8;
export const baroAvailable=(run:Run)=>pawnOf(run)==='P02'&&(run.baroCount??(run.baroUsed?1:0))<(run.challengeId==='C04'?2:1);
export const runTurns=(run:Run)=>run.challengeId==='C03'?7:run.challengeId==='C05'?18:run.challengeId==='C09'?8:run.challengeId==='C14'?15:turnsAt(pawnOf(run),levelOf(run),(!run.mode||run.mode==='classic'||run.mode==='endless')&&!run.challengeId?run.pawnVersion:undefined);
export const upcomingRule=(run:Run)=>run.round>=8&&run.mode==='endless'?endlessRule(run.seed,run.round+1):(run.ruleSchedule??schedule(run.seed))[run.round]??'none';
export const pawnOf=(run:Run)=>run.pawn??'P01';
export const levelOf=(run:Run)=>run.ascension??0;
export const merchandisePrice=(run:Run,base:number)=>priceAt(base,levelOf(run))+(run.challengeId==='C11'?2:0);
export const sealCost=(run:Run,base:number)=>sealPriceAt(pawnOf(run),base+(run.challengeId==='C11'?2:0),levelOf(run));
export const talismanCapacity=(run:Run)=>slotsAt(pawnOf(run),levelOf(run));
export const standardCell=(run:Run,p:number)=>Number.isInteger(p)&&p>=1&&p<=62&&tileAt(p).kind==='standard'&&!(pawnOf(run)==='P05'&&p===35)&&run.extraPrison!==p&&!run.extraGeese?.includes(p)&&!run.extraMazes?.includes(p);
export function newRun(seed:string,pawnId:PawnId='P01',ascension=0,balanceVersion:BalanceVersion='gradual',marketVersion?:'guided-v1',pawnVersion?:PawnVersion,bossVersion?:BossVersion,journeyVersion?:'milestones-v1'):Run {
  pawn(pawnId);validateAscension(ascension);
  let rng=createStreams(seed);const start=startingBag(rng.bag);
  const dice={...start.bag.dice},seals:Record<number,SealId>={};
  if(pawnId==='P02')dice.d1={...dice.d1,faces:[1,2,4,4,5,5]};
  if(pawnId==='P06')for(const id of ['d1','d2'])dice[id]={...dice[id],material:'glass'};
  let extraPrison:number|undefined;
  if(ascension>=4){const cells=BOARD.filter(t=>t.kind==='standard'&&t.position>=20&&t.position<=50&&!(pawnId==='P05'&&t.position===35)).map(t=>t.position);const x=bounded(rng.setup,cells.length);rng={...rng,setup:x.state};extraPrison=cells[x.value];}
  if(pawnId==='P04'){
    const cells=BOARD.filter(t=>t.kind==='standard'&&t.position!==extraPrison).map(t=>t.position),pool=SEALS.map(s=>s.id);
    for(let i=0;i<3;i++){const a=bounded(rng.setup,cells.length),b=bounded(a.state,pool.length);rng={...rng,setup:b.state};seals[cells.splice(a.value,1)[0]]=pool.splice(b.value,1)[0];}
  }
  const d=draw({...start.bag,dice},start.state);
  return {seed,ascension,balanceVersion,...(marketVersion?{marketVersion}:{}),...(pawnVersion?{pawnVersion}:{}),...(bossVersion?{bossVersion}:{}),...(journeyVersion?{journeyVersion}:{}),...(extraPrison===undefined?{}:{extraPrison}),ruleSchedule:schedule(seed),rollNumber:0,pawn:pawnId,metrics:emptyMetrics(),baroUsed:false,runResets:0,phase:'prep',round:1,position:0,score:0n,target:roundTarget(1,ascension,false,balanceVersion),turns:turnsAt(pawnId,ascension,pawnVersion),coins:4,roundBonus:0,resets:0,contract:null,previousMovement:null,rule:'none',bag:d.bag,rng:{...rng,bag:d.state},completed:[],pending:null,choice:null,last:null,feathers:[],retired:[],seals,shop:null,blows:blowsAt('none',ascension),counters:{},usedMeridians:[],previousEcho:{bonusP:0,effects:[]}};
}
/** Shared pure construction for committed rolls and public forecasts. No RNG. */
export function rollFaceAt(run:Run,id:string,index:number):RollFace{
  const die=run.bag.dice[id];if(!die||!Number.isInteger(index)||index<0||index>=6)throw Error('invalid face index');
  const nums=die.faces.filter((f):f is number=>typeof f==='number'),face=die.faces[index];
  return {id,index,faces:die.faces,face,resolved:face==='wild'?1:face==='goose'?3:face,material:die.material,maximum:nums.length?Math.max(...nums):null,loan:die.loan};
}
export function buildTurnInput(run:Run,faces:readonly RollFace[],activeFeathers:readonly FeatherId[]=run.feathers):TurnInput{
 const rollNumber=(run.rollNumber??0)+1;
  return {rollNumber,...(run.bossVersion?{bossVersion:run.bossVersion}:{}),...(run.extraGeese?{extraGeese:run.extraGeese}:{}),...(run.extraMazes?{extraMazes:run.extraMazes}:{}),...(run.challengeId==='C09'?{resetTurns:8}:{}),...(run.challengeId==='C06'?{exactTwo:true}:{}),...(run.extraPrison===undefined?{}:{extraPrison:run.extraPrison}),position:run.position,score:run.score,target:run.target,turns:run.turns-1,coins:run.coins,roundBonus:run.roundBonus,resets:run.resets,contract:run.contract,roll:faces,rule:run.rule,previousMovement:run.previousMovement,feathers:activeFeathers,seals:run.seals,counters:run.counters??{},usedMeridians:run.usedMeridians??[],previousEcho:run.previousEcho,talismanBonus:run.prepBonus??{},galeotto:pawnOf(run)==='P03',becchino:pawnOf(run)==='P05',runResets:run.runResets??0};
}
export function suppressesFeather(run:Run){
 return !run.prepBonus?.cloak&&finalPattern(run.rule,(run.rollNumber??0)+1,run.bossVersion).suppress&&run.feathers.length>0;
}
export function validateRollSelection(run:Run,ids:readonly string[]){
 if(run.phase!=='prep'||run.turns<=0)throw Error('not ready');
 if(requiredDice(run)&&ids.length!==requiredDice(run))throw Error('heavy requires two');
 if(run.prepBonus?.lock&&!ids.includes(run.prepBonus.lock.id))throw Error('Devi lanciare il dado bloccato dalla Bussola');
 if(!ids.length||ids.length>selectionLimit(run)||new Set(ids).size!==ids.length||ids.some(id=>!run.bag.tray.includes(id)))throw Error('invalid roll selection');
}
export function startRoll(run:Run,ids:readonly string[]):Run {
  validateRollSelection(run,ids);
  const lock=run.prepBonus?.lock;
  const roll=rollDice(run.bag,run.rng.roll,ids,selectionLimit(run));
  const faces=roll.results.map(r=>rollFaceAt(run,r.id,lock?.id===r.id?lock.index:r.index));
  const rollNumber=(run.rollNumber??0)+1;
  let effectState=run.rng.effects,activeFeathers=run.feathers;
  if(suppressesFeather(run)){const x=bounded(effectState,activeFeathers.length);effectState=x.state;activeFeathers=activeFeathers.filter((_,i)=>i!==x.value);}
  const input=buildTurnInput(run,faces,activeFeathers);
  const pending={input,choices:[],unresolved:faces.filter(f=>f.face==='wild').map(f=>f.id)};
  return {...run,rollNumber,phase:'adjust',turns:run.turns-1,pending,rng:{...run.rng,roll:roll.state,effects:effectState}};
}
export function chooseWild(run:Run,id:string,value:number):Run {
  if(run.phase!=='adjust'||!run.pending||!run.pending.unresolved.includes(id)||!Number.isInteger(value)||value<1||value>6)throw Error('invalid wild');
  const p=run.pending;
  return {...run,pending:{...p,input:{...p.input,roll:p.input.roll.map(r=>r.id===id?{...r,resolved:value}:r)},unresolved:p.unresolved.filter(x=>x!==id)}};
}
/** Deterministic end-Giro payout shared with the choice forecast. */
/** Fixed milestone reward; credited once through normal committed entry. */
export function milestoneReward(run:Run,round=run.round){
 return run.journeyVersion==='milestones-v1'&&(!run.mode||run.mode==='classic'||run.mode==='endless')&&!run.challengeId&&(round===3||round===5)?3:0;
}
export function turnPrize(run:Run,result:TurnResult){
 if(!result.entered)return null;
 const bases=[5,6,7,8,9,10,12,0];
 const prize=reward(bases[run.round-1]??12,result.coins,result.turns,result.exact,run.score+result.score,run.target,levelOf(run));
 const milestone=milestoneReward(run),base=run.challengeId==='C10'?{...prize,interest:0,total:prize.total-prize.interest}:prize;
 return {...base,...(milestone?{milestone}:{}),total:base.total+milestone};
}
export function turnPayout(run:Run,result:TurnResult):number{
 return turnPrize(run,result)?.total??0;
}
function advance(run:Run,p:Pending):Run {
  const result=resolveTurn(p.input,p.choices);
  if(result.kind==='choice')return {...run,phase:'choice',pending:p,choice:result.choice};
  let effects=run.rng.effects;
  const broken:string[]=[],settlementTrace:{source:string;detail:string}[]=[];
  let dice={...run.bag.dice};
  for(const r of p.input.roll){
    if(r.material==='glass'){const x=bounded(effects,4);effects=x.state;if(x.value===0&&p.input.talismanBonus?.salt!==r.id){broken.push(r.id);settlementTrace.push({source:'glass',detail:'broken'});}else if(x.value===0)settlementTrace.push({source:'T12',detail:'protected'});}
    if(r.material==='jade'&&result.gooseCount>0&&typeof r.face==='number'&&r.face<9){
      if(r.index!==undefined){const die=dice[r.id];dice[r.id]={...die,faces:die.faces.map((f,i)=>i===r.index&&typeof f==='number'?Math.min(9,f+1):f)};settlementTrace.push({source:'jade',detail:'upgraded'});}
    }
  }
  // One random eligible numerical face per distinct visited anvil.
  for(const _ of new Set(result.events.filter(e=>e.type==='anvil').map(e=>e.position))){
    const pool=p.input.roll.filter(x=>!x.loan&&!broken.includes(x.id)).flatMap(x=>dice[x.id].faces.map((face,index)=>({id:x.id,face,index})).filter(f=>typeof f.face==='number'&&f.face<9));
    if(pool.length){const x=bounded(effects,pool.length);effects=x.state;const {id,index}=pool[x.value];const d=dice[id];dice[id]={...d,faces:d.faces.map((v,i)=>i===index&&typeof v==='number'?v+1:v)};settlementTrace.push({source:'S04',detail:'upgraded'});}
  }
  const counters={...run.counters},growthTrace:{source:FeatherId;increase:number}[]=[];
  const increase=(id:FeatherId,n:number,cap=Number.MAX_SAFE_INTEGER)=>{if(p.input.feathers?.includes(id)&&n>0){const old=counters[id]??0;counters[id]=Math.min(cap,old+n);if(counters[id]>old)growthTrace.push({source:id,increase:counters[id]-old});}};
  const ev=result.events;
  increase('F009',result.gooseCount>=2?1:0);
  increase('F018',p.input.roll.length===1?1:0,100);
  const values=p.input.roll.map(x=>x.resolved).filter(x=>typeof x==='number');
  increase('F029',values.some((v,i)=>values.indexOf(v)!==i)?1:0);
  increase('F044',3*ev.filter(e=>e.type==='land'&&['well','maze','prison'].includes(e.detail??'')).length);
  increase('F049',ev.some(e=>e.type==='contract'&&e.detail==='success')?1:0);
  increase('F059',ev.some(e=>e.type==='bounce')?1:0);
  increase('F068',broken.length);
  const seals={...run.seals};
  if(p.input.feathers?.includes('F048')){
    const count=3*ev.filter(e=>e.type==='teleport'&&e.detail==='skeleton').length;
    const pool=BOARD.filter(t=>standardCell(run,t.position)&&!seals[t.position]).map(t=>t.position);
    for(let i=0;i<count&&pool.length;i++){const x=bounded(effects,pool.length);effects=x.state;seals[pool.splice(x.value,1)[0]]='S01';settlementTrace.push({source:'F048',detail:'seal'});}
  }
  const b=ensureMinimum(settle({...run.bag,dice},p.input.roll.map(r=>r.id),broken,result.recover?p.input.roll[0].id:undefined));
  const metrics={...(run.metrics??emptyMetrics())};
  metrics.doubles+=values.some((v,i)=>values.indexOf(v)!==i)?1:0;
  metrics.contracts+=ev.filter(e=>e.type==='contract'&&e.detail==='success').length;
  metrics.resets+=ev.filter(e=>e.type==='teleport'&&e.detail==='skeleton').length;
  metrics.glass+=broken.length;metrics.seals+=Object.keys(seals).length-Object.keys(run.seals).length;
  const nextScore=run.score+result.score;
  const completed=result.entered?[...run.completed,nextScore]:run.completed;
  const payout=turnPayout(run,result);
  let phase:Run['phase']=result.defeated?'lost':result.entered?(run.round>=maxRounds(run)?'won':'roundWon'):result.turns===0?'lost':'prep';
  let rng={...run.rng,effects};
  let bag=b;
  if(phase==='prep'){const d=draw(b,rng.bag,trayCapacity(run));bag=d.bag;rng={...rng,bag:d.state};}
  let shop:Shop|null=null;
  if(phase==='roundWon'){const s=stock(rng.shop,run.feathers,run.retired);shop=marketStock(run,s.shop);rng={...rng,shop:s.state};}
  let talismans=run.talismans??[];
  if(phase==='roundWon'&&pawnOf(run)==='P06'&&[4,6,7].includes(run.round)&&talismans.length<talismanCapacity(run)){const x=bounded(rng.effects,TALISMANS.length);rng={...rng,effects:x.state};talismans=[...talismans,TALISMANS[x.value].id];}
  assertBag(bag);
  return {...run,metrics,runResets:(run.runResets??0)+ev.filter(e=>e.type==='teleport'&&e.detail==='skeleton').length,talismans,prepBonus:{},usedMeridians:result.usedMeridians,previousEcho:result.echo,counters,seals,shop,phase,position:result.position,score:nextScore,turns:result.turns,coins:result.coins+payout,roundBonus:result.roundBonus,resets:result.resets,contract:result.contract,previousMovement:result.movement,completed,bag,rng,pending:null,choice:null,last:{...result,growthTrace,settlementTrace}};
}
export function confirmRoll(run:Run):Run {
  if(run.phase!=='adjust'||!run.pending||run.pending.unresolved.length)throw Error('roll not ready');
  return advance(run,run.pending);
}
export function choose(run:Run,id:string,option:string):Run {
  if(run.phase!=='choice'||!run.pending||run.choice?.id!==id||!run.choice.options.includes(option))throw Error('invalid choice');
  return advance(run,{...run.pending,choices:[...run.pending.choices,option]});
}
export function nextRound(run:Run):Run {
  if(run.phase!=='roundWon'||run.round>=maxRounds(run))throw Error('round not complete');
  const round=run.round+1,rule=upcomingRule(run),reset=resetBag(run.bag,run.rng.bag),d=draw(reset.bag,reset.state,trayCapacity(run));
  return {...run,phase:'prep',round,position:0,score:0n,target:modeTarget(round,levelOf(run),rule,run.challengeId,run.balanceVersion??'legacy'),rollNumber:0,turns:runTurns(run),baroUsed:false,baroCount:0,roundBonus:0,resets:0,contract:null,previousMovement:null,rule,bag:d.bag,rng:{...run.rng,bag:d.state},pending:null,choice:null,last:null,shop:null,blows:blowsAt(rule,levelOf(run)),usedMeridians:[],previousEcho:{bonusP:0,effects:[]}};
}

export function useBlow(run:Run,ids:readonly string[]):Run {
  if(run.phase!=='prep'||run.blows<=0||run.prepBonus?.flint||ids.includes(run.prepBonus?.lock?.id??''))throw Error('Soffio non disponibile');
  const b=blow(run.bag,run.rng.bag,ids,trayCapacity(run));
  return {...run,prepBonus:{...run.prepBonus,blew:true},blows:run.blows-1,bag:b.bag,rng:{...run.rng,bag:b.state}};
}
function purchased(run:Run){return run.feathers.includes('F079')?{...run.counters,F079:(run.counters?.F079??0)+1}:run.counters??{};}
function shopOf(run:Run):Shop{if(run.phase!=='roundWon'||!run.shop)throw Error('shop closed');return run.shop;}
export function buyFeather(run:Run,id:FeatherId):Run{
  const s=shopOf(run),f=feather(id),price=merchandisePrice(run,f.price);
  if(!s.feathers.includes(id)||run.feathers.includes(id)||run.retired.includes(id)||run.feathers.length>=featherSlots(pawnOf(run))||run.coins<price)throw Error('invalid purchase');
  return {...run,counters:purchased(run),coins:run.coins-price,feathers:[...run.feathers,id],shop:{...s,feathers:s.feathers.filter(x=>x!==id)}};
}
export function sellFeather(run:Run,id:FeatherId):Run{
  shopOf(run);if(!run.feathers.includes(id))throw Error('not equipped');
  const counters={...run.counters};delete counters[id];const bag=id==='F020'&&run.bag.tray.length>3?{...run.bag,tray:run.bag.tray.slice(0,3),discard:[...run.bag.discard,...run.bag.tray.slice(3)]}:run.bag;
  return {...run,counters,bag,coins:run.coins+Math.floor(feather(id).price/2),feathers:run.feathers.filter(x=>x!==id),retired:[...run.retired,id]};
}
/** Single transaction equivalent to existing sell then buy; immutable on failure. */
export function exchangeFeather(run:Run,outgoing:FeatherId,incoming:FeatherId):Run{
 const s=shopOf(run);
 if(outgoing===incoming||!s.feathers.includes(incoming)||run.feathers.includes(incoming)||run.retired.includes(incoming))throw Error('invalid exchange');
 return buyFeather(sellFeather(run,outgoing),incoming);
}
export function reorderFeathers(run:Run,ids:readonly FeatherId[]):Run{
  if(!['prep','roundWon'].includes(run.phase)||ids.length!==run.feathers.length||new Set(ids).size!==ids.length||ids.some(x=>!run.feathers.includes(x)))throw Error('invalid order');
  return {...run,feathers:[...ids]};
}
export function buySeal(run:Run,id:SealId,position:number):Run{
  const s=shopOf(run),f=seal(id),price=sealCost(run,f.price);
  if(!s.seals.includes(id)||run.coins<price||!standardCell(run,position)||run.seals[position])throw Error('invalid seal');
  return {...run,counters:purchased(run),coins:run.coins-price,metrics:{...(run.metrics??emptyMetrics()),seals:(run.metrics?.seals??0)+1},seals:{...run.seals,[position]:id},shop:{...s,seals:s.seals.filter(x=>x!==id)}};
}
function marketStock(run:Run,s:Shop):Shop{return run.marketVersion==='guided-v1'&&(!run.mode||run.mode==='classic'||run.mode==='endless')?extraStock(s,run.seed,run.round,run.feathers,run.retired):s;}
export function rerollShop(run:Run):Run{
  const s=shopOf(run),cost=merchandisePrice(run,3)+s.rerolls;if(run.coins<cost)throw Error('insufficient coins');
  const n=stock(run.rng.shop,run.feathers,run.retired,s.rerolls+1,s.forged);
  return {...run,coins:run.coins-cost,shop:marketStock(run,n.shop),rng:{...run.rng,shop:n.state}};
}
export type ForgeAction={kind:'face';id:string;index:number;face:Face}|{kind:'material';id:string;material:Material}|{kind:'buy';style:'classic'|'short'|'long'}|{kind:'destroy';id:string};
export function forge(run:Run,action:ForgeAction):Run{
  const s=shopOf(run),price=merchandisePrice(run,5);if(s.forged||(run.challengeId==='C13'&&(run.forgeCount??0)>=1)||run.coins<price)throw Error('forge unavailable');
  let b=run.bag;const live=[...b.bag,...b.tray,...b.discard].filter(id=>!b.dice[id].loan);
  if(action.kind==='buy'){
    if(live.length>=12||!['classic','short','long'].includes(action.style))throw Error('invalid new die');
    let nextId=b.nextId,id:string;do{id='d'+nextId++;}while(Object.hasOwn(b.dice,id));
    const faces=action.style==='short'?[1,1,2,2,3,3]:action.style==='long'?[4,4,5,5,6,6]:[1,2,3,4,5,6];
    b={...b,nextId,dice:{...b.dice,[id]:{id,faces,material:'wood',loan:false}},bag:[...b.bag,id]};
  }else{
    if(!live.includes(action.id))throw Error('invalid die');
    const die=b.dice[action.id];
    if(action.kind==='destroy'){
      if(live.length<=2)throw Error('minimum dice');
      b={...b,bag:b.bag.filter(x=>x!==die.id),tray:b.tray.filter(x=>x!==die.id),discard:b.discard.filter(x=>x!==die.id),destroyed:[...b.destroyed,die.id]};
    }else if(action.kind==='face'){
      if(!Number.isInteger(action.index)||action.index<0||action.index>5||!s.faceOffers.includes(action.face)||die.faces[action.index]===action.face)throw Error('invalid face');
      b={...b,dice:{...b.dice,[die.id]:{...die,faces:die.faces.map((f,i)=>i===action.index?action.face:f)}}};
    }else{
      if(!s.materialOffers.includes(action.material)||die.material===action.material)throw Error('invalid material');
      b={...b,dice:{...b.dice,[die.id]:{...die,material:action.material}}};
    }
  }
  assertBag(b);return {...run,counters:purchased(run),bag:b,forgeCount:(run.forgeCount??0)+1,coins:run.coins-price,shop:{...s,forged:true}};
}

export function buyTalisman(run:Run,id:TalismanId):Run{
 const s=shopOf(run),t=talisman(id),owned=run.talismans??[],price=merchandisePrice(run,t.price);
 if(!s.talismans?.includes(id)||owned.length>=talismanCapacity(run)||run.coins<price)throw Error('Acquisto non valido');
 return {...run,counters:purchased(run),coins:run.coins-price,talismans:[...owned,id],shop:{...s,talismans:s.talismans.filter(x=>x!==id)}};
}
export type TalismanTarget=Readonly<{die?:string;index?:number;amount?:number;delta?:number;from?:number;to?:number}>;
export function useTalisman(run:Run,id:TalismanId,target:TalismanTarget={}):Run{
 const spec=talisman(id),owned=run.talismans??[],slot=owned.indexOf(id);
 if(run.rule==='emptyFair'||slot<0||run.phase!==(spec.phase==='PREP'?'prep':'adjust'))throw Error('Talismano non disponibile');
 const remove=owned.filter((_,i)=>i!==slot);
 if(spec.phase==='ADJUST'){
  const p=run.pending;if(!p||p.adjusted||p.unresolved.length)throw Error('Risolvi prima i Jolly; un intervento per lancio');
  let input=p.input,unresolved=[...p.unresolved];
  const die=input.roll.find(x=>x.id===target.die);
  if(id==='T07'){
   if(target.delta!==1&&target.delta!==-1)throw Error('Scegli +1 o -1');
   input={...input,talismanBonus:{...input.talismanBonus,shift:target.delta}};
  }else if(id==='T04'){
   if(!die||die.index===undefined)throw Error('Scegli un dado lanciato');
   const index=opposite(die.index),face=run.bag.dice[die.id].faces[index];
   const resolved=face==='wild'?1:face==='goose'?3:face;
   input={...input,roll:input.roll.map(x=>x.id===die.id?{...x,index,face,resolved}:x)};
   if(face==='wild')unresolved.push(die.id);
  }else if(id==='T13'){
   if(!die||typeof die.resolved!=='number'||(target.delta!==1&&target.delta!==-1)||die.resolved+target.delta< -4||die.resolved+target.delta>9)throw Error('Calibrazione non valida');
   const resolved=die.resolved+target.delta;
   input={...input,roll:input.roll.map(x=>x.id===die.id?{...x,resolved}:x)};
  }else throw Error('Talismano post-lancio sconosciuto');
  return {...run,talismans:remove,pending:{...p,input,unresolved,adjusted:true}};
 }
 const b=run.prepBonus??{},used=b.used??[];
 if(used.includes(id))throw Error('Talismano già usato in questo turno');
 let n:Run={...run,talismans:remove,prepBonus:{...b,used:[...used,id]}};
 const bonus=(patch:Partial<PrepBonus>)=>{n={...n,prepBonus:{...n.prepBonus,...patch}};};
 const die=target.die&&run.bag.tray.includes(target.die)?run.bag.dice[target.die]:null;
 switch(id){
 case 'T01':if(!die||!Number.isInteger(target.index)||target.index!<0||target.index!>5)throw Error('Scegli dado e faccia');bonus({lock:{id:die.id,index:target.index!}});break;
 case 'T02':{if(!standardCell(run,run.position)||run.seals[run.position])throw Error('Serve una casella standard vuota');const x=bounded(run.rng.effects,SEALS.length);n={...n,metrics:{...(run.metrics??emptyMetrics()),seals:(run.metrics?.seals??0)+1},seals:{...run.seals,[run.position]:SEALS[x.value].id},rng:{...run.rng,effects:x.state}};break;}
 case 'T03':if(run.turns>=24)throw Error('Lanci già al massimo');n={...n,turns:Math.min(24,run.turns+2)};break;
 case 'T05':if(b.blew)throw Error('Hai già usato il Soffio');bonus({flint:true});break;
 case 'T06':if(!Number.isInteger(target.amount)||target.amount!<1||target.amount!>Math.min(10,run.coins))throw Error('Ducati non validi');n={...n,coins:run.coins-target.amount!};bonus({passi:(b.passi??0)+20*target.amount!});break;
 case 'T08':n={...n,coins:run.coins+3};break;
 case 'T09':if(!run.contract)throw Error('Nessun contratto');bonus({key:true});break;
 case 'T10':bonus({passi:(b.passi??0)+50});break;
 case 'T11':if(!cloakEligible(run.rule))throw Error('Nessun malus neutralizzabile');bonus({cloak:true});break;
 case 'T12':if(!die||die.material!=='glass')throw Error('Scegli un dado di vetro');bonus({salt:die.id});break;
 case 'T14':if(run.blows>=4)throw Error('Soffi già al massimo');n={...n,blows:run.blows+1};break;
 case 'T15':{
   const from=target.from!,to=target.to!;if(!run.seals[from]||!standardCell(run,to)||run.seals[to])throw Error('Scegli sigillo e destinazione vuota');
   const seals={...run.seals,[to]:run.seals[from]};delete seals[from];
   n={...n,seals,usedMeridians:(run.usedMeridians??[]).map(x=>x===from?to:x)};break;
 }
 default:throw Error('Talismano pre-lancio sconosciuto');
 }
 return n;
}

export function baroFlip(run:Run,id:string):Run{
 const p=run.pending;
 if(!baroAvailable(run)||run.phase!=='adjust'||!p||p.adjusted||p.unresolved.length)throw Error('Inversione non disponibile');
 const d=p.input.roll.find(x=>x.id===id);
 if(!d||d.index===undefined)throw Error('Dado non valido');
 const index=opposite(d.index),face=run.bag.dice[id].faces[index],resolved=face==='wild'?1:face==='goose'?3:face;
 return {...run,baroUsed:true,baroCount:(run.baroCount??(run.baroUsed?1:0))+1,pending:{...p,adjusted:true,unresolved:face==='wild'?[id]:[],input:{...p.input,roll:p.input.roll.map(x=>x.id===id?{...x,index,face,resolved}:x)}}};
}

export function startChallenge(seed:string,id:ChallengeId):Run{
 const c=challenge(id);let r:Run={...newRun(seed,c.pawn),mode:'challenge',challengeId:id,ruleSchedule:challengeRules(seed,id)};
 let dice={...r.bag.dice},seals={...r.seals},bag=r.bag,rng=r.rng,feathers:FeatherId[]=[],talismans:TalismanId[]=[];
 if(id==='C01'){for(const k of Object.keys(dice))dice[k]={...dice[k],material:'glass'};r={...r,coins:8};}
 if(id==='C03'){const x=shuffle(BOARD.filter(t=>t.kind==='standard').map(t=>t.position),rng.setup);r={...r,extraGeese:x.items.slice(0,13)};rng={...rng,setup:x.state};}
 if(id==='C04'&&!bag.tray.includes('d5')){const old=bag.tray[0];bag={...bag,tray:['d5',...bag.tray.slice(1)],bag:bag.bag.map(k=>k==='d5'?old:k)};}
 if(id==='C05')feathers=['F014'];
 if(id==='C06'){Object.keys(dice).forEach((k,i)=>{dice[k]={...dice[k],faces:i<4?[1,1,3,3,5,5]:[2,2,4,4,6,6]};});feathers=['F021'];}
 if(id==='C07'){const a=shuffle(BOARD.filter(t=>t.kind==='standard').map(t=>t.position),rng.setup),b=shuffle(SEALS.map(s=>s.id),a.state);rng={...rng,setup:b.state};seals=Object.fromEntries(a.items.slice(0,8).map((pos,i)=>[pos,b.items[i]]));}
 if(id==='C08')r={...r,extraMazes:[16,47]};
 if(id==='C10'){r={...r,coins:0};feathers=['F071'];}
 if(id==='C11'){r={...r,coins:25};feathers=['F074'];}
 if(id==='C12'){dice.d1={...dice.d1,faces:[-2,-3,0,4,5,6]};feathers=['F058'];}
 if(id==='C13')feathers=['F034'];
 if(id==='C14')talismans=['T03'];
 if(id==='C15')r={...r,coins:8};
 bag={...bag,dice};assertBag(bag);
 return {...r,bag,rng,seals,feathers,talismans,turns:runTurns(r),target:modeTarget(1,0,'none',id,r.balanceVersion??'legacy')};
}
export function startDaily(seed:string,date:string):Run{return {...newRun(seed,dailyPawn(seed)),mode:'daily',dailyDate:date};}
export function continueEndless(run:Run):Run{
 if(run.phase!=='won'||run.round!==8||(run.mode??'classic')!=='classic')throw Error('Endless non disponibile');
 const x=stock(run.rng.shop,run.feathers,run.retired);
 return {...run,mode:'endless',phase:'roundWon',shop:marketStock(run,x.shop),coins:run.coins+12,rng:{...run.rng,shop:x.state}};
}
