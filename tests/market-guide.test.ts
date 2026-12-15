import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,rerollShop} from '../src/engine/run.ts';
import type {Run} from '../src/engine/run.ts';
import {stock} from '../src/engine/shop.ts';
import {renewalGuide} from '../src/ui/market-guide.ts';
import {extraOffer} from '../scripts/shop-variants.mjs';
function market(patch:Partial<Run>={}):Run{const r=newRun('market-guide');return {...r,phase:'roundWon',coins:30,shop:{...stock(r.rng.shop,[],[]).shop,feathers:['F001','F021']},...patch};}
test('renewal prices and projected balance match committed reroll, including forged state',()=>{const r=market();const before=structuredClone(r),g=renewalGuide(r)!;const n=rerollShop(r);assert.equal(g.balance,n.coins);assert.equal(g.nextCost,renewalGuide(n)!.cost);assert.equal(renewalGuide(market({coins:0}))!.balance,null);const f=market({shop:{...r.shop!,forged:true,rerolls:2}});assert.equal(renewalGuide(f)!.balance,rerollShop(f).coins);assert.equal(rerollShop(f).shop!.forged,true);assert.deepEqual(r,before);});
test('experimental extra offer is deterministic, excludes owned/retired/current and preserves other stock and RNG',()=>{const r=market({feathers:['F002'],retired:['F003']}),before=structuredClone(r);for(const guided of [false,true]){const n=extraOffer(r,guided);assert.equal(n.shop.feathers.length,3);assert.deepEqual(n.shop.feathers.slice(0,2),r.shop!.feathers);assert.ok(!['F001','F002','F003','F021'].includes(n.shop.feathers[2]));assert.deepEqual(n,extraOffer(r,guided));assert.deepEqual(n.rng,r.rng);const {extraFeather,...rest}=n.shop;assert.equal(extraFeather,n.shop.feathers[2]);assert.deepEqual({...rest,feathers:r.shop!.feathers},r.shop);assert.deepEqual(r,before);}});
