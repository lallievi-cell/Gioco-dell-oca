export type CameraMode='overview'|'focus'|'cinema';
export const CAMERA_MODES:readonly CameraMode[]=['overview','focus','cinema'];
export const CAMERA_NAMES={overview:'Atlante',focus:'Viandante',cinema:'Cinema'} as const;
export function cameraFrame(width:number,height:number,top:number,bottom:number,mode:CameraMode,left=0,right=0,orbit=orbitPreset(mode)){
 const w=Math.max(1,width),h=Math.max(1,height),aspect=w/h;
 const t=Math.max(0,Math.min(h*.45,top)),b=Math.max(0,Math.min(h*.45,bottom));
 const safe=Math.max(h*.22,h-t-b),fraction=safe/h;
 const le=Math.max(0,Math.min(w*.45,left)),ri=Math.max(0,Math.min(w*.45,right)),safeW=Math.max(w*.22,w-le-ri);
 const atlas=atlasExtent(orbit);
 const settings={overview:{halfWidth:atlas.width,halfHeight:atlas.height,angle:15,depth:8},focus:{halfWidth:2.85,halfHeight:2.55,angle:12,depth:8},cinema:{halfWidth:2.10,halfHeight:1.75,angle:6.5,depth:9}};
 const v=settings[mode],halfH=Math.max(v.halfHeight/fraction,v.halfWidth/(safeW/w)/aspect),halfW=halfH*aspect;
 // Shift the projection rather than the world; the visible target sits between HUD bands.
 const shift=(t-b)/h*halfH;
 const shiftX=(ri-le)/w*halfW;
 return {left:-halfW+shiftX,right:halfW+shiftX,top:halfH+shift,bottom:-halfH+shift,angle:v.angle,depth:v.depth,safe,safeW};
}

/** Semi-free orthographic orbit; the target follows the pawn, never leaves the board. */
export type OrbitState=Readonly<{yaw:number;pitch:number;zoom:number}>;
const clamp=(x:number,lo:number,hi:number)=>Math.max(lo,Math.min(hi,x));
export function orbitPreset(mode:CameraMode):OrbitState{
 return {yaw:0,pitch:mode==='cinema'?Math.atan2(6.5,9):mode==='focus'?Math.atan2(12,8):Math.atan2(15,8),zoom:1};
}
export function dragOrbit(o:OrbitState,dx:number,dy:number):OrbitState{
 if(!Number.isFinite(dx)||!Number.isFinite(dy))return o;
 const yaw=o.yaw-dx*.008;
 return {...o,yaw:Math.atan2(Math.sin(yaw),Math.cos(yaw)),pitch:clamp(o.pitch+dy*.005,Math.PI/9,Math.PI*78/180)};
}
export function zoomOrbit(o:OrbitState,ratio:number):OrbitState{
 if(!Number.isFinite(ratio)||ratio<=0)return o;
 return {...o,zoom:clamp(o.zoom*ratio,.65,2.4)};
}
export function orbitOffset(o:OrbitState,distance=14):[number,number,number]{
 const horizontal=distance*Math.cos(o.pitch);
 return [horizontal*Math.sin(o.yaw),distance*Math.sin(o.pitch),horizontal*Math.cos(o.yaw)];
}

/** Keep the aim point in the HUD-safe screen centre at any orthographic zoom. */
export function zoomedProjection(frame:Pick<ReturnType<typeof cameraFrame>,'left'|'right'|'top'|'bottom'>,zoom:number){
 const z=Number.isFinite(zoom)&&zoom>0?zoom:1,cx=(frame.left+frame.right)/2,cy=(frame.top+frame.bottom)/2;
 const dx=cx/z-cx,dy=cy/z-cy;
 return {left:frame.left+dx,right:frame.right+dx,top:frame.top+dy,bottom:frame.bottom+dy};
}
export type DirectorState=Readonly<{x:number;y:number;zoom:number}>;
export type DirectorBeat=Readonly<{x:number;y:number;special:boolean;settled:boolean;jump?:boolean}>;
/** Track ground coordinates only. Bounded lookahead, no spin or elastic overshoot.
 * Zoom out before long relocations, then settle on the destination during the reading hold. */
export function directJourney(state:DirectorState,x:number,y:number,beat:DirectorBeat|undefined,dt:number,mode:CameraMode,manualZoom=1,reduced=false):DirectorState{
 const ms=Number.isFinite(dt)?clamp(dt,0,100):0;
 if(!Number.isFinite(x)||!Number.isFinite(y))return state;
 if(reduced)return {x,y,zoom:1};
 const bx=beat?.x??x,by=beat?.y??y,dx=bx-x,dy=by-y,d=Math.hypot(dx,dy),settled=beat?.settled??false;
 const lead=settled||beat?.jump?0:Math.min(mode==='cinema'?22:30,d*.28),k=d>0?lead/d:0;
 const tx=x+dx*k,ty=y+dy*k,ex=tx-state.x,ey=ty-state.y,error=Math.hypot(ex,ey);
 const zone=settled?0:(mode==='cinema'?5:9)/Math.max(1,manualZoom);
 const gain=error>zone?(error-zone)/Math.max(error,1e-6):0;
 // A portal's invisible relocation may cut; never sweep the camera across the whole book.
 const cut=!!beat?.jump&&Math.hypot(x-state.x,y-state.y)>94&&d<16;
 const blend=1-Math.exp(-ms/(settled?100:mode==='cinema'?155:180));
 const desired=settled&&beat?.special?1.06:beat?.jump&&!settled?clamp(1-d/440,.72,1):1;
 const z=state.zoom+(desired-state.zoom)*(1-Math.exp(-ms/210));
 return {x:cut?x:state.x+ex*gain*blend,y:cut?y:state.y+ey*gain*blend,zoom:clamp(z,.72,1.06)};
}

/** Conservative projected book bounds, including binding and upright landmarks.
 * Re-evaluate the diagonal as the atlas rotates, rather than crop the corners. */
export function atlasExtent(orbit:OrbitState){
 const c=Math.abs(Math.cos(orbit.yaw)),s=Math.abs(Math.sin(orbit.yaw));
 const x=7.02,z=6.05;
 return {width:Math.max(7.45,c*x+s*z+.35),height:Math.max(5.65,Math.sin(orbit.pitch)*(s*x+c*z)+1.55*Math.cos(orbit.pitch)+.35)};
}
/** Atlas is a full-book view; zoom closer with the explicitly selected pawn views. */
export function cameraZoom(o:OrbitState,ratio:number,mode:CameraMode):OrbitState{
 const next=zoomOrbit(o,ratio);return mode==='overview'?{...next,zoom:Math.min(1,next.zoom)}:next;
}
export function gestureScale(width:number,height:number){return clamp(390/Math.max(1,Math.min(width,height)),.72,1.35);}
export function cameraLookHeight(mode:CameraMode){return mode==='cinema'?.55:mode==='focus'?.42:0;}
