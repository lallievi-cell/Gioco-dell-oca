// Simulation policy: compare revealed rolls and physical opposite faces only.
import {baroAvailable,baroFlip,chooseWild,pawnOf} from '../src/engine/run.ts';
import {resolveTurn} from '../src/engine/turn.ts';
function value(r){
 const p=r.pending;if(!p||p.unresolved.length)return -Infinity;
 const choices=[...p.choices];let x=resolveTurn(p.input,choices);
 while(x.kind==='choice'){const c=x.choice;const option=c.kind==='gate'?'enter':c.kind==='inn'?'rest':c.kind==='prison'?(r.coins>=5&&c.options.includes('bail')?'bail':'contract'):(c.options.includes('advance')?'advance':c.options[0]);choices.push(option);x=resolveTurn(p.input,choices);}
 const need=Number(r.target-r.score>0n?r.target-r.score:1n);
 return (x.defeated||!x.entered&&x.turns===0?-1000:0)+(x.entered?100:0)+Math.min(4,Number(x.score)/Math.max(1,need))*25+(x.position-r.position)*.8+(x.turns-r.turns)*4+(x.coins-r.coins)*.3;
}
export function chooseBaro(r){
 if(r.phase!=='adjust'||!baroAvailable(r)||r.pending.adjusted||r.pending.unresolved.length)return r;
 let best=r,bestValue=value(r)+8; // require meaningful improvement; preserve a scarce use
 for(const d of r.pending.input.roll){if(d.index===undefined)continue;const candidate=baroFlip(r,d.id);
 const options=candidate.pending.unresolved.length?Array.from({length:6},(_,i)=>chooseWild(candidate,d.id,i+1)):[candidate];
 for(const c of options){const v=value(c);if(v>bestValue){bestValue=v;best=c;}}
 }
 return best;
}

/** Galeotto can accept prison contracts without risking zero score.
 * Keep the original policy for other pawns and non-prison choices. */
export function galeottoChoice(r,c,defaultOption){return pawnOf(r)==='P03'&&c.kind==='prison'&&c.options.includes('contract')?'contract':defaultOption;}
