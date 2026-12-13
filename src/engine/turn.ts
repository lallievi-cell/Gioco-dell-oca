import {tileAt} from './board.ts';
import {score} from './score.ts';
import type {FactorEffect} from './score.ts';
import {rat} from './rational.ts';
import {resolveMovement} from './preview.ts';
import type {Face,Material} from './bag.ts';
import type {FeatherId,Seals} from './content.ts';
import {featherEffects} from './modifiers.ts';

export type Contract='even'|'single'|'seven'|'double';
export type RollFace=Readonly<{id:string;index?:number;faces?:readonly Face[];face:Face;resolved:number|'2x';material:Material;maximum:number|null;loan:boolean}>;
export type TurnInput=Readonly<{position:number;score:bigint;target:bigint;turns:number;coins:number;roundBonus:number;resets:number;contract:Contract|null;roll:readonly RollFace[];rule?:'none'|'wind'|'silence'|'heavy'|'inquisitor';previousMovement?:number|null;galeotto?:boolean;becchino?:boolean;feathers?:readonly FeatherId[];seals?:Seals;counters?:Readonly<Partial<Record<FeatherId,number>>>}>;
export type Choice=Readonly<{id:string;kind:'gate'|'inn'|'prison';options:readonly string[]}>;
export type TurnEvent=Readonly<{type:string;position:number;detail?:string}>;
export type TurnResult=Readonly<{kind:'done';position:number;score:bigint;passi:string;factor:string;turns:number;coins:number;roundBonus:number;resets:number;contract:Contract|null;movement:number;entered:boolean;exact:boolean;distance:number;secondary:number;gooseCount:number;recover:boolean;events:readonly TurnEvent[]}>;
export type TurnPending=Readonly<{kind:'choice';choice:Choice;events:readonly TurnEvent[]}>;
export type TurnResolution=TurnResult|TurnPending;
const MAX_SECONDARY=8;
const MAX_DISTANCE=512;
export function isDouble(roll:readonly RollFace[]):boolean {
  const values=roll.map(x=>x.resolved).filter(x=>typeof x==='number');
  return values.some((v,i)=>values.indexOf(v)!==i);
}
function contractSuccess(contract:Contract,roll:readonly RollFace[],movement:number):boolean {
  if(roll.some(x=>x.material==='ivory'))return true;
  switch(contract){
    case 'even':return movement%2===0;
    case 'single':return roll.length===1;
    case 'seven':return roll.length===2&&roll.every(x=>typeof x.resolved==='number')&&roll.reduce((s,x)=>s+Number(x.resolved),0)===7;
    case 'double':return isDouble(roll);
  }
}
// Pure replay of an already committed roll and chosen options. No RNG or
// mutation here; callers persist roll + choice transcript at every checkpoint.
export function resolveTurn(input:TurnInput,choices:readonly string[]=[]):TurnResolution {
  if(!Number.isInteger(input.position)||input.position<0||input.position>62||input.target<=0n||input.score<0n||!Number.isInteger(input.turns)||input.turns<0||input.turns>23||!Number.isSafeInteger(input.coins)||input.coins<0||!Number.isInteger(input.roundBonus)||input.roundBonus<0||!Number.isInteger(input.resets)||input.resets<0||input.resets>2||input.roll.length<1||input.roll.length>3||new Set(input.roll.map(x=>x.id)).size!==input.roll.length)throw Error('invalid turn');
  if(input.rule==='heavy'&&input.roll.length!==2)throw Error('heavy rule');
  let position=input.position,turns=input.turns,coins=input.coins,roundBonus=input.roundBonus,resets=input.resets,contract:Contract|null=null;
  let distance=0,secondary=0,gooseCount=0,bonusP=0n,coinGain=0,choiceIndex=0,entered=false,exact=false,virtual=input.roll.some(x=>x.face==='goose');
  const events:TurnEvent[]=[],effects:FactorEffect[]=[];
  const ev=(type:string,detail?:string)=>events.push({type,position,...(detail===undefined?{}:{detail})});
  const plus=(n:number,source:string)=>effects.push({op:'add',amount:rat(BigInt(n)),source});
  const times=(n:number,d:number,source:string)=>effects.push({op:'multiply',amount:rat(BigInt(n),BigInt(d)),source});
  const grant=(n:number)=>{const a=Math.min(n,15-coinGain);coins+=a;coinGain+=a;if(a)ev('coins','+'+a);};
  const addTurns=(n:number)=>{turns=Math.min(24,turns+n);ev('turns','+'+n);};
  function choose(kind:Choice['kind'],options:string[]):string|TurnPending {
    const id=kind+':'+choiceIndex;
    if(choiceIndex>=choices.length)return {kind:'choice',choice:{id,kind,options},events:[...events]};
    const value=choices[choiceIndex++];
    if(!options.includes(value))throw Error('invalid choice '+id);
    ev('choice',value);return value;
  }
  if(input.roll.length===1)plus(2,'mira');
  if(isDouble(input.roll))plus(3,'double');
  if(input.resets)times(2**input.resets,1,'skeleton buff');
  for(const d of input.roll){
    if(d.face===0)plus(4,'zero face');
    if(d.material==='glass')times(2,1,'glass');
    if(d.material==='lead')bonusP+=25n;
    if(d.material==='brass'&&!d.loan)grant(d.maximum!==null&&d.resolved===d.maximum?3:1);
  }
  let movement=resolveMovement(input.roll.map(x=>x.resolved),input.roll.filter(x=>x.material==='lead').length);
  if(input.rule==='wind'&&movement>=10)movement--;
  let zero=input.rule==='inquisitor'&&input.previousMovement===movement;
  if(input.contract){
    if(contractSuccess(input.contract,input.roll,movement)){
      ev('contract','success');
      if(input.contract==='even'||input.contract==='single'){bonusP+=100n;times(2,1,'well');addTurns(1);}
      else{times(3,1,'prison');grant(6);}
    }else{ev('contract','failure');if(!input.galeotto)zero=true;}
  }
  const modifiers=(p:number)=>featherEffects(input,events,p,movement,gooseCount);
  const calculate=(p:number)=>{const f=modifiers(p);return score({position:p,distance,bonusPassi:bonusP+f.bonusP,valueMultiplier:f.valueMultiplier,roundBase:rat(BigInt(1+input.roundBonus)),nonFeather:effects,feathers:f.effects,zero});};
  function sealEffect(land:boolean){
    switch(input.seals?.[position]){
      case 'S03':grant(land?4:2);break;
      case 'S08':bonusP+=land?70n:15n;break;
      case 'S09':plus(land?6:1,'S09');break;
      case 'S12':if(land){if(input.roll.length===1)times(3,2,'S12');else bonusP+=25n;}break;
    }
  }
  function reserve():boolean {
    if(secondary>=MAX_SECONDARY){ev('cap','secondary');return false;}
    secondary++;return true;
  }
  // segment carries the signed planned displacement; reflected segments are new.
  let segment=movement;
  for(;;){
    let incoming=segment,segmentStarted=false;
    let remaining=Math.abs(segment),dir=Math.sign(segment),redirect=false;
    while(remaining>0){
      if(distance>=MAX_DISTANCE){ev('cap','distance');remaining=0;break;}
      if(position===0&&dir<0){
        if(!reserve()){remaining=0;break;}
        segment=remaining;redirect=true;break;
      }
      if(!segmentStarted){ev('segment',String(dir));segmentStarted=true;}
      position+=dir;distance++;remaining--;ev('step',String(dir));
      if(position===63){
        const candidate=calculate(63);
        const open=input.score+candidate.total>=input.target;
        let enter=open;
        if(open&&turns>0){
          const selected=choose('gate',['enter','overkill']);
          if(typeof selected!=='string')return selected;
          enter=selected==='enter';
        }
        if(enter){entered=true;exact=remaining===0;ev('land','garden');break;}
        ev('bounce','garden');plus(2,'bounce');
        const back=remaining||Math.abs(incoming);
        if(!reserve()){position=62;remaining=0;redirect=false;break;}
        segment=-back;redirect=true;break;
      }
      if(remaining>0){ev('pass');sealEffect(false);}
    }
    if(entered)break;
    if(redirect)continue;
    if(position===0){ev('land','start');break;}
    if(events.at(-1)?.type==='cap')break;
    const tile=tileAt(position);
    const kind=input.becchino&&position===35?'skeleton':tile.kind;
    ev('land',kind);sealEffect(true);
    const asleep=input.rule==='silence'&&[5,14,23,32,41,50,59].includes(position);
    const virtualGoose=kind==='standard'&&virtual;
    if(virtualGoose)virtual=false;
    if((kind==='goose'&&!asleep)||virtualGoose){
      gooseCount++;times(3,2,'goose');ev('goose');
      if(incoming!==0&&reserve()){ev('goose_hop');segment=incoming;continue;}
      break;
    }
    if(input.seals?.[position]==='S01'&&kind==='standard'){
      times(5,4,'S01');
      if(incoming!==0&&reserve()){segment=Math.sign(incoming)*Math.ceil(Math.abs(incoming)/2);continue;}
      break;
    }
    if(kind==='bridge'){
      bonusP+=30n;ev('bridge','free');
      if(reserve()){position=12;ev('teleport','bridge');ev('land','standard');sealEffect(true);}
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
    if(kind==='well'){contract=input.rule==='heavy'?'even':'single';ev('contract_open',contract);break;}
    if(kind==='prison'){
      const options=coins>=5?['contract','bail']:['contract'];
      const selected=choose('prison',options);
      if(typeof selected!=='string')return selected;
      if(selected==='bail'){coins-=5;ev('coins','-5');}
      else{contract='double';ev('contract_open',contract);}
      break;
    }
    if(kind==='maze'){
      plus(4,'maze');
      if(reserve()){segment=-3;continue;}
      break;
    }
    if(kind==='skeleton'){
      if(resets<2&&reserve()){resets++;addTurns(input.feathers?.includes('F048')?10:6);position=1;ev('teleport','skeleton');}
      break;
    }
    break;
  }
  if(choiceIndex!==choices.length)throw Error('unused choices');
  const out=calculate(position);
  const f=modifiers(position);grant(f.coins);roundBonus+=f.roundBonus;
  ev('score',out.total.toString());
  return {kind:'done',position,score:out.total,passi:out.passi.n+'/'+out.passi.d,factor:out.factor.n+'/'+out.factor.d,turns,coins,roundBonus,resets,contract,movement,entered,exact,distance,secondary,gooseCount,recover:f.recover,events};
}
