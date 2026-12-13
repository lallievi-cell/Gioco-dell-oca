export type ThrowGesture=Readonly<{x:number;z:number;strength:number;spin:number}>;
export const DEFAULT_THROW:ThrowGesture={x:0,z:1,strength:.55,spin:.5};
export function gestureFromSwipe(dx:number,dy:number,ms:number,width:number):ThrowGesture|null{
 if(![dx,dy,ms,width].every(Number.isFinite)||width<=0)return null;
 const dist=Math.hypot(dx,dy);if(dist<Math.max(14,width*.045))return null;
 const speed=dist/Math.max(45,ms),strength=Math.max(.2,Math.min(1,.18+dist/width*.45+speed*.28));
 return {x:dx/dist,z:dy/dist,strength,spin:Math.max(.15,Math.min(1,.2+speed*.22+Math.abs(dx/dist)*.25))};
}
