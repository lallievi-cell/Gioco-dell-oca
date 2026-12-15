import type {Face,Die,Material} from '../engine/bag.ts';
import type {Run} from '../engine/run.ts';
import {merchandisePrice} from '../engine/run.ts';
import {feather} from '../engine/content.ts';
import type {FeatherId} from '../engine/content.ts';
const values=(f:Face):readonly number[]=>typeof f==='number'?[f]:f==='goose'?[3]:f==='wild'?[1,2,3,4,5,6]:[];
/** Counts equally likely face-index pairs, not distinct values. Wilds
 * give a decision interval, never an assumed random or optimal choice. */
export function doubleOdds(a:readonly Face[],b:readonly Face[]){
 if(a.length!==6||b.length!==6)throw Error('six faces required');
 let certain=0,possible=0;
 for(const x of a)for(const y of b){
  const u=values(x),v=values(y);
  if(u.length&&v.length&&u.every(i=>v.every(j=>i===j)))certain++;
  if(u.some(i=>v.includes(i)))possible++;
 }
 return {certain,possible,total:36};
}
export function faceStats(faces:readonly Face[]){
 const numeric=faces.filter((f):f is number=>typeof f==='number');
 return {short:numeric.filter(f=>f>=1&&f<=3).length,negative:numeric.filter(f=>f<0).length,special:6-numeric.length};
}
export function forgeComparison(run:Run,id:string,change:{kind:'face';index:number;face:Face}|{kind:'material';material:Material}){
 const live=Object.values(run.bag.dice).filter(d=>!d.loan&&!run.bag.destroyed.includes(d.id));
 const die=live.find(d=>d.id===id);if(!die)return null;
 if(change.kind==='face'&&(!Number.isInteger(change.index)||change.index<0||change.index>5))return null;
 const after:Die=change.kind==='face'?{...die,faces:die.faces.map((f,i)=>i===change.index?change.face:f)}:{...die,material:change.material};
 const pairs=live.filter(d=>d.id!==id).map(d=>({id:d.id,before:doubleOdds(die.faces,d.faces),after:doubleOdds(after.faces,d.faces)}));
 const materialLinks:Partial<Record<Material,readonly FeatherId[]>>={glass:['F061','F064','F068','F070'],lead:['F063'],jade:['F065'],brass:['F077']};
 const relevant=new Set<FeatherId>();
 if(change.kind==='material'){
  for(const mat of [die.material,after.material])for(const f of materialLinks[mat]??[])relevant.add(f);
  for(const f of ['F062','F067','F069'] as const)relevant.add(f);
 }else{
  for(const f of ['F013','F017','F019','F021','F022','F024','F025','F026','F027','F028','F029','F030','F053','F066'] as const)relevant.add(f);
 }
 const price=merchandisePrice(run,5);
 return {before:faceStats(die.faces),after:faceStats(after.faces),pairs,related:run.feathers.filter(f=>relevant.has(f)).map(f=>({id:f,name:feather(f).name})),price,balance:run.coins>=price?run.coins-price:null};
}
