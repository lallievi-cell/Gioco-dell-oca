import {play} from './balance.mjs';
import {pairedWins,quantile} from './balance-telemetry.mjs';
import {PAWNS} from '../src/engine/pawns.ts';
import {exchangeGuide} from '../src/ui/exchange-guide.ts';
import {feather} from '../src/engine/content.ts';
import {mkdirSync,writeFileSync} from 'node:fs';
const pawn=process.argv[2],n=Number(process.argv[3]??100);if(!PAWNS.some(p=>p.id===pawn)||!Number.isInteger(n)||n<1||n>1000)throw Error('pawn and seeds 1..1000');
const seedPrefix='blow-balance-v1-heldout:';
const report={pawn,n,seedPrefix,limitations:['Levels 0,5,6,10 with same fresh seeds; one-die Soffio experiment.','Released classic rules, no hidden RNG. Six sampled roll tuples; agents are heuristic.','Active Baro and Galeotto choices in both arms. Both arms use context-aware exchange; only blowAware adds one Soffio per eligible turn, based on unordered live inventory.','100 seeds per cell: exploratory, not a basis for isolated nerfs.'],levels:{},errors:[]};
const rank=id=>({C:0,U:1,R:2,L:3})[feather(id).rarity];
function exchangePolicy(r){if(r.round<3)return null;let best=null,score=0;for(const incoming of r.shop.feathers)for(const x of exchangeGuide(r,incoming)){if(!x.valid||x.after<10||x.counter||x.capacityLost||['missing','blocked'].includes(x.incomingFit?.state))continue;const value=rank(incoming)-rank(x.outgoing)+2*(x.gained.length-x.lost.length)+(['missing','blocked'].includes(x.outgoingFit.state)?1:0);if(value>score){score=value;best={incoming,outgoing:x.outgoing};}}return best;}
for(const level of [0,5,6,10]){
 const outcomes={},data={};
 for(const name of ['standard','advanced']){
  let valid=0,wins=0,swaps=0,flips=0,rolls=0,blows=0;const samples=[],rounds=Array.from({length:8},()=>[]),failures={},bosses={};
  for(let i=0;i<n;i++)try{
   const x=play(seedPrefix+i,'mixed',{pawn,ascension:level,faithful:true,marketVersion:'guided-v1',pawnVersion:'galeotto-v1',bossVersion:'judge-act-v1',journeyVersion:'milestones-v1',pawnAware:true,galeottoAware:pawn==='P03',exchangePolicy,blowAware:name==='advanced',observeBlow:()=>blows++,observeExchange:()=>swaps++,observeBaro:()=>flips++});
   valid++;wins+=Number(x.won);rolls+=x.rolls;samples.push(x.won);for(const q of x.roundStats){rounds[q.round-1].push(q);if(q.round===8){const b=bosses[q.rule]??={reached:0,cleared:0};b.reached++;b.cleared+=Number(q.cleared);}}if(x.failure){const k=x.failure.round+':'+x.failure.cause;failures[k]=(failures[k]??0)+1;}
  }catch(e){samples.push(null);report.errors.push({level,name,seed:i,error:String(e)});}
  data[name]={valid,wins,swaps,flips,rolls,blows,rounds:rounds.map((a,i)=>({round:i+1,reached:a.length,cleared:a.filter(q=>q.cleared).length,medianCoins:quantile(a.map(q=>q.coins),.5),medianFeathers:quantile(a.map(q=>q.feathers),.5),medianRatioBps:quantile(a.map(q=>q.ratioBps),.5)})),failures,bosses};outcomes[name]=samples;
 }
 data.paired=pairedWins(outcomes.standard,outcomes.advanced);report.levels[level]=data;console.log('BLOW '+JSON.stringify({pawn,level,...data}));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/blow-'+pawn+'.json',JSON.stringify(report,null,2));if(report.errors.length)process.exitCode=1;
