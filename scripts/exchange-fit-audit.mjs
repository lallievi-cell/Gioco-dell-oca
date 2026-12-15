import {play} from './balance.mjs';
import {pairedWins} from './balance-telemetry.mjs';
import {exchangeGuide} from '../src/ui/exchange-guide.ts';
import {feather} from '../src/engine/content.ts';
import {mkdirSync,writeFileSync} from 'node:fs';
const n=Number(process.argv[2]??300);if(!Number.isInteger(n)||n<1||n>1500)throw Error('seeds 1..1500');
const seedPrefix='exchange-fit-v1-heldout:',outcomes={},report={n,seedPrefix,limitations:['Fresh paired seeds; affinity reference vs compatibility filter.','Readiness is inventory-based, not exact probabilities or power prediction.','At most one exchange per shop, keep 10 Ducati, protect F020 and grown feathers.'],policies:{}};
let errors=0;
for(const name of ['affinity','context']){
 let valid=0,wins=0,swaps=0,netCost=0;const samples=[],cleared=Array(8).fill(0),examples=[];
 const rank=id=>({C:0,U:1,R:2,L:3})[feather(id).rarity];
 const exchangePolicy=r=>{
  if(r.round<3)return null;let best=null,score=0;
  for(const incoming of r.shop.feathers)for(const x of exchangeGuide(r,incoming)){
   if(!x.valid||x.after<10||x.counter||x.capacityLost)continue;
   if(name==='context'&&['missing','blocked'].includes(x.incomingFit?.state))continue;
   const value=rank(incoming)-rank(x.outgoing)+2*(x.gained.length-x.lost.length)+(name==='context'&&['missing','blocked'].includes(x.outgoingFit.state)?1:0);
   if(value>score){score=value;best={incoming,outgoing:x.outgoing};}
  }return best;
 };
 for(let i=0;i<n;i++)try{const x=play(seedPrefix+i,'mixed',{faithful:true,marketVersion:'guided-v1',pawnVersion:'galeotto-v1',bossVersion:'judge-act-v1',journeyVersion:'milestones-v1',exchangePolicy,observeExchange:(a,b)=>{swaps++;netCost+=a.coins-b.coins;}});valid++;wins+=Number(x.won);samples.push(x.won);for(let j=0;j<x.completed&&j<8;j++)cleared[j]++;}catch(e){errors++;samples.push(null);if(examples.length<5)examples.push({seed:i,error:String(e)});}
 outcomes[name]=samples;const result={wins,valid,n,swaps,netCost,cleared,paired:name==='affinity'?null:pairedWins(outcomes.affinity,samples),examples};report.policies[name]=result;console.log('FIT '+JSON.stringify({name,...result}));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/exchange-fit-audit.json',JSON.stringify(report,null,2));if(errors)process.exitCode=1;
