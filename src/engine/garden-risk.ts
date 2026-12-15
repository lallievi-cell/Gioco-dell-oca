import type {Run} from './run.ts';
import {levelOf,maxRounds} from './run.ts';
import {overkillThresholds} from './score.ts';
import type {ChoiceForecast} from './choice-forecast.ts';
type Done=Extract<ChoiceForecast,{kind:'done'}>;
/** Public economics of entering now, not a forecast of eventual re-entry.
 * Bonus headroom is a bound only on the overkill component. */
export function gardenRisk(run:Run,options:readonly ChoiceForecast[]){
 const entry=options.find((x):x is Done=>x.option==='enter'&&x.kind==='done'&&x.entered);
 if(!entry||!entry.prize)return null;
 const thresholds=overkillThresholds(run.target,levelOf(run)),next=thresholds.find(x=>x>entry.total)??null;
 const bounce=options.find(x=>x.option==='overkill');
 return {entry,thresholds,next,needed:next===null?0n:next-entry.total,headroom:3-entry.prize.overkill,final:run.round>=maxRounds(run),bounce};
}
/** Experimental policy for simulations only. A single optional detour per
 * Giro; no final-Giro detour; no claimed optimality. */
export function marginalOverkill(run:Run,options:readonly ChoiceForecast[],alreadyRisked:boolean){
 const g=gardenRisk(run,options);
 if(!g||alreadyRisked||g.final||g.headroom===0||g.entry.prize!.precision>0)return false;
 const b=g.bounce;
 if(b?.kind!=='done'||b.lost||b.entered||b.turns<6||b.position<45||b.contract)return false;
 // Require an immediate threshold gain relative to entry. Actual future
 // payout depends on return to gate, future rolls and exact landing.
 const tier=g.thresholds.filter(t=>b.total>=t).length;
 return tier>g.entry.prize!.overkill;
}
