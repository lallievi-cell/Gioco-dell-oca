import {test} from 'node:test';
import assert from 'node:assert/strict';
import {motionBeats,beatTimeline} from '../src/ui/cinematic.ts';
test('event cues follow actual visits, including repeated positions',()=>{const beats=motionBeats(4,6,[{type:'step',position:5},{type:'land',position:5,detail:'goose'},{type:'goose',position:5},{type:'step',position:6},{type:'step',position:5},{type:'land',position:5,detail:'goose'},{type:'goose',position:5},{type:'step',position:6}]);assert.deepEqual(beats.map(x=>[x.position,x.cue,x.geese]),[[5,'goose',1],[6,'step',1],[5,'goose',2],[6,'step',2]]);});
test('teleport and stationary events have distinct cues',()=>{assert.equal(motionBeats(58,1,[{type:'teleport',position:1,detail:'skeleton'}])[0].cue,'resurrection');assert.equal(motionBeats(5,5,[{type:'goose',position:5}])[0].cue,'goose');assert.equal(motionBeats(62,63,[{type:'step',position:63},{type:'land',position:63,detail:'garden'}])[0].cue,'garden');});
test('long paths have a bounded animation budget and contiguous beats',()=>{const beats=motionBeats(0,50,Array.from({length:50},(_,i)=>({type:'step',position:i+1})));const time=beatTimeline(beats);assert.ok(time.at(-1)!.end<=2800.000001);assert.ok(time.every((b,i)=>b.end>b.start&&b.start===(i?time[i-1].end:0)));});

test('landmark effects use real land events, not pass-throughs or teleport destinations',()=>{
 for(const cue of ['bridge','inn','well','maze','prison','skeleton','garden']){const beats=motionBeats(4,5,[{type:'step',position:5},{type:'land',position:5,detail:cue}]);assert.equal(beats[0].cue,cue);}
 const bridge=motionBeats(5,12,[{type:'step',position:6},{type:'land',position:6,detail:'bridge'},{type:'teleport',position:12,detail:'bridge'}]);assert.deepEqual(bridge.map(b=>[b.position,b.cue]),[[6,'bridge'],[12,'portal']]);
 const skull=motionBeats(57,1,[{type:'step',position:58},{type:'land',position:58,detail:'skeleton'},{type:'teleport',position:1,detail:'skeleton'}]);assert.deepEqual(skull.map(b=>b.cue),['skeleton','resurrection']);
 assert.equal(motionBeats(5,7,[{type:'step',position:6},{type:'pass',position:6},{type:'step',position:7}])[0].cue,'step');
});
