import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newTutorial,selectDie,perform} from '../src/tutorial/lesson.ts';
import {activatedRelics} from '../src/ui/feedback.ts';
import {encode,decode} from '../src/persist/save.ts';
test('committed double reports base-point and multiplier contributions',()=>{
 let t=newTutorial(1);t={...t,run:{...t.run,feathers:['F022','F028','F029']}};
 for(const id of t.run.bag.tray.slice(0,2))t=selectDie(t,id);
 t=perform(perform(t,'roll'),'confirm');
 const l=t.run.last!;assert.ok(l);
 assert.equal(l.relicTrace?.find(x=>x.source==='F022')?.points,'45');
 assert.ok(l.factorTrace?.some(x=>x.source==='F028'&&x.op==='multiply'&&x.amount==='23/10'));
 assert.deepEqual(l.growthTrace,[{source:'F029',increase:1}]);
 assert.ok(activatedRelics(l).includes('F022'));assert.ok(activatedRelics(l).includes('F029'));
 assert.deepEqual(decode(encode(t.run)).last,l);
});
test('historical results are supported and neutral effects do not activate',()=>{
 const t=newTutorial(0);const a=perform(perform(selectDie(t,t.run.bag.tray[0]),'roll'),'confirm').run.last!;
 assert.deepEqual(activatedRelics({...a,relicTrace:undefined,sealTrace:undefined,growthTrace:undefined,settlementTrace:undefined,factorTrace:[{source:'F009',factor:'3/1',op:'multiply',amount:'1/1'}]}),[]);
 assert.deepEqual(activatedRelics(null),[]);
});
