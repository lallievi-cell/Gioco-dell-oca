/** Exact, read-only objective status. Reaching the threshold never implies
 * reaching the Garden or winning the chapter. BigInt preserves Endless scores. */
export function objectiveStatus(score:bigint,target:bigint){
 const reached=score>=target;
 const remaining=reached?0n:target-score;
 const percent=reached?100:target>0n?Number((score<0n?0n:score)*100n/target):0;
 return {reached,remaining,percent,label:reached?'Soglia raggiunta':'Mancano '+remaining.toLocaleString('it-IT')};
}
export function launchStatus(turns:number){
 return turns<=0?'empty':turns===1?'last':turns<=3?'low':'normal';
}
