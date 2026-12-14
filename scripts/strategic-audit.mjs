import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
import {play} from './balance.mjs';
import {newTelemetry,mergeTelemetry,quantile,pairedWins} from './balance-telemetry.mjs';
import {PAWNS} from '../src/engine/pawns.ts';
import {CHALLENGES} from '../src/engine/modes.ts';
const group=process.argv[2]??'pawns',n=Number(process.argv[3]??30);
if(!Number.isInteger(n)||n<1||n>1000)throw Error('seeds 1..1000');
const groups={pawns:PAWNS.map(p=>({id:p.id,pawn:p.id})),ascension:[3,6,10].map(ascension=>({id:'A'+ascension,ascension})),challenges1:CHALLENGES.slice(0,5).map(c=>({id:c.id,challenge:c.id,rounds:c.rounds})),challenges2:CHALLENGES.slice(5,10).map(c=>({id:c.id,challenge:c.id,rounds:c.rounds})),challenges3:CHALLENGES.slice(10).map(c=>({id:c.id,challenge:c.id,rounds:c.rounds})),exact:[{id:'P01-exact',pawn:'P01',exact:true}]};
if(!Object.hasOwn(groups,group))throw Error('unknown group');
const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
const report={version,group,seeds:n,seedPrefix:'strategic-v1:',policyVersion:'faithful-context-v1',limitations:['greedy shop; no blow, sell, reroll or post-roll manipulation except wild','R18 unknown suppression not modelled in preview','wild and later decisions use fixed policy','exact enumerates face indices only, not future turns'],scenarios:{}};
let errors=0;
for(const scenario of groups[group]){
 const policies={},outcomes={};
 for(const policy of ['baseline','mixed']){
  const telemetry=newTelemetry(),byRound=Array.from({length:scenario.rounds??8},()=>[]),failures={},samples=[],examples=[];
  let wins=0,valid=0;
  for(let i=0;i<n;i++){
   try{const x=play('strategic-v1:'+i,policy,{...scenario,faithful:true,telemetry:true});valid++;wins+=Number(x.won);samples.push(x.won);mergeTelemetry(telemetry,x.telemetry);
    for(const q of x.roundStats)byRound[q.round-1].push(q);
    if(x.failure){const k=x.failure.round+':'+x.failure.rule+':'+x.failure.cause;failures[k]=(failures[k]??0)+1;}
   }catch(e){errors++;samples.push(null);if(examples.length<8)examples.push({seed:i,error:String(e)});}
  }
  outcomes[policy]=samples;
  const rounds=byRound.map((a,i)=>({round:i+1,reached:a.length,cleared:a.filter(x=>x.cleared).length,conditionalClearPct:a.length?100*a.filter(x=>x.cleared).length/a.length:null,ratioBps:[.1,.5,.9].map(p=>quantile(a.map(x=>x.ratioBps),p))}));
  policies[policy]={wins,valid,errorCount:n-valid,winRate:100*wins/n,rounds,failures,telemetry,examples};
 }
 const paired=pairedWins(outcomes.baseline,outcomes.mixed);report.scenarios[scenario.id]={scenario,policies,paired};
 console.log('STRATEGIC '+JSON.stringify({id:scenario.id,base:policies.baseline.wins,mixed:policies.mixed.wins,n,errors:policies.baseline.errorCount+policies.mixed.errorCount,paired,baseRounds:policies.baseline.rounds,mixedRounds:policies.mixed.rounds,examples:[...policies.baseline.examples,...policies.mixed.examples]}));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/strategic-'+group+'.json',JSON.stringify(report,null,2));if(errors)process.exitCode=1;
