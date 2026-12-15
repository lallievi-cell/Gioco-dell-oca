import {play} from './balance.mjs';
import {newTelemetry,mergeTelemetry,pairedWins} from './balance-telemetry.mjs';
import {FEATHERS} from '../src/engine/content.ts';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const n=Number(process.argv[2]??200);
if(!Number.isInteger(n)||n<1||n>1000)throw Error('seeds 1..1000');
const seedPrefix='buildcraft-v1-heldout:';
const names=['Oche','Precisione','Doppi','Sigilli','Trappole','Rimbalzi','Materiali','Economia'];
const family=id=>Math.floor((Number(id.slice(1))-1)/10);
const policies={
 reference:{},
 affinity:{rankFeathers:(r,id)=>r.feathers.filter(x=>family(x)===family(id)).length},
 reserve10:{featherReserve:()=>10},
 reserve25:{featherReserve:()=>25},
 affinityReserve10:{rankFeathers:(r,id)=>r.feathers.filter(x=>family(x)===family(id)).length,featherReserve:()=>10}
};
const report={version:JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version,n,seedPrefix,pawn:'P01',ascension:0,limitations:['Only feather purchase ranking and/or minimum post-feather cash change; later shop purchases can spend that cash.','Families are catalog ID groups, not proof of actual synergy.','Trace activations are observational; not causal marginal score.','Same seeds per policy, trajectories can diverge; no new live rule.'],policies:{}};
const outcomes={};let errors=0;
for(const [policy,config] of Object.entries(policies)){
 const telemetry=newTelemetry(),samples=[],examples=[],cleared=Array(8).fill(0);
 let wins=0,valid=0;
 for(let i=0;i<n;i++){
  try{
   const x=play(seedPrefix+i,'mixed',{...config,faithful:true,telemetry:true});
   mergeTelemetry(telemetry,x.telemetry);
   valid++;wins+=Number(x.won);samples.push(x.won);
   for(let j=0;j<x.completed&&j<8;j++)cleared[j]++;
  }catch(e){samples.push(null);errors++;if(examples.length<5)examples.push({seed:i,error:String(e)});}
 }
 outcomes[policy]=samples;
 const feathers=FEATHERS.map(f=>{
  const t=telemetry.feathers[f.id]??{offered:0,bought:0,equippedTurns:0,activeTurns:0,effectTurns:0,growthTurns:0,capacityTurns:0,settlementTurns:0};
  return {id:f.id,name:f.name,rarity:f.rarity,family:names[family(f.id)],...t,pickRate:t.offered?t.bought/t.offered:null,effectRate:t.activeTurns?t.effectTurns/t.activeTurns:null};
 });
 const families=names.map(name=>{
  const list=feathers.filter(f=>f.family===name);
  return {name,...Object.fromEntries(['offered','bought','equippedTurns','activeTurns','effectTurns','growthTurns','capacityTurns','settlementTurns'].map(k=>[k,list.reduce((a,f)=>a+f[k],0)]))};
 });
 const paired=policy==='reference'?null:pairedWins(outcomes.reference,samples);
 report.policies[policy]={wins,valid,cleared,paired,telemetry,feathers,families,examples};
 console.log('BUILDCRAFT '+JSON.stringify({policy,wins,valid,n,cleared,paired,families,shopSpend:telemetry.shopSpend,forgeOperations:telemetry.forgeOperations,examples}));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/buildcraft-audit.json',JSON.stringify(report,null,2));if(errors)process.exitCode=1;
