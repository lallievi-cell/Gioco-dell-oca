import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,useTalisman,startRoll} from '../src/engine/run.ts';
import {RULES,cloakEligible} from '../src/engine/rules.ts';
import {bossCue,bossGuide,canUseBossCloak} from '../src/ui/boss-guide.ts';
test('every rule shares real cloak eligibility with UI; consuming it preserves RNG',()=>{for(const x of RULES){const r={...newRun('cloak'),rule:x.key,talismans:['T11' as const]};assert.equal(canUseBossCloak(r),cloakEligible(x.key));if(cloakEligible(x.key)){const b=useTalisman(r,'T11');assert.equal(b.prepBonus?.cloak,true);assert.equal(b.talismans?.length,0);assert.deepEqual(b.rng,r.rng);assert.equal(canUseBossCloak(b),false);}else assert.throws(()=>useTalisman(r,'T11'));}});
test('turn cues show current threat only in PREP and report protected pulses accurately',()=>{const r={...newRun('cue'),rule:'chimes' as const,rollNumber:2,talismans:['T11' as const]};assert.equal(bossCue(r)?.tone,'danger');const b=useTalisman(r,'T11');assert.equal(bossCue(b)?.text,'Protetto');const a=startRoll(b,[b.bag.tray[0]]);assert.equal(bossCue(a),null);assert.equal(bossGuide(a)?.roll,3);assert.equal(bossGuide(a)?.cloakActive,true);assert.equal(bossGuide(a)?.pulse?.active,false);assert.equal(bossCue({...r,rule:'reaper',position:1})?.text,'Pericolo immediato');});
