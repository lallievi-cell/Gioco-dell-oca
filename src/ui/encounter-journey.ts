import type {Run} from '../engine/run.ts';
import {resolveTurn} from '../engine/turn.ts';
import type {TurnPending,TurnEvent} from '../engine/turn.ts';
import {motionBeats} from './cinematic.ts';
/** A choice is a replay checkpoint, not a committed position. Keep the saved
 * Run untouched; use this position only for presentation. */
const checkpoints=new WeakMap<Run,TurnPending>();
export function encounterCheckpoint(run:Run):TurnPending|null{
 if(run.phase!=='choice'||!run.pending||!run.choice)return null;
 let checkpoint=checkpoints.get(run);
 if(!checkpoint){const r=resolveTurn(run.pending.input,run.pending.choices);if(r.kind!=='choice'||r.choice.id!==run.choice.id)throw Error('invalid encounter checkpoint');checkpoint=r;checkpoints.set(run,r);}
 return checkpoint;
}
export function displayedPosition(run:Run){
 return encounterCheckpoint(run)?.events.at(-1)?.position??run.position;
}
export function encounterJourney(before:Run,after:Run){
 if(before.seed!==after.seed||before.round!==after.round||!['adjust','choice'].includes(before.phase))return null;
 const previous=encounterCheckpoint(before),next=encounterCheckpoint(after);
 const settled=after.last&&after.last!==before.last?after.last:null;
 if(!next&&!settled)return null;
 const all=next?.events??settled!.events;
 const prefix=previous?.events??[];
 // Same deterministic transcript; if it differs, do not replay a possibly
 // unrelated segment. The normal static render is always safe.
 if(prefix.length>all.length||prefix.some((e,i)=>e.type!==all[i].type||e.position!==all[i].position||e.detail!==all[i].detail))return null;
 const from=displayedPosition(before),to=displayedPosition(after);
 const events:TurnEvent[]=all.slice(prefix.length);
 if(next)events.push({type:'choice_checkpoint',position:to,detail:next.choice.kind});
 const beats=motionBeats(from,to,events);
 // Entering an already visited Garden is a confirmation, not a second arrival.
 if(previous?.choice.kind==='gate'&&!next&&settled?.entered&&from===to&&beats.length===1&&beats[0].cue==='garden')beats.length=0;
 return {from,to,events,beats,checkpoint:next?.choice.id??null};
}
