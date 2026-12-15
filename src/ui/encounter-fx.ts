
import type {Cue} from './cinematic.ts';
export type Motif='feather'|'ripple'|'ember'|'link'|'spirit'|'petal'|'star';
export type EncounterArt=Readonly<{motif:Motif;colors:readonly [number,number];count:number;duration:number;pattern:'arc'|'vortex'|'rise'|'maze'|'cage'|'burst'|'bridge'}>;
export const ENCOUNTER_ART:Readonly<Record<Cue,EncounterArt>>={
 step:{motif:'star',colors:[0xffdb94,0xffefd0],count:0,duration:300,pattern:'burst'},
 goose:{motif:'feather',colors:[0xffd982,0xfff0cf],count:18,duration:650,pattern:'arc'},
 bridge:{motif:'ripple',colors:[0xe6ca8b,0xfff1b1],count:16,duration:660,pattern:'bridge'},
 inn:{motif:'ember',colors:[0xe4aa67,0xffe6aa],count:16,duration:680,pattern:'rise'},
 well:{motif:'ripple',colors:[0x60b6cf,0xd5fcff],count:22,duration:780,pattern:'vortex'},
 maze:{motif:'star',colors:[0x80d1a2,0xe6f3a5],count:20,duration:700,pattern:'maze'},
 prison:{motif:'link',colors:[0xc5c6b5,0xffa06b],count:18,duration:720,pattern:'cage'},
 skeleton:{motif:'spirit',colors:[0xb6b8eb,0xe9e5ff],count:18,duration:700,pattern:'rise'},
 resurrection:{motif:'spirit',colors:[0xb0a3ff,0xece0ff],count:24,duration:800,pattern:'vortex'},
 garden:{motif:'petal',colors:[0xf2b8a9,0xffe8a4],count:24,duration:900,pattern:'burst'},
 portal:{motif:'ripple',colors:[0x88c6e8,0xe0f3ff],count:20,duration:680,pattern:'vortex'},
 bounce:{motif:'star',colors:[0xffa873,0xffe2a8],count:16,duration:550,pattern:'burst'},
 seal:{motif:'star',colors:[0x92d8b8,0xe8ffb8],count:18,duration:660,pattern:'rise'},
 danger:{motif:'ember',colors:[0xe98b78,0xffc299],count:18,duration:620,pattern:'cage'}
};
export function encounterParticle(art:EncounterArt,index:number,progress:number){
 const p=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0)),i=Math.max(0,index),a=i*2.39996323,r=.13+(.27+(i%4)*.085)*p,e=Math.sin(Math.PI*p);
 let x=Math.cos(a)*r,z=Math.sin(a)*r,y=.11+(.30+(i%3)*.10)*e,angle=a+p*2;
 switch(art.pattern){
 case 'arc':x=(i%2?1:-1)*(.08+.45*p)*Math.abs(Math.cos(a));z=.12+.48*p*(i%3-1);y=.14+.55*e+(i%4)*.05;angle=a+p*3;break;
 case 'bridge':x=(i%4-1.5)*.11;z=(Math.floor(i/4)-1.5)*.19*(.6+p);y=.06+.06*Math.sin(p*8+i);angle=0;break;
 case 'vortex':{const v=a+p*5.2,rr=.13+.33*(1-p)+.035*(i%3);x=Math.cos(v)*rr;z=Math.sin(v)*rr;y=.05+p*.59+(i%4)*.045;angle=v;break;}
 case 'rise':x=Math.cos(a)*(.12+p*.18);z=Math.sin(a)*(.12+p*.18);y=.10+p*.72+(i%4)*.05;break;
 case 'maze':{const side=Math.floor((i%8)/2),u=(i%2?1:-1)*.17,rr=.18+.39*p; x=side%2?u:Math.sign(side-1.5)*rr;z=side%2?Math.sign(side-1.5)*rr:u;y=.07+.02*(i%3);angle=side*Math.PI/2;break;}
 case 'cage':{const v=i*Math.PI/4;const rr=.28+.09*e;x=Math.cos(v)*rr;z=Math.sin(v)*rr;y=.08+Math.floor(i/8)*.16+.13*e;angle=v;break;}
 }
 const size=(.08+.035*(i%3))*(.45+.55*e)*(art.motif==='feather'?1.25:1);
 return {x,y,z,angle,size,fade:Math.max(0,Math.min(1,Math.min(p*6,(1-p)*3)))};
}

/** A small colour accent on the existing shadowless lights, keyed only to the
 * actual journey cue. No new lights, flashing exposure, or independent clock. */
export type EncounterLight=Readonly<{name:string;tint:number;fill:number;rim:number;mix:number}>;
export const ENCOUNTER_LIGHTS:Readonly<Record<Cue,EncounterLight>>={
 step:{name:'chapter-rest',tint:0xffffff,fill:0,rim:0,mix:0},
 goose:{name:'golden-feather',tint:0xffdc9a,fill:.045,rim:.12,mix:.15},
 bridge:{name:'warm-passage',tint:0xf5d9a2,fill:.025,rim:.08,mix:.09},
 inn:{name:'hearth-glow',tint:0xffc28a,fill:.055,rim:.10,mix:.17},
 well:{name:'silver-water',tint:0xa2e0f5,fill:.015,rim:.10,mix:.18},
 maze:{name:'jade-path',tint:0xc2e9b5,fill:.015,rim:.075,mix:.13},
 prison:{name:'iron-gate',tint:0xd9c2ad,fill:-.045,rim:.09,mix:.12},
 skeleton:{name:'pale-spirit',tint:0xc5caff,fill:-.035,rim:.11,mix:.16},
 resurrection:{name:'violet-return',tint:0xd0baff,fill:.035,rim:.12,mix:.18},
 garden:{name:'champagne-bloom',tint:0xffe6b6,fill:.06,rim:.13,mix:.18},
 portal:{name:'blue-threshold',tint:0xa5d9ff,fill:.025,rim:.11,mix:.17},
 bounce:{name:'amber-reversal',tint:0xffcf9a,fill:-.015,rim:.07,mix:.10},
 seal:{name:'jade-seal',tint:0xc2f4d0,fill:.04,rim:.12,mix:.16},
 danger:{name:'copper-warning',tint:0xf0ac9b,fill:-.055,rim:.10,mix:.14}
};
const clamp01=(n:number)=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
const easeLight=(n:number)=>{const u=clamp01(n);return u*u*(3-2*u);};
export function encounterLight(cue:Cue|undefined,settled:boolean,holdMs:number,remainingMs:number,mode:'overview'|'focus'|'cinema',reduced=false){
 const p=ENCOUNTER_LIGHTS[cue??'step'];
 const w=!settled||reduced||mode==='overview'?0:easeLight(holdMs/300)*easeLight(remainingMs/300)*(mode==='focus'?.7:1);
 return {name:w>0?p.name:'chapter-rest',tint:p.tint,fill:1+p.fill*w,rim:1+p.rim*w,mix:p.mix*w};
}
export function lightBlend(dt:number){return 1-Math.exp(-Math.max(0,Math.min(100,Number.isFinite(dt)?dt:0))/120);}

/** Distinct ground choreography, using the existing two pooled ring meshes.
 * All values are local to the landmark, not screen-space overlays. */
type Stage=Readonly<{name:string;spread:number;aspect:number;turn:number;reverse:boolean;stagger:number;lift:number}>;
export const ENCOUNTER_STAGES:Readonly<Record<Cue,Stage>>={
 step:{name:'rest',spread:1,aspect:1,turn:0,reverse:false,stagger:0,lift:0},
 goose:{name:'gilded-wings',spread:2.55,aspect:.62,turn:.24,reverse:false,stagger:.13,lift:.025},
 bridge:{name:'crossing-ripples',spread:2.35,aspect:.38,turn:0,reverse:false,stagger:.16,lift:.008},
 inn:{name:'hearth-embers',spread:1.75,aspect:.84,turn:.12,reverse:false,stagger:.19,lift:.06},
 well:{name:'water-draw',spread:2.05,aspect:1,turn:.18,reverse:true,stagger:.16,lift:.012},
 maze:{name:'compass-trace',spread:2.35,aspect:.68,turn:.78,reverse:false,stagger:.12,lift:.01},
 prison:{name:'iron-binding',spread:1.95,aspect:.88,turn:.16,reverse:true,stagger:.09,lift:.045},
 skeleton:{name:'bone-awakening',spread:2.15,aspect:.80,turn:.35,reverse:true,stagger:.13,lift:.08},
 resurrection:{name:'returning-soul',spread:2.65,aspect:.85,turn:.55,reverse:false,stagger:.22,lift:.07},
 garden:{name:'petal-coronation',spread:3.05,aspect:1,turn:.10,reverse:false,stagger:.22,lift:.06},
 portal:{name:'folded-threshold',spread:2.70,aspect:.63,turn:.65,reverse:true,stagger:.14,lift:.04},
 bounce:{name:'recoil-wave',spread:2.60,aspect:.42,turn:.40,reverse:false,stagger:.07,lift:.01},
 seal:{name:'wax-imprint',spread:1.90,aspect:1,turn:.26,reverse:false,stagger:.10,lift:.025},
 danger:{name:'closing-frontier',spread:2.45,aspect:.70,turn:.36,reverse:true,stagger:.08,lift:.02}
};
export function encounterRing(cue:Cue,index:number,progress:number){
 const a=ENCOUNTER_STAGES[cue],p=clamp01(progress),delay=index? .13:0;
 const t=clamp01((p-delay)/(1-delay)),ease=1-(1-t)*(1-t);
 const radius=.82+(a.spread-.82)*(a.reverse?1-ease:ease);
 return {visible:cue!=='step'&&p>delay&&p<1,x:radius,y:radius*a.aspect,angle:a.turn*(index?-1:1)*ease,height:.008+index*.018+a.lift*Math.sin(Math.PI*t),opacity:.58*easeLight(t/.16)*Math.pow(1-t,1.3)};
}
/** Stagger particles without allocating additional instances or requiring a
 * custom shader: each particle has its own local phase and scale envelope. */
export function stagedParticle(cue:Cue,index:number,progress:number){
 const p=clamp01(progress),a=ENCOUNTER_STAGES[cue],delay=a.stagger*((index*7)%11)/10;
 const local=clamp01((p-delay)/(1-delay)),pose=encounterParticle(ENCOUNTER_ART[cue],index,local);
 return {...pose,size:pose.size*Math.sqrt(pose.fade),fade:pose.fade};
}
/** Logical journey clock: never advance effects during a skipped/hidden frame.
 * Respect short reading windows and hide them exactly at the next beat. */
export function encounterLifetime(cue:Cue,readingMs:number){
 return Math.max(1,Math.min(ENCOUNTER_ART[cue].duration,Number.isFinite(readingMs)?readingMs:ENCOUNTER_ART[cue].duration));
}
export function encounterProgress(elapsed:number,lifetime:number){return clamp01(Math.max(0,Number.isFinite(elapsed)?elapsed:0)/Math.max(1,lifetime));}
