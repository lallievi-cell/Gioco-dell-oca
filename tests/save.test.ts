import {test} from 'node:test';
import assert from 'node:assert/strict';
import {newRun,startRoll,confirmRoll} from '../src/engine/run.ts';
import {encode,decode,save,load,clear} from '../src/persist/save.ts';
test('save exact BigInt and pending roll across reload',()=>{
 const r=newRun('save');const p=startRoll(r,r.bag.tray.slice(0,2));
 assert.deepEqual(decode(encode(p)),p);
 assert.deepEqual(confirmRoll(decode(encode(p))),confirmRoll(p));
});
test('two slots recover last valid save',()=>{
 const map=new Map<string,string>();const storage={getItem:(k:string)=>map.get(k)??null,setItem:(k:string,v:string)=>{map.set(k,v);},removeItem:(k:string)=>{map.delete(k);}};
 const r=newRun('a');save(storage,r);const next=newRun('b');save(storage,next);assert.deepEqual(load(storage),next);
 const key='spirale63.alpha.v1';map.set(key+'.'+map.get(key+'.active'),'bad');assert.deepEqual(load(storage),r);clear(storage);assert.equal(load(storage),null);
});
