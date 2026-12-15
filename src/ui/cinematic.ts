import type {TurnEvent} from '../engine/turn.ts';
export type Cue='step'|'goose'|'bounce'|'portal'|'resurrection'|'garden'|'seal'|'danger'|'bridge'|'inn'|'well'|'maze'|'prison'|'skeleton';
export type MotionBeat=Readonly<{position:number;jump:boolean;cue:Cue;duration:number;geese:number;facts?:readonly string[]}>;
const priority:Record<Cue,number>={step:0,seal:1,goose:2,bounce:3,bridge:3,inn:3,well:3,maze:3,prison:3,skeleton:4,portal:5,resurrection:6,garden:7,danger:8};
// Arrival and reading time are separate: ordinary travel can be compressed, never a special encounter.
const duration:Record<Cue,number>={step:175,seal:1040,goose:1150,bounce:1030,portal:1240,resurrection:1500,garden:1920,danger:1320,bridge:1290,inn:1250,well:1330,maze:1290,prison:1400,skeleton:1350};
export const CUE_DETAIL:Record<Cue,string>={step:'Avanzamento lungo il sentiero',goose:'Bonus dell’Oca e possibile nuovo salto',bounce:'Il percorso cambia direzione',portal:'Trasferimento alla nuova casella',resurrection:'Ritorno all’inizio della spirale',garden:'Hai raggiunto il Giardino',seal:'Si attiva il potere di un Sigillo',danger:'Il Mietitore ti ha raggiunto',bridge:'Bonus del ponte e possibile passaggio segreto',inn:'La sosta offre una scelta di bonus',well:'Il Pozzo impone un contratto al prossimo lancio',maze:'Il Labirinto modifica il percorso',prison:'La Prigione richiede un riscatto o un contratto',skeleton:'Lo Scheletro può riportarti all’inizio'};
export const CUE_COPY:Record<Cue,string>={step:'In viaggio',goose:'Salto dell’Oca',bounce:'Rimbalzo',portal:'Passaggio segreto',resurrection:'Resurrezione',garden:'Il Giardino',seal:'Sigillo attivato',danger:'Il Mietitore',bridge:'Il Ponte',inn:'La Locanda',well:'Il Pozzo',maze:'Il Labirinto',prison:'La Prigione',skeleton:'Lo Scheletro'};
export function motionBeats(start:number,end:number,events:readonly TurnEvent[]):MotionBeat[]{
 const out:{position:number;jump:boolean;cue:Cue;duration:number;geese:number;facts?:string[]}[]=[];let position=start,geese=0;
 const push=(p:number,jump=false)=>{position=p;out.push({position:p,jump,cue:'step',duration:duration.step,geese});};
 const mark=(cue:Cue)=>{if(!out.length||out.at(-1)!.position!==position)push(position);const b=out.at(-1)!;if(priority[cue]>=priority[b.cue]){b.cue=cue;b.duration=duration[cue];}b.geese=geese;};
 // Attach documented outcome facts to the chronological beat, never infer a reward.
 // Only contract settlement needs its own stationary reading beat.
 const fact=(e:TurnEvent,text:string,standalone=false)=>{
  if(standalone&&(out.at(-1)?.position!==e.position))push(e.position);
  const b=out.at(-1);if(!b||b.position!==e.position)return;
  if(!standalone&&b.cue==='step'&&!b.facts)return;
  if(!b.facts)b.facts=[];
  if(!b.facts.includes(text))b.facts.push(text);
 };
 for(const e of events){
  if(e.type==='step'||e.type==='teleport'||e.type==='land'){
   if(e.position!==position)push(e.position,e.type==='teleport');
   if(e.type==='teleport')mark(e.detail==='skeleton'?'resurrection':'portal');
   if(e.type==='land'){const landmark=({garden:'garden',bridge:'bridge',inn:'inn',well:'well',maze:'maze',prison:'prison',skeleton:'skeleton'} as Partial<Record<string,Cue>>)[e.detail??''];if(landmark)mark(landmark);}
  }else if(e.type==='choice_checkpoint'){if(e.position!==position)push(e.position);const cue=({gate:'garden',inn:'inn',prison:'prison',fork:'seal'} as Record<string,Cue>)[e.detail??''];if(cue)mark(cue);}
  else if(e.type==='goose'){geese++;mark('goose');}
  else if(e.type==='bounce')mark('bounce');
  else if(e.type==='defeat')mark('danger');
  else if(['anvil','echo','meridian'].includes(e.type))mark('seal');
  if(e.type==='contract'&&(e.detail==='success'||e.detail==='failure'))fact(e,e.detail==='success'?'Contratto riuscito':'Contratto fallito',true);
  else if(e.type==='contract_open'){const goal=({single:'un dado',even:'movimento pari',seven:'somma 7',double:'due uguali'} as Record<string,string>)[e.detail??''];if(goal)fact(e,'Nuovo contratto: '+goal);}
  else if(e.type==='bounce'&&e.detail==='garden')fact(e,'Il movimento riprende all’indietro.');
  else if(e.type==='bounce'&&e.detail==='spring')fact(e,'Molla: ritorno di 3 caselle.');
  else if(e.type==='turns'&&/^\+\d+$/.test(e.detail??''))fact(e,'Recupero fino a '+e.detail+' lanci');
  else if(e.type==='coins'&&/^[+-]\d+$/.test(e.detail??''))fact(e,e.detail+' Ducati');
  else if(e.type==='bridge')fact(e,'Bonus del Ponte.');
  else if(e.type==='anvil')fact(e,'Incudine: possibile miglioramento di una faccia.');
  else if(e.type==='echo')fact(e,'Eco del precedente atterraggio.');
  else if(e.type==='meridian')fact(e,'Meridiana attivata.');
 }
 if(position!==end)push(end);
 return out;
}
export type JourneyBeat=MotionBeat&Readonly<{start:number;arrive:number;end:number}>;
export function beatTimeline(beats:readonly MotionBeat[],ordinaryBudget=4800):JourneyBeat[]{
 const ordinary=beats.filter(b=>b.cue==='step'&&!b.facts?.length).length,stepMs=Math.max(105,Math.min(duration.step,ordinaryBudget/Math.max(1,ordinary)-105));
 let time=0;
 return beats.map(b=>{const start=time,special=b.cue!=='step'||!!b.facts?.length,travel=b.cue!=='step'?(b.jump?480:Math.min(320,b.duration*.28)):stepMs;
  const arrive=start+travel;time=start+(special?Math.max(travel+720,b.duration,b.facts?.length?1050:0):stepMs+105);
  return {...b,start,arrive,end:time};});
}
export function journeyPose(b:JourneyBeat,elapsed:number,stationary=false){
 const u=Math.max(0,Math.min(1,(elapsed-b.start)/Math.max(1,b.arrive-b.start))),settled=elapsed>=b.arrive;
 const smooth=u*u*(3-2*u),travel=stationary?1:b.jump?(u<.52?0:1):smooth;
 return {travel,settled,hop:stationary||b.jump?0:Math.sin(Math.PI*u)*(b.cue==='goose'?5.0:2.1),alpha:b.jump&&!settled?(.10+.90*Math.abs(2*u-1)):1};
}
/** A slow frame or background tab must not skip the reading window of an encounter. */
export function journeyDelta(ms:number){return Number.isFinite(ms)?Math.max(0,Math.min(100,ms)):0;}
export function encounterLog(events:readonly TurnEvent[]){
 return motionBeats(events[0]?.position??0,events.at(-1)?.position??0,events).filter(b=>b.cue!=='step').map(b=>({cell:b.position,cue:b.cue,label:CUE_COPY[b.cue]}));
}

/** Safety deadline, not the normal cinematic duration. It allows substantial
 * rendering overhead without leaving a committed turn indefinitely locked. */
export function journeyWatchdogMs(duration:number){
 return Math.max(12000,Math.min(120000,Math.max(0,Number.isFinite(duration)?duration:0)*3+4000));
}

/** Emergency SVG playback can use bigger frame intervals than Three, but never
 * skip an arrival or cross an entire reading window in one frame. */
export function recoveredJourneyTime(elapsed:number,delta:number,beats:readonly JourneyBeat[],duration:number){
 const step=Math.max(0,Math.min(1000,Number.isFinite(delta)?delta:0));
 const beat=beats.find(b=>elapsed<b.end);
 const boundary=beat?(elapsed<beat.arrive?beat.arrive:beat.end):duration;
 return Math.min(duration,boundary,elapsed+step);
}

/** Presentation only: expose the next beat while travelling, and its encounter
 * only after arrival. Counts are timeline segments, not dice movements. */
export function journeyReadout(beat:JourneyBeat,index:number,total:number,settled:boolean,previousCell:number){
 const special=settled&&beat.cue!=='step',facts=settled?beat.facts??[]:[];
 return {stage:special?'encounter':settled?'arrival':'travel',from:previousCell,to:beat.position,segment:Math.max(1,index+1),total:Math.max(1,total),
  title:special?CUE_COPY[beat.cue]:settled&&facts.length?'Esito del lancio':settled?'Casella '+beat.position:'Verso la casella '+beat.position,
  detail:facts.length?facts.slice(0,3).join(' · '):special?CUE_DETAIL[beat.cue]:'',
  cue:special?beat.cue:'step' as Cue};
}
export function journeyCompletion(elapsed:number,duration:number){
 return Number.isFinite(elapsed)&&Number.isFinite(duration)&&duration>0?Math.max(0,Math.min(1,elapsed/duration)):0;
}

/** A slow GPU can be demoted to the SVG clock; a progressing SVG journey
 * must not be mistaken for a stalled one. Keep the watchdog for real stalls. */
export function journeySafety(visibleWall:number,stalled:number,duration:number,useGpu:boolean){
 if(useGpu&&visibleWall>=journeyWatchdogMs(duration))return 'fallback' as const;
 if(!useGpu&&(stalled>=12000||visibleWall>=Math.max(120000,journeyWatchdogMs(duration)*2)))return 'stop' as const;
 return 'continue' as const;
}
