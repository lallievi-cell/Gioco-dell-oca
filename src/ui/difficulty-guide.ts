import {ASCENSIONS,turnsAt,blowsAt,slotsAt,priceAt} from '../engine/ascension.ts';
import {featherSlots} from '../engine/pawns.ts';
import type {PawnId} from '../engine/pawns.ts';
import {roundTarget,overkillThresholds} from '../engine/score.ts';
export function difficultyGuide(pawn:PawnId,level:number){
 if(!Number.isInteger(level)||level<0||level>10)throw Error('Piumaggio non valido');
 const target=roundTarget(1,level,false,'gradual');
 return {level,turns:turnsAt(pawn,level,'galeotto-v1'),feathers:featherSlots(pawn),talismans:slotsAt(pawn,level),blows:blowsAt('none',level),target,finalTarget:roundTarget(8,level,false,'gradual'),surcharge:priceAt(5,level)-5,penalties:ASCENSIONS.slice(1,level+1).map((a,i)=>({level:i+1,text:a[1]})),overkill:overkillThresholds(target,level)};
}
