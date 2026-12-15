import {play} from './balance.mjs';
import {pairedWins} from './balance-telemetry.mjs';
import {extraOffer} from './shop-variants.mjs';
import {rerollShop,merchandisePrice,pawnOf} from '../src/engine/run.ts';
import {featherSlots} from '../src/engine/pawns.ts';
import {feather} from '../src/engine/content.ts';
import {buildGuide} from '../src/ui/build-guide.ts';
import {mkdirSync,writeFileSync,readFileSync} from 'node:fs';
const n=Number(process.argv[2]??300);if(!Number.isInteger(n)||n<1||n>1000)throw Error('seeds 1..1000');
const seedPrefix='market-variety-v1-heldout:';
const policies=['reference','thirdRandom','thirdGuided','paidRenewal'];
const report={version:JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version,n,seedPrefix,limitations:['Guided variant uses actual versioned live generation; random variant uses simulation wrapper. Original two and other categories unchanged.','Guidance preserves sampled rarity and seeks curated links with owned feathers.','Paid renewal uses actual engine once per shop when no affordable linked offer and at least one free slot, only if at least 10 coins remain after fee.','All share seeds; heuristic agent is not a human or optimal solver.'],policies:{}};
const outcomes={};let errors=0;
for(const policy of policies){
 let wins=0,valid=0,shops=0,offers=0,linked=0,renewals=0,renewalSpend=0,bought=0;const samples=[],cleared=Array(8).fill(0),examples=[],rarities={C:0,U:0,R:0,L:0};
 const transformShop=r=>{
  if(policy==='thirdRandom')r=extraOffer(r,false);
  if(policy==='paidRenewal'&&r.feathers.length<featherSlots(pawnOf(r))&&r.feathers.length>0&&r.coins>=merchandisePrice(r,3)+r.shop.rerolls+10&&!r.shop.feathers.some(id=>r.coins>=merchandisePrice(r,feather(id).price)&&buildGuide(r,id).related.length>0)){
   const old=r.coins;r=rerollShop(r);renewals++;renewalSpend+=old-r.coins;
  }
  shops++;offers+=r.shop.feathers.length;
  for(const id of r.shop.feathers){rarities[feather(id).rarity]++;if(buildGuide(r,id).related.length)linked++;}
  return r;
 };
 for(let i=0;i<n;i++)try{const x=play(seedPrefix+i,'mixed',{faithful:true,telemetry:true,transformShop,marketVersion:policy==='thirdGuided'?'guided-v1':undefined});valid++;wins+=Number(x.won);samples.push(x.won);bought+=Object.values(x.telemetry.feathers).reduce((a,f)=>a+f.bought,0);for(let j=0;j<x.completed&&j<8;j++)cleared[j]++;}catch(e){errors++;samples.push(null);if(examples.length<5)examples.push({seed:i,error:String(e)});}
 outcomes[policy]=samples;const paired=policy==='reference'?null:pairedWins(outcomes.reference,samples);const result={wins,valid,n,cleared,paired,shops,offers,linked,bought,rarities,renewals,renewalSpend,examples};report.policies[policy]=result;console.log('MARKET '+JSON.stringify({policy,...result}));
}
mkdirSync('reports',{recursive:true});writeFileSync('reports/market-audit.json',JSON.stringify(report,null,2));if(errors)process.exitCode=1;
