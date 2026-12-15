import {play} from './balance.mjs';
import {pairedWins} from './balance-telemetry.mjs';
import {FINAL_RULES} from '../src/engine/rules.ts';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const n=Number(process.argv[2]??300);if(!Number.isInteger(n)||n<1||n>1000)throw Error('seeds 1..1000');
const seedPrefix='final-two-act-v1-heldout:';
const report={version:JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version,n,seedPrefix,limitations:['Same seeds and earlier rule schedule; force one final rule for each paired arm.','Released version changes only Judge; full twoAct remains experimental.','Only final mechanics change; no threshold or stock adjustments.','Six-sample heuristic, not human or optimal win rates.'],bosses:{},errors:[]};
for(const finalRule of FINAL_RULES){
 const outcomes={},data={};
 for(const name of ['legacy','twoAct','released']){
  let valid=0,reached=0,wins=0;const samples=[],entrants=[],failures={};
  for(let i=0;i<n;i++)try{const x=play(seedPrefix+i,'mixed',{faithful:true,marketVersion:'guided-v1',pawnVersion:'galeotto-v1',finalRule,bossVersion:name==='twoAct'?'two-act-v1':name==='released'?'judge-act-v1':undefined});valid++;const entered=x.completed>=7;entrants.push(entered);if(entered){reached++;wins+=Number(x.won);if(x.failure)failures[x.failure.cause]=(failures[x.failure.cause]??0)+1;}samples.push(entered?x.won:null);}catch(e){samples.push(null);entrants.push(null);report.errors.push({finalRule,name,seed:i,error:String(e)});}
  data[name]={valid,reached,wins,failures};outcomes[name]={samples,entrants};
 }
 if(JSON.stringify(outcomes.legacy.entrants)!==JSON.stringify(outcomes.twoAct.entrants))report.errors.push({finalRule,error:'pre-final cohort changed'});
 const a=[],b=[];for(let i=0;i<n;i++)if(outcomes.legacy.entrants[i]===true&&outcomes.twoAct.entrants[i]===true){a.push(outcomes.legacy.samples[i]);b.push(outcomes.twoAct.samples[i]);}
 const expected=finalRule==='judge'?outcomes.twoAct:outcomes.legacy;if(JSON.stringify(expected)!==JSON.stringify(outcomes.released))report.errors.push({finalRule,error:'released policy parity mismatch'});
 data.pairedFinal=pairedWins(a,b);report.bosses[finalRule]=data;console.log('FINAL '+JSON.stringify({finalRule,...data}));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/final-phase-audit.json',JSON.stringify(report,null,2));if(report.errors.length)process.exitCode=1;
