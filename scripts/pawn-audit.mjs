import {play} from './balance.mjs';
import {pairedWins} from './balance-telemetry.mjs';
import {PAWNS} from '../src/engine/pawns.ts';
import {pawnGuide} from '../src/ui/pawn-guide.ts';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const n=Number(process.argv[2]??200);if(!Number.isInteger(n)||n<1||n>1000)throw Error('seeds 1..1000');
const seedPrefix='pawn-identity-v1-heldout:';
const policies=[...PAWNS.map(p=>({name:p.id,pawn:p.id,aware:true})),{name:'P02-no-flip',pawn:'P02',aware:false}];
const report={version:JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version,n,seedPrefix,limitations:['All use released thresholds, guided-v1 market and faithful preview.','Shared seeds do not imply identical trajectories.','Baro uses active flips; Galeotto uses released 12-turn rules and contract preference. Other pawns use common decisions and real passives.','Not human win rates or evidence of optimal builds.'],policies:{}};
const outcomes={};let errors=0;
for(const {name,pawn,aware} of policies){
 let wins=0,valid=0,flips=0,rolls=0,selected=0,preferred=0,feathers=0;const samples=[],cleared=Array(8).fill(0),examples=[],metrics={doubles:0,contracts:0,seals:0,resets:0,glass:0},failures={};
 const wanted=new Set(pawnGuide(pawn).feathers);
 for(let i=0;i<n;i++)try{const x=play(seedPrefix+i,'mixed',{pawn,faithful:true,telemetry:true,marketVersion:'guided-v1',pawnAware:aware,pawnVersion:'galeotto-v1',galeottoAware:pawn==='P03',observeBaro:()=>flips++});valid++;wins+=Number(x.won);samples.push(x.won);rolls+=x.rolls;selected+=x.selected;for(let j=0;j<x.completed&&j<8;j++)cleared[j]++;for(const k of Object.keys(metrics))metrics[k]+=x.metrics?.[k]??0;for(const id of x.equipped){feathers++;if(wanted.has(id))preferred++;}if(x.failure){const k=x.failure.round+':'+x.failure.cause;failures[k]=(failures[k]??0)+1;}}catch(e){errors++;samples.push(null);if(examples.length<5)examples.push({seed:i,error:String(e)});}
 outcomes[name]=samples;const paired=name==='P01'?null:pairedWins(outcomes[name==='P02-no-flip'?'P02':'P01'],samples);
 const result={wins,valid,n,cleared,paired,rolls,selected,flips,metrics,preferred,feathers,failures,examples};report.policies[name]=result;console.log('PAWN '+JSON.stringify({name,...result}));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/pawn-audit.json',JSON.stringify(report,null,2));if(errors)process.exitCode=1;
