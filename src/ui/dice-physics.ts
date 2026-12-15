import {edgeLaunchScale,insideField,supportedHeight} from './dice-release.ts';
import {DICE_FIELD} from './dice-field-layout.ts';
import {Quaternion,Vector3,Euler} from 'three';
import {World,Body,Box,Vec3,Material as ContactMaterial} from 'cannon-es';
import type {Material} from '../engine/bag.ts';
import {diePhysics,FOLIO_CONTACT,EDGE_CONTACT} from './dice-material-physics.ts';
import type {ThrowGesture,HoldInput,HeldPose} from './throw-gesture.ts';
// The engine uses opposite(index) = 5-index. This is the permanent face layout.
export const NORMALS=[[0,1,0],[1,0,0],[0,0,1],[0,0,-1],[-1,0,0],[0,-1,0]] as const;
export type Pose={position:[number,number,number];quaternion:[number,number,number,number]};
export type DiceImpact=Readonly<{frame:number;strength:number;kind:'floor'|'rim'|'dice';material?:Material;point?:[number,number,number]}>;
export type Throw={frames:Pose[][];offsets:Quaternion[];topIndices:number[];impacts:DiceImpact[];physicsProfile?:'material-v1'|'uniform-v1';recovery?:'uniform'|'neutral'};
/** Pick the strongest new collision, even when playback skips rendered frames. */
export function impactBetween(sim:Throw,from:number,to:number):DiceImpact|undefined{
 const end=sim.frames.length-1,lo=Math.max(from,to-.12)*end,hi=to*end;
 let best:DiceImpact|undefined;for(const hit of sim.impacts)if(hit.frame>lo&&hit.frame<=hi&&(!best||hit.strength>best.strength))best=hit;return best;
}
const up=new Vector3(0,1,0);
const normal=(i:number)=>new Vector3(...NORMALS[i]);
export function topIndex(q:Quaternion):number{
 let best=0,height=-Infinity;
 for(let i=0;i<6;i++){const y=normal(i).applyQuaternion(q).y;if(y>height){height=y;best=i;}}
 return best;
}
export function faceOffset(final:Quaternion,wanted:number):Quaternion{
 if(!Number.isInteger(wanted)||wanted<0||wanted>5)throw RangeError('face index');
 const actual=topIndex(final),axis=normal(actual);
 const base=new Quaternion().setFromUnitVectors(normal(wanted),axis);
 // Only a constant symmetry of the cube. Never change a texture or steer physics mid-roll.
 // Choose among the four equivalent rotations so that the top mark is readable.
 const labelUp=new Vector3(0,1,0).applyQuaternion(new Quaternion().setFromUnitVectors(new Vector3(0,0,1),normal(wanted)));
 let best=base,score=-Infinity;
 for(let i=0;i<4;i++){const q=new Quaternion().setFromAxisAngle(axis,i*Math.PI/2).multiply(base);const v=labelUp.clone().applyQuaternion(q).applyQuaternion(final);const s=-v.z;if(s>score){score=s;best=q;}}
 return best;
}
function capture(bodies:Body[]):Pose[]{return bodies.map(b=>({position:[b.position.x,b.position.y,b.position.z],quaternion:[b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w]}));}
function attempt(count:number,seed:number,gesture?:ThrowGesture,materials?:readonly Material[]){
 const world=new World({gravity:new Vec3(0,-18,0),allowSleep:true});
 world.defaultContactMaterial.friction=.48;world.defaultContactMaterial.restitution=.31;
 world.solver.iterations=materials?22:18;
 const floorMaterial=materials?new ContactMaterial({...FOLIO_CONTACT}):undefined,edgeMaterial=materials?new ContactMaterial({...EDGE_CONTACT}):undefined;
 const fixed=(x:number,y:number,z:number,a:number,b:number,c:number,material?:ContactMaterial)=>{const body=new Body({mass:0,shape:new Box(new Vec3(a,b,c)),position:new Vec3(x,y,z),material});world.addBody(body);};
 const {halfX,halfZ,wall,wallHeight}=DICE_FIELD;
 fixed(0,-.12,0,halfX,.12,halfZ,floorMaterial);
 for(const x of [-(halfX+wall),halfX+wall])fixed(x,1,0,wall,wallHeight,halfZ+.1,edgeMaterial);
 for(const z of [-(halfZ+wall),halfZ+wall])fixed(0,1,z,halfX+.1,wallHeight,wall,edgeMaterial);
 let state=seed>>>0;
 const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const bodies=Array.from({length:count},(_,i)=>{
  const x=(i-(count-1)/2)*1.32,held=gesture?.held?.[i],physics=diePhysics(materials?.[i]);
  // Equal finger gesture, slightly different launch response. Collision impulse still
  // follows the actual relative body masses rather than a scripted bounce.
  const response=materials?Math.pow(physics.mass,-.18):1;
  const g=gesture,rawForce=g?(2.3+g.strength*3.4)*response:0,spin=g?.spin??.5;
  const force=g&&held&&materials?rawForce*edgeLaunchScale(held.position[0],held.position[2],g.x*rawForce,g.z*rawForce):rawForce;
  const body=new Body({mass:physics.mass,material:materials?new ContactMaterial({friction:physics.friction,restitution:physics.restitution}):undefined,shape:new Box(new Vec3(.5,.5,.5)),position:held?new Vec3(...held.position):new Vec3(x-(g?.x??0)*.65,1.45+i*.12,g?-.9*g.z:-1.2),velocity:g?new Vec3(g.x*force-x*.2+(rnd()-.5)*.4,(.65+g.strength*1.6)*response,g.z*force+(rnd()-.5)*.4):new Vec3(-x*.45+(rnd()-.5)*1.6,1.1+rnd(),3.4+rnd()*1.1),angularVelocity:g?new Vec3(g.z*(7+spin*9)+(rnd()-.5)*3,(rnd()-.5)*(7+spin*8),-g.x*(7+spin*9)+(rnd()-.5)*3):new Vec3(8+rnd()*6,3+rnd()*9,5+rnd()*7),linearDamping:physics.linearDamping,angularDamping:physics.angularDamping,allowSleep:true,sleepSpeedLimit:.18,sleepTimeLimit:.22});
  if(held){body.quaternion.set(...held.quaternion);if(materials)body.position.y=supportedHeight(body.position.y,body.quaternion);}else body.quaternion.setFromEuler(rnd()*6.28,rnd()*6.28,rnd()*6.28);
  world.addBody(body);return body;
 });
 const frames:Pose[][]=[capture(bodies)];const impacts:DiceImpact[]=[];let frame=1;
 // Cannon emits contact-begin events before solving the collision. Ignore resting chatter.
 for(const body of bodies)body.addEventListener('collide',(e:{body:Body;contact:{getImpactVelocityAlongNormal():number}})=>{
  const other=e.body;if(other.mass>0&&body.id>other.id)return;
  const speed=Math.abs(e.contact.getImpactVelocityAlongNormal());if(!Number.isFinite(speed)||speed<.85)return;
  const kind=other.mass>0?'dice':other.position.y<0?'floor':'rim';
  const strength=Math.min(1,speed/9*(materials?Math.pow(body.mass,.20):1)),hit:DiceImpact={frame,strength,kind,...(materials?{material:materials[bodies.indexOf(body)],point:[body.position.x,0,body.position.z] as [number,number,number]}:{})};const last=impacts.at(-1);
  if(last&&last.frame===frame&&last.kind===kind){if(strength>last.strength)impacts[impacts.length-1]=hit;}else impacts.push(hit);
 });
 for(let i=0;i<360;i++){
  frame=i+1;world.step(1/120);world.step(1/120);if(materials&&bodies.some(b=>!insideField(b.position.x,b.position.y,b.position.z)))return null;frames.push(capture(bodies));
  if(i>=100&&bodies.every(b=>b.position.y<.56&&b.velocity.length()<.10&&b.angularVelocity.length()<.12&&normal(topIndex(new Quaternion(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w))).applyQuaternion(new Quaternion(b.quaternion.x,b.quaternion.y,b.quaternion.z,b.quaternion.w)).y>.997))return {frames,impacts};
 }
 return null;
}
export function simulateThrow(indices:readonly number[],seed=9137,gesture?:ThrowGesture,materials?:readonly Material[]):Throw|null{
 if(indices.length<1||indices.length>3||indices.some(i=>!Number.isInteger(i)||i<0||i>5))throw RangeError('dice');
 if(materials&&materials.length!==indices.length)throw RangeError('dice materials');
 let result:ReturnType<typeof attempt>=null;
 for(let i=0;i<4&&!result;i++)result=attempt(indices.length,seed+Math.imul(i,7919),gesture,materials);
 if(!result)return null;const {frames,impacts}=result;
 const last=frames.at(-1)!;
 const offsets=last.map((p,i)=>faceOffset(new Quaternion(...p.quaternion),indices[i]));
 const topIndices=last.map((p,i)=>topIndex(new Quaternion(...p.quaternion).multiply(offsets[i])));
 if(topIndices.some((v,i)=>v!==indices[i]))throw Error('wrong die face');
 return {frames,offsets,topIndices,impacts,physicsProfile:materials?'material-v1':'uniform-v1'};
}
export function restingQuaternion(index:number){return faceOffset(new Quaternion(),index);}

// RAF timestamps may be older than performance.now() during an expensive first frame.
export function playbackFraction(now:number,start:number,duration:number){return Math.max(0,Math.min(1,(now-start)/duration));}

export function heldPoses(ids:readonly string[],input:HoldInput|null):HeldPose[]{
 const n=ids.length,vx=input?.vx??0,vz=input?.vz??0,energy=Math.min(1,Math.hypot(vx,vz)),spread=1.28+energy*.14,half=(n-1)*spread/2,cx=(input?.x??0)*Math.max(.35,2.88-half),cz=(input?.z??0)*1.35;
 return ids.map((id,i)=>{const t=input?.twist??0,lift=input?.lift??0,phase=t+i*1.7;
  const q=input?new Quaternion().setFromEuler(new Euler(.20+Math.sin(phase)*.48-vz*.54,.3+i*.63+t*.8,Math.cos(phase*.81)*.36+vx*.54)):new Quaternion().setFromAxisAngle(up,i*.25);
  return {id,position:[cx+(i-(n-1)/2)*spread,.5+lift*(.72+.10*Math.sin(phase)+energy*.16),cz+lift*.07*Math.cos(phase)],quaternion:[q.x,q.y,q.z,q.w]};});
}
export function playbackPose(sim:Throw,die:number,fraction:number,held?:HeldPose){
 const n=fraction*(sim.frames.length-1),i=Math.floor(n),t=n-i,a=sim.frames[i][die],b=sim.frames[Math.min(i+1,sim.frames.length-1)][die];
 const position=new Vector3(...a.position).lerp(new Vector3(...b.position),t);
 const quaternion=new Quaternion(...a.quaternion).slerp(new Quaternion(...b.quaternion),t).multiply(sim.offsets[die]);
 // Correct only the initial discrepancy, preserving the actual simulated displacement and spin.
 // The visual symmetry transition is limited to the first nine recorded physics frames.
 if(held&&n<9){const u=n/9,e=u*u*(3-2*u),initial=sim.frames[0][die];
  position.addScaledVector(new Vector3(...held.position).sub(new Vector3(...initial.position)),1-e);
  const initialVisual=new Quaternion(...initial.quaternion).multiply(sim.offsets[die]);
  const correction=initialVisual.invert().multiply(new Quaternion(...held.quaternion));
  quaternion.multiply(correction.slerp(new Quaternion(),e)).normalize();
 }
 if(sim.physicsProfile==='material-v1'&&fraction>0&&fraction<1)position.y=supportedHeight(position.y,quaternion);
 return {position,quaternion};
}
