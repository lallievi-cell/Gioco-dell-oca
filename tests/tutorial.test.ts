import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newTutorial,selectDie,ready,perform,advanceLesson,LESSONS} from '../src/tutorial/lesson.ts';
import {assertBag} from '../src/engine/bag.ts';
function roll(i:number){
 let t=newTutorial(i);assert.equal(ready(t),false);
 for(const id of t.run.bag.tray.slice(0,i===1?2:1))t=selectDie(t,id);
 assert.equal(ready(t),true);t=perform(t,'roll');assert.equal(t.run.phase,'adjust');
 return perform(t,'confirm');
}
test('tutorial teaches actual single and double/goose scoring',()=>{
 const single=roll(0);assert.ok(single.done);assert.equal(single.run.position,3);assert.equal(single.run.score,51n);
 const double=roll(1);assert.ok(double.done);assert.ok(double.run.last!.gooseCount>=1);assert.equal(double.run.metrics!.doubles,1);
 assertBag(double.run.bag);assert.equal(advanceLesson(double)!.lesson,2);
});
test('blow uses one resource and no turn; invalid actions ignored',()=>{
 let t=newTutorial(2);assert.equal(perform(t,'blow'),t);t=selectDie(t,t.run.bag.tray[0]);const a=perform(t,'blow');
 assert.ok(a.done);assert.equal(a.run.turns,t.run.turns);assert.equal(a.run.blows,t.run.blows-1);assert.notDeepEqual(a.run.bag.tray,t.run.bag.tray);assertBag(a.run.bag);
});
test('gate and shop use real resolver and purchase',()=>{
 const closed=roll(3);assert.ok(closed.done);assert.ok(closed.run.last!.events.some(e=>e.type==='bounce'&&e.detail==='garden'));assert.ok(closed.run.position<63);
 let open=roll(4);assert.equal(open.run.phase,'choice');assert.equal(open.done,false);
 open=perform(open,'enter');assert.ok(open.done);assert.equal(open.run.phase,'roundWon');
 const s=newTutorial(5),b=perform(s,'buy');assert.ok(b.done);assert.ok(b.run.feathers.includes('F001'));assert.equal(b.run.coins,s.run.coins-4);assert.equal(advanceLesson(b),null);assert.equal(LESSONS.length,6);
});
