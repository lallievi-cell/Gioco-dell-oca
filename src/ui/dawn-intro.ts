/** Four authored cameras, with eased continuous joins and the exact gameplay endpoint. */
export type DawnShot='cover'|'wide'|'sanctuary'|'gameplay';
const ease=(t:number)=>{const u=Math.max(0,Math.min(1,t));return u*u*u*(u*(u*6-15)+10);};
export function dawnIntroShot(progress:number):{from:DawnShot;to:DawnShot;t:number}{
 const p=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0));
 if(p<.07)return {from:'cover',to:'cover',t:0};
 if(p<.43)return {from:'cover',to:'wide',t:ease((p-.07)/.36)};
 if(p<.60)return {from:'wide',to:'wide',t:0};
 if(p<.79)return {from:'wide',to:'sanctuary',t:ease((p-.60)/.19)};
 if(p<.83)return {from:'sanctuary',to:'sanctuary',t:0};
 return {from:'sanctuary',to:'gameplay',t:ease((p-.83)/.17)};
}
/** Fit the actual projected closed book with comfortable clearance, not a guessed device aspect. */
export function coverFitZoom(maxX:number,maxY:number){
 const extent=Math.max(maxX,maxY);return Number.isFinite(extent)&&extent>0?Math.min(1.7,.86/extent):1;
}
