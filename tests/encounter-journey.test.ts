import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,startRoll,confirmRoll,choose} from '../src/engine/run.ts';
import type {Run} from '../src/engine/run.ts';
import {displayedPosition,encounterJourney,encounterCheckpoint} from '../src/ui/encounter-journey.ts';
function rolled(position:number,overrides:Partial<Run>={}){
 const r={...newRun('encounter-journey'),position,...overrides},id=r.bag.tray[0];
 return startRoll({...r,bag:{...r.bag,dice:{...r.bag.dice,[id]:{...r.bag.dice[id],faces:[1,1,1,1,1,1]}}}},[id]);
}
test('inn arrival precedes choice, settlement does not repeat the journey',()=>{
 const r=rolled(18),choice=confirmRoll(r),snapshot=structuredClone(choice),s=encounterJourney(r,choice)!;
 assert.equal(s.from,18);assert.equal(s.to,19);assert.equal(s.checkpoint,'inn:0');assert.equal(s.beats.at(-1)!.cue,'inn');
 assert.equal(choice.position,18);assert.equal(displayedPosition(choice),19);assert.deepEqual(choice,snapshot);
 const after=choose(choice,choice.choice!.id,'rest'),suffix=encounterJourney(choice,after)!;
 assert.equal(suffix.from,19);assert.equal(suffix.to,19);assert.equal(suffix.beats.length,0);
 assert.equal(after.position,19);assert.equal(displayedPosition(after),19);
});
test('fork followed by inn plays only new events and resumes at saved checkpoint',()=>{
 const r=rolled(16,{seals:{17:'S11'}}),first=confirmRoll(r),second=choose(first,first.choice!.id,'advance');
 const a=encounterJourney(r,first)!,b=encounterJourney(first,second)!;
 assert.equal(a.to,17);assert.equal(a.beats.at(-1)!.cue,'seal');assert.equal(b.from,17);assert.equal(b.to,19);
 assert.equal(b.beats.at(-1)!.cue,'inn');assert.ok(b.beats.every(x=>x.position!==16));
 assert.deepEqual(encounterCheckpoint(structuredClone(second)),encounterCheckpoint(second));assert.equal(displayedPosition(structuredClone(second)),19);
 const done=choose(second,second.choice!.id,'rest');assert.equal(encounterJourney(second,done)!.beats.length,0);
});
test('garden checkpoint is shown before decision; entering does not duplicate arrival',()=>{
 const r=rolled(62,{score:100000n}),c=confirmRoll(r),s=encounterJourney(r,c)!;
 assert.equal(s.to,63);assert.equal(s.beats.at(-1)!.cue,'garden');assert.equal(displayedPosition(c),63);
 const entered=choose(c,c.choice!.id,'enter');assert.equal(encounterJourney(c,entered)!.beats.length,0);
 const bounced=choose(c,c.choice!.id,'overkill'),b=encounterJourney(c,bounced)!;assert.equal(b.from,63);assert.ok(b.beats.length>0);assert.equal(b.beats[0].cue,'bounce');
});
test('ordinary settled roll retains the complete journey',()=>{
 const r=rolled(1),a=confirmRoll(r),s=encounterJourney(r,a)!;assert.equal(s.from,1);assert.equal(s.to,2);assert.equal(s.beats.length,1);assert.equal(s.checkpoint,null);
 assert.equal(encounterJourney(r,r),null);
});
