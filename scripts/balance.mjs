import {writeFileSync,mkdirSync,readFileSync} from 'node:fs';
import {pathToFileURL} from 'node:url';
import {newTelemetry,recordTurn,recordShop,mergeTelemetry,roundSnapshot} from './balance-telemetry.mjs';
import {featherSlots} from '../src/engine/pawns.ts';
import {TARGETS} from '../src/engine/score.ts';
import {newRun,startRoll,chooseWild,confirmRoll,choose,nextRound,buyFeather,exchangeFeather,buySeal,forge,buyTalisman,useTalisman,selectionLimit,requiredDice,merchandisePrice,sealCost,talismanCapacity,standardCell,startChallenge,pawnOf,buildTurnInput,rollFaceAt,upcomingRule,useBlow} from '../src/engine/run.ts';
import {resolveTurn} from '../src/engine/turn.ts';
import {feather,seal,talisman} from '../src/engine/content.ts';
import {BOARD} from '../src/engine/board.ts';
import {assertBag} from '../src/engine/bag.ts';
import {chooseBaro,galeottoChoice} from './pawn-agent.mjs';
import {finalPattern} from '../src/engine/rules.ts';
import {chooseBlowCandidate} from './blow-agent.mjs';
const policies=['baseline','speed','precision','score','mixed'];
const curves={
 released:null,
 original:null,
 gradual:[600n,950n,1550n,2500n,4000n,6500n,10500n,18000n],
 moderate:[550n,900n,1650n,2800n,4800n,8500n,15000n,28000n]
};
const isCli=!!process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href;
const curveName=isCli?(process.argv[3]??'released'):'released';
if(!Object.hasOwn(curves,curveName))throw Error('Unknown curve');
function withCurve(r){const c=curves[curveName];if(!c)return r;const n=c[r.round-1];return {...r,target:r.rule==='brokenSpiral'?(5n*n+3n)/4n:n};}
const priority=['F034','F074','F010','F020','F012','F073','F001','F002','F014','F078','F075','F021','F071','F080','F039','F040','F030','F022'];
const sealPriority=['S08','S09','S03','S07','S10','S12','S04','S01','S05','S06','S11','S02'];
const talPriority=['T03','T10','T14','T08','T09','T05'];
function options(r){const ids=r.bag.tray,out=[];function go(at,chosen){if(chosen.length&&(requiredDice(r)===0||requiredDice(r)===chosen.length))out.push(chosen);if(chosen.length===selectionLimit(r))return;for(let i=at;i<ids.length;i++)go(i+1,[...chosen,ids[i]]);}go(0,[]);if(!out.length)throw Error('no legal dice selection');return out;}
function pickChoice(c,r){if(c.kind==='gate')return 'enter';if(c.kind==='inn')return r.turns>=7&&r.score<r.target&&c.options.includes('factor')?'factor':c.options.includes('coins')&&r.turns>=9?'coins':'rest';if(c.kind==='prison')return r.coins>=5&&c.options.includes('bail')?'bail':'contract';return c.options.includes('advance')?'advance':c.options[0];}
function preview(r,ids,k,faithful=false,indices=null,config={}){
 const roll=ids.map((id,i)=>{const d=r.bag.dice[id],index=faithful&&r.prepBonus?.lock?.id===id?r.prepBonus.lock.index:indices?indices[i]:(k*(i===0?1:i===1?5:3)+i*2)%6,face=d.faces[index],resolved=face==='wild'?Math.min(6,Math.max(1,63-r.position)):face==='goose'?3:face;const nums=d.faces.filter(x=>typeof x==='number');return {id,index,face,resolved,faces:d.faces,material:d.material,maximum:nums.length?Math.max(...nums):null,loan:d.loan};});
 let input={position:r.position,score:r.score,target:r.target,turns:r.turns-1,coins:r.coins,roundBonus:r.roundBonus,resets:r.resets,contract:r.contract,rule:r.rule,rollNumber:(r.rollNumber??0)+1,previousMovement:r.previousMovement,roll,feathers:r.feathers,seals:r.seals,counters:r.counters,usedMeridians:r.usedMeridians,previousEcho:r.previousEcho,talismanBonus:r.prepBonus};
 if(faithful)input=buildTurnInput(r,roll.map(x=>({...rollFaceAt(r,x.id,x.index),resolved:x.resolved})));
 // R18 suppression is unknown before the roll; use equipped feathers, not hidden RNG.
 const choices=[];let out=resolveTurn(input,choices);while(out.kind==='choice'){choices.push(config.galeottoAware?galeottoChoice(r,out.choice,pickChoice(out.choice,r)):pickChoice(out.choice,r));out=resolveTurn(input,choices);}return out;
}
function selectionEvaluation(r,policy,config={}){
 const opts=options(r).filter(ids=>!config.faithful||!r.prepBonus?.lock||ids.includes(r.prepBonus.lock.id));if(!opts.length)throw Error('no legal selection for lock');
 if(policy==='baseline')return {ids:opts.find(a=>a.length===Math.min(2,selectionLimit(r)))??opts[0],value:0};
 let best=opts[0],bestValue=-Infinity;
 for(const ids of opts){
  let value=0;
  // Six stratified face tuples, independent of all engine RNG streams.
  // This is a heuristic policy, not an optimal solver or exact expectation.
  const samples=config.exact?6**ids.filter(id=>r.prepBonus?.lock?.id!==id).length:6;
  for(let k=0;k<samples;k++){
   let q=k;const indices=config.exact?ids.map(id=>{if(r.prepBonus?.lock?.id===id)return r.prepBonus.lock.index;const face=q%6;q=Math.floor(q/6);return face;}):null;
   const x=preview(r,ids,k,!!config.faithful,indices,config),gap=63-r.position,progress=x.position-r.position;
   const need=Number(r.target-r.score>0n?r.target-r.score:1n),scoreRatio=Math.min(4,Number(x.score)/Math.max(1,need));
   const finish=x.entered?100:0,death=x.defeated?-1000:0,turnDelta=x.turns-(r.turns-1);
   const p=policy==='speed'?progress+finish+turnDelta*3:
     policy==='precision'?progress*.45+(gap<18?Math.max(0,18-Math.abs(63-x.position))*1.8:0)+finish+turnDelta*2:
     policy==='score'?scoreRatio*35+progress*.18+finish+turnDelta*3:
     scoreRatio*25+progress*.8+finish+turnDelta*4;
   value+=p+death;
  }
  if(config.exact)value/=samples;
  if(value>bestValue){bestValue=value;best=ids;}
 }
 return {ids:best,value:bestValue};
}
function select(r,policy,config={}){return selectionEvaluation(r,policy,config).ids;}
function shop(r,telemetry,config={}){
 if(config.transformShop)r=config.transformShop(r);
 const before=r;
 while(r.shop.feathers.length&&r.feathers.length<(config.faithful?featherSlots(pawnOf(r)):5)){
  const ids=[...r.shop.feathers].sort((a,b)=>(priority.includes(a)?priority.indexOf(a):100)-(priority.includes(b)?priority.indexOf(b):100));
  if(config.rankFeathers)ids.sort((a,b)=>config.rankFeathers(r,b)-config.rankFeathers(r,a));
  const id=ids.find(x=>r.coins>=merchandisePrice(r,feather(x).price)+(config.featherReserve?.(r,x)??0));if(!id)break;r=buyFeather(r,id);
 }
 if(config.exchangePolicy&&r.feathers.length===featherSlots(pawnOf(r))){const pair=config.exchangePolicy(r);if(pair){const previous=r;r=exchangeFeather(r,pair.outgoing,pair.incoming);config.observeExchange?.(previous,r,pair);}}
 const sid=[...r.shop.seals].sort((a,b)=>sealPriority.indexOf(a)-sealPriority.indexOf(b)).find(x=>r.coins>=sealCost(r,seal(x).price)+3);
 if(sid){const cells=BOARD.filter(t=>standardCell(r,t.position)&&!r.seals[t.position]).sort((a,b)=>Math.abs(a.position-24)-Math.abs(b.position-24));const cell=config.chooseSealCell?config.chooseSealCell(r,sid,cells):cells[0];if(cell){if(!cells.includes(cell))throw Error('invalid simulated seal cell');config.observeSeal?.(r,sid,cell.position);r=buySeal(r,sid,cell.position);}}
 const tid=(r.shop.talismans??[]).find(id=>(talPriority.includes(id)||config.cloakPolicy&&id==='T11'&&['silence','inquisitor','blackWax','chimes','highWater','brokenSpiral','judge','lastPrint'].includes(upcomingRule(r)))&&r.coins>=merchandisePrice(r,talisman(id).price));
 if(tid&&(r.talismans??[]).length<talismanCapacity(r))r=buyTalisman(r,tid);
 if(!r.shop.forged&&(!config.faithful||r.challengeId!=='C13'||!(r.forgeCount??0))&&r.coins>=merchandisePrice(r,5)+4){
  const dice=Object.values(r.bag.dice).filter(d=>!d.loan&&!r.bag.destroyed.includes(d.id)&&d.material==='wood');
  const material=['lead','glass','brass','jade','ivory'].find(x=>r.shop.materialOffers.includes(x));
  if(dice.length&&material)r=forge(r,{kind:'material',id:dice[0].id,material});
 }
 if(telemetry)recordShop(telemetry,before,r);
 return applyStartingTurns(nextRound(r),config);
}
function prep(r,config={}){
 // Common simple consumable policy; no future RNG or lookahead at hidden bag order.
 for(const id of [...(r.talismans??[])]){
  if(r.rule==='emptyFair')break;
  const useCloak=id==='T11'&&config.cloakPolicy&&(['chimes','brokenSpiral'].includes(r.rule)?((r.rollNumber??0)+1)%3===0:r.rule==='judge'?finalPattern('judge',(r.rollNumber??0)+1,r.bossVersion).judgeNoBase:r.rule==='blackWax'?Object.keys(r.seals).some(p=>Number(p)%2===0):['silence','inquisitor','highWater','lastPrint'].includes(r.rule)&&r.turns<=5);
  const valid=useCloak||id==='T03'&&r.turns<=5||id==='T10'&&r.score<r.target||id==='T14'&&r.blows<4||id==='T08'||id==='T09'&&r.contract||id==='T05'&&r.score<r.target&&!r.prepBonus?.blew;
  if(valid&&!r.prepBonus?.used?.includes(id)){const before=r;r=useTalisman(r,id);if(id==='T11')config.observeCloak?.(before,r);}
 }return r;
}
function applyStartingTurns(r,config){const bonus=config.galeottoTurnsBonus??0;if(!Number.isInteger(bonus)||bonus<0||bonus>2||(bonus&&r.pawnVersion))throw Error('invalid experiment bonus');return bonus&&pawnOf(r)==='P03'&&!r.challengeId?{...r,turns:r.turns+bonus}:r;}
export function play(seed,policy,config={}){
 let r=withCurve(config.challenge?startChallenge(seed,config.challenge):newRun(seed,config.pawn??'P01',config.ascension??0,curveName==='released'?'gradual':'legacy',config.marketVersion,config.pawnVersion,config.bossVersion,config.journeyVersion)),commands=0,rolls=0,selected=0;
 if(config.finalRule){if(config.challenge||!['reaper','brokenSpiral','judge','lastPrint'].includes(config.finalRule))throw Error('invalid experimental final');r={...r,ruleSchedule:[...r.ruleSchedule.slice(0,7),config.finalRule],...(config.bossVersion?{bossVersion:config.bossVersion}:{})};}
 r=applyStartingTurns(r,config);
 if(config.transformRoundStart)r=config.transformRoundStart(r);
 const telemetry=config.telemetry?newTelemetry():null;
 const roundStats=[],equipped=new Set(r.feathers),bosses=[];
 while(!['won','lost'].includes(r.phase)&&commands++<2500){
  const before=r;
  if(r.phase==='prep'){r=prep(r,config);if(telemetry){telemetry.prepCoinDelta+=r.coins-before.coins;telemetry.talismansUsed+=Math.max(0,(before.talismans??[]).length-(r.talismans??[]).length);}if(config.blowAware&&policy!=='baseline'){const candidate=chooseBlowCandidate(r,x=>selectionEvaluation(x,policy,config).value);if(candidate){const previous=r;r=useBlow(r,[candidate.id]);config.observeBlow?.(previous,r,candidate);}}const ids=select(r,policy,config);rolls++;selected+=ids.length;r=startRoll(r,ids);}
  else if(r.phase==='adjust'){while(r.pending.unresolved.length)r=chooseWild(r,r.pending.unresolved[0],Math.min(6,Math.max(1,63-r.position)));if(config.pawnAware){const beforeBaro=r;r=chooseBaro(r);if(r!==beforeBaro)config.observeBaro?.(beforeBaro,r);}r=confirmRoll(r);}
  else if(r.phase==='choice'){const ordinary=pickChoice(r.choice,r),suggested=config.galeottoAware?galeottoChoice(r,r.choice,ordinary):ordinary;const option=config.chooseEncounter?.(r,suggested)??suggested;config.observeEncounter?.(r,option);r=choose(r,r.choice.id,option);}
  else if(r.phase==='roundWon'){roundStats.push(roundSnapshot(r));bosses.push(r.rule);r=withCurve(shop(r,telemetry,config));if(config.transformRoundStart)r=config.transformRoundStart(r);r.feathers.forEach(id=>equipped.add(id));}
  if(telemetry&&r.last&&r.last!==before.last&&before.pending)recordTurn(telemetry,before.pending.input,r,before.feathers);
  assertBag(r.bag);
  if(r.coins<0||r.turns<0||r.turns>24||r.position<0||r.position>63||r.score<0n)throw Error('invalid run invariant');
 }
 if(commands>=2500)throw Error('command cap');
 roundStats.push(roundSnapshot(r));
 return {telemetry,metrics:r.metrics,won:r.phase==='won',completed:r.completed.length,rolls,selected,roundStats,equipped:[...equipped],failure:r.phase==='won'?null:{round:r.round,rule:r.rule,cause:r.last?.defeated?'reaper':r.score<r.target?'threshold':'gate'}};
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
if(process.argv[1]&&import.meta.url===pathToFileURL(process.argv[1]).href){
 const n=Number(process.argv[2]??250);
 if(!Number.isInteger(n)||n<1||n>10000)throw Error('seeds must be 1..10000');
 const result=audit(n);
 mkdirSync('reports',{recursive:true});writeFileSync('reports/balance-'+curveName+'.json',JSON.stringify(result,null,2));
 if(Object.values(result.policies).some(p=>p.errors.length))process.exitCode=1;
}
