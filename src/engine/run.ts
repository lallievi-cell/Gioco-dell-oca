import {createStreams,bounded} from './rng.ts';
import type {Streams} from './rng.ts';
import {startingBag,draw,rollDice,settle,ensureMinimum,resetBag,assertBag} from './bag.ts';
import type {Bag,Face} from './bag.ts';
import {roundTarget,reward} from './score.ts';
import {resolveTurn} from './turn.ts';
import type {TurnInput,TurnResult,TurnPending,RollFace,Contract} from './turn.ts';

type Rule=NonNullable<TurnInput['rule']>;
type Pending=Readonly<{input:TurnInput;choices:readonly string[];unresolved:readonly string[]}>;
export type Run=Readonly<{seed:string;phase:'prep'|'adjust'|'choice'|'roundWon'|'won'|'lost';round:number;position:number;score:bigint;target:bigint;turns:number;coins:number;roundBonus:number;resets:number;contract:Contract|null;previousMovement:number|null;rule:Rule;bag:Bag;rng:Streams;completed:readonly bigint[];pending:Pending|null;choice:TurnPending['choice']|null;last:TurnResult|null}>;
const rules:Rule[]=['none','wind','none','silence','wind','heavy','inquisitor','silence'];
function ruleFor(round:number):Rule{return rules[round-1]??'none';}
export function newRun(seed:string):Run {
  const rng=createStreams(seed),start=startingBag(rng.bag),d=draw(start.bag,start.state);
  return {seed,phase:'prep',round:1,position:0,score:0n,target:roundTarget(1),turns:13,coins:4,roundBonus:0,resets:0,contract:null,previousMovement:null,rule:'none',bag:d.bag,rng:{...rng,bag:d.state},completed:[],pending:null,choice:null,last:null};
}
export function startRoll(run:Run,ids:readonly string[]):Run {
  if(run.phase!=='prep'||run.turns<=0)throw Error('not ready');
  if(run.rule==='heavy'&&ids.length!==2)throw Error('heavy requires two');
  const roll=rollDice(run.bag,run.rng.roll,ids);
  const faces:RollFace[]=roll.results.map(r=>{
    const die=run.bag.dice[r.id],nums=die.faces.filter((f):f is number=>typeof f==='number');
    return {id:r.id,face:r.face,resolved:r.face==='wild'?1:r.face==='goose'?3:r.face,material:r.material,maximum:nums.length?Math.max(...nums):null,loan:die.loan};
  });
  const input:TurnInput={position:run.position,score:run.score,target:run.target,turns:run.turns-1,coins:run.coins,roundBonus:run.roundBonus,resets:run.resets,contract:run.contract,roll:faces,rule:run.rule,previousMovement:run.previousMovement};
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
      // Current slice has no face inversion; identify the rolled index by storing
      // matching face only. Exact rolled-face index is required for jade forging.
      // Jade mutation is deliberately deferred rather than modifying wrong face.
    }
  }
  const b=ensureMinimum(settle({...run.bag,dice},p.input.roll.map(r=>r.id),broken));
  const nextScore=run.score+result.score;
  const completed=result.entered?[...run.completed,nextScore]:run.completed;
  const bases=[5,6,7,8,9,10,12,0];
  const payout=result.entered?reward(bases[run.round-1],result.coins,result.turns,result.exact,nextScore,run.target).total:0;
  let phase:Run['phase']=result.entered?(run.round===8?'won':'roundWon'):result.turns===0?'lost':'prep';
  let rng={...run.rng,effects};
  let bag=b;
  if(phase==='prep'){const d=draw(b,rng.bag);bag=d.bag;rng={...rng,bag:d.state};}
  assertBag(bag);
  return {...run,phase,position:result.position,score:nextScore,turns:result.turns,coins:result.coins+payout,roundBonus:result.roundBonus,resets:result.resets,contract:result.contract,previousMovement:result.movement,completed,bag,rng,pending:null,choice:null,last:result};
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
  const round=run.round+1,reset=resetBag(run.bag,run.rng.bag),d=draw(reset.bag,reset.state);
  return {...run,phase:'prep',round,position:0,score:0n,target:roundTarget(round),turns:13,roundBonus:0,resets:0,contract:null,previousMovement:null,rule:ruleFor(round),bag:d.bag,rng:{...run.rng,bag:d.state},pending:null,choice:null,last:null};
}
