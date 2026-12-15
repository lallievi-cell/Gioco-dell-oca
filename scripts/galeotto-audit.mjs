import {play} from './balance.mjs';
import {pairedWins} from './balance-telemetry.mjs';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const n=Number(process.argv[2]??300);if(!Number.isInteger(n)||n<1||n>1000)throw Error('seeds 1..1000');
const seedPrefix='galeotto-tuning-v1-heldout:';
const policies=[
 {name:'referenceClassic',pawn:'P01'},
 {name:'current10',pawn:'P03'},
 {name:'contracts10',pawn:'P03',galeottoAware:true},
 {name:'contracts11',pawn:'P03',galeottoAware:true,galeottoTurnsBonus:1},
 {name:'contracts12',pawn:'P03',galeottoAware:true,galeottoTurnsBonus:2},
 {name:'released12',pawn:'P03',galeottoAware:true,pawnVersion:'galeotto-v1'},
 {name:'released12ordinary',pawn:'P03',pawnVersion:'galeotto-v1'}
];
const report={version:JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version,n,seedPrefix,limitations:['Compare simulated 12-turn configuration with the identical versioned live engine and with ordinary prison decisions.','Prison choice prefers contract for Galeotto, reflected in both preview and execution.','No claim of optimal play; common shop and selection heuristics.','Compare paired seeds to current10 and referenceClassic.'],policies:{}};
const outcomes={};let errors=0;
for(const {name,...config} of policies){
 let wins=0,valid=0,prisonContracts=0,prisonBails=0,attempted=0,succeeded=0,rolls=0,spend=0;
 const samples=[],cleared=Array(8).fill(0),examples=[];
 for(let i=0;i<n;i++)try{
 const x=play(seedPrefix+i,'mixed',{...config,faithful:true,telemetry:true,marketVersion:'guided-v1',observeEncounter:(r,o)=>{if(r.choice?.kind==='prison'){if(o==='contract')prisonContracts++;if(o==='bail')prisonBails++;}}});
 valid++;wins+=Number(x.won);samples.push(x.won);rolls+=x.rolls;attempted+=x.telemetry.contractsAttempted;succeeded+=x.telemetry.contractsSucceeded;spend+=x.telemetry.shopSpend;for(let j=0;j<x.completed&&j<8;j++)cleared[j]++;
 }catch(e){errors++;samples.push(null);if(examples.length<5)examples.push({seed:i,error:String(e)});}
 outcomes[name]=samples;const result={wins,valid,n,cleared,pairedClassic:name==='referenceClassic'?null:pairedWins(outcomes.referenceClassic,samples),pairedCurrent:outcomes.current10&&name!=='current10'?pairedWins(outcomes.current10,samples):null,prisonContracts,prisonBails,attempted,succeeded,rolls,spend,examples};
 report.policies[name]=result;console.log('GALEOTTO '+JSON.stringify({name,...result}));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/galeotto-audit.json',JSON.stringify(report,null,2));if(errors||JSON.stringify(outcomes.contracts12)!==JSON.stringify(outcomes.released12))process.exitCode=1;
