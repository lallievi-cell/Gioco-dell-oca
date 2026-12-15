import test from 'node:test';
import assert from 'node:assert/strict';
import {impactVoice,impactPulse,contactHalo} from '../src/ui/dice-feedback.ts';
test('material transients are distinct and energy is bounded',()=>{
 const glass=impactVoice(.8,'floor','glass'),lead=impactVoice(.8,'floor','lead');
 assert.ok(glass.cutoff>lead.cutoff&&glass.tail>lead.tail);assert.equal(glass.voice,'bell');assert.equal(lead.voice,'bass');assert.ok(impactVoice(.8,'dice','wood').cutoff>impactVoice(.8,'floor','wood').cutoff);
 assert.ok(impactVoice(2,'floor').noiseGain<=.18);assert.ok(impactPulse(.1,'floor')===0&&impactPulse(1,'floor')<=24);assert.equal(impactPulse(NaN,'rim'),0);
});
test('contact halo decays without affecting the physical world',()=>{
 assert.ok(contactHalo(.8,0).opacity>contactHalo(.8,100).opacity);assert.ok(contactHalo(.8,100).scale>contactHalo(.8,0).scale);assert.equal(contactHalo(.8,220).opacity,0);assert.equal(contactHalo(.8,220).done,true);
});
