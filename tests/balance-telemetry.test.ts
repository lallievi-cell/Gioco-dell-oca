import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newTelemetry,recordTurn,recordShop,mergeTelemetry,roundSnapshot,pairedWins,quantile} from '../scripts/balance-telemetry.mjs';
import {newRun,startRoll,chooseWild,confirmRoll,choose} from '../src/engine/run.ts';
test('committed telemetry tracks actual roll once, does not mutate live state',()=>{
 const start=newRun('strategic-telemetry');let r=startRoll(start,[start.bag.tray[0]]);
 while(r.pending?.unresolved.length)r=chooseWild(r,r.pending.unresolved[0],1);
 const input=r.pending!.input;let done=confirmRoll(r);while(done.phase==='choice')done=choose(done,done.choice!.id,done.choice!.options[0]);
 const snapshot=structuredClone(done),t=newTelemetry();recordTurn(t,input,done,start.feathers);
 assert.deepEqual(done,snapshot);assert.equal(t.turns,1);assert.equal(t.rolledDice,1);assert.equal(t.diceCounts[1],1);
 assert.equal(t.boardCoinNet,done.last!.coins-input.coins);assert.equal(t.payoutCoins,done.coins-done.last!.coins);
 const total=newTelemetry();mergeTelemetry(total,t);mergeTelemetry(total,t);assert.equal(total.turns,2);assert.equal(total.physicalDistance,2*t.physicalDistance);
});
test('neutral multiplier is not counted as activation; suppression and structural effects are separate',()=>{
 const t=newTelemetry(),input={coins:4,contract:null,roll:[{material:'wood'},{material:'wood'},{material:'wood'}],feathers:['F020','F009','F010']};
 const last={kind:'done',score:10n,coins:5,gooseCount:1,secondary:1,distance:5,events:[],factorTrace:[{source:'F009',op:'multiply',amount:'1/1'}],relicTrace:[{source:'F010',points:'0',coins:1,valueMultiplier:'1/1',futureFactor:1,recover:false}]};
 recordTurn(t,input,{last,coins:5},['F020','F009','F010','F002']);
 assert.equal(t.feathers.F020.capacityTurns,1);assert.equal(t.feathers.F009.effectTurns,0);assert.equal(t.feathers.F010.effectTurns,1);assert.equal(t.feathers.F002.activeTurns,0);assert.equal(t.feathers.F002.equippedTurns,1);
});
test('shop, score ratios and paired outcomes preserve denominators',()=>{
 const t=newTelemetry(),before={coins:20,forgeCount:0,seals:{},talismans:[],feathers:[],shop:{feathers:['F001','F002']}};
 recordShop(t,before,{...before,coins:9,forgeCount:1,feathers:['F001'],seals:{2:'S01'}});
 assert.equal(t.shopSpend,11);assert.equal(t.feathers.F001.bought,1);assert.equal(t.feathers.F002.offered,1);assert.equal(t.sealsBought,1);
 assert.equal(roundSnapshot({...newRun('ratio'),score:300n,target:600n}).ratioBps,'5000');assert.equal(quantile(['9007199254740999','2','3'],.5),'3');
 assert.deepEqual(pairedWins([true,true,false,false,null],[true,false,true,false,true]),{n:4,both:1,baseOnly:1,mixedOnly:1,neither:1,invalid:1,differencePp:0});
});
