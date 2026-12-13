import type {Die,Face} from './bag.ts';
export type Preview=Readonly<{movement:number;count:number;total:number;conditional:boolean}>;
export function resolveMovement(faces:readonly Face[],leadCount=0):number {
  if(!faces.length||faces.length>3||!Number.isInteger(leadCount)||leadCount<0||leadCount>faces.length||faces.includes('wild'))throw new Error('unresolved roll');
  const numbers=faces.filter(f=>f!=='2x');
  const sum=numbers.reduce<number>((s,f)=>s+(f==='goose'?3:Number(f)),0);
  const delta=sum*2**(faces.length-numbers.length)-(faces.length>=2?leadCount:0);
  return Math.max(-36,Math.min(36,delta));
}
// Initial movement probability only. A Wild is a choice, not a random 1..6.
export function movementPreview(dice:readonly Die[]):{outcomes:Preview[];conditionalCount:number;total:number} {
  if(!dice.length||dice.length>3||new Set(dice.map(d=>d.id)).size!==dice.length||dice.some(d=>d.faces.length!==6))throw new Error('selection');
  const counts=new Map<number,number>();let conditionalCount=0;const total=6**dice.length;
  const lead=dice.filter(d=>d.material==='lead').length;
  function walk(i:number,faces:Face[]){
    if(i===dice.length){if(faces.includes('wild')){conditionalCount++;return;}const m=resolveMovement(faces,lead);counts.set(m,(counts.get(m)??0)+1);return;}
    for(const f of dice[i].faces)walk(i+1,[...faces,f]);
  }
  walk(0,[]);
  return {outcomes:[...counts].sort((a,b)=>a[0]-b[0]).map(([movement,count])=>({movement,count,total,conditional:false})),conditionalCount,total};
}
