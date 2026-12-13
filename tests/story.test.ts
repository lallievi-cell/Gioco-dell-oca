import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun} from '../src/engine/run.ts';
import {newProfile,credit} from '../src/persist/profile.ts';
import {PASSAGES,newStory,discover,readPassage,unread,loadStory,saveStory,contextual} from '../src/story/story.ts';
test('story catalog unique and deterministic, no game state changes',()=>{
 assert.equal(PASSAGES.length,31);assert.equal(new Set(PASSAGES.map(p=>p.id)).size,31);
 const r=newRun('story'),p=newProfile(),s=newStory(),before=structuredClone(r);
 const first=discover(s,r,p);assert.deepEqual(first.unlocked,['chapter-1','pawn-P01']);assert.equal(discover(first,r,p),first);assert.deepEqual(r,before);assert.equal(unread(first).length,2);
 const read=readPassage(first,'chapter-1');assert.equal(unread(read).length,1);assert.equal(readPassage(read,'victory'),read);
 assert.equal(discover(s,{...r,mode:'daily'},p),s);assert.equal(discover(s,{...r,mode:'challenge'},p),s);
});
test('loss milestones, chapters and victory are based on recorded classic progress',()=>{
 let p=newProfile(),s=newStory();
 for(let i=0;i<5;i++){const r={...newRun('loss'+i),phase:'lost' as const,round:3,completed:[600n,950n]};p=credit(p,r);s=discover(s,r,p);}
 for(const id of ['chapter-3','return-P01','loss-1','loss-3','loss-5'])assert.ok(s.unlocked.includes(id));
 assert.ok(!s.unlocked.includes('chapter-4'));assert.ok(!s.unlocked.includes('victory'));
 for(let i=0;i<2;i++){const r={...newRun('win'+i),phase:'won' as const,round:8,completed:Array(8).fill(600n)};p=credit(p,r);s=discover(s,r,p);assert.equal(contextual(s,r)?.id,'victory');}
 assert.ok(s.unlocked.includes('chapter-8'));assert.ok(s.unlocked.includes('victory-two'));
 assert.equal(contextual({...s,quiet:true},{...newRun('x'),phase:'won'}),undefined);
});
test('event unlocks and storage validation',()=>{
 const r=newRun('events'),p=newProfile(),s=discover(newStory(),{...r,metrics:{doubles:0,contracts:1,seals:1,resets:1,glass:1}},p);
 for(const id of ['event-contract','event-seal','event-reset','event-glass'])assert.ok(s.unlocked.includes(id));
 const m=new Map<string,string>(),storage={getItem:(k:string)=>m.get(k)??null,setItem:(k:string,v:string)=>{m.set(k,v)},removeItem:(k:string)=>{m.delete(k)}};
 const q={...readPassage(s,'chapter-1'),quiet:true};saveStory(storage,q);assert.deepEqual(loadStory(storage),q);
 storage.setItem('spirale63.story.v1',JSON.stringify({version:1,unlocked:['chapter-1','unknown','chapter-1'],read:['victory','chapter-1'],quiet:true}));
 assert.deepEqual(loadStory(storage),{version:1,unlocked:['chapter-1'],read:['chapter-1'],quiet:true});
 storage.setItem('spirale63.story.v1','invalid');assert.deepEqual(loadStory(storage),newStory());
});
