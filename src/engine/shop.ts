import {bounded} from './rng.ts';
import type {RngState} from './rng.ts';
import {FEATHERS,SEALS,TALISMANS} from './content.ts';
import type {FeatherId,SealId,TalismanId} from './content.ts';
import type {Face,Material} from './bag.ts';
export type Shop=Readonly<{feathers:readonly FeatherId[];seals:readonly SealId[];talismans?:readonly TalismanId[];faceOffers:readonly Face[];materialOffers:readonly Material[];forged:boolean;rerolls:number}>;
export function stock(rng:RngState,owned:readonly FeatherId[],retired:readonly FeatherId[],rerolls=0,forged=false){
  let state=rng;
  function pick<T>(pool:readonly T[],count:number):T[]{
    const available=[...pool],out:T[]=[];
    while(available.length&&out.length<count){const r=bounded(state,available.length);state=r.state;out.push(available.splice(r.value,1)[0]);}return out;
  }
  const pool=FEATHERS.filter(f=>!owned.includes(f.id)&&!retired.includes(f.id));
  const weights={C:55,U:30,R:13,L:2};
  const offers:FeatherId[]=[];
  for(let i=0;i<2&&pool.length;i++){
    const rarities=(['C','U','R','L'] as const).filter(k=>pool.some(f=>f.rarity===k));
    const total=rarities.reduce((s,k)=>s+weights[k],0),r=bounded(state,total);state=r.state;
    let v=r.value;let rarity=rarities[0];for(const k of rarities){rarity=k;if(v<weights[k])break;v-=weights[k];}
    const matching=pool.filter(f=>f.rarity===rarity);
    const chosen=pick(matching,1)[0];offers.push(chosen.id);pool.splice(pool.indexOf(chosen),1);
  }
  const sealPool=SEALS.map(x=>x.id),sealOffers:SealId[]=[];
  while(sealPool.length&&sealOffers.length<1){
    const weights=sealPool.map(id=>id==='S06'||id==='S07'?1:2);
    const x=bounded(state,weights.reduce((a,b)=>a+b,0));state=x.state;let v=x.value,i=0;
    for(;i<weights.length-1;i++){if(v<weights[i])break;v-=weights[i];}
    sealOffers.push(sealPool.splice(i,1)[0]);
  }
  const shop:Shop={feathers:offers,seals:sealOffers,talismans:pick(TALISMANS.map(x=>x.id),1),faceOffers:pick<Face>([-4,-3,-2,0,1,2,3,4,5,6,8,9,'goose','wild','2x'],3),materialOffers:pick<Material>(['wood','brass','glass','lead','ivory','jade'],3),forged,rerolls};
  return {shop,state};
}
