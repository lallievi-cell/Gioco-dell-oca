import {bounded,shuffle} from './rng.ts';
import type {RngState} from './rng.ts';
export type Face=number|'goose'|'wild'|'2x';
export type Material='wood'|'brass'|'glass'|'lead'|'ivory'|'jade';
export type Die=Readonly<{id:string;faces:readonly Face[];material:Material;loan:boolean}>;
export type Bag=Readonly<{dice:Readonly<Record<string,Die>>;bag:readonly string[];tray:readonly string[];discard:readonly string[];destroyed:readonly string[];nextId:number}>;
export function startingBag(state:RngState):{bag:Bag;state:RngState} {
  const dice:Record<string,Die>={};
  for(let i=0;i<6;i++){const id='d'+(i+1);dice[id]={id,faces:i<4?[1,2,3,4,5,6]:i===4?[1,1,2,2,3,3]:[4,4,5,5,6,6],material:'wood',loan:false};}
  const out=shuffle(Object.keys(dice),state);
  return {bag:{dice,bag:out.items,tray:[],discard:[],destroyed:[],nextId:7},state:out.state};
}
export function assertBag(b:Bag):void {
  const all=[...b.bag,...b.tray,...b.discard,...b.destroyed];
  if(new Set(all).size!==all.length||all.length!==Object.keys(b.dice).length||all.some(id=>!Object.hasOwn(b.dice,id)))throw new Error('invalid die zones');
  for(const [id,d] of Object.entries(b.dice)){
    if(d.id!==id||d.faces.length!==6||d.faces.some(f=>typeof f==='number'?(!Number.isInteger(f)||f< -4||f>9):!['goose','wild','2x'].includes(f)))throw new Error('invalid die');
  }
  const live=all.filter(id=>!b.destroyed.includes(id)&&!b.dice[id].loan).length;
  if(live>12||!Number.isSafeInteger(b.nextId)||b.nextId<1)throw new Error('invalid bag size/id');
}
export function draw(b:Bag,state:RngState,capacity=3):{bag:Bag;state:RngState} {
  assertBag(b);if(![3,4].includes(capacity)||b.tray.length>capacity)throw new RangeError('capacity');
  let bag=[...b.bag],tray=[...b.tray],discard=[...b.discard],cur=state;
  while(tray.length<capacity){
    if(!bag.length){if(!discard.length)break;const out=shuffle(discard,cur);bag=out.items;cur=out.state;discard=[];}
    tray.push(bag.shift()!);
  }
  return {bag:{...b,bag,tray,discard},state:cur};
}
export function blow(b:Bag,state:RngState,ids:readonly string[],capacity=3) {
  if(!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!b.tray.includes(id)))throw new Error('invalid blow selection');
  return draw({...b,tray:b.tray.filter(id=>!ids.includes(id)),discard:[...b.discard,...ids]},state,capacity);
}
export function rollDice(b:Bag,state:RngState,ids:readonly string[],max=2) {
  assertBag(b);
  if(![1,2,3].includes(max)||!ids.length||ids.length>max||new Set(ids).size!==ids.length||ids.some(id=>!b.tray.includes(id)))throw new Error('invalid roll selection');
  let cur=state;
  const results=ids.map(id=>{const out=bounded(cur,6);cur=out.state;return {id,index:out.value,face:b.dice[id].faces[out.value],material:b.dice[id].material};});
  return {results,state:cur};
}
export function settle(b:Bag,ids:readonly string[],broken:readonly string[]=[],recover?:string):Bag {
  assertBag(b);
  if(!ids.length||new Set(ids).size!==ids.length||ids.some(id=>!b.tray.includes(id))||new Set(broken).size!==broken.length||broken.some(id=>!ids.includes(id)||b.dice[id].material!=='glass')||(recover!==undefined&&!ids.includes(recover)))throw new Error('invalid settlement');
  const survivors=ids.filter(id=>!broken.includes(id));
  const recovered=recover!==undefined&&survivors.includes(recover)?[recover]:[];
  const result={...b,tray:[...b.tray.filter(id=>!ids.includes(id)),...recovered],discard:[...b.discard,...survivors.filter(id=>!recovered.includes(id))],destroyed:[...b.destroyed,...broken]};
  assertBag(result);return result;
}
// Loans cover only depleted permanent inventory. Retire loans at round boundary
// when >=2 permanent dice exist, never resurrect destroyed IDs.
export function ensureMinimum(b:Bag):Bag {
  assertBag(b);const live=[...b.bag,...b.tray,...b.discard];
  const dice={...b.dice},bag=[...b.bag];let nextId=b.nextId;
  for(let i=live.length;i<2;i++){let id:string;do{id='loan'+nextId++;}while(Object.hasOwn(dice,id));dice[id]={id,faces:[1,2,3,4,5,6],material:'wood',loan:true};bag.push(id);}
  const result={...b,dice,bag,nextId};assertBag(result);return result;
}
export function resetBag(b:Bag,state:RngState):{bag:Bag;state:RngState} {
  assertBag(b);const all=[...b.bag,...b.tray,...b.discard];const permanent=all.filter(id=>!b.dice[id].loan);
  const retire=permanent.length>=2?all.filter(id=>b.dice[id].loan):[];
  const out=shuffle(all.filter(id=>!retire.includes(id)),state);
  return {bag:ensureMinimum({...b,bag:out.items,tray:[],discard:[],destroyed:[...b.destroyed,...retire]}),state:out.state};
}
export function opposite(index:number):number {if(!Number.isInteger(index)||index<0||index>5)throw new RangeError('face');return 5-index;}
