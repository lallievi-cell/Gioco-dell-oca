import {resolveMovement} from '../engine/preview.ts';
import type {RollFace} from '../engine/turn.ts';
/** The committed dice contribution only: no route, rule, contract or talisman prediction. */
export function rollPresentation(roll:readonly RollFace[],unresolved:readonly string[]){
 if(unresolved.length)return {kind:'choice' as const,label:'Scegli il valore del Jolly',movement:null};
 const movement=resolveMovement(roll.map(d=>d.resolved),roll.filter(d=>d.material==='lead').length);
 return {kind:'result' as const,label:movement===0?'Nessun movimento dai dadi':(movement>0?'+':'−')+Math.abs(movement)+' '+(Math.abs(movement)===1?'casella':'caselle')+' dai dadi',movement};
}
/** A collision is cosmetic; ignore tiny bounces and never perturb the physical simulation. */
export function impactGlow(strength:number,kind:'floor'|'rim'|'dice'){
 if(!Number.isFinite(strength)||strength<.12)return 0;
 return Math.min(.60,.12+strength*(kind==='floor'?.13:.09));
}
