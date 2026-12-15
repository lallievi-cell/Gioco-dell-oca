// Observe committed engine state; never call the RNG or mutate the run.
export function newTelemetry(){return {turns:0,rolledDice:0,zeroScores:0,contractsAttempted:0,contractsSucceeded:0,gooseTriggers:0,bounces:0,secondaryMoves:0,physicalDistance:0,boardCoinNet:0,payoutCoins:0,prepCoinDelta:0,talismansUsed:0,shops:0,shopSpend:0,forgeOperations:0,sealsBought:0,talismansBought:0,events:{},diceCounts:{},materials:{},feathers:{}};}
const add=(map,key,n=1)=>{map[key]=(map[key]??0)+n;};
const relic=(t,id)=>t.feathers[id]??=( {offered:0,bought:0,equippedTurns:0,activeTurns:0,effectTurns:0,growthTurns:0,capacityTurns:0,settlementTurns:0});
function nonIdentity(e){if(!e.op||!e.amount)return false;const [n,d]=e.amount.split('/').map(BigInt);return e.op==='add'?n!==0n:n!==d;}
export function recordTurn(t,input,after,equipped){
 const r=after.last;if(!r||r.kind!=='done')throw Error('recordTurn requires settled turn');
 t.turns++;t.rolledDice+=input.roll.length;add(t.diceCounts,input.roll.length);
 if(r.score===0n)t.zeroScores++;
 t.gooseTriggers+=r.gooseCount;t.secondaryMoves+=r.secondary;t.physicalDistance+=r.distance;
 t.boardCoinNet+=r.coins-input.coins;t.payoutCoins+=after.coins-r.coins;
 if(input.contract){t.contractsAttempted++;if(r.events.some(e=>e.type==='contract'&&e.detail==='success'))t.contractsSucceeded++;}
 for(const e of r.events){add(t.events,e.type+(e.detail&&['land','contract','choice','teleport','cap'].includes(e.type)?':'+e.detail:''));if(e.type==='bounce')t.bounces++;}
 for(const die of input.roll)add(t.materials,die.material);
 const active=new Set(input.feathers??[]),effects=new Set(),growth=new Set(),settlement=new Set();
 for(const x of r.factorTrace??[])if(nonIdentity(x))effects.add(x.source);
 for(const x of r.relicTrace??[])if(x.points!=='0'||x.coins||x.valueMultiplier!=='1/1'||x.futureFactor||x.recover)effects.add(x.source);
 for(const x of r.growthTrace??[])if(x.increase>0)growth.add(x.source);
 for(const x of r.settlementTrace??[])settlement.add(x.source);
 for(const id of new Set(equipped??[])){
  const s=relic(t,id);s.equippedTurns++;
  if(!active.has(id))continue;s.activeTurns++;
  if(effects.has(id))s.effectTurns++;
  if(growth.has(id))s.growthTurns++;
  if(settlement.has(id))s.settlementTurns++;
  if(id==='F020'&&input.roll.length===3)s.capacityTurns++;
  // F048 also changes reset turns in the resolver, outside relicTrace.
  if(id==='F048'&&r.events.some(e=>e.type==='teleport'&&e.detail==='skeleton')&&!settlement.has(id))s.settlementTurns++;
 }
}
export function recordShop(t,before,after){
 t.shops++;t.shopSpend+=before.coins-after.coins;
 t.forgeOperations+=(after.forgeCount??0)-(before.forgeCount??0);
 t.sealsBought+=Object.keys(after.seals).length-Object.keys(before.seals).length;
 t.talismansBought+=(after.talismans??[]).length-(before.talismans??[]).length;
 for(const id of before.shop.feathers)relic(t,id).offered++;
 for(const id of after.feathers)if(!before.feathers.includes(id))relic(t,id).bought++;
}
export function mergeTelemetry(to,from){
 for(const [k,v] of Object.entries(from)){
  if(typeof v==='number')to[k]+=v;
  else if(k==='feathers'){for(const [id,s] of Object.entries(v)){const dest=relic(to,id);for(const [key,n] of Object.entries(s))dest[key]+=n;}}
  else for(const [key,n] of Object.entries(v))add(to[k],key,n);
 }
 return to;
}
export function roundSnapshot(r){
 return {round:r.round,score:r.score.toString(),target:r.target.toString(),ratioBps:(r.score*10000n/r.target).toString(),turns:r.turns,coins:r.coins,rule:r.rule,position:r.position,rolls:r.rollNumber??0,feathers:r.feathers.length,seals:Object.keys(r.seals).length,talismans:(r.talismans??[]).length,specialDice:Object.values(r.bag.dice).filter(d=>!d.loan&&!r.bag.destroyed.includes(d.id)&&d.material!=='wood').length,cleared:r.completed.length>=r.round};
}
export function quantile(values,p){if(!values.length)return null;const a=values.map(BigInt).sort((x,y)=>x<y?-1:x>y?1:0);return a[Math.floor((a.length-1)*p)].toString();}
export function pairedWins(base,mixed){
 if(base.length!==mixed.length)throw Error('paired sample size');
 let both=0,baseOnly=0,mixedOnly=0,neither=0,invalid=0;
 for(let i=0;i<base.length;i++){if(base[i]===null||mixed[i]===null){invalid++;continue;}if(base[i]&&mixed[i])both++;else if(base[i])baseOnly++;else if(mixed[i])mixedOnly++;else neither++;}
 const n=both+baseOnly+mixedOnly+neither;return {n,both,baseOnly,mixedOnly,neither,invalid,differencePp:n?100*(mixedOnly-baseOnly)/n:null};
}
