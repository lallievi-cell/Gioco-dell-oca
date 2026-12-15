import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,useTalisman} from '../src/engine/run.ts';
import {cachedForecast,compassSummary,compassTargets,eventRange,probability} from '../src/ui/tactical-copy.ts';
test('compass caches immutable run snapshots, handles legal locked face and does not change RNG',()=>{
 const r=newRun('compass-cache'),ids=r.bag.tray.slice(0,1),before=structuredClone(r),f=cachedForecast(r,ids)!;
 assert.equal(f.total,6);assert.equal(cachedForecast(r,[...ids]),f);assert.deepEqual(r,before);assert.equal(cachedForecast(r,[]),null);
 const locked=useTalisman({...r,talismans:['T01']},'T01',{die:ids[0],index:0});
 assert.equal(cachedForecast(locked,ids)!.total,1);assert.equal(cachedForecast(locked,[r.bag.tray[1]]),null);
 assert.notEqual(cachedForecast({...r,position:30},ids),f);
 assert.ok(compassTargets(f).every(p=>p>=1&&p<=63));assert.ok(compassSummary(r,f).length>0);
});
test('probability copy distinguishes conservative intervals from exact weighted counts',()=>{
 assert.equal(probability(1,6),'16,7%');assert.equal(eventRange({confirmed:1,possible:1,total:6}),'16,7%');
 assert.equal(eventRange({confirmed:1,possible:2,total:6}),'16,6–33,4%');
 assert.equal(eventRange({confirmed:0,possible:6,total:6}),'0–100%');
});
test('compass highlights actual bridge destination and not raw face sum',()=>{
 const r=newRun('compass-bridge'),id=r.bag.tray[0],s={...r,bag:{...r.bag,dice:{...r.bag.dice,[id]:{...r.bag.dice[id],faces:[6,6,6,6,6,6]}}}};
 const f=cachedForecast(s,[id])!;assert.deepEqual(compassTargets(f),[12]);assert.equal(f.settled,6);
});
