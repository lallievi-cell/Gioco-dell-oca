import type {Planting,ScenicSite} from './board-art.ts';
/** The garden uses only already accepted planting positions and never enlarges a reserved radius. */
export function dawnPlantingFactor(p:Planting,hero:ScenicSite|undefined,small:boolean){
 if(!hero)return 1;
 const dx=p.x-hero.x,dy=p.y-hero.y,d=Math.hypot(dx,dy);
 const foreground=Math.exp(-Math.pow(dx/55,2))*Math.max(0,Math.min(1,(dy+10)/65));
 const apron=Math.exp(-Math.pow((d-hero.radius-22)/32,2));
 const rhythm=.5+.5*Math.cos(dx*.07+dy*.038);
 return small?Math.max(.82,1-.10*foreground-.06*(1-rhythm)):Math.max(.65,1-.25*foreground-.10*apron-.05*(1-rhythm));
}
export const DAWN_CROWNS=[{x:0,y:.49,z:0,sx:1.04,sy:.80,sz:.92,pigment:1},{x:-.105,y:.40,z:.025,sx:1.10,sy:.70,sz:.95,pigment:0},{x:.104,y:.41,z:-.018,sx:1.10,sy:.76,sz:.91,pigment:2},{x:-.04,y:.55,z:-.078,sx:.88,sy:.71,sz:.89,pigment:1},{x:.056,y:.54,z:.077,sx:.91,sy:.73,sz:.90,pigment:0},{x:.02,y:.37,z:-.114,sx:.88,sy:.65,sz:.97,pigment:2},{x:-.035,y:.39,z:.115,sx:.95,sy:.72,sz:.92,pigment:0}] as const;
