import {play} from './balance.mjs';
import {pairedWins,quantile} from './balance-telemetry.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const n=Number(process.argv[2]??400);if(!Number.isInteger(n)||n<1||n>1500)throw Error('seeds 1..1500');
const seedPrefix='journey-progression-v1-heldout:';
const report={version:JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version,n,seedPrefix,limitations:['Classic Oca, released rules; paired same seeds.','Simulation-only threshold smoothing: VI 6000 instead of 6500, VII 9000 instead of 10500 at level 0. Final unchanged.','Compare simulated +3 before shop against versioned production payout; require identical win outcomes.','Conditional medians include survivor mix, not causal estimates.'],policies:{}};
const outcomes={};let errors=0;
for(const name of ['reference','smooth','milestones','combined','released']){
 const soften=name==='smooth'||name==='combined',support=name==='milestones'||name==='combined';
 const rounds=Array.from({length:8},()=>[]),samples=[],examples=[],failures={};let valid=0,wins=0,aid=0;
 const transformRoundStart=r=>soften&&(r.round===6||r.round===7)?{...r,target:r.round===6?6000n:9000n}:r;
 const transformShop=r=>{if(support&&(r.round===3||r.round===5)){aid+=3;return {...r,coins:r.coins+3};}return r;};
 for(let i=0;i<n;i++)try{const x=play(seedPrefix+i,'mixed',{faithful:true,marketVersion:'guided-v1',pawnVersion:'galeotto-v1',bossVersion:'judge-act-v1',journeyVersion:name==='released'?'milestones-v1':undefined,transformRoundStart,transformShop});valid++;wins+=Number(x.won);samples.push(x.won);for(const q of x.roundStats)rounds[q.round-1].push(q);if(x.failure){const k=x.failure.round+':'+x.failure.cause;failures[k]=(failures[k]??0)+1;}}catch(e){errors++;samples.push(null);if(examples.length<5)examples.push({seed:i,error:String(e)});}
 outcomes[name]=samples;
 const progression=rounds.map((a,i)=>({round:i+1,reached:a.length,cleared:a.filter(x=>x.cleared).length,medianRatioBps:quantile(a.map(x=>x.ratioBps),.5),medianRolls:quantile(a.map(x=>x.rolls),.5),medianCoins:quantile(a.map(x=>x.coins),.5),medianFeathers:quantile(a.map(x=>x.feathers),.5),medianSeals:quantile(a.map(x=>x.seals),.5),medianTalismans:quantile(a.map(x=>x.talismans),.5),medianSpecialDice:quantile(a.map(x=>x.specialDice),.5)}));
 const result={wins,valid,n,aid,progression,paired:name==='reference'?null:pairedWins(outcomes.reference,samples),failures,examples};report.policies[name]=result;console.log('JOURNEY '+JSON.stringify({name,...result}));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/journey-audit.json',JSON.stringify(report,null,2));if(errors||JSON.stringify(outcomes.milestones)!==JSON.stringify(outcomes.released))process.exitCode=1;
