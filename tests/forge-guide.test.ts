import {test} from 'node:test';
import assert from 'node:assert/strict';
import {doubleOdds,forgeComparison} from '../src/ui/forge-guide.ts';
import {newRun,forge} from '../src/engine/run.ts';
import {stock} from '../src/engine/shop.ts';
import type {Run} from '../src/engine/run.ts';
const classic=[1,2,3,4,5,6] as const;
test('exact indexed probability for standard, short, disjoint and duplicate dice',()=>{
 assert.deepEqual(doubleOdds(classic,classic),{certain:6,possible:6,total:36});
 assert.equal(doubleOdds([1,1,1,1,1,1],[1,1,2,2,3,3]).certain,12);
 assert.equal(doubleOdds([1,1,2,2,3,3],[4,4,5,5,6,6]).possible,0);
 assert.equal(doubleOdds([1,1,1,1,1,1],[1,1,1,1,1,1]).certain,36);
});
test('goose resolves to three; wild is a decision range; 2x cannot match',()=>{
 assert.deepEqual(doubleOdds(['goose','wild','2x',-1,0,9],[3,3,3,3,3,3]),{certain:6,possible:12,total:36});
 assert.deepEqual(doubleOdds(Array(6).fill('wild'),Array(6).fill('wild')),{certain:0,possible:36,total:36});
 assert.equal(doubleOdds(Array(6).fill('2x'),Array(6).fill('2x')).possible,0);
});
test('comparison matches committed forge without mutating run or RNG',()=>{
 const start=newRun('forge-guide'),r:Run={...start,phase:'roundWon',coins:30,feathers:['F021','F061'],shop:{...stock(start.rng.shop,[],[]).shop,faceOffers:[1,9,'wild'],materialOffers:['glass']}};
 const before=structuredClone(r),g=forgeComparison(r,'d1',{kind:'face',index:0,face:9})!;
 const committed=forge(r,{kind:'face',id:'d1',index:0,face:9});
 assert.equal(g.balance,committed.coins);
 for(const p of g.pairs)assert.deepEqual(p.after,doubleOdds(committed.bag.dice.d1.faces,committed.bag.dice[p.id].faces));
 assert.deepEqual(g.related.map(x=>x.id),['F021']);
 assert.deepEqual(forgeComparison(r,'d1',{kind:'material',material:'glass'})!.related.map(x=>x.id),['F061']);
 assert.deepEqual(r,before);
 assert.equal(forgeComparison(r,'absent',{kind:'face',index:0,face:9}),null);
});
