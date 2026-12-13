import type {Run} from '../engine/run.ts';
import {assertBag} from '../engine/bag.ts';
const KEY='spirale63.alpha.v1';
export type StorageLike=Pick<Storage,'getItem'|'setItem'|'removeItem'>;
function checksum(s:string){let h=2166136261;for(let i=0;i<s.length;i++)h=Math.imul(h^s.charCodeAt(i),16777619)>>>0;return h.toString(16);}
export function encode(run:Run):string{
 const payload=JSON.stringify(run,(_,v)=>typeof v==='bigint'?{$bigint:v.toString()}:v);
 return JSON.stringify({version:1,payload,checksum:checksum(payload)});
}
export function decode(raw:string):Run{
 const e=JSON.parse(raw);
 if(e.version!==1||typeof e.payload!=='string'||checksum(e.payload)!==e.checksum)throw Error('save invalid');
 const r=JSON.parse(e.payload,(_,v)=>v&&typeof v==='object'&&Object.keys(v).length===1&&typeof v.$bigint==='string'&&/^-?\d+$/.test(v.$bigint)?BigInt(v.$bigint):v) as Run;
 if(!r||typeof r.seed!=='string'||!['prep','adjust','choice','roundWon','won','lost'].includes(r.phase)||typeof r.score!=='bigint'||typeof r.target!=='bigint'||r.score<0n||r.target<=0n||!Number.isInteger(r.round)||r.round<1||r.round>(r.mode==='endless'?1000:8)||!Number.isInteger(r.position)||r.position<0||r.position>63||!Number.isInteger(r.turns)||r.turns<0||r.turns>24||!Array.isArray(r.feathers)||!r.seals||!r.rng||(r.phase==='adjust'||r.phase==='choice')&&!r.pending||r.phase==='choice'&&!r.choice||r.phase==='roundWon'&&!r.shop)throw Error('invalid state');
 assertBag(r.bag);return r;
}
export function save(storage:StorageLike,run:Run){
 const active=storage.getItem(KEY+'.active')==='a'?'a':'b',next=active==='a'?'b':'a';
 storage.setItem(KEY+'.'+next,encode(run));storage.setItem(KEY+'.active',next);
}
export function load(storage:StorageLike):Run|null{
 const active=storage.getItem(KEY+'.active')==='a'?'a':'b';
 for(const key of [active,active==='a'?'b':'a']){const raw=storage.getItem(KEY+'.'+key);if(raw)try{return decode(raw);}catch{}}
 return null;
}
export function clear(storage:StorageLike){for(const k of ['active','a','b'])storage.removeItem(KEY+'.'+k);}
