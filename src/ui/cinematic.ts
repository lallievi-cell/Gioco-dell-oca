import type {TurnEvent} from '../engine/turn.ts';
export type Cue='step'|'goose'|'bounce'|'portal'|'resurrection'|'garden'|'seal'|'danger'|'bridge'|'inn'|'well'|'maze'|'prison'|'skeleton';
export type MotionBeat=Readonly<{position:number;jump:boolean;cue:Cue;duration:number;geese:number}>;
const priority:Record<Cue,number>={step:0,seal:1,goose:2,bounce:3,bridge:3,inn:3,well:3,maze:3,prison:3,skeleton:4,portal:5,resurrection:6,garden:7,danger:8};
const duration:Record<Cue,number>={step:88,seal:220,goose:310,bounce:250,portal:350,resurrection:430,garden:520,danger:320,bridge:320,inn:340,well:380,maze:370,prison:400,skeleton:360};
export const CUE_COPY:Record<Cue,string>={step:'In viaggio',goose:'Salto dell’Oca',bounce:'Rimbalzo',portal:'Passaggio segreto',resurrection:'Resurrezione',garden:'Il Giardino',seal:'Sigillo attivato',danger:'Il Mietitore',bridge:'Il Ponte',inn:'La Locanda',well:'Il Pozzo',maze:'Il Labirinto',prison:'La Prigione',skeleton:'Lo Scheletro'};
export function motionBeats(start:number,end:number,events:readonly TurnEvent[]):MotionBeat[]{
 const out:{position:number;jump:boolean;cue:Cue;duration:number;geese:number}[]=[];let position=start,geese=0;
 const push=(p:number,jump=false)=>{position=p;out.push({position:p,jump,cue:'step',duration:duration.step,geese});};
 const mark=(cue:Cue)=>{if(!out.length||out.at(-1)!.position!==position)push(position);const b=out.at(-1)!;if(priority[cue]>=priority[b.cue]){b.cue=cue;b.duration=duration[cue];}b.geese=geese;};
 for(const e of events){
  if(e.type==='step'||e.type==='teleport'||e.type==='land'){
   if(e.position!==position)push(e.position,e.type==='teleport');
   if(e.type==='teleport')mark(e.detail==='skeleton'?'resurrection':'portal');
   if(e.type==='land'){const landmark=({garden:'garden',bridge:'bridge',inn:'inn',well:'well',maze:'maze',prison:'prison',skeleton:'skeleton'} as Partial<Record<string,Cue>>)[e.detail??''];if(landmark)mark(landmark);}
  }else if(e.type==='goose'){geese++;mark('goose');}
  else if(e.type==='bounce')mark('bounce');
  else if(e.type==='defeat')mark('danger');
  else if(['anvil','echo','meridian'].includes(e.type))mark('seal');
 }
 if(position!==end)push(end);
 return out;
}
export function beatTimeline(beats:readonly MotionBeat[],max=2800){
 const total=beats.reduce((n,b)=>n+b.duration,0),scale=total>max?max/total:1;let time=0;
 return beats.map(b=>{const start=time;time+=b.duration*scale;return {...b,start,end:time};});
}
