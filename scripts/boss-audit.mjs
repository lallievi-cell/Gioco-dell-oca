import {play} from './balance.mjs';
import {RULES} from '../src/engine/rules.ts';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const n=Number(process.argv[2]??600);if(!Number.isInteger(n)||n<1||n>2000)throw Error('seeds 1..2000');
const seedPrefix='boss-depth-v1-heldout:';
const report={version:JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version,n,seedPrefix,limitations:['Conditional clear rates among reached rounds, not causal difficulty estimates.','Rule placement and prior survivor build differ; compare within round when possible.','Heuristic classic agent with released guided market and pawn version.'],rules:{},errors:[]};
for(const x of [{key:'none'},...RULES])report.rules[x.key]={reached:0,cleared:0,byRound:{},failure:{}};
for(let i=0;i<n;i++)try{const x=play(seedPrefix+i,'mixed',{faithful:true,marketVersion:'guided-v1',pawnVersion:'galeotto-v1'});
 for(const q of x.roundStats){const d=report.rules[q.rule];d.reached++;d.cleared+=Number(q.cleared);const a=d.byRound[q.round]??={reached:0,cleared:0};a.reached++;a.cleared+=Number(q.cleared);}
 if(x.failure){const d=report.rules[x.failure.rule];d.failure[x.failure.cause]=(d.failure[x.failure.cause]??0)+1;}
}catch(e){report.errors.push({seed:i,error:String(e)});}
for(const [rule,d] of Object.entries(report.rules))console.log('BOSS '+JSON.stringify({rule,...d}));
mkdirSync('reports',{recursive:true});writeFileSync('reports/boss-audit.json',JSON.stringify(report,null,2));if(report.errors.length)process.exitCode=1;
