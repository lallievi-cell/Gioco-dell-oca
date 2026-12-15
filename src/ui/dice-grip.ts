import {supportedHeight} from './dice-release.ts';
import {fitOrderedGrip} from './roll-clock.ts';
import {Quaternion} from 'three';
import {heldPoses} from './dice-physics.ts';
import type {HeldPose,HoldInput} from './throw-gesture.ts';
import type {Material} from '../engine/bag.ts';
/** Critically damped grip, independent of event frequency. This is presentation,
 * not a change to the random draw or to the rigid-body simulation. */
export const GRIP_RESPONSE:Record<Material,number>={wood:29,brass:23,glass:31,lead:19,ivory:27,jade:24};
type GripDie={id:string;material:Material};
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
export function springAxis(value:number,velocity:number,target:number,rate:number,seconds:number){
 const dt=clamp(seconds,0,.05),d=value-target,k=velocity+rate*d,e=Math.exp(-rate*dt);
 return {value:target+(d+k*dt)*e,velocity:(velocity-rate*k*dt)*e};
}
export function atlasGripTargets(ids:readonly string[],input:HoldInput|null):HeldPose[]{
 const poses=heldPoses(ids,input);
 if(!input||ids.length<2)return poses;
 const energy=Math.min(1,Math.hypot(input.vx??0,input.vz??0)),spread=1.48+energy*.10,half=(ids.length-1)*spread/2,cx=clamp(input.x,-1,1)*(2.88-half);
 return poses.map((p,i)=>({...p,position:[cx+(i-(ids.length-1)/2)*spread,p.position[1],p.position[2]]}));
}
export class DiceGripMotion{
 private poses:HeldPose[];
 private target:HeldPose[];
 private velocities:number[][];
 private readonly dice:readonly GripDie[];
 constructor(dice:readonly GripDie[]){
  this.dice=dice;
  this.poses=atlasGripTargets(dice.map(d=>d.id),null);this.target=this.poses;this.velocities=dice.map(()=>[0,0,0]);
 }
 set(input:HoldInput|null){this.target=atlasGripTargets(this.dice.map(d=>d.id),input);}
 snapshot():readonly HeldPose[]{return this.poses.map(p=>({id:p.id,position:[...p.position],quaternion:[...p.quaternion]}));}
 step(seconds:number){
  const dt=clamp(seconds,0,.05);let moving=false;
  this.poses=this.poses.map((p,i)=>{
   const target=this.target[i],rate=GRIP_RESPONSE[this.dice[i].material],v=this.velocities[i],position:[number,number,number]=[0,0,0];
   for(let j=0;j<3;j++){
    const a=springAxis(p.position[j],v[j],target.position[j],rate,dt),lo=[-2.88,.5,-1.43][j],hi=[2.88,1.7,1.43][j];
    position[j]=clamp(a.value,lo,hi);v[j]=position[j]===a.value?a.velocity:0;
    if(Math.abs(position[j]-target.position[j])<.001&&Math.abs(v[j])<.02){position[j]=target.position[j];v[j]=0;}else moving=true;
   }
   const q=new Quaternion(...p.quaternion),dest=new Quaternion(...target.quaternion);q.slerp(dest,1-Math.exp(-rate*.85*dt)).normalize();
   if(q.angleTo(dest)<.004)q.copy(dest);else moving=true;
   position[1]=supportedHeight(position[1],q);
   return {id:p.id,position,quaternion:[q.x,q.y,q.z,q.w]};
  });
  const ordered=fitOrderedGrip(this.poses.map(p=>p.position[0]));this.poses.forEach((p,i)=>{if(Math.abs(ordered[i]-p.position[0])>1e-9){p.position[0]=ordered[i];this.velocities[i][0]=0;moving=true;}});
  return moving;
 }
}
