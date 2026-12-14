import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {TARGETS} from '../src/engine/score.ts';
import {newRun,startRoll,chooseWild,confirmRoll,choose,nextRound,buyFeather,buySeal,forge,buyTalisman,useTalisman,selectionLimit,requiredDice,merchandisePrice,sealCost,talismanCapacity,standardCell} from '../src/engine/run.ts';
import {resolveTurn} from '../src/engine/turn.ts';
import {feather,seal,talisman} from '../src/engine/content.ts';
import {BOARD} from '../src/engine/board.ts';
import {assertBag} from '../src/engine/bag.ts';
const policies=['baseline','speed','precision','score','mixed'];
const curves={
 released:null,
 original:null,
 gradual:[600n,950n,1550n,2500n,4000n,6500n,10500n,18000n],
 moderate:[550n,900n,1650n,2800n,4800n,8500n,15000n,28000n]
};
const curveName=process.argv[3]??'released';
if(!Object.hasOwn(curves,curveName))throw Error('Unknown curve');
function withCurve(r){const c=curves[curveName];if(!c)return r;const n=c[r.round-1];return {...r,target:r.rule==='brokenSpiral'?(5n*n+3n)/4n:n};}
const priority=['F034','F074','F010','F020','F012','F073','F001','F002','F014','F078','F075','F021','F071','F080','F039','F040','F030','F022'];
const sealPriority=['S08','S09','S03','S07','S10','S12','S04','S01','S05','S06','S11','S02'];
const talPriority=['T03','T10','T14','T08','T09','T05'];
function options(r){const ids=r.bag.tray,out=[];function go(at,chosen){if(chosen.length&&(requiredDice(r)===0||requiredDice(r)===chosen.length))out.push(chosen);if(chosen.length===selectionLimit(r))return;for(let i=at;i<ids.length;i++)go(i+1,[...chosen,ids[i]]);}go(0,[]);if(!out.length)throw Error('no legal dice selection');return out;}
function pickChoice(c,r){if(c.kind==='gate')return 'enter';if(c.kind==='inn')return r.turns>=7&&r.score<r.target&&c.options.includes('factor')?'factor':c.options.includes('coins')&&r.turns>=9?'coins':'rest';if(c.kind==='prison')return r.coins>=5&&c.options.includes('bail')?'bail':'contract';return c.options.includes('advance')?'advance':c.options[0];}
function preview(r,ids,k){
 const roll=ids.map((id,i)=>{const d=r.bag.dice[id],index=(k*(i===0?1:i===1?5:3)+i*2)%6,face=d.faces[index],resolved=face==='wild'?Math.min(6,Math.max(1,63-r.position)):face==='goose'?3:face;const nums=d.faces.filter(x=>typeof x==='number');return {id,index,face,resolved,faces:d.faces,material:d.material,maximum:nums.length?Math.max(...nums):null,loan:d.loan};});
 const input={position:r.position,score:r.score,target:r.target,turns:r.turns-1,coins:r.coins,roundBonus:r.roundBonus,resets:r.resets,contract:r.contract,rule:r.rule,rollNumber:(r.rollNumber??0)+1,previousMovement:r.previousMovement,roll,feathers:r.feathers,seals:r.seals,counters:r.counters,usedMeridians:r.usedMeridians,previousEcho:r.previousEcho,talismanBonus:r.prepBonus};
 const choices=[];let out=resolveTurn(input,choices);while(out.kind==='choice'){choices.push(pickChoice(out.choice,r));out=resolveTurn(input,choices);}return out;
}
function select(r,policy){
 const opts=options(r);
 if(policy==='baseline')return opts.find(a=>a.length===Math.min(2,selectionLimit(r)))??opts[0];
 let best=opts[0],bestValue=-Infinity;
 for(const ids of opts){
  let value=0;
  // Six stratified face tuples, independent of all engine RNG streams.
  // This is a heuristic policy, not an optimal solver or exact expectation.
  for(let k=0;k<6;k++){
   const x=preview(r,ids,k),gap=63-r.position,progress=x.position-r.position;
   const need=Number(r.target-r.score>0n?r.target-r.score:1n),scoreRatio=Math.min(4,Number(x.score)/Math.max(1,need));
   const finish=x.entered?100:0,death=x.defeated?-1000:0,turnDelta=x.turns-(r.turns-1);
   const p=policy==='speed'?progress+finish+turnDelta*3:
     policy==='precision'?progress*.45+(gap<18?Math.max(0,18-Math.abs(63-x.position))*1.8:0)+finish+turnDelta*2:
     policy==='score'?scoreRatio*35+progress*.18+finish+turnDelta*3:
     scoreRatio*25+progress*.8+finish+turnDelta*4;
   value+=p+death;
  }
  if(value>bestValue){bestValue=value;best=ids;}
 }
 return best;
}
function shop(r){
 while(r.shop.feathers.length&&r.feathers.length<5){
  const ids=[...r.shop.feathers].sort((a,b)=>(priority.includes(a)?priority.indexOf(a):100)-(priority.includes(b)?priority.indexOf(b):100));
  const id=ids.find(x=>r.coins>=merchandisePrice(r,feather(x).price));if(!id)break;r=buyFeather(r,id);
 }
 const sid=[...r.shop.seals].sort((a,b)=>sealPriority.indexOf(a)-sealPriority.indexOf(b)).find(x=>r.coins>=sealCost(r,seal(x).price)+3);
 if(sid){const cell=BOARD.filter(t=>standardCell(r,t.position)&&!r.seals[t.position]).sort((a,b)=>Math.abs(a.position-24)-Math.abs(b.position-24))[0];if(cell)r=buySeal(r,sid,cell.position);}
 const tid=(r.shop.talismans??[]).find(id=>talPriority.includes(id)&&r.coins>=merchandisePrice(r,talisman(id).price));
 if(tid&&(r.talismans??[]).length<talismanCapacity(r))r=buyTalisman(r,tid);
 if(!r.shop.forged&&r.coins>=merchandisePrice(r,5)+4){
  const dice=Object.values(r.bag.dice).filter(d=>!d.loan&&!r.bag.destroyed.includes(d.id)&&d.material==='wood');
  const material=['lead','glass','brass','jade','ivory'].find(x=>r.shop.materialOffers.includes(x));
  if(dice.length&&material)r=forge(r,{kind:'material',id:dice[0].id,material});
 }
 return nextRound(r);
}
function prep(r){
 // Common simple consumable policy; no future RNG or lookahead at hidden bag order.
 for(const id of [...(r.talismans??[])]){
  if(r.rule==='emptyFair')break;
  const valid=id==='T03'&&r.turns<=5||id==='T10'&&r.score<r.target||id==='T14'&&r.blows<4||id==='T08'||id==='T09'&&r.contract||id==='T05'&&r.score<r.target&&!r.prepBonus?.blew;
  if(valid&&!r.prepBonus?.used?.includes(id))r=useTalisman(r,id);
 }return r;
}
export function play(seed,policy){
 let r=withCurve(newRun(seed,'P01',0,curveName==='released'?'gradual':'legacy')),commands=0,rolls=0,selected=0;
 const roundStats=[],equipped=new Set(),bosses=[];
 while(!['won','lost'].includes(r.phase)&&commands++<2500){
  if(r.phase==='prep'){r=prep(r);const ids=select(r,policy);rolls++;selected+=ids.length;r=startRoll(r,ids);}
  else if(r.phase==='adjust'){while(r.pending.unresolved.length)r=chooseWild(r,r.pending.unresolved[0],Math.min(6,Math.max(1,63-r.position)));r=confirmRoll(r);}
  else if(r.phase==='choice')r=choose(r,r.choice.id,pickChoice(r.choice,r));
  else if(r.phase==='roundWon'){roundStats.push({round:r.round,score:r.score.toString(),turns:r.turns,coins:r.coins,rule:r.rule});bosses.push(r.rule);r=withCurve(shop(r));r.feathers.forEach(id=>equipped.add(id));}
  assertBag(r.bag);
  if(r.coins<0||r.turns<0||r.turns>24||r.position<0||r.position>63||r.score<0n)throw Error('invalid run invariant');
 }
 if(commands>=2500)throw Error('command cap');
 roundStats.push({round:r.round,score:r.score.toString(),turns:r.turns,coins:r.coins,rule:r.rule});
 return {won:r.phase==='won',completed:r.completed.length,rolls,selected,roundStats,equipped:[...equipped],failure:r.phase==='won'?null:{round:r.round,rule:r.rule,cause:r.last?.defeated?'reaper':r.score<r.target?'threshold':'gate'}};
}
function quantile(values,p){if(!values.length)return null;const a=[...values].sort((x,y)=>x<y?-1:x>y?1:0);return String(a[Math.floor((a.length-1)*p)]);}
function interval(k,n){const p=k/n,z=1.96,d=1+z*z/n,m=(p+z*z/(2*n))/d,h=z*Math.sqrt((p*(1-p)+z*z/(4*n))/n)/d;return [Math.max(0,m-h),Math.min(1,m+h)].map(x=>Math.round(x*10000)/100);}
export function audit(n){
 const version=JSON.parse(readFileSync(new URL('../package.json',import.meta.url),'utf8')).version;
 const report={version,baselinePolicyVersion:'0.10',curve:curveName,targets:(curves[curveName]??TARGETS[curveName==='released'?'gradual':'legacy']).map(String),seedPrefix:'balance-v1:',seedsPerPolicy:n,pawn:'P01',ascension:0,preview:'six stratified tuples; not exact expectation',policies:{}};
 for(const policy of policies){
  const reached=Array(8).fill(0),cleared=Array(8).fill(0),byRound=Array.from({length:8},()=>[]),failures={},builds={},errors=[];
  let wins=0,rolls=0,selected=0,errorCount=0;
  for(let i=0;i<n;i++){
   try{const x=play('balance-v1:'+i,policy);wins+=Number(x.won);rolls+=x.rolls;selected+=x.selected;for(let j=0;j<8;j++){if(x.completed>=j)reached[j]++;if(x.completed>j)cleared[j]++;}for(const q of x.roundStats)byRound[q.round-1].push(q);if(x.failure){const k=x.failure.round+':'+x.failure.rule+':'+x.failure.cause;failures[k]=(failures[k]??0)+1;}for(const id of x.equipped)builds[id]=(builds[id]??0)+1;
   }catch(e){errorCount++;if(errors.length<10)errors.push({seed:i,error:String(e)});else if(errors.length===10)errors.push({error:'additional errors omitted'});}
  }
  const summary={wins,errorCount,validRuns:n-errorCount,winRate:100*wins/n,winCI95:interval(wins,n),reached,cleared,avgDice:rolls?selected/rolls:0,rounds:byRound.map((a,i)=>({round:i+1,scores:[.1,.5,.9].map(p=>quantile(a.map(x=>BigInt(x.score)),p)),turnsMedian:quantile(a.map(x=>x.turns),.5),coinsMedian:quantile(a.map(x=>x.coins),.5)})),failures,builds,errors};
  report.policies[policy]=summary;
  console.log('AUDIT '+JSON.stringify({curve:curveName,policy,n,wins,errorCount,validRuns:summary.validRuns,winRate:summary.winRate,winCI95:summary.winCI95,reached,cleared,avgDice:summary.avgDice,rounds:summary.rounds,failures,errors}));
 }
 return report;
}
const n=Number(process.argv[2]??250);
if(!Number.isInteger(n)||n<1||n>10000)throw Error('seeds must be 1..10000');
const result=audit(n);
mkdirSync('reports',{recursive:true});writeFileSync('reports/balance-'+curveName+'.json',JSON.stringify(result,null,2));
if(Object.values(result.policies).some(p=>p.errors.length))process.exitCode=1;
