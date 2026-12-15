import {tileAt,tileValue} from './board.ts';
import {score} from './score.ts';
import type {FactorEffect} from './score.ts';
import {rat,mul} from './rational.ts';
import {resolveMovement} from './preview.ts';
import type {Face,Material} from './bag.ts';
import type {FeatherId,Seals} from './content.ts';
import {featherEffects,signsAt} from './modifiers.ts';
import type {RelicContribution} from './modifiers.ts';
import {finalPattern} from './rules.ts';
import type {Rule,BossVersion} from './rules.ts';

export type Contract='even'|'single'|'seven'|'double';
export type RollFace=Readonly<{id:string;index?:number;faces?:readonly Face[];face:Face;resolved:number|'2x';material:Material;maximum:number|null;loan:boolean}>;
export type LandEcho=Readonly<{bonusP:number;effects:readonly FactorEffect[]}>;
export type TurnInput=Readonly<{position:number;score:bigint;target:bigint;turns:number;coins:number;roundBonus:number;resets:number;contract:Contract|null;roll:readonly RollFace[];rule?:Rule;rollNumber?:number;bossVersion?:BossVersion;extraPrison?:number;extraGeese?:readonly number[];extraMazes?:readonly number[];resetTurns?:number;exactTwo?:boolean;previousMovement?:number|null;galeotto?:boolean;becchino?:boolean;runResets?:number;feathers?:readonly FeatherId[];seals?:Seals;counters?:Readonly<Partial<Record<FeatherId,number>>>;usedMeridians?:readonly number[];previousEcho?:LandEcho;talismanBonus?:Readonly<{passi?:number;flint?:boolean;key?:boolean;cloak?:boolean;salt?:string;shift?:number}>}>;
export type Choice=Readonly<{id:string;kind:'gate'|'inn'|'prison'|'fork';options:readonly string[]}>;
export type TurnEvent=Readonly<{type:string;position:number;detail?:string}>;
export type TurnResult=Readonly<{kind:'done';position:number;score:bigint;passi:string;factor:string;turns:number;coins:number;roundBonus:number;resets:number;contract:Contract|null;movement:number;entered:boolean;exact:boolean;distance:number;secondary:number;gooseCount:number;recover:boolean;defeated?:boolean;usedMeridians:readonly number[];echo:LandEcho;events:readonly TurnEvent[];factorTrace?:readonly {source:string;factor:string;op?:FactorEffect['op'];amount?:string}[];relicTrace?:readonly RelicContribution[];relicCoinsGranted?:number;sealTrace?:readonly {source:string;position:number;points:string;coins:number;turns:number}[];growthTrace?:readonly {source:FeatherId;increase:number}[];settlementTrace?:readonly {source:string;detail:string}[]}>;
export type TurnPending=Readonly<{kind:'choice';choice:Choice;events:readonly TurnEvent[]}>;
export type TurnResolution=TurnResult|TurnPending;
const MAX_SECONDARY=8;
const MAX_DISTANCE=512;
export function isDouble(roll:readonly RollFace[]):boolean {
  const values=roll.map(x=>x.resolved).filter(x=>typeof x==='number');
  return values.some((v,i)=>values.indexOf(v)!==i);
}
export function contractSuccess(contract:Contract,roll:readonly RollFace[],movement:number):boolean {
  if(roll.some(x=>x.material==='ivory'))return true;
  switch(contract){
    case 'even':return movement%2===0;
    case 'single':return roll.length===1;
    case 'seven':return roll.length===2&&roll.every(x=>typeof x.resolved==='number')&&roll.reduce((s,x)=>s+Number(x.resolved),0)===7;
    case 'double':return isDouble(roll);
  }
}
/** Shared movement arithmetic: contract feasibility and resolution agree. */
export function turnMovement(input:Pick<TurnInput,'roll'|'rule'|'talismanBonus'>):number {
  let movement=resolveMovement(input.roll.map(x=>x.resolved),input.roll.filter(x=>x.material==='lead').length);
  if(input.rule==='wind'&&!input.talismanBonus?.cloak&&movement>=10)movement--;
  movement=Math.max(-36,Math.min(36,movement+(input.talismanBonus?.shift??0)));
  return movement;
}
// Pure replay of an already committed roll and chosen options. No RNG or
// mutation here; callers persist roll + choice transcript at every checkpoint.
export function resolveTurn(input:TurnInput,choices:readonly string[]=[]):TurnResolution {
  if(!Number.isInteger(input.position)||input.position<0||input.position>62||input.target<=0n||input.score<0n||!Number.isInteger(input.turns)||input.turns<0||input.turns>23||!Number.isSafeInteger(input.coins)||input.coins<0||!Number.isInteger(input.roundBonus)||input.roundBonus<0||!Number.isInteger(input.resets)||input.resets<0||input.resets>2||input.roll.length<1||input.roll.length>3||new Set(input.roll.map(x=>x.id)).size!==input.roll.length)throw Error('invalid turn');
  if((input.rule==='heavy'||input.exactTwo)&&input.roll.length!==2)throw Error('heavy rule');
  const rule=input.rule??'none',rollNumber=input.rollNumber??1;
  const special=(p:number)=>p===input.extraPrison||!!input.extraGeese?.includes(p)||!!input.extraMazes?.includes(p)||(input.becchino&&p===35);
  const active=(key:Rule)=>rule===key&&!input.talismanBonus?.cloak;
  if(active('blackWax')||input.extraPrison!==undefined||input.extraGeese||input.extraMazes)input={...input,seals:Object.fromEntries(Object.entries(input.seals??{}).filter(([p])=>(!active('blackWax')||Number(p)%2===1)&&!special(Number(p))))};
  const pattern=finalPattern(rule,rollNumber,input.bossVersion),frontier=pattern.frontier;
  let defeated=false,firstCoin=true,firstGoose=true,negativeSteps=0,repeatPenalty=0;
  const seenSigns=new Set<string>();
  let position=input.position,turns=input.turns,coins=input.coins,roundBonus=input.roundBonus,resets=input.resets,contract:Contract|null=null;
  let distance=0,secondary=0,gooseCount=0,bonusP=0n,coinGain=0,choiceIndex=0,entered=false,exact=false,virtual=input.roll.some(x=>x.face==='goose');
  const events:TurnEvent[]=[],effects:FactorEffect[]=[],sealTrace:{source:string;position:number;points:string;coins:number;turns:number}[]=[];
  const usedMeridians=new Set(input.usedMeridians??[]);
  let echo:LandEcho={bonusP:0,effects:[]};let finalLand:number|null=null;
  const ev=(type:string,detail?:string)=>events.push({type,position,...(detail===undefined?{}:{detail})});
  const plus=(n:number,source:string)=>effects.push({op:'add',amount:rat(BigInt(n)),source});
  const times=(n:number,d:number,source:string)=>effects.push({op:'multiply',amount:rat(BigInt(n),BigInt(d)),source});
  const grant=(n:number)=>{if(n>0&&firstCoin){firstCoin=false;if(active('winterToll'))n=Math.max(0,n-1);}const a=Math.min(n,15-coinGain);coins+=a;coinGain+=a;if(a)ev('coins','+'+a);};
  const addTurns=(n:number)=>{turns=Math.min(24,turns+n);ev('turns','+'+n);};
  function choose(kind:Choice['kind'],options:string[]):string|TurnPending {
    const id=kind+':'+choiceIndex;
    if(choiceIndex>=choices.length)return {kind:'choice',choice:{id,kind,options},events:[...events]};
    const value=choices[choiceIndex++];
    if(!options.includes(value))throw Error('invalid choice '+id);
    ev('choice',value);return value;
  }
  bonusP+=BigInt(input.talismanBonus?.passi??0);
  if(input.talismanBonus?.flint)times(2,1,'T05');
  const judgeEven=active('judge')&&pattern.judgeNoBase;
  if(input.roll.length===1&&!judgeEven)plus(active('narrow')?1:2,'mira');
  if(isDouble(input.roll)&&!judgeEven&&!active('notary'))plus(3,'double');
  if(input.resets)times(2**input.resets,1,'skeleton buff');
  if(input.becchino&&input.runResets){effects.push({op:'multiply',amount:rat(115n**BigInt(input.runResets),100n**BigInt(input.runResets)),source:'Becchino'});}
  for(const d of input.roll){
    if(d.face===0)plus(4,'zero face');
    if(d.material==='glass')times(2,1,'glass');
    if(d.material==='lead')bonusP+=25n;
    if(d.material==='brass'&&!d.loan){if(active('brassTax'))coins=Math.max(0,coins-1);grant(d.maximum!==null&&d.resolved===d.maximum?3:1);}
  }
  const movement=turnMovement(input);
  let zero=input.rule==='inquisitor'&&!input.talismanBonus?.cloak&&input.previousMovement===movement;
  if(input.contract){
    if(input.talismanBonus?.key||contractSuccess(input.contract,input.roll,movement)){
      ev('contract','success');
      if(input.contract==='even'||input.contract==='single'){bonusP+=100n;times(2,1,'well');addTurns(1);}
      else{times(3,1,'prison');grant(6);}
    }else{ev('contract','failure');if(!input.galeotto)zero=true;}
  }
  const modifiers=(p:number)=>featherEffects(input,events,p,movement,gooseCount);
  const calculate=(p:number)=>{const f=modifiers(p);const v=active('chimes')&&rollNumber%3===0?0:Math.max(0,tileValue(p)-(active('wetPaper')&&p>0&&tileAt(p).kind==='standard'&&!special(p)?5:0));return score({position:p,distance,intrinsicValue:v,bonusPassi:bonusP+f.bonusP-BigInt((active('highWater')?negativeSteps:0)+repeatPenalty),bossMultiplier:active('judge')&&movement>pattern.judgeLimit?rat(3n,4n):rat(1n),valueMultiplier:finalLand===p&&input.seals?.[p]==='S04'?mul(f.valueMultiplier,rat(2n)):f.valueMultiplier,roundBase:rat(BigInt(1+input.roundBonus)),nonFeather:effects,feathers:f.effects,zero:zero||defeated});};
  function landBonus(n:number){bonusP+=BigInt(n);echo={...echo,bonusP:echo.bonusP+n};}
  function landFactor(op:'add'|'multiply',n:number,d:number,source:string){
    const e:FactorEffect={op,amount:rat(BigInt(n),BigInt(d)),source};effects.push(e);echo={...echo,effects:[...echo.effects,e]};
  }
  function sealEffect(land:boolean){
    const signs=special(position)?[]:signsAt(position,input.seals??{});
    if(active('grainTax')&&signs.includes('grain')){if(coins>0)coins--;else bonusP-=20n;ev('tax');}
    if(active('lastPrint')&&land)for(const sign of signs){if(seenSigns.has(sign))repeatPenalty=Math.min(90,repeatPenalty+pattern.repeatCost);seenSigns.add(sign);}
    if(special(position))return;
    const source=input.seals?.[position],before={bonusP,coins,turns};
    switch(source){
      case 'S03':grant(land?4:2);break;
      case 'S04':if(land)ev('anvil');break;
      case 'S06':if(land&&input.previousEcho){bonusP+=BigInt(input.previousEcho.bonusP);effects.push(...input.previousEcho.effects.map(e=>({...e,source:'S06'})));ev('echo');}break;
      case 'S08':if(land)landBonus(70);else bonusP+=15n;break;
      case 'S09':if(land)landFactor('add',6,1,'S09');else plus(1,'S09');break;
      case 'S10':if(land&&!usedMeridians.has(position)){usedMeridians.add(position);addTurns(1);ev('meridian');}break;
      case 'S12':if(land){if(input.roll.length===1)landFactor('multiply',3,2,'S12');else landBonus(25);}break;
    }
    if(source&&(bonusP!==before.bonusP||coins!==before.coins||turns!==before.turns))sealTrace.push({source,position,points:(bonusP-before.bonusP).toString(),coins:coins-before.coins,turns:turns-before.turns});
  }
  function reserve():boolean {
    if(secondary>=MAX_SECONDARY){ev('cap','secondary');return false;}
    secondary++;return true;
  }
  // segment carries the signed planned displacement; reflected segments are new.
  let segment=movement,skipMagnet=false;
  const caught=()=>frontier!==null&&position<=frontier;
  if(caught()){defeated=true;ev('defeat','reaper');}
  for(;!defeated;){
    let incoming=segment,segmentStarted=false;
    const magneticSegment=skipMagnet;skipMagnet=false;
    let remaining=Math.abs(segment),dir=Math.sign(segment),redirect=false;
    while(remaining>0){
      if(distance>=MAX_DISTANCE){ev('cap','distance');remaining=0;break;}
      if(position===0&&dir<0){
        if(!reserve()){remaining=0;break;}
        segment=remaining;redirect=true;break;
      }
      if(!segmentStarted){ev('segment',String(dir));segmentStarted=true;}
      position+=dir;distance++;remaining--;ev('step',String(dir));if(dir<0)negativeSteps++;
      if(caught()){defeated=true;ev('defeat','reaper');break;}
      if(position===63){
        const candidate=calculate(63);
        const open=input.score+candidate.total>=input.target;
        let enter=open;
        if(open&&turns>0){
          const selected=choose('gate',['enter','overkill']);
          if(typeof selected!=='string')return selected;
          enter=selected==='enter';
        }
        if(enter){entered=true;exact=remaining===0;finalLand=63;echo={bonusP:0,effects:[]};ev('land','garden');break;}
        ev('bounce','garden');plus(2,'bounce');
        const back=remaining||Math.abs(incoming);
        if(!reserve()){position=62;remaining=0;redirect=false;break;}
        segment=-back;redirect=true;break;
      }
      if(remaining>0){ev('pass');sealEffect(false);}
    }
    if(entered||defeated)break;
    if(redirect)continue;
    if(position===0){echo={bonusP:0,effects:[]};finalLand=null;ev('land','start');break;}
    if(events.at(-1)?.type==='cap')break;
    // Attraction precedes LAND. The originally intended endpoint becomes PASS.
    if(!magneticSegment&&incoming!==0&&tileAt(position).kind==='standard'&&!special(position)&&input.seals?.[position]!=='S05'){
      const magnet=[position-1,position+1].find(p=>p>=1&&p<=62&&tileAt(p).kind==='standard'&&!special(p)&&input.seals?.[p]==='S05');
      if(magnet!==undefined&&secondary<MAX_SECONDARY&&distance<MAX_DISTANCE){
        reserve();ev('pass');sealEffect(false);ev('magnet',String(magnet));segment=magnet-position;skipMagnet=true;continue;
      }
    }
    const tile=tileAt(position);
    const kind=position===input.extraPrison?'prison':input.extraGeese?.includes(position)?'goose':input.extraMazes?.includes(position)?'maze':input.becchino&&position===35?'skeleton':tile.kind;
    finalLand=position;echo={bonusP:0,effects:[]};ev('land',kind);sealEffect(true);
    const asleep=input.rule==='silence'&&!input.talismanBonus?.cloak&&[5,14,23,32,41,50,59].includes(position);
    const virtualGoose=kind==='standard'&&virtual;
    if(virtualGoose)virtual=false;
    if((kind==='goose'&&!asleep)||virtualGoose){
      gooseCount++;if(active('bells')&&firstGoose&&incoming!==0){landFactor('multiply',5,4,'goose');firstGoose=false;}else landFactor('multiply',3,2,'goose');ev('goose');
      if(incoming!==0&&reserve()){ev('goose_hop');segment=incoming;continue;}
      break;
    }
    if(input.seals?.[position]==='S01'&&kind==='standard'){
      landFactor('multiply',5,4,'S01');
      if(incoming!==0&&reserve()){segment=Math.sign(incoming)*Math.ceil(Math.abs(incoming)/2);continue;}
      break;
    }
    if(kind==='standard'&&input.seals?.[position]==='S02'&&secondary<MAX_SECONDARY){
      reserve();landFactor('add',2,1,'S02');ev('bounce','spring');segment=-3;continue;
    }
    if(kind==='standard'&&input.seals?.[position]==='S11'&&secondary<MAX_SECONDARY){
      const option=choose('fork',['stop','advance']);
      if(typeof option!=='string')return option;
      if(option==='advance'){reserve();segment=2;continue;}
      break;
    }
    if(kind==='bridge'){
      landBonus(30);ev('bridge','free');
      if(reserve()){position=12;ev('teleport','bridge');segment=0;skipMagnet=true;continue;}
      break;
    }
    if(kind==='inn'){
      const options=['rest',...(turns>=1?['coins','factor']:[]),...(turns>=2?['both']:[])];
      const selected=choose('inn',options);
      if(typeof selected!=='string')return selected;
      if(selected==='coins'||selected==='both'){turns--;grant(5);}
      if(selected==='factor'||selected==='both'){turns--;roundBonus++;}
      break;
    }
    if(kind==='well'){contract=input.rule==='heavy'||input.exactTwo?'even':'single';ev('contract_open',contract);break;}
    if(kind==='prison'){
      const options=coins>=5?['contract','bail']:['contract'];
      const selected=choose('prison',options);
      if(typeof selected!=='string')return selected;
      if(selected==='bail'){coins-=5;ev('coins','-5');}
      else{contract='double';ev('contract_open',contract);}
      break;
    }
    if(kind==='maze'){
      landFactor('add',4,1,'maze');
      if(reserve()){segment=-3;continue;}
      break;
    }
    if(kind==='skeleton'){
      if(resets<2&&reserve()){resets++;addTurns(input.feathers?.includes('F048')?10:input.resetTurns??6);position=1;finalLand=null;echo={bonusP:0,effects:[]};ev('teleport','skeleton');if(caught()){defeated=true;ev('defeat','reaper');}}
      break;
    }
    break;
  }
  if(choiceIndex!==choices.length)throw Error('unused choices');
  const out=calculate(position);
  const f=modifiers(position),coinsBeforeRelics=coins;if(!defeated){grant(f.coins);roundBonus+=f.roundBonus;}
  if(finalLand===position&&input.seals?.[position]==='S04')sealTrace.push({source:'S04',position,points:'0',coins:0,turns:0});
  ev('score',out.total.toString());
  return {kind:'done',position,score:out.total,passi:out.passi.n+'/'+out.passi.d,factor:out.factor.n+'/'+out.factor.d,factorTrace:out.stack.map(x=>({source:x.source,factor:x.factor.n+'/'+x.factor.d,op:x.op,amount:x.amount.n+'/'+x.amount.d})),relicTrace:f.contributions,relicCoinsGranted:coins-coinsBeforeRelics,sealTrace,turns,coins,roundBonus,resets,contract,movement,entered,exact,distance,secondary,gooseCount,recover:!defeated&&f.recover,defeated,usedMeridians:[...usedMeridians],echo:finalLand===position?echo:{bonusP:0,effects:[]},events};
}
