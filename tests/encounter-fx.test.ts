
import {test} from 'node:test';
import assert from 'node:assert/strict';
import {ENCOUNTER_ART,encounterParticle} from '../src/ui/encounter-fx.ts';
test('each encounter has a bounded particle budget and finite, fading trajectories',()=>{
 for(const art of Object.values(ENCOUNTER_ART)){assert.ok(art.count>=0&&art.count<=24);assert.ok(art.duration<=900);
 for(let i=0;i<art.count;i++)for(let t=0;t<=20;t++){const p=encounterParticle(art,i,t/20);assert.ok(Object.values(p).every(Number.isFinite));assert.ok(p.fade>=0&&p.fade<=1);assert.ok(Math.abs(p.x)<1&&Math.abs(p.z)<1&&p.y<1.1);if(t===0||t===20)assert.equal(p.fade,0);}
 }
 assert.equal(ENCOUNTER_ART.goose.motif,'feather');assert.equal(ENCOUNTER_ART.garden.motif,'petal');assert.equal(ENCOUNTER_ART.prison.motif,'link');assert.equal(ENCOUNTER_ART.well.pattern,'vortex');
});
