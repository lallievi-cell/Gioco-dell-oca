import {levelOf,maxRounds,upcomingRule,pawnOf,talismanCapacity,runTurns,milestoneReward} from '../engine/run.ts';
import type {Run} from '../engine/run.ts';
import {modeTarget} from '../engine/modes.ts';
import {featherSlots} from '../engine/pawns.ts';
import {ruleInfo} from '../engine/rules.ts';
/** Read-only snapshot. Never reveal rules beyond the next available Giro. */
export function journeyGuide(r:Run){
 const total=maxRounds(r),next=r.round<total?{round:r.round+1,rule:upcomingRule(r),target:modeTarget(r.round+1,levelOf(r),upcomingRule(r),r.challengeId,r.balanceVersion??'legacy'),turns:runTurns(r)}:null;
 const dice=Object.values(r.bag.dice).filter(d=>!d.loan&&!r.bag.destroyed.includes(d.id));
 return {round:r.round,total,completed:r.completed.length,history:r.completed.map((score,i)=>({round:i+1,score})),next,
  growthBps:next?(next.target*10000n+r.target/2n)/r.target-10000n:null,
  build:{feathers:r.feathers.length,featherSlots:featherSlots(pawnOf(r)),seals:Object.keys(r.seals).length,talismans:(r.talismans??[]).length,talismanSlots:talismanCapacity(r),dice:dice.length,specialDice:dice.filter(d=>d.material!=='wood').length,coins:r.coins},
  milestones:[3,5].filter(n=>milestoneReward(r,n)>0).map(round=>({round,reward:milestoneReward(r,round),claimed:r.completed.length>=round})),
  nextKind:next?ruleInfo(next.rule)?.tier??'Libero':null};
}
