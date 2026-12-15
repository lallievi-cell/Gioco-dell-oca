import test from 'node:test';
import assert from 'node:assert/strict';
import {CHAPTER_IDENTITIES,identityForRound} from '../src/ui/chapter-identity.ts';
test('each chapter has a unique illumination identity',()=>{
 assert.equal(CHAPTER_IDENTITIES.length,8);
 for(const key of ['motif','paper','edge','ink','ribbon','caption'] as const)assert.equal(new Set(CHAPTER_IDENTITIES.map(p=>p[key])).size,8,key);
 for(const p of CHAPTER_IDENTITIES)for(const color of [p.paper,p.edge,p.ink,p.metal])assert.match(color,/^#[0-9a-f]{6}$/i);
 assert.equal(identityForRound(-1),CHAPTER_IDENTITIES[0]);assert.equal(identityForRound(99),CHAPTER_IDENTITIES[7]);assert.equal(identityForRound(NaN),CHAPTER_IDENTITIES[0]);
});
