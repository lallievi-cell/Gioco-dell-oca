export type HeldPose=Readonly<{id:string;position:[number,number,number];quaternion:[number,number,number,number]}>;
export type HoldInput=Readonly<{x:number;z:number;twist:number;lift:number}>;
export type SwipeSample=Readonly<{x:number;y:number;at:number}>;
export type ThrowGesture=Readonly<{x:number;z:number;strength:number;spin:number;held?:readonly HeldPose[]}>;
export const DEFAULT_THROW:ThrowGesture={x:0,z:1,strength:.55,spin:.5};
export function gestureFromSwipe(dx:number,dy:number,ms:number,width:number):ThrowGesture|null{
 if(![dx,dy,ms,width].every(Number.isFinite)||width<=0)return null;
 const dist=Math.hypot(dx,dy);if(dist<Math.max(14,width*.045))return null;
 const speed=dist/Math.max(45,ms),strength=Math.max(.2,Math.min(1,.18+dist/width*.45+speed*.28));
 return {x:dx/dist,z:dy/dist,strength,spin:Math.max(.15,Math.min(1,.2+speed*.22+Math.abs(dx/dist)*.25))};
}

export function gestureFromSamples(samples:readonly SwipeSample[],width:number):ThrowGesture|null{
 if(samples.length<2)return null;const last=samples.at(-1)!;let first=last;
 for(let i=samples.length-2;i>=0;i--){const p=samples[i];if(last.at-p.at>220)break;first=p;}
 const recent=gestureFromSwipe(last.x-first.x,last.y-first.y,last.at-first.at,width);
 if(!recent)return null;
 const path=samples.reduce((n,p,i)=>i?n+Math.hypot(p.x-samples[i-1].x,p.y-samples[i-1].y):n,0);
 return {...recent,spin:Math.min(1,recent.spin+Math.max(0,path-Math.hypot(last.x-first.x,last.y-first.y))/Math.max(width,1)*.12)};
}
export function normalizedHold(x:number,y:number,width:number,height:number,travel:number):HoldInput{
 return {x:Math.max(-1,Math.min(1,2*x/Math.max(1,width)-1)),z:Math.max(-1,Math.min(1,2*y/Math.max(1,height)-1)),twist:travel/52,lift:1};
}
