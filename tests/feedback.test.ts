import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newTutorial,selectDie,perform} from '../src/tutorial/lesson.ts';
import {turnFeedback,countAt,traceOf,rewardTiming,rewardProgress} from '../src/ui/feedback.ts';
test('exact count up is safe for huge Endless scores',()=>{
 const a=10n**400n,b=a+1234567890123456789n;
 assert.equal(countAt(a,b,0),a);assert.equal(countAt(a,b,1),b);assert.equal(countAt(a,b,.5),a+(b-a)/2n);
 assert.equal(countAt(a,b,NaN),a);assert.equal(countAt(a,b,2),b);
});
test('real committed turn supplies presentation trace; no gameplay mutation',()=>{
 let t=newTutorial(1);const before=t.run;
 for(const id of before.bag.tray.slice(0,2))t=selectDie(t,id);
 t=perform(perform(t,'roll'),'confirm');
 const after=t.run,copy=structuredClone(after),f=turnFeedback(before,after);
 assert.ok(f);assert.equal(f.points,after.last!.score);assert.equal(f.to-f.from,f.points);assert.ok(f.tags.includes('Doppio'));
 assert.ok(traceOf(after.last!).length>0);assert.ok(traceOf(after.last!).some(x=>x.source==='goose'));
 assert.deepEqual(after,copy);assert.equal(turnFeedback(after,after),null);
 assert.deepEqual(traceOf({...after.last!,factorTrace:undefined}),[]);
});

test('reward theatre remains short, deterministic and honors reduced motion',()=>{
 const normal=rewardTiming('normal',0,0),major=rewardTiming('grand',2,9);
 assert.ok(normal.count<major.count);assert.equal(major.visibleRelics,5);assert.ok(major.relicStart+4*90<major.hold);
 assert.equal(rewardProgress(0,major.delay,major.count),0);assert.equal(rewardProgress(major.delay+major.count,major.delay,major.count),1);
 assert.ok(rewardProgress(major.delay+major.count/2,major.delay,major.count)>.5);
 const quiet=rewardTiming('victory',1,5,true);assert.equal(quiet.delay,0);assert.equal(quiet.count,0);assert.equal(rewardProgress(0,0,0),1);
 assert.equal(rewardProgress(NaN,100,200),0);
});
