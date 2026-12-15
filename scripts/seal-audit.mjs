import {play} from './balance.mjs';
import {pairedWins} from './balance-telemetry.mjs';
import {upcomingRule,standardCell} from '../src/engine/run.ts';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const n=Number(process.argv[2]??200);if(!Number.isInteger(n)||n<1||n>1000)throw Error('seeds 1..1000');
const seedPrefix='seal-placement-v1-heldout:';
const near=(cells,target)=>[...cells].sort((a,b)=>Math.abs(a.position-target)-Math.abs(b.position-target))[0];
const active=(r,cells)=>upcomingRule(r)==='blackWax'&&cells.some(c=>c.position%2===1)?cells.filter(c=>c.position%2===1):cells;
const policies={reference:undefined,early:(r,id,c)=>near(c,8),late:(r,id,c)=>near(c,48),waxAware:(r,id,c)=>near(active(r,c),24),triggerAware:(r,id,c)=>{const a=active(r,c);if(id==='S05')return [...a].sort((x,y)=>{const count=p=>[p-1,p+1].filter(q=>standardCell(r,q)&&r.seals[q]!=='S05').length;return count(y.position)-count(x.position)||Math.abs(x.position-24)-Math.abs(y.position-24);})[0];return near(a,['S03','S07','S08','S09'].includes(id)?12:24);}};
const report={version:JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version,n,seedPrefix,limitations:['Only placement changes, not stock, seal selection or prices.','Fixed policies not optimal player tactics. Same seeds; trajectories diverge.','Trigger-aware heuristic uses early cells for pass effects and valid adjacency for magnets; no proof of superiority.'],policies:{}};
const outcomes={};let errors=0;
for(const [policy,chooseSealCell] of Object.entries(policies)){
 let wins=0,valid=0,placements=0,wax=0,sum=0;const samples=[],cleared=Array(8).fill(0),examples=[],bySeal={};
 const observeSeal=(r,id,p)=>{placements++;sum+=p;if(upcomingRule(r)==='blackWax'&&p%2===0)wax++;const t=bySeal[id]??={n:0,sum:0};t.n++;t.sum+=p;};
 for(let i=0;i<n;i++)try{const x=play(seedPrefix+i,'mixed',{faithful:true,chooseSealCell,observeSeal});valid++;wins+=Number(x.won);samples.push(x.won);for(let j=0;j<x.completed&&j<8;j++)cleared[j]++;}catch(e){errors++;samples.push(null);if(examples.length<5)examples.push({seed:i,error:String(e)});}
 outcomes[policy]=samples;const paired=policy==='reference'?null:pairedWins(outcomes.reference,samples);const result={wins,valid,n,cleared,paired,placements,wax,meanPosition:placements?sum/placements:null,bySeal,examples};report.policies[policy]=result;console.log('SEAL '+JSON.stringify({policy,...result}));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/seal-audit.json',JSON.stringify(report,null,2));if(errors)process.exitCode=1;
