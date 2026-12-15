import {test} from 'node:test';
import assert from 'node:assert/strict';
import {motionBeats,beatTimeline,journeyPose,journeyDelta,encounterLog,journeyWatchdogMs,recoveredJourneyTime} from '../src/ui/cinematic.ts';
test('event cues follow actual visits, including repeated positions',()=>{const beats=motionBeats(4,6,[{type:'step',position:5},{type:'land',position:5,detail:'goose'},{type:'goose',position:5},{type:'step',position:6},{type:'step',position:5},{type:'land',position:5,detail:'goose'},{type:'goose',position:5},{type:'step',position:6}]);assert.deepEqual(beats.map(x=>[x.position,x.cue,x.geese]),[[5,'goose',1],[6,'step',1],[5,'goose',2],[6,'step',2]]);});
test('teleport and stationary events have distinct cues',()=>{assert.equal(motionBeats(58,1,[{type:'teleport',position:1,detail:'skeleton'}])[0].cue,'resurrection');assert.equal(motionBeats(5,5,[{type:'goose',position:5}])[0].cue,'goose');assert.equal(motionBeats(62,63,[{type:'step',position:63},{type:'land',position:63,detail:'garden'}])[0].cue,'garden');});
test('ordinary path compression has a readable floor and contiguous beats',()=>{const beats=motionBeats(0,50,Array.from({length:50},(_,i)=>({type:'step',position:i+1})));const time=beatTimeline(beats);assert.ok(time.at(-1)!.end<=10500.000001);assert.ok(time.every((b,i)=>b.end-b.start>=210&&b.start===(i?time[i-1].end:0)));});

test('landmark effects use real land events, not pass-throughs or teleport destinations',()=>{
 for(const cue of ['bridge','inn','well','maze','prison','skeleton','garden']){const beats=motionBeats(4,5,[{type:'step',position:5},{type:'land',position:5,detail:cue}]);assert.equal(beats[0].cue,cue);}
 const bridge=motionBeats(5,12,[{type:'step',position:6},{type:'land',position:6,detail:'bridge'},{type:'teleport',position:12,detail:'bridge'}]);assert.deepEqual(bridge.map(b=>[b.position,b.cue]),[[6,'bridge'],[12,'portal']]);
 const skull=motionBeats(57,1,[{type:'step',position:58},{type:'land',position:58,detail:'skeleton'},{type:'teleport',position:1,detail:'skeleton'}]);assert.deepEqual(skull.map(b=>b.cue),['skeleton','resurrection']);
 assert.equal(motionBeats(5,7,[{type:'step',position:6},{type:'pass',position:6},{type:'step',position:7}])[0].cue,'step');
});

test('encounter holds never compress with long paths; teleport and landing are separate',()=>{
 const events=[...Array.from({length:40},(_,i)=>({type:'step',position:i+1})),{type:'land',position:40,detail:'well'}];
 const beats=beatTimeline(motionBeats(0,40,events)),last=beats.at(-1)!;
 assert.equal(last.cue,'well');assert.ok(last.end-last.arrive>=900);
 assert.equal(journeyPose(last,last.arrive-1).settled,false);assert.equal(journeyPose(last,last.arrive).settled,true);
 const end=journeyPose(last,last.end);assert.equal(end.travel,1);assert.ok(Math.abs(end.hop)<1e-8);
 assert.equal(journeyDelta(1700),100);assert.equal(journeyDelta(-10),0);
 assert.deepEqual(encounterLog(events).map(e=>[e.cell,e.cue]),[[40,'well']]);
 const jump=beatTimeline(motionBeats(6,12,[{type:'teleport',position:12,detail:'bridge'}]))[0];
 assert.equal(journeyPose(jump,jump.start).travel,0);assert.equal(journeyPose(jump,jump.arrive).travel,1);
});

test('journey safety timeout is independent of normal animation timing',()=>{
 assert.equal(journeyWatchdogMs(1000),12000);
 assert.equal(journeyWatchdogMs(10000),34000);
 assert.equal(journeyWatchdogMs(NaN),12000);
 assert.equal(journeyWatchdogMs(200000),120000);
});

test('recovery clock makes progress without skipping arrival or event boundaries',()=>{
 const beats=beatTimeline([{position:1,cue:'step',jump:false,geese:0,duration:175},{position:2,cue:'well',jump:false,geese:0,duration:1330}]);
 const end=beats.at(-1)!.end+420;
 let t=0;const observed:number[]=[];
 for(let i=0;i<30&&t<end;i++){t=recoveredJourneyTime(t,900,beats,end);observed.push(t);}
 assert.equal(t,end);
 for(const beat of beats){assert.ok(observed.includes(beat.arrive));assert.ok(observed.includes(beat.end));}
 assert.equal(recoveredJourneyTime(0,NaN,beats,end),0);
});

import {journeyReadout,journeyCompletion} from '../src/ui/cinematic.ts';
test('journey HUD never announces an encounter before its actual arrival',()=>{
 const beats=beatTimeline(motionBeats(5,12,[{type:'step',position:6},{type:'land',position:6,detail:'bridge'},{type:'teleport',position:12,detail:'bridge'}]));
 const first=journeyReadout(beats[0],0,beats.length,false,5);assert.equal(first.stage,'travel');assert.equal(first.cue,'step');assert.equal(first.detail,'');assert.equal(first.from,5);assert.equal(first.to,6);
 const arrival=journeyReadout(beats[0],0,beats.length,true,5);assert.equal(arrival.stage,'encounter');assert.equal(arrival.cue,'bridge');assert.ok(arrival.detail);
 const next=journeyReadout(beats[1],1,beats.length,false,6);assert.equal(next.from,6);assert.equal(next.to,12);assert.equal(next.cue,'step');assert.equal(next.segment,2);
});
test('whole journey progress is monotone across encounter boundaries and finite',()=>{
 let prev=0;for(let t=0;t<=10000;t+=100){const p=journeyCompletion(t,10000);assert.ok(p>=prev&&p<=1);prev=p;}assert.equal(prev,1);assert.equal(journeyCompletion(NaN,100),0);assert.equal(journeyCompletion(500,0),0);assert.equal(journeyCompletion(200,100),1);
});

import {journeySafety} from '../src/ui/cinematic.ts';
test('slow WebGL demotes to SVG instead of ending a committed journey',()=>{
 assert.equal(journeySafety(12000,5000,1000,true),'fallback');
 assert.equal(journeySafety(13000,0,1000,false),'continue');
 assert.equal(journeySafety(13000,12000,1000,false),'stop');
 assert.equal(journeySafety(120000,0,1000,false),'stop');
});
test('sparse recovery ticks reach all encounter boundaries and finish',()=>{
 const beats=beatTimeline(motionBeats(5,12,[{type:'step',position:6},{type:'land',position:6,detail:'bridge'},{type:'teleport',position:12,detail:'bridge'}]));
 const end=beats.at(-1)!.end+220;let t=0;const observed:number[]=[];
 for(let i=0;i<20&&t<end;i++){t=recoveredJourneyTime(t,1800,beats,end);observed.push(t);}
 assert.equal(t,end);for(const b of beats){assert.ok(observed.includes(b.arrive));assert.ok(observed.includes(b.end));}
});

 test('contract outcomes and encounter facts appear only at their actual chronological arrival',()=>{
 const beats=beatTimeline(motionBeats(18,19,[{type:'contract',position:18,detail:'success'},{type:'step',position:19},{type:'land',position:19,detail:'inn'},{type:'coins',position:19,detail:'+2'}]));
 assert.equal(beats.length,2);assert.equal(beats[0].position,18);assert.ok(beats[0].end-beats[0].arrive>=720);
 assert.equal(journeyReadout(beats[0],0,2,false,18).detail,'');
 assert.equal(journeyReadout(beats[0],0,2,true,18).detail,'Contratto riuscito');
 assert.equal(journeyReadout(beats[1],1,2,true,18).detail,'+2 Ducati');
 });
 test('pass-through income does not create a new long pause; well and bounce tell the actual result',()=>{
 const beats=motionBeats(1,3,[{type:'step',position:2},{type:'pass',position:2},{type:'coins',position:2,detail:'+1'},{type:'step',position:3}]);
 assert.equal(beats.length,2);assert.equal(beats[0].facts,undefined);
 const well=motionBeats(30,31,[{type:'step',position:31},{type:'land',position:31,detail:'well'},{type:'contract_open',position:31,detail:'single'}]);
 assert.deepEqual(well[0].facts,['Nuovo contratto: un dado']);
 const bounce=motionBeats(62,63,[{type:'step',position:63},{type:'bounce',position:63,detail:'garden'}]);assert.match(bounce[0].facts![0],/all’indietro/);
 });
