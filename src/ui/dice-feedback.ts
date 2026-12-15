import type {Material} from '../engine/bag.ts';
export type ImpactKind='floor'|'rim'|'dice';
const TIMBRE:Record<Material,{hz:number;note:number;tail:number;ring:boolean}>={wood:{hz:740,note:45,tail:.065,ring:false},ivory:{hz:1180,note:53,tail:.055,ring:false},glass:{hz:3400,note:82,tail:.13,ring:true},jade:{hz:1860,note:64,tail:.085,ring:true},brass:{hz:2250,note:71,tail:.115,ring:true},lead:{hz:430,note:34,tail:.075,ring:false}};
export function impactVoice(strength:number,kind:ImpactKind,material?:Material){
 const s=Number.isFinite(strength)?Math.max(.08,Math.min(1,strength)):.08;
 const t=(material&&TIMBRE[material])||{hz:kind==='floor'?650:kind==='rim'?1350:1950,note:kind==='floor'?40:kind==='rim'?52:60,tail:.055,ring:false};
 return {cutoff:t.hz*(material?(kind==='floor'?.8:kind==='rim'?1.1:1.28):1),note:t.note+(material&&kind==='dice'?3:0),tail:t.tail,voice:t.ring?'bell' as const:'bass' as const,noiseGain:.018+s*.16,toneGain:.018+s*.10};
}
export function impactPulse(strength:number,kind:ImpactKind){
 if(!Number.isFinite(strength)||strength<.23)return 0;
 return Math.round(Math.min(24,5+strength*(kind==='floor'?19:14)));
}
export function contactHalo(strength:number,elapsedMs:number){
 const p=Math.max(0,Math.min(1,elapsedMs/220));return {opacity:Math.max(0,Math.min(1,strength))*.36*(1-p)**2,scale:.7+p*1.35,done:p>=1};
}
