/** Render budgets, not game rules. Quality degrades only on sustained slow
 * active frames; a single hitch or a hidden tab cannot change the tier. */
export type GraphicsTier=0|1|2;
export const GRAPHICS_TIERS=[
 {name:'eco',dpr:1,maxPixels:520000,idleMs:170,shadowMs:240,frameMs:33},
 {name:'balanced',dpr:1.35,maxPixels:850000,idleMs:120,shadowMs:160,frameMs:25},
 {name:'detail',dpr:1.7,maxPixels:1300000,idleMs:80,shadowMs:100,frameMs:16}
] as const;
export function pixelRatio(tier:GraphicsTier,width:number,height:number,deviceRatio:number){
 const profile=GRAPHICS_TIERS[tier],area=Math.max(1,width)*Math.max(1,height);
 return Math.max(.25,Math.min(profile.dpr,Math.max(.25,deviceRatio||1),Math.sqrt(profile.maxPixels/area)));
}
export type QualityState=Readonly<{tier:GraphicsTier;slow:number;fast:number}>;
export function qualitySample(state:QualityState,ms:number):QualityState{
 if(!Number.isFinite(ms)||ms<0||ms>1500)return {...state,slow:0,fast:0};
 const slow=ms>48?state.slow+1:Math.max(0,state.slow-1),fast=ms<24?state.fast+1:0;
 if(slow>=10&&state.tier>0)return {tier:(state.tier-1) as GraphicsTier,slow:0,fast:0};
 // Deliberately conservative upward hysteresis, with at most one tier per 180 samples.
 if(fast>=180&&state.tier<2)return {tier:(state.tier+1) as GraphicsTier,slow:0,fast:0};
 return {tier:state.tier,slow,fast:Math.min(fast,180)};
}
export function initialTier(memory:number|undefined,cores:number|undefined):GraphicsTier{
 return memory!==undefined&&memory<=3||cores!==undefined&&cores<=4?0:1;
}
