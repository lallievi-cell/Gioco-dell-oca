import {DICE_FIELD,cubeVerticalSupport} from './dice-field-layout.ts';
import type {HeldPose,ThrowGesture} from './throw-gesture.ts';
/** The committed outcome is independent of these visual launch parameters. */
export function orderRelease(ids:readonly string[],gesture:ThrowGesture|undefined,visible?:readonly HeldPose[]):ThrowGesture|undefined{
 if(!gesture)return undefined;
 const source=gesture.held??visible;if(!source)return gesture;
 const held=ids.map(id=>source.find(p=>p.id===id));
 return held.every((p):p is HeldPose=>!!p)?{...gesture,held}:gesture;
}
/** Reduce only the outward impulse when the cube begins near the edge.
 * Never redirect the swipe or move a die to a new start location. */
export function edgeLaunchScale(x:number,z:number,vx:number,vz:number){
 const limit=(pos:number,v:number,half:number)=>{if(Math.abs(v)<1e-8)return 1;
  const distance=half-Math.sign(v)*pos-Math.sqrt(3)/2;
  return Math.max(.18,Math.min(1,distance/(Math.abs(v)*.23)));
 };
 return Math.min(limit(x,vx,DICE_FIELD.halfX),limit(z,vz,DICE_FIELD.halfZ));
}
export function supportedHeight(y:number,q:{x:number;y:number;z:number;w:number}){
 return Math.max(y,cubeVerticalSupport(q));
}
/** Reject bodies that leave the bounded floor or never land on it. */
export function insideField(x:number,y:number,z:number){
 return [x,y,z].every(Number.isFinite)&&Math.abs(x)<=DICE_FIELD.halfX+.10&&Math.abs(z)<=DICE_FIELD.halfZ+.10&&y>=.25&&y<=6;
}
