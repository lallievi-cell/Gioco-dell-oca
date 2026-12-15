/** Camera choreography in the throwing field's local coordinates.
 * The fit uses a conservative bounding sphere for each rotating cube. */
export type DiceCameraPoint=Readonly<{x:number;y:number;z:number}>;
export type DiceCameraPose=Readonly<{x:number;y:number;z:number;halfH:number;pitch:number}>;
export const DICE_CAMERA_RADIUS=.80*Math.sqrt(3)/2;
const clamp=(v:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,v));
const ease=(v:number)=>{const t=clamp(v,0,1);return t*t*(3-2*t);};
export function diceCameraPose(points:readonly DiceCameraPoint[],progress:number,aspect:number,reduced=false):DiceCameraPose{
 const a=clamp(Number.isFinite(aspect)?aspect:1,.25,6),wide=Math.max(3.05,3.55/a),p=clamp(progress,0,1);
 const neutral={x:0,y:.55,z:0,halfH:wide,pitch:Math.atan2(14-.55,9)};
 if(reduced||!points.length||p<=.06)return neutral;
 const minX=Math.min(...points.map(q=>q.x)),maxX=Math.max(...points.map(q=>q.x)),minY=Math.min(...points.map(q=>q.y)),maxY=Math.max(...points.map(q=>q.y)),minZ=Math.min(...points.map(q=>q.z)),maxZ=Math.max(...points.map(q=>q.z));
 // Resist the temptation to chase fast bounces: use a wide, stable release and only tighten as energy drops.
 const follow=ease((p-.18)/.47),reveal=ease((p-.72)/.28),weight=follow*(.28+.72*reveal);
 const x=(minX+maxX)/2*weight,y=.55+((minY+maxY)/2-.55)*weight,z=(minZ+maxZ)/2*weight;
 const pitch=neutral.pitch+.13*reveal;
 const fit=requiredDiceHalfHeight(points,{x,y,z,pitch},a);
 // A single die needs a readable face, not the same distant shot as three dice.
 const close=points.length===1?.43:points.length===2?.37:.30;
 const preferred=wide*(1-.08*follow-close*reveal);
 return {x,y,z,pitch,halfH:Math.max(fit,Math.min(wide,preferred),1.25)};
}
export function requiredDiceHalfHeight(points:readonly DiceCameraPoint[],pose:Pick<DiceCameraPose,'x'|'y'|'z'|'pitch'>,aspect:number){
 let fit=0;const a=Math.max(.25,aspect);
 for(const q of points){const x=Math.abs(q.x-pose.x),v=Math.abs((q.y-pose.y)*Math.cos(pose.pitch)-(q.z-pose.z)*Math.sin(pose.pitch));fit=Math.max(fit,(x+DICE_CAMERA_RADIUS)/a,(v+DICE_CAMERA_RADIUS));}
 return fit/.82;
}
export function blendDiceCamera(previous:DiceCameraPose,target:DiceCameraPose,points:readonly DiceCameraPoint[],aspect:number,dt:number):DiceCameraPose{
 const f=1-Math.exp(-7*Math.max(0,Math.min(.10,dt))),mix=(a:number,b:number)=>a+(b-a)*f;
 const pose={x:mix(previous.x,target.x),y:mix(previous.y,target.y),z:mix(previous.z,target.z),pitch:mix(previous.pitch,target.pitch),halfH:mix(previous.halfH,target.halfH)};
 return {...pose,halfH:Math.max(pose.halfH,requiredDiceHalfHeight(points,pose,aspect))};
}
