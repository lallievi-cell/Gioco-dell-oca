import {play} from './balance.mjs';
import {forecastChoices} from '../src/engine/choice-forecast.ts';
import {marginalOverkill} from '../src/engine/garden-risk.ts';
import {pairedWins} from './balance-telemetry.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const n=Number(process.argv[2]??100);if(!Number.isInteger(n)||n<1||n>1000)throw Error('seeds 1..1000');
const strategies=['reference','inn-rest','inn-invest','prison-contract','gate-overkill','gate-marginal'];
const seedPrefix=process.argv[3]??'risk-v2-heldout:';
const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
const report={version,seeds:n,seedPrefix,selectionPolicy:'mixed',pawn:'P01',ascension:0,limitations:['Only one encounter policy changed at a time; trajectories diverge after choices.','All comparisons use same seeds, not independent samples.','Greedy shop and sampled die selection; conditional branches stop at next decision.','No causal claim from observational option statistics.'],strategies:{}};
const outcomes={};let errors=0;
for(const strategy of strategies){
 const choices={},samples=[],examples=[];let wins=0,cleared=0,valid=0,risked=new Set();
 const chooseEncounter=(r,reference)=>{
  const kind=r.choice.kind,options=r.choice.options;
  if(kind==='inn'&&strategy==='inn-rest')return 'rest';
  if(kind==='inn'&&strategy==='inn-invest'){
   const f=forecastChoices(r).find(x=>x.option==='factor');
   if(f?.kind==='done'&&!f.lost&&f.turns>=3&&f.total<r.target)return 'factor';
   return 'rest';
  }
  if(kind==='prison'&&strategy==='prison-contract')return 'contract';
  if(kind==='gate'&&strategy==='gate-marginal'){
   if(marginalOverkill(r,forecastChoices(r),risked.has(r.round))){risked.add(r.round);return 'overkill';}
   return 'enter';
  }
  if(kind==='gate'&&strategy==='gate-overkill'){
   // An explicit experimental policy, not a balance change or optimal play.
   // Risk another journey only with four rolls remaining, a non-losing
   // immediate outcome, and more score than entering now.
   const f=forecastChoices(r),bounce=f.find(x=>x.option==='overkill'),entry=f.find(x=>x.option==='enter');
   if(bounce?.kind==='done'&&entry?.kind==='done'&&!bounce.lost&&bounce.turns>=4&&bounce.points>entry.points)return 'overkill';
  }
  return options.includes(reference)?reference:options[0];
 };
 const observeEncounter=(r,option)=>{
  for(const f of forecastChoices(r)){
   const key=r.choice.kind+':'+f.option,row=choices[key]??={offered:0,chosen:0,conditional:0,immediateLoss:0,settled:0,pointsSum:0n,rollsSum:0,coinsSum:0,payoutSum:0};
   row.offered++;if(f.option===option)row.chosen++;
   if(f.kind==='choice'){row.conditional++;continue;}
   row.settled++;if(f.lost)row.immediateLoss++;row.pointsSum+=f.points;row.rollsSum+=f.turns;row.coinsSum+=f.coins;row.payoutSum+=f.payout;
  }
 };
 for(let i=0;i<n;i++){try{risked=new Set();const x=play(seedPrefix+i,'mixed',{faithful:true,chooseEncounter,observeEncounter});samples.push(x.won);wins+=Number(x.won);cleared+=x.completed;valid++;}catch(e){errors++;samples.push(null);if(examples.length<5)examples.push({seed:i,error:String(e)});}}
 outcomes[strategy]=samples;
 const result={wins,valid,errorCount:n-valid,winRate:100*wins/n,meanCleared:valid?cleared/valid:null,paired:strategy==='reference'?null:pairedWins(outcomes.reference,samples),choices,examples};
 report.strategies[strategy]=result;
 console.log('RISK '+JSON.stringify({strategy,wins,valid,n,meanCleared:result.meanCleared,paired:result.paired,choices:Object.fromEntries(Object.entries(choices).map(([k,v])=>[k,{offered:v.offered,chosen:v.chosen,conditional:v.conditional,immediateLoss:v.immediateLoss}])),examples}));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/risk-audit.json',JSON.stringify(report,(_k,v)=>typeof v==='bigint'?String(v):v,2));if(errors)process.exitCode=1;
