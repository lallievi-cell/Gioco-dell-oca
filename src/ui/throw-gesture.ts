export type HeldPose=Readonly<{id:string;position:[number,number,number];quaternion:[number,number,number,number]}>;
export type HoldInput=Readonly<{x:number;z:number;twist:number;lift:number;vx?:number;vz?:number}>;
export type SwipeSample=Readonly<{x:number;y:number;at:number}>;
export type ThrowGesture=Readonly<{x:number;z:number;strength:number;spin:number;held?:readonly HeldPose[]}>;
export const DEFAULT_THROW:ThrowGesture={x:0,z:1,strength:.55,spin:.5};
export function gestureFromSwipe(dx:number,dy:number,ms:number,width:number):ThrowGesture|null{
 if(![dx,dy,ms,width].every(Number.isFinite)||width<=0)return null;
 const dist=Math.hypot(dx,dy);if(dist<Math.max(14,width*.045))return null;
 const speed=dist/Math.max(45,ms),strength=Math.max(.2,Math.min(1,.18+dist/width*.45+speed*.28));
 return {x:dx/dist,z:dy/dist,strength,spin:Math.max(.15,Math.min(1,.2+speed*.22+Math.abs(dx/dist)*.25))};
}

/** Last directional stroke, ignoring identical pointer-up coordinates.
 * Rendering stalls can leave a long interval between actual movement events. */
export function gestureFromSamples(samples:readonly SwipeSample[],width:number):ThrowGesture|null{
 if(samples.length<2||!Number.isFinite(width)||width<=0||!samples.every(s=>[s.x,s.y,s.at].every(Number.isFinite)))return null;
 // Anchor spatially rather than discarding each tiny event independently.
 // High-refresh touch streams can contain subpixel increments; a tiny
 // pointer-up reversal must not erase the preceding intentional flick.
 const deadband=Math.max(2,Math.min(5,width*.012));
 const stroke:SwipeSample[]=[samples[0]];
 for(const p of samples.slice(1)){
  const anchor=stroke.at(-1)!;
  if(p.at<anchor.at)continue;
  if(Math.hypot(p.x-anchor.x,p.y-anchor.y)>=deadband)stroke.push(p);
 }
 const released=samples.at(-1)!,end=stroke.length-1;
 if(!end||released.at-stroke[end].at>480)return null;
 const last=stroke[end],prev=stroke[end-1],dx=last.x-prev.x,dy=last.y-prev.y;
 let first=prev;
 for(let i=end-2;i>=0;i--){
  const p=stroke[i],next=stroke[i+1];
  if(last.at-p.at>260)break;
  // Stop at a reversal; the final flick controls direction.
  if((next.x-p.x)*dx+(next.y-p.y)*dy<0)break;
  first=p;
 }
 const recent=gestureFromSwipe(last.x-first.x,last.y-first.y,Math.max(1,last.at-first.at),width);
 if(!recent)return null;
 const path=stroke.reduce((n,p,i)=>i?n+Math.hypot(p.x-stroke[i-1].x,p.y-stroke[i-1].y):n,0);
 return {...recent,spin:Math.min(1,recent.spin+Math.max(0,path-Math.hypot(last.x-first.x,last.y-first.y))/Math.max(width,1)*.12)};
}
export function normalizedHold(x:number,y:number,width:number,height:number,travel:number):HoldInput{
 return {x:Math.max(-1,Math.min(1,2*x/Math.max(1,width)-1)),z:Math.max(-1,Math.min(1,2*y/Math.max(1,height)-1)),twist:travel/52,lift:1};
}

/** Directional grip response from the recent physical movement, not total travel. */
export function gripVelocity(samples:readonly SwipeSample[]):{vx:number;vz:number}{
 const end=samples.at(-1);if(!end||samples.length<2)return {vx:0,vz:0};
 let first=end;for(let i=samples.length-2;i>=0;i--){const candidate=samples[i];if(end.at-candidate.at>95)break;first=candidate;}
 const dt=Math.max(16,end.at-first.at),clamp=(v:number)=>Math.max(-1,Math.min(1,v));
 return {vx:clamp((end.x-first.x)/dt/1.1),vz:clamp((end.y-first.y)/dt/1.1)};
}
