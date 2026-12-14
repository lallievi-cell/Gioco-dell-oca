import type {Run} from '../engine/run.ts';
/** A read-only epilogue. Never grant a medal, currency or progression from presentation. */
export function journeySummary(r:Pick<Run,'phase'|'round'|'completed'|'score'|'target'|'metrics'|'position'|'turns'|'coins'>){
 const completed=r.completed.reduce((a,b)=>a+b,0n);
 const unfinished=r.phase==='lost'&&r.completed.length<r.round?r.score:0n;
 const best=r.completed.reduce((a,b)=>a>b?a:b,0n);
 return {won:r.phase==='won',giro:r.round,cleared:r.completed.length,completed,unfinished,total:completed+unfinished,best,position:r.position,turns:r.turns,coins:r.coins,goalPercent:Number(r.score>=r.target?100n:r.target>0n?r.score*100n/r.target:0n),doubles:r.metrics?.doubles??null,contracts:r.metrics?.contracts??null,resets:r.metrics?.resets??null,seals:r.metrics?.seals??null};
}
