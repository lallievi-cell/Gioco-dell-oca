import {test} from 'node:test';
import assert from 'node:assert/strict';
import {FEATHERS,SEALS,TALISMANS} from '../src/engine/content.ts';
import {RULES} from '../src/engine/rules.ts';
import {PAWNS} from '../src/engine/pawns.ts';
import {CHALLENGES} from '../src/engine/modes.ts';
import {newRun} from '../src/engine/run.ts';
import {FEATHER_COPY,SEAL_COPY,TALISMAN_COPY,RULE_COPY,PAWN_COPY,CHALLENGE_COPY,DIFFICULTY_COPY,featherDescription,featherProgress,fullCopy} from '../src/ui/player-copy.ts';
test('every catalog entry has authored player copy',()=>{
 for(const [catalog,copy] of [[FEATHERS,FEATHER_COPY],[SEALS,SEAL_COPY],[TALISMANS,TALISMAN_COPY]] as const){
  assert.equal(Object.keys(copy).length,catalog.length);
  for(const entry of catalog){const c=(copy as Record<string,readonly [string,string?]>)[entry.id];assert.ok(c?.[0]);assert.ok(c[0].length<=150,entry.id);assert.doesNotMatch(fullCopy(c),/\b(?:LAND|PASS|RNG|PREP|ADJUST|commit|clamp|roll|Run|reset)\b|>=|floor\(/);}
 }
 assert.equal(RULE_COPY.length,RULES.length);assert.equal(Object.keys(PAWN_COPY).length,PAWNS.length);assert.equal(Object.keys(CHALLENGE_COPY).length,CHALLENGES.length);assert.equal(DIFFICULTY_COPY.length,11);
 assert.equal(featherDescription('F001'),'+20 punti base per ogni Oca attivata.');
});
test('growing feathers display actual saved progress',()=>{
 const r=newRun('copy');assert.equal(featherProgress(r,'F009'),null);
 const s={...r,feathers:['F009','F018','F049','F050','F079'] as const,counters:{F009:3,F018:100,F049:2,F079:4},resets:2};
 assert.match(featherProgress(s,'F009')!,/1,36/);assert.match(featherProgress(s,'F018')!,/200/);assert.match(featherProgress(s,'F049')!,/1,5/);assert.match(featherProgress(s,'F050')!,/×4/);assert.match(featherProgress(s,'F079')!,/\+8/);
});
