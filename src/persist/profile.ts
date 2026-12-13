import {PAWNS,emptyMetrics} from '../engine/pawns.ts';
import type {PawnId,Metrics} from '../engine/pawns.ts';
import type {ChallengeId} from '../engine/modes.ts';
import type {Run} from '../engine/run.ts';
import type {StorageLike} from './save.ts';
const KEY='spirale63.profile.v1';
export type Profile=Readonly<{version:1;metrics:Metrics;finished:readonly string[];wins:number;bestRound:number;ascensions?:Readonly<Partial<Record<PawnId,number>>>;challenges?:Readonly<Partial<Record<ChallengeId,number>>>;dailyStarted?:readonly string[];dailyResults?:Readonly<Record<string,{rounds:number;score:string}>>;endlessBest?:{rounds:number;score:string};classicBest?:Readonly<Partial<Record<PawnId,{rounds:number;score:string}>>>}>;
export const newProfile=():Profile=>({version:1,metrics:emptyMetrics(),finished:[],wins:0,bestRound:0,ascensions:{}});
export function unlocked(profile:Profile,id:PawnId):boolean{const p=PAWNS.find(x=>x.id===id);return !!p&&(p.metric===null||profile.metrics[p.metric]>=p.goal);}
export function maxAscension(profile:Profile,id:PawnId):number{const n=profile.ascensions?.[id]??0;return Number.isInteger(n)?Math.max(0,Math.min(10,n)):0;}
export const challengesUnlocked=(p:Profile)=>p.wins>0||p.finished.length>=5;
export const dailyAvailable=(p:Profile,date:string)=>!p.dailyStarted?.includes(date);
export function markDaily(p:Profile,date:string):Profile{if(!dailyAvailable(p,date))throw Error('Tentativo giornaliero già iniziato');return {...p,dailyStarted:[...(p.dailyStarted??[]),date]};}
export function credit(profile:Profile,run:Run):Profile{
 const record={rounds:run.completed.length,score:run.completed.reduce((a,b)=>a+b,0n).toString()};
 const better=(old:typeof record|undefined,n:typeof record)=>!old||n.rounds>old.rounds||(n.rounds===old.rounds&&BigInt(n.score)>BigInt(old.score));
 if(run.mode==='endless'){return better(profile.endlessBest,record)?{...profile,endlessBest:record}:profile;}
 if(!['lost','won'].includes(run.phase))return profile;
 if(run.mode==='challenge'&&run.challengeId){return run.phase==='won'?{...profile,challenges:{...profile.challenges,[run.challengeId]:1}}:profile;}
 if(run.mode==='daily'&&run.dailyDate){return {...profile,dailyResults:{...profile.dailyResults,[run.dailyDate]:record}};}
 if(profile.finished.includes(run.seed))return profile;
 const m=run.metrics??emptyMetrics(),metrics={...profile.metrics};
 for(const k of Object.keys(metrics) as (keyof Metrics)[])metrics[k]+=m[k];
 const id=run.pawn??'P01',level=run.ascension??0,ascensions={...profile.ascensions};
 if(run.phase==='won'&&level===maxAscension(profile,id))ascensions[id]=Math.min(10,level+1);
 const classicBest={...profile.classicBest};if(better(classicBest[id],record))classicBest[id]=record;
 return {...profile,classicBest,ascensions,metrics,finished:[...profile.finished,run.seed],wins:profile.wins+(run.phase==='won'?1:0),bestRound:Math.max(profile.bestRound,run.completed.length)};
}
export function loadProfile(storage:StorageLike):Profile{
 try{const p=JSON.parse(storage.getItem(KEY)??'null');if(p?.version===1&&Array.isArray(p.finished)&&p.metrics&&Object.keys(emptyMetrics()).every(k=>Number.isSafeInteger(p.metrics[k])&&p.metrics[k]>=0)&&Number.isSafeInteger(p.wins)&&Number.isSafeInteger(p.bestRound))return p;}catch{}
 return newProfile();
}
export function saveProfile(storage:StorageLike,p:Profile){storage.setItem(KEY,JSON.stringify(p));}
