import {test} from 'node:test';
import assert from 'node:assert/strict';
import {graphicsQuality,graphicsProfile,qualityFromSearch} from '../src/ui/graphics-quality.ts';
test('HD default never silently selects light on mobile',()=>{assert.equal(graphicsQuality(null),'full');assert.equal(graphicsQuality('invalid'),'full');assert.deepEqual(graphicsProfile('full'),{dpr:1.7,antialias:true,shadow:1024,anisotropy:4,reflections:true});});
test('Ultra and explicit light retain their distinct profiles',()=>{assert.equal(graphicsQuality('ultra'),'ultra');assert.equal(graphicsProfile('ultra').dpr,2.25);assert.equal(graphicsProfile('ultra').anisotropy,8);assert.equal(graphicsProfile('light').dpr,1);assert.equal(graphicsProfile('light').antialias,false);});
test('legacy forced-light URLs return to HD; deliberate light remains selectable',()=>{assert.equal(qualityFromSearch('?quality=light&v=0501'),'full');assert.equal(qualityFromSearch('?quality=light&qualityChoice=explicit'),'light');assert.equal(qualityFromSearch('?quality=ultra'),'ultra');assert.equal(qualityFromSearch(''),'full');});
