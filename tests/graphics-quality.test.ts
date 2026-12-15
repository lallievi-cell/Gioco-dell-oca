import {test} from 'node:test';
import assert from 'node:assert/strict';
import {graphicsQuality,graphicsProfile} from '../src/ui/graphics-quality.ts';
test('HD default never silently selects light on mobile',()=>{assert.equal(graphicsQuality(null),'full');assert.equal(graphicsQuality('invalid'),'full');assert.deepEqual(graphicsProfile('full'),{dpr:1.7,antialias:true,shadow:1024,anisotropy:4,reflections:true});});
test('Ultra only explicit, recovery overrides every profile',()=>{assert.equal(graphicsQuality('ultra'),'ultra');assert.equal(graphicsProfile('ultra').dpr,2.25);assert.equal(graphicsProfile('ultra').anisotropy,8);for(const q of ['full','ultra','light'] as const)assert.deepEqual(graphicsProfile(q,true),graphicsProfile('light'));});
