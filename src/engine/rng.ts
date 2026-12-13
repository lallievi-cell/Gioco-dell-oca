// xoshiro128**; deterministic FNV-1a UTF-16 seed hash + mix32 expansion.
export type RngState = readonly [number,number,number,number];
export type StreamName = 'setup'|'bag'|'roll'|'shop'|'effects';
export type Streams = Readonly<Record<StreamName,RngState>>;
function mix(x:number):number {
  x=Math.imul(x^(x>>>16),0x21f0aaad);
  x=Math.imul(x^(x>>>15),0x735a2d97);
  return (x^(x>>>15))>>>0;
}
function rotl(x:number,k:number):number {return ((x<<k)|(x>>>(32-k)))>>>0;}
export function seedRng(seed:string,label:string):RngState {
  const input=JSON.stringify([seed,label]);
  let h=0x811c9dc5;
  for(let i=0;i<input.length;i++) h=Math.imul(h^input.charCodeAt(i),0x01000193)>>>0;
  const s:[number,number,number,number]=[0,1,2,3].map(i=>mix((h+Math.imul(i+1,0x9e3779b9))>>>0)) as [number,number,number,number];
  if(s.every(x=>x===0)) s[0]=1;
  return s;
}
export function createStreams(seed:string):Streams {
  return {setup:seedRng(seed,'setup'),bag:seedRng(seed,'bag'),roll:seedRng(seed,'roll'),shop:seedRng(seed,'shop'),effects:seedRng(seed,'effects')};
}
export function nextUint32(state:RngState):{value:number;state:RngState} {
  let [a,b,c,d]=state;
  if(state.length!==4||!state.every(x=>Number.isInteger(x)&&x>=0&&x<=0xffffffff)||state.every(x=>x===0)) throw new RangeError('rng state');
  const value=Math.imul(rotl(Math.imul(b,5),7),9)>>>0;
  const t=(b<<9)>>>0;
  c=(c^a)>>>0; d=(d^b)>>>0; b=(b^c)>>>0; a=(a^d)>>>0;
  c=(c^t)>>>0; d=rotl(d,11);
  return {value,state:[a,b,c,d]};
}
export function bounded(state:RngState,n:number):{value:number;state:RngState} {
  if(!Number.isInteger(n)||n<1||n>0x100000000) throw new RangeError('bound');
  const limit=Math.floor(0x100000000/n)*n;
  let cur=state;
  for(;;){const next=nextUint32(cur);cur=next.state;if(next.value<limit)return {value:next.value%n,state:cur};}
}
export function shuffle<T>(input:readonly T[],state:RngState):{items:T[];state:RngState} {
  const items=[...input];let cur=state;
  for(let i=items.length-1;i>0;i--){const next=bounded(cur,i+1);cur=next.state;[items[i],items[next.value]]=[items[next.value],items[i]];}
  return {items,state:cur};
}
