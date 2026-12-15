import test from 'node:test';
import assert from 'node:assert/strict';
import {lightingForRound,cinematicRigForRound,atelierSurfaceForRound,atmosphereForRound,atmosphereLayerForRound,bookShadowFrame} from '../src/ui/board-art.ts';
test('dawn retains a readable warm low key and bounded shadow coverage',()=>{
 const l=lightingForRound(1),rig=cinematicRigForRound(1),angle=Math.atan2(l.key[1],Math.hypot(l.key[0],l.key[2]))*180/Math.PI;
 assert.ok(angle>30&&angle<40);assert.ok(l.keyPower*rig.keyScale<=3.1);assert.ok(l.rimPower*rig.rimScale<=.68);
 for(const opening of [false,true]){const f=bookShadowFrame(l.key,opening);assert.ok(f.right-f.left<21&&f.top-f.bottom<23&&f.far-f.near<30);}
 assert.equal(atelierSurfaceForRound(1).brassRoughness,.42);
});
test('dawn pollen stays in one bounded, slow atmospheric layer',()=>{
 const a=atmosphereForRound(1),p=atmosphereLayerForRound(1);assert.equal(a.count,28);assert.ok(p.period>=12&&p.drift<=.12&&a.opacity*p.opacity<.4);assert.ok(a.size<.1);
});
