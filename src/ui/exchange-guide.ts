import {feather} from '../engine/content.ts';
import type {FeatherId} from '../engine/content.ts';
import {linkedFeathers} from '../engine/feather-links.ts';
import {exchangeFeather,merchandisePrice} from '../engine/run.ts';
import type {Run} from '../engine/run.ts';
/** Preview all affordable exchanges via the same immutable engine transaction. */
export function exchangeGuide(r:Run,incoming:FeatherId){
 if(r.phase!=='roundWon'||!r.shop?.feathers.includes(incoming)||r.feathers.includes(incoming)||r.retired.includes(incoming))return [];
 const price=merchandisePrice(r,feather(incoming).price);
 return r.feathers.map(outgoing=>{
 const refund=Math.floor(feather(outgoing).price/2),after=r.coins+refund-price,remaining=r.feathers.filter(id=>id!==outgoing);
 const lost=linkedFeathers(outgoing,remaining),gained=linkedFeathers(incoming,remaining);
 let valid=false;if(after>=0){try{exchangeFeather(r,outgoing,incoming);valid=true;}catch{/* Engine validates offer and slots. */}}
 return {outgoing,price,refund,after,valid,lost,gained,counter:r.counters?.[outgoing]??0,capacityLost:outgoing==='F020'};
 });
}
