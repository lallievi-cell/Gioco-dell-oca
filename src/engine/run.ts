import {createStreams,bounded} from './rng.ts';
import type {Streams} from './rng.ts';
import {startingBag,draw,rollDice,settle,ensureMinimum,resetBag,assertBag} from './bag.ts';
import type {Bag,Face,Material} from './bag.ts';
import {blow} from './bag.ts';
import {BOARD,tileAt} from './board.ts';
import {feather,seal} from './content.ts';
import type {FeatherId,SealId,Seals} from './content.ts';
import {stock} from './shop.ts';
import type {Shop} from './shop.ts';
import {roundTarget,reward} from './score.ts';
import {resolveTurn} from './turn.ts';
import type {TurnInput,TurnResult,TurnPending,RollFace,Contract,LandEcho} from './turn.ts';

type Rule=NonNullable<TurnInput['rule']>;
type Pending=Readonly<{input:TurnInput;choices:readonly string[];unresolved:readonly string[]}>;
export type Run=Readonly<{seed:string;phase:'prep'|'adjust'|'choice'|'roundWon'|'won'|'lost';round:number;position:number;score:bigint;target:bigint;turns:number;coins:number;roundBonus:number;resets:number;contract:Contract|null;previousMovement:number|null;rule:Rule;bag:Bag;rng:Streams;completed:readonly bigint[];pending:Pending|null;choice:TurnPending['choice']|null;last:TurnResult|null;feathers:readonly FeatherId[];retired:readonly FeatherId[];seals:Seals;shop:Shop|null;blows:number;counters?:Readonly<Partial<Record<FeatherId,number>>>;usedMeridians?:readonly number[];previousEcho?:LandEcho}>;
export const trayCapacity=(run:Run)=>run.feathers.includes('F020')?4:3;
export const selectionLimit=(run:Run)=>run.rule==='heavy'?2:run.feathers.includes('F020')?3:2;
const rules:Rule[]=['none','wind','none','silence','wind','heavy','inquisitor','silence'];
function ruleFor(round:number):Rule{return rules[round-1]??'none';}
export function newRun(seed:string):Run {
  const rng=createStreams(seed),start=startingBag(rng.bag),d=draw(start.bag,start.state);
  return {seed,phase:'prep',round:1,position:0,score:0n,target:roundTarget(1),turns:13,coins:4,roundBonus:0,resets:0,contract:null,previousMovement:null,rule:'none',bag:d.bag,rng:{...rng,bag:d.state},completed:[],pending:null,choice:null,last:null,feathers:[],retired:[],seals:{},shop:null,blows:2,counters:{},usedMeridians:[],previousEcho:{bonusP:0,effects:[]}};
}
export function startRoll(run:Run,ids:readonly string[]):Run {
  if(run.phase!=='prep'||run.turns<=0)throw Error('not ready');
  if(run.rule==='heavy'&&ids.length!==2)throw Error('heavy requires two');
  const roll=rollDice(run.bag,run.rng.roll,ids,selectionLimit(run));
  const faces:RollFace[]=roll.results.map(r=>{
    const die=run.bag.dice[r.id],nums=die.faces.filter((f):f is number=>typeof f==='number');
    return {id:r.id,index:r.index,faces:die.faces,face:r.face,resolved:r.face==='wild'?1:r.face==='goose'?3:r.face,material:r.material,maximum:nums.length?Math.max(...nums):null,loan:die.loan};
  });
  const input:TurnInput={position:run.position,score:run.score,target:run.target,turns:run.turns-1,coins:run.coins,roundBonus:run.roundBonus,resets:run.resets,contract:run.contract,roll:faces,rule:run.rule,previousMovement:run.previousMovement,feathers:run.feathers,seals:run.seals,counters:run.counters??{},usedMeridians:run.usedMeridians??[],previousEcho:run.previousEcho};
  const pending={input,choices:[],unresolved:faces.filter(f=>f.face==='wild').map(f=>f.id)};
  return {...run,phase:'adjust',turns:run.turns-1,pending,rng:{...run.rng,roll:roll.state}};
}
export function chooseWild(run:Run,id:string,value:number):Run {
  if(run.phase!=='adjust'||!run.pending||!run.pending.unresolved.includes(id)||!Number.isInteger(value)||value<1||value>6)throw Error('invalid wild');
  const p=run.pending;
  return {...run,pending:{...p,input:{...p.input,roll:p.input.roll.map(r=>r.id===id?{...r,resolved:value}:r)},unresolved:p.unresolved.filter(x=>x!==id)}};
}
function advance(run:Run,p:Pending):Run {
  const result=resolveTurn(p.input,p.choices);
  if(result.kind==='choice')return {...run,phase:'choice',pending:p,choice:result.choice};
  let effects=run.rng.effects;
  const broken:string[]=[];
  let dice={...run.bag.dice};
  for(const r of p.input.roll){
    if(r.material==='glass'){const x=bounded(effects,4);effects=x.state;if(x.value===0)broken.push(r.id);}
    if(r.material==='jade'&&result.gooseCount>0&&typeof r.face==='number'&&r.face<9){
      if(r.index!==undefined){const die=dice[r.id];dice[r.id]={...die,faces:die.faces.map((f,i)=>i===r.index&&typeof f==='number'?Math.min(9,f+1):f)};}
    }
  }
  // One random eligible numerical face per distinct visited anvil.
  for(const _ of new Set(result.events.filter(e=>e.type==='anvil').map(e=>e.position))){
    const pool=p.input.roll.filter(x=>!x.loan&&!broken.includes(x.id)).flatMap(x=>dice[x.id].faces.map((face,index)=>({id:x.id,face,index})).filter(f=>typeof f.face==='number'&&f.face<9));
    if(pool.length){const x=bounded(effects,pool.length);effects=x.state;const {id,index}=pool[x.value];const d=dice[id];dice[id]={...d,faces:d.faces.map((v,i)=>i===index&&typeof v==='number'?v+1:v)};}
  }
  const counters={...run.counters};
  const increase=(id:FeatherId,n:number,cap=Number.MAX_SAFE_INTEGER)=>{if(run.feathers.includes(id)&&n>0)counters[id]=Math.min(cap,(counters[id]??0)+n);};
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
  if(run.feathers.includes('F048')){
    const count=3*ev.filter(e=>e.type==='teleport'&&e.detail==='skeleton').length;
    const pool=BOARD.filter(t=>t.kind==='standard'&&!seals[t.position]).map(t=>t.position);
    for(let i=0;i<count&&pool.length;i++){const x=bounded(effects,pool.length);effects=x.state;seals[pool.splice(x.value,1)[0]]='S01';}
  }
  const b=ensureMinimum(settle({...run.bag,dice},p.input.roll.map(r=>r.id),broken,result.recover?p.input.roll[0].id:undefined));
  const nextScore=run.score+result.score;
  const completed=result.entered?[...run.completed,nextScore]:run.completed;
  const bases=[5,6,7,8,9,10,12,0];
  const payout=result.entered?reward(bases[run.round-1],result.coins,result.turns,result.exact,nextScore,run.target).total:0;
  let phase:Run['phase']=result.entered?(run.round===8?'won':'roundWon'):result.turns===0?'lost':'prep';
  let rng={...run.rng,effects};
  let bag=b;
  if(phase==='prep'){const d=draw(b,rng.bag,trayCapacity(run));bag=d.bag;rng={...rng,bag:d.state};}
  let shop:Shop|null=null;
  if(phase==='roundWon'){const s=stock(rng.shop,run.feathers,run.retired);shop=s.shop;rng={...rng,shop:s.state};}
  assertBag(bag);
  return {...run,usedMeridians:result.usedMeridians,previousEcho:result.echo,counters,seals,shop,phase,position:result.position,score:nextScore,turns:result.turns,coins:result.coins+payout,roundBonus:result.roundBonus,resets:result.resets,contract:result.contract,previousMovement:result.movement,completed,bag,rng,pending:null,choice:null,last:result};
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
  if(run.phase!=='roundWon'||run.round>=8)throw Error('round not complete');
  const round=run.round+1,reset=resetBag(run.bag,run.rng.bag),d=draw(reset.bag,reset.state,trayCapacity(run));
  return {...run,phase:'prep',round,position:0,score:0n,target:roundTarget(round),turns:13,roundBonus:0,resets:0,contract:null,previousMovement:null,rule:ruleFor(round),bag:d.bag,rng:{...run.rng,bag:d.state},pending:null,choice:null,last:null,shop:null,blows:2,usedMeridians:[],previousEcho:{bonusP:0,effects:[]}};
}

export function useBlow(run:Run,ids:readonly string[]):Run {
  if(run.phase!=='prep'||run.blows<=0)throw Error('no blow');
  const b=blow(run.bag,run.rng.bag,ids,trayCapacity(run));
  return {...run,blows:run.blows-1,bag:b.bag,rng:{...run.rng,bag:b.state}};
}
function purchased(run:Run){return run.feathers.includes('F079')?{...run.counters,F079:(run.counters?.F079??0)+1}:run.counters??{};}
function shopOf(run:Run):Shop{if(run.phase!=='roundWon'||!run.shop)throw Error('shop closed');return run.shop;}
export function buyFeather(run:Run,id:FeatherId):Run{
  const s=shopOf(run),f=feather(id);
  if(!s.feathers.includes(id)||run.feathers.includes(id)||run.retired.includes(id)||run.feathers.length>=5||run.coins<f.price)throw Error('invalid purchase');
  return {...run,counters:purchased(run),coins:run.coins-f.price,feathers:[...run.feathers,id],shop:{...s,feathers:s.feathers.filter(x=>x!==id)}};
}
export function sellFeather(run:Run,id:FeatherId):Run{
  shopOf(run);if(!run.feathers.includes(id))throw Error('not equipped');
  const counters={...run.counters};delete counters[id];const bag=id==='F020'&&run.bag.tray.length>3?{...run.bag,tray:run.bag.tray.slice(0,3),discard:[...run.bag.discard,...run.bag.tray.slice(3)]}:run.bag;
  return {...run,counters,bag,coins:run.coins+Math.floor(feather(id).price/2),feathers:run.feathers.filter(x=>x!==id),retired:[...run.retired,id]};
}
export function reorderFeathers(run:Run,ids:readonly FeatherId[]):Run{
  if(!['prep','roundWon'].includes(run.phase)||ids.length!==run.feathers.length||new Set(ids).size!==ids.length||ids.some(x=>!run.feathers.includes(x)))throw Error('invalid order');
  return {...run,feathers:[...ids]};
}
export function buySeal(run:Run,id:SealId,position:number):Run{
  const s=shopOf(run),f=seal(id);
  if(!s.seals.includes(id)||run.coins<f.price||tileAt(position).kind!=='standard'||run.seals[position])throw Error('invalid seal');
  return {...run,counters:purchased(run),coins:run.coins-f.price,seals:{...run.seals,[position]:id},shop:{...s,seals:s.seals.filter(x=>x!==id)}};
}
export function rerollShop(run:Run):Run{
  const s=shopOf(run),cost=3+s.rerolls;if(run.coins<cost)throw Error('insufficient coins');
  const n=stock(run.rng.shop,run.feathers,run.retired,s.rerolls+1,s.forged);
  return {...run,coins:run.coins-cost,shop:n.shop,rng:{...run.rng,shop:n.state}};
}
export type ForgeAction={kind:'face';id:string;index:number;face:Face}|{kind:'material';id:string;material:Material}|{kind:'buy';style:'classic'|'short'|'long'}|{kind:'destroy';id:string};
export function forge(run:Run,action:ForgeAction):Run{
  const s=shopOf(run);if(s.forged||run.coins<5)throw Error('forge unavailable');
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
  assertBag(b);return {...run,counters:purchased(run),bag:b,coins:run.coins-5,shop:{...s,forged:true}};
}
