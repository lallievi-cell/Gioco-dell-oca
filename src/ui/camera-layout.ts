export type CameraMode='overview'|'focus'|'cinema';
export const CAMERA_MODES:readonly CameraMode[]=['overview','focus','cinema'];
export const CAMERA_NAMES={overview:'Atlante',focus:'Viandante',cinema:'Cinema'} as const;
export function cameraFrame(width:number,height:number,top:number,bottom:number,mode:CameraMode,left=0,right=0){
 const w=Math.max(1,width),h=Math.max(1,height),aspect=w/h;
 const t=Math.max(0,Math.min(h*.45,top)),b=Math.max(0,Math.min(h*.45,bottom));
 const safe=Math.max(h*.22,h-t-b),fraction=safe/h;
 const le=Math.max(0,Math.min(w*.45,left)),ri=Math.max(0,Math.min(w*.45,right)),safeW=Math.max(w*.22,w-le-ri);
 const settings={overview:{halfWidth:7.15,halfHeight:5.25,angle:15,depth:8},focus:{halfWidth:3.1,halfHeight:2.55,angle:12,depth:8},cinema:{halfWidth:2.5,halfHeight:1.75,angle:6.5,depth:9}};
 const v=settings[mode],halfH=Math.max(v.halfHeight/fraction,v.halfWidth/(safeW/w)/aspect),halfW=halfH*aspect;
 // Shift the projection rather than the world; the visible target sits between HUD bands.
 const shift=(t-b)/h*halfH;
 const shiftX=(ri-le)/w*halfW;
 return {left:-halfW+shiftX,right:halfW+shiftX,top:halfH+shift,bottom:-halfH+shift,angle:v.angle,depth:v.depth,safe,safeW};
}
