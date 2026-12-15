
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ENCOUNTER_ART,encounterParticle} from '../src/ui/encounter-fx.ts';
test('each encounter has a bounded particle budget and finite, fading trajectories',()=>{
 for(const art of Object.values(ENCOUNTER_ART)){assert.ok(art.count>=0&&art.count<=24);assert.ok(art.duration<=900);
 for(let i=0;i<art.count;i++)for(let t=0;t<=20;t++){const p=encounterParticle(art,i,t/20);assert.ok(Object.values(p).every(Number.isFinite));assert.ok(p.fade>=0&&p.fade<=1);assert.ok(Math.abs(p.x)<1&&Math.abs(p.z)<1&&p.y<1.1);if(t===0||t===20)assert.equal(p.fade,0);}
 }
 assert.equal(ENCOUNTER_ART.goose.motif,'feather');assert.equal(ENCOUNTER_ART.garden.motif,'petal');assert.equal(ENCOUNTER_ART.prison.motif,'link');assert.equal(ENCOUNTER_ART.well.pattern,'vortex');
});

import {ENCOUNTER_LIGHTS,encounterLight,lightBlend} from '../src/ui/encounter-fx.ts';
import type {Cue} from '../src/ui/cinematic.ts';
test('every real cue has a bounded, distinct shadowless lighting accent',()=>{
 const cues=Object.keys(ENCOUNTER_ART) as Cue[];assert.deepEqual([...Object.keys(ENCOUNTER_LIGHTS)].sort(),[...cues].sort());
 assert.equal(new Set(Object.values(ENCOUNTER_LIGHTS).map(p=>p.name)).size,14);
 for(const cue of cues){
  const p=encounterLight(cue,true,400,400,'cinema');
  assert.ok(p.fill>=.94&&p.fill<=1.07);assert.ok(p.rim>=1&&p.rim<=1.14);assert.ok(p.mix>=0&&p.mix<=.18);
  if(cue!=='step')assert.ok(p.mix>0&&p.rim>1);else assert.equal(p.mix,0);
  for(const [settled,hold,remaining,mode,reduced] of [[false,400,400,'cinema',false],[true,0,400,'cinema',false],[true,400,0,'cinema',false],[true,400,400,'overview',false],[true,400,400,'cinema',true]] as const){
   const q=encounterLight(cue,settled,hold,remaining,mode,reduced);assert.equal(q.fill,1);assert.equal(q.rim,1);assert.equal(q.mix,0);
  }
  assert.ok(encounterLight(cue,true,400,400,'focus').mix<=p.mix);
 }
});
test('lighting envelope eases without flash or overshoot',()=>{
 const mid=encounterLight('garden',true,350,350,'cinema');let prior=0;
 for(let t=0;t<=300;t+=10){const p=encounterLight('garden',true,t,350,'cinema');assert.ok(p.mix>=prior&&p.mix<=mid.mix);prior=p.mix;}
 assert.equal(lightBlend(0),0);assert.equal(lightBlend(NaN),0);assert.ok(lightBlend(16)>0&&lightBlend(1000)<1);
});

import {ENCOUNTER_STAGES,encounterRing,stagedParticle,encounterLifetime,encounterProgress} from '../src/ui/encounter-fx.ts';
test('each encounter has an authored bounded ground stage with clean endpoints',()=>{
 const cues=Object.keys(ENCOUNTER_ART) as Cue[];
 assert.equal(new Set(Object.values(ENCOUNTER_STAGES).map(x=>x.name)).size,14);
 for(const cue of cues)for(let i=0;i<2;i++)for(let n=0;n<=100;n++){
  const p=encounterRing(cue,i,n/100);assert.ok([p.x,p.y,p.angle,p.height,p.opacity].every(Number.isFinite));
  assert.ok(p.x<=3.05&&p.y<=3.05&&p.x>0&&p.y>0&&p.opacity>=0&&p.opacity<=.58);
  if(n===0||n===100){assert.equal(p.visible,false);assert.equal(p.opacity,0);}
 }
 assert.ok(encounterRing('well',0,.2).x>encounterRing('well',0,.8).x);
 assert.ok(encounterRing('garden',0,.2).x<encounterRing('garden',0,.8).x);
 assert.ok(encounterRing('bridge',0,.5).y<encounterRing('bridge',0,.5).x*.5);
});
test('staggered particles and logical effect clock fit the existing reading window',()=>{
 for(const cue of Object.keys(ENCOUNTER_ART) as Cue[])for(let i=0;i<ENCOUNTER_ART[cue].count;i++){
  assert.equal(stagedParticle(cue,i,0).size,0);assert.equal(stagedParticle(cue,i,1).size,0);
  for(let n=0;n<=20;n++)assert.ok(Object.values(stagedParticle(cue,i,n/20)).every(Number.isFinite));
 }
 assert.equal(encounterLifetime('garden',720),720);assert.equal(encounterLifetime('garden',2000),900);
 assert.equal(encounterProgress(360,720),.5);assert.equal(encounterProgress(360,720),.5);
 assert.equal(encounterProgress(1000,720),1);assert.equal(encounterProgress(NaN,720),0);
});
