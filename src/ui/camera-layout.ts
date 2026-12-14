export type CameraMode='overview'|'focus'|'cinema';
export const CAMERA_MODES:readonly CameraMode[]=['overview','focus','cinema'];
export const CAMERA_NAMES={overview:'Atlante',focus:'Viandante',cinema:'Cinema'} as const;
export function cameraFrame(width:number,height:number,top:number,bottom:number,mode:CameraMode,left=0,right=0){
 const w=Math.max(1,width),h=Math.max(1,height),aspect=w/h;
 const t=Math.max(0,Math.min(h*.45,top)),b=Math.max(0,Math.min(h*.45,bottom));
 const safe=Math.max(h*.22,h-t-b),fraction=safe/h;
 const le=Math.max(0,Math.min(w*.45,left)),ri=Math.max(0,Math.min(w*.45,right)),safeW=Math.max(w*.22,w-le-ri);
 const settings={overview:{halfWidth:7.45,halfHeight:5.65,angle:15,depth:8},focus:{halfWidth:3.1,halfHeight:2.55,angle:12,depth:8},cinema:{halfWidth:2.5,halfHeight:1.75,angle:6.5,depth:9}};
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
