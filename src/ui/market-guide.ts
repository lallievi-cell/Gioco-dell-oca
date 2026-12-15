import {merchandisePrice,pawnOf} from '../engine/run.ts';
import {featherSlots} from '../engine/pawns.ts';
import type {Run} from '../engine/run.ts';
export function renewalGuide(run:Run){
 if(run.phase!=='roundWon'||!run.shop)return null;
 const s=run.shop,cost=merchandisePrice(run,3)+s.rerolls;
 return {cost,nextCost:cost+1,balance:run.coins>=cost?run.coins-cost:null,feathers:s.feathers.length,seals:s.seals.length,talismans:(s.talismans??[]).length,forged:s.forged,freeSlots:featherSlots(pawnOf(run))-run.feathers.length};
}
