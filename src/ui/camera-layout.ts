import type {Cue} from './cinematic.ts';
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
export type DirectorBeat=Readonly<{x:number;y:number;special:boolean;settled:boolean;jump?:boolean;cue?:Cue;holdMs?:number;remainingMs?:number;lookahead?:Readonly<{x:number;y:number}>}>;
/** Look ahead only along uninterrupted ordinary travel, at most two further cells.
 * Never anticipate a teleport, reverse direction, or reveal an encounter early. */
export function routeLookahead(from:Readonly<{x:number;y:number}>,beats:readonly Readonly<{x:number;y:number;cue:Cue;jump:boolean}>[],index:number){
 const b=beats[index];if(!b||b.jump||b.cue!=='step')return undefined;
 const previous= index===0?from:beats[index-1],dx=b.x-previous.x,dy=b.y-previous.y,d=Math.hypot(dx,dy);
 if(d<1)return undefined;
 let end=b;
 for(let i=index+1;i<=index+2&&i<beats.length;i++){
  const q=beats[i],vx=q.x-end.x,vy=q.y-end.y,dist=Math.hypot(vx,vy);
  if(q.jump||q.cue!=='step'||dist<1||(vx*dx+vy*dy)/(dist*d)<.35)break;
  end=q;
 }
 return end===b?undefined:{x:end.x,y:end.y};
}
/** A bounded tracking envelope prevents a fast pawn leaving the close shot.
 * The limit tightens at high manual zoom; no change to user yaw or zoom setting. */
export function trackingEnvelope(aim:Readonly<{x:number;y:number}>,x:number,y:number,mode:CameraMode,manualZoom=1){
 const zoom=clamp(Number.isFinite(manualZoom)?manualZoom:1,.65,2.4);
 const limit=(mode==='cinema'?35:mode==='focus'?52:100)/Math.max(1,zoom),dx=aim.x-x,dy=aim.y-y,d=Math.hypot(dx,dy);
 return d>limit?{x:x+dx*limit/d,y:y+dy*limit/d}:aim;
}
/** Track ground coordinates only. Bounded lookahead, no spin or elastic overshoot.
 * Zoom out before long relocations, then settle on the destination during the reading hold. */
export function directJourney(state:DirectorState,x:number,y:number,beat:DirectorBeat|undefined,dt:number,mode:CameraMode,manualZoom=1,reduced=false):DirectorState{
 const ms=Number.isFinite(dt)?clamp(dt,0,100):0;
 if(!Number.isFinite(x)||!Number.isFinite(y))return state;
 if(reduced)return {x,y,zoom:1};
 const bx=beat?.x??x,by=beat?.y??y,dx=bx-x,dy=by-y,d=Math.hypot(dx,dy),settled=beat?.settled??false;
 const ahead=!beat?.jump&&!beat?.special?beat?.lookahead:undefined;
 const ax=(ahead?.x??bx)-x,ay=(ahead?.y??by)-y,ad=Math.hypot(ax,ay);
 const lead=beat?.jump||settled&&!ahead?0:Math.min(mode==='cinema'?22:30,ad*(settled?.16:.28)),k=ad>0?lead/ad:0;
 const tx=x+ax*k,ty=y+ay*k,ex=tx-state.x,ey=ty-state.y,error=Math.hypot(ex,ey);
 const zone=settled?0:(mode==='cinema'?5:9)/Math.max(1,manualZoom);
 const gain=error>zone?(error-zone)/Math.max(error,1e-6):0;
 // A portal's invisible relocation may cut; never sweep the camera across the whole book.
 const cut=!!beat?.jump&&Math.hypot(x-state.x,y-state.y)>94&&d<16;
 const blend=1-Math.exp(-ms/(settled?100:mode==='cinema'?155:180));
 const shot=encounterShot(beat,mode,manualZoom,reduced);
 const desired=settled&&beat?.special?shot.zoom:beat?.jump&&!settled?clamp(1-d/440,.72,1):ahead?clamp(1-Math.max(0,ad-36)/420,.86,1):1;
 const z=state.zoom+(desired-state.zoom)*(1-Math.exp(-ms/210));
 const aim=cut?{x,y}:trackingEnvelope({x:state.x+ex*gain*blend,y:state.y+ey*gain*blend},x,y,mode,manualZoom);
 return {...aim,zoom:clamp(z,.72,1.16)};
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

/** Each encounter is staged in the existing player-facing direction: no automatic yaw or roll. */
export const ENCOUNTER_SHOTS={
 step:{name:'travel',zoom:1,pitch:0,height:0},
 goose:{name:'feather-reveal',zoom:1.10,pitch:-.055,height:.10},
 bounce:{name:'reverse-route',zoom:.88,pitch:.10,height:0},
 portal:{name:'portal-reveal',zoom:1.02,pitch:-.045,height:.07},
 resurrection:{name:'return-to-origin',zoom:.90,pitch:.08,height:.04},
 garden:{name:'garden-finale',zoom:.92,pitch:-.13,height:.22},
 seal:{name:'seal-detail',zoom:1.14,pitch:-.07,height:.10},
 danger:{name:'threat-wide',zoom:.86,pitch:.09,height:.06},
 bridge:{name:'bridge-context',zoom:.91,pitch:.055,height:.05},
 inn:{name:'inn-welcome',zoom:1.08,pitch:-.08,height:.13},
 well:{name:'well-reveal',zoom:1.04,pitch:.10,height:.03},
 maze:{name:'maze-overlook',zoom:.87,pitch:.16,height:0},
 prison:{name:'prison-gate',zoom:.94,pitch:-.09,height:.13},
 skeleton:{name:'skeleton-reveal',zoom:.92,pitch:-.06,height:.15}
} as const satisfies Record<Cue,{name:string;zoom:number;pitch:number;height:number}>;
const smooth01=(x:number)=>{const u=clamp(x,0,1);return u*u*(3-2*u);};
export function encounterShot(beat:DirectorBeat|undefined,mode:CameraMode,manualZoom=1,reduced=false){
 const neutral={name:'travel',zoom:1,pitch:0,height:0};
 if(reduced||mode==='overview'||!beat?.settled||!beat.special)return neutral;
 if(!beat.cue)return {...neutral,zoom:1.06};
 const p=ENCOUNTER_SHOTS[beat.cue],attack=smooth01((beat.holdMs??300)/300),release=smooth01((beat.remainingMs??300)/260);
 const weight=attack*release*(mode==='cinema'?1:.68)/Math.max(1,manualZoom);
 return {name:p.name,zoom:1+(p.zoom-1)*weight,pitch:p.pitch*weight,height:p.height*weight};
}
export function encounterAngle(o:OrbitState,pitch:number):OrbitState{return {...o,pitch:clamp(o.pitch+pitch,Math.PI/9,Math.PI*78/180)};}

/** Modal handoff: the world holds a single wider composition during dice physics.
 * Travel releases it gradually instead of cutting back to the pawn. */
export type TurnCameraStage='prep'|'grip'|'roll'|'result'|'journey';
export type TurnCameraPose=Readonly<{zoom:number;pitch:number;height:number}>;
export const NEUTRAL_TURN_CAMERA:TurnCameraPose={zoom:1,pitch:0,height:0};
export function turnCameraPose(stage:TurnCameraStage,mode:CameraMode,manualZoom=1,reduced=false):TurnCameraPose{
 if(reduced||mode==='overview'||stage==='prep'||stage==='journey')return NEUTRAL_TURN_CAMERA;
 const weight=(mode==='cinema'?1:.72)/Math.max(1,manualZoom);
 return {zoom:1-.13*weight,pitch:.065*weight,height:.045*weight};
}
export function releaseTurnCamera(p:TurnCameraPose,dt:number):TurnCameraPose{
 const t=1-Math.exp(-clamp(Number.isFinite(dt)?dt:0,0,100)/180);
 return {zoom:p.zoom+(1-p.zoom)*t,pitch:p.pitch*(1-t),height:p.height*(1-t)};
}

/** A camera handoff is a one-shot visual snapshot, never part of save data. */
export type CameraIdentity=Readonly<{round:string;mirror:string;mode:CameraMode;position:number}>;
export function canHandoff(from:CameraIdentity,to:CameraIdentity,completed:boolean){
 return completed&&from.round===to.round&&from.mirror===to.mirror&&from.mode===to.mode&&from.position===to.position&&Number.isInteger(to.position)&&to.position>=0&&to.position<=63;
}
export function cameraEase(p:number){const u=clamp(Number.isFinite(p)?p:0,0,1);return u===0||u===1?u:clamp(u*u*u*(u*(u*6-15)+10),0,1);}
export function bookCameraProgress(kind:'opening'|'chapter',p:number){
 if(p>=1)return 1;
 const start=kind==='opening'?.80:.68;
 return cameraEase((p-start)/(1-start));
}

/** Interpolate effective orthographic bounds, not pre-zoom bounds: HUD-safe aim
 * stays between its endpoint screen positions throughout a transition. */
export type ProjectionPose=Readonly<{left:number;right:number;top:number;bottom:number;zoom:number}>;
export function blendProjection(a:ProjectionPose,b:ProjectionPose,t:number):ProjectionPose{
 const u=clamp(Number.isFinite(t)?t:0,0,1);if(u===0)return a;if(u===1)return b;
 const lerp=(x:number,y:number)=>x+(y-x)*u;
 const zoom=lerp(a.zoom,b.zoom);
 const axis=(lo:'left'|'bottom',hi:'right'|'top')=>{
  const spanA=(a[hi]-a[lo])/a.zoom,spanB=(b[hi]-b[lo])/b.zoom;
  const span=lerp(spanA,spanB)*zoom;
  const centreA=(a[hi]+a[lo])/(a[hi]-a[lo])*a.zoom,centreB=(b[hi]+b[lo])/(b[hi]-b[lo])*b.zoom;
  const centre=lerp(centreA,centreB)*span/(2*zoom);return [centre-span/2,centre+span/2];
 };
 const [left,right]=axis('left','right'),[bottom,top]=axis('bottom','top');return {left,right,top,bottom,zoom};
}
export function plaqueVisibility(distance:number,mode:CameraMode,zoom:number,highlight:boolean){
 if(highlight)return {visible:true,opacity:1};
 if(mode==='overview')return {visible:true,opacity:.92};
 const radius=124/clamp(Number.isFinite(zoom)?zoom:1,.85,1.8);
 const fade=1-smooth01((distance-radius*.62)/(radius*.38));
 return {visible:distance<radius,opacity:.88*fade};
}

/** Pull a pawn view slightly into the book at its outer edges, rather than
 * centering a large empty tabletop beyond the page. Preserve manual orbit. */
export function pawnComposition(x:number,y:number,mode:CameraMode,zoom=1){
 if(mode!=='focus'||!Number.isFinite(x)||!Number.isFinite(y))return {x,y};
 const dx=260-x,dy=210-y,d=Math.hypot(dx,dy),weight=Math.max(0,Math.min(1,(d-85)/140));
 const offset=Math.min(d*.24,46)*weight/Math.max(1,Number.isFinite(zoom)?zoom:1);
 return {x:x+(d?dx/d*offset:0),y:y+(d?dy/d*offset:0)};
}
