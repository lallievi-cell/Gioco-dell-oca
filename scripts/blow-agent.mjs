/** Compare one-die replacements with an unordered public inventory.
 * Candidate evaluation is hypothetical, not a draw or a claim of exact odds.
 * Never read RNG, peek at bag order, mutate state or call the real blow here. */
export function chooseBlowCandidate(run,evaluate){
 if(run.phase!=='prep'||run.blows<=0||run.prepBonus?.flint||run.prepBonus?.lock||run.prepBonus?.blew)return null;
 if(run.turns>5&&!run.contract&&run.position<45)return null;
 const tray=run.bag.tray;
 const pool=Object.keys(run.bag.dice).filter(id=>!run.bag.destroyed.includes(id)&&!tray.includes(id)).sort();
 if(!pool.length)return null;
 const initial=evaluate(run);
 if(!Number.isFinite(initial))return null;
 let best=null,margin=run.turns<=3?12:24;
 // Limit to eight deterministic, evenly spaced alternatives to bound audit cost.
 const sample=pool.length<=8?pool:Array.from({length:8},(_,i)=>pool[Math.floor(i*(pool.length-1)/7)]);
 for(const id of tray){
  let sum=0;
  for(const candidate of sample){
   const hypothetical={...run,bag:{...run.bag,tray:tray.map(x=>x===id?candidate:x)}};
   sum+=evaluate(hypothetical);
  }
  const gain=sum/sample.length-initial;
  if(gain>margin){margin=gain;best={id,gain,alternatives:sample.length};}
 }
 return best;
}
