import {rat,add,mul,floor,ceil,nonnegative} from './rational.ts';
import type {Rational} from './rational.ts';
import {tileValue} from './board.ts';
export type FactorEffect=Readonly<{op:'add'|'multiply';amount:Rational;source:string}>;
export type ScoreInput=Readonly<{position:number;distance:number;bonusPassi?:bigint;valueMultiplier?:Rational;intrinsicValue?:number;roundBase?:Rational;nonFeather?:readonly FactorEffect[];feathers?:readonly FactorEffect[];bossMultiplier?:Rational;zero?:boolean}>;
export function score(input:ScoreInput) {
  if(!Number.isInteger(input.distance)||input.distance<0||input.distance>512)throw new RangeError('distance');
  const p=nonnegative(add(mul(rat(BigInt(input.intrinsicValue??tileValue(input.position))),input.valueMultiplier??rat(1n)),rat(2n*BigInt(input.distance)+(input.bonusPassi??0n))));
  let f=input.roundBase??rat(1n);
  const stack:{source:string;factor:Rational;op:FactorEffect['op'];amount:Rational}[]=[];
  const base=input.nonFeather??[];
  for(const e of [...base.filter(x=>x.op==='add'),...base.filter(x=>x.op==='multiply'),...(input.feathers??[])]){
    f=e.op==='add'?add(f,e.amount):mul(f,e.amount);stack.push({source:e.source,factor:f,op:e.op,amount:e.amount});
  }
  f=nonnegative(mul(f,input.bossMultiplier??rat(1n)));
  return {passi:p,factor:f,total:input.zero?0n:floor(mul(p,f)),stack};
}
export type BalanceVersion='legacy'|'gradual';
export const TARGETS=Object.freeze({legacy:Object.freeze([350n,800n,1800n,4200n,9500n,22000n,55000n,150000n]),gradual:Object.freeze([600n,950n,1550n,2500n,4000n,6500n,10500n,18000n])});
export function roundTarget(round:number,ascension=0,brokenGarden=false,version:BalanceVersion='legacy'):bigint {
  if(!Number.isInteger(round)||round<1||round>1000||!Number.isInteger(ascension)||ascension<0||ascension>10)throw new RangeError('round/ascension');
  const exp=BigInt(Math.max(0,round-8));
  const targets=TARGETS[version];if(!targets)throw Error('unknown balance version');
  let base=rat(round<=8?targets[round-1]:floor(rat(targets[7]*13n**exp,5n**exp)));
  if(ascension>=1)base=mul(base,rat(115n,100n));
  if(ascension>=10)base=mul(base,rat(120n,100n));
  if(brokenGarden)base=mul(base,rat(125n,100n));
  return ceil(base);
}
/** Score thresholds for the three bonus coins. Shared by settlement and UI. */
export function overkillThresholds(target:bigint,ascension=0):readonly bigint[]{
 if(target<=0n)throw new RangeError('target');
 return ascension>=9?[2n*target,3n*target,4n*target]:[(3n*target+1n)/2n,2n*target,3n*target];
}
export function reward(base:number,coins:number,turns:number,exact:boolean,total:bigint,target:bigint,ascension=0) {
  if(![base,coins,turns,ascension].every(Number.isSafeInteger)||base<0||coins<0||turns<0||turns>24||ascension<0||ascension>10||target<=0n||total<target)throw new RangeError('reward inputs');
  const interest=Math.min(Math.floor(coins/5),ascension>=5?4:5);
  const overkill=overkillThresholds(target,ascension).filter(threshold=>total>=threshold).length;
  const parts={base:Math.max(0,base-(ascension>=8?1:0)),turns:Math.min(turns,12),interest,precision:exact?5:0,overkill};
  return {...parts,total:Object.values(parts).reduce((a,b)=>a+b,0)};
}
