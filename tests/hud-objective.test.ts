import {test} from 'node:test';
import assert from 'node:assert/strict';
import {objectiveStatus,launchStatus} from '../src/ui/hud-objective.ts';
test('exact objective countdown and progress before and after the threshold',()=>{
 assert.deepEqual(objectiveStatus(420n,600n),{reached:false,remaining:180n,percent:70,label:'Mancano 180'});
 assert.equal(objectiveStatus(599n,600n).percent,99);
 assert.deepEqual(objectiveStatus(600n,600n),{reached:true,remaining:0n,percent:100,label:'Soglia raggiunta'});
 assert.equal(objectiveStatus(900n,600n).percent,100);
});
test('Endless BigInt and defensive progress remain precise',()=>{
 const target=10n**90n;assert.equal(objectiveStatus(target/2n,target).percent,50);
 assert.equal(objectiveStatus(target-1n,target).remaining,1n);
 assert.equal(objectiveStatus(-20n,600n).percent,0);
 assert.equal(objectiveStatus(0n,0n).percent,100);
});
test('turn urgency does not depend on score',()=>{assert.equal(launchStatus(12),'normal');assert.equal(launchStatus(3),'low');assert.equal(launchStatus(2),'low');assert.equal(launchStatus(1),'last');assert.equal(launchStatus(0),'empty');});
