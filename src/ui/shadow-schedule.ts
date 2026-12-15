/** Shadow scheduling uses world-space caster change, never the viewer camera.
 * Keep the existing 90ms movement budget, but reuse the map on stationary holds.
 * A settled endpoint or a scene change must always invalidate the map. */
export type ShadowPose={x:number;y:number;z:number;alpha:number;settled:boolean;cell:number};
export function journeyShadowDue(now:number,last:number,previous:ShadowPose|null,next:ShadowPose,animated:boolean){
 if(!previous)return true;
 const endpoint=next.settled&&(!previous.settled||next.cell!==previous.cell);
 if(endpoint)return true;
 if(now-last<90)return false;
 return animated||Math.hypot(next.x-previous.x,next.y-previous.y,next.z-previous.z)>.008||Math.abs(next.alpha-previous.alpha)>.025;
}
export function openingShadowDue(now:number,last:number,angle:number,previousAngle:number,opened:boolean,previousOpened:boolean){
 if(opened!==previousOpened)return true;
 return !opened&&now-last>=90&&Math.abs(angle-previousAngle)>.035;
}
