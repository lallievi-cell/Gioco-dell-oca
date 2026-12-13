import {PAWNS,emptyMetrics} from '../engine/pawns.ts';
import type {PawnId,Metrics} from '../engine/pawns.ts';
import type {Run} from '../engine/run.ts';
import type {StorageLike} from './save.ts';
const KEY='spirale63.profile.v1';
export type Profile=Readonly<{version:1;metrics:Metrics;finished:readonly string[];wins:number;bestRound:number;ascensions?:Readonly<Partial<Record<PawnId,number>>>}>;
export const newProfile=():Profile=>({version:1,metrics:emptyMetrics(),finished:[],wins:0,bestRound:0,ascensions:{}});
export function unlocked(profile:Profile,id:PawnId):boolean{const p=PAWNS.find(x=>x.id===id);return !!p&&(p.metric===null||profile.metrics[p.metric]>=p.goal);}
export function maxAscension(profile:Profile,id:PawnId):number{const n=profile.ascensions?.[id]??0;return Number.isInteger(n)?Math.max(0,Math.min(10,n)):0;}
export function credit(profile:Profile,run:Run):Profile{
 if(!['lost','won'].includes(run.phase)||profile.finished.includes(run.seed))return profile;
 const m=run.metrics??emptyMetrics(),metrics={...profile.metrics};
 for(const k of Object.keys(metrics) as (keyof Metrics)[])metrics[k]+=m[k];
 const id=run.pawn??'P01',level=run.ascension??0,ascensions={...profile.ascensions};
 if(run.phase==='won'&&level===maxAscension(profile,id))ascensions[id]=Math.min(10,level+1);
 return {...profile,ascensions,metrics,finished:[...profile.finished,run.seed],wins:profile.wins+(run.phase==='won'?1:0),bestRound:Math.max(profile.bestRound,run.completed.length)};
}
export function loadProfile(storage:StorageLike):Profile{
 try{const p=JSON.parse(storage.getItem(KEY)??'null');if(p?.version===1&&Array.isArray(p.finished)&&p.metrics&&Object.keys(emptyMetrics()).every(k=>Number.isSafeInteger(p.metrics[k])&&p.metrics[k]>=0)&&Number.isSafeInteger(p.wins)&&Number.isSafeInteger(p.bestRound))return p;}catch{}
 return newProfile();
}
export function saveProfile(storage:StorageLike,p:Profile){storage.setItem(KEY,JSON.stringify(p));}
