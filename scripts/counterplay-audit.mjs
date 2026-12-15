import {play} from './balance.mjs';
import {pairedWins} from './balance-telemetry.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const n=Number(process.argv[2]??400);if(!Number.isInteger(n)||n<1||n>1000)throw Error('seeds 1..1000');
const seedPrefix='boss-counterplay-v1-heldout:';
const report={version:JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version,n,seedPrefix,limitations:['Only agent purchasing and using an existing Mantello changes. No hidden RNG, new items or modified rules.','Conditional rule clear rates are affected by survivor mix.','Heuristic policy is not optimal or a human win-rate estimate.'],policies:{}};
const outcomes={};let errors=0;
for(const name of ['reference','cloakAware']){
 let wins=0,valid=0,uses=0;const samples=[],cleared=Array(8).fill(0),examples=[],byRule={};
 const observeCloak=(r)=>{uses++;const d=byRule[r.rule]??={uses:0,reached:0,cleared:0};d.uses++;};
 for(let i=0;i<n;i++)try{const x=play(seedPrefix+i,'mixed',{faithful:true,marketVersion:'guided-v1',pawnVersion:'galeotto-v1',cloakPolicy:name==='cloakAware',observeCloak});valid++;wins+=Number(x.won);samples.push(x.won);for(let j=0;j<x.completed&&j<8;j++)cleared[j]++;for(const q of x.roundStats){const d=byRule[q.rule]??={uses:0,reached:0,cleared:0};d.reached++;d.cleared+=Number(q.cleared);}}catch(e){errors++;samples.push(null);if(examples.length<5)examples.push({seed:i,error:String(e)});}
 outcomes[name]=samples;const result={wins,valid,n,cleared,uses,byRule,paired:name==='reference'?null:pairedWins(outcomes.reference,samples),examples};report.policies[name]=result;console.log('COUNTER '+JSON.stringify({name,...result}));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/counterplay-audit.json',JSON.stringify(report,null,2));if(errors)process.exitCode=1;
