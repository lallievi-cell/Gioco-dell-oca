/** Visible elapsed time: no catch-up leap on tab restore or a slow GPU frame. */
export class RollClock {
 private last=-1;private elapsed=0;private gaps:number[]=[];private frames=0;
 advance(now:number,hidden=false){
  if(hidden){this.last=-1;return this.elapsed;}
  if(this.last>=0){const dt=Math.max(0,now-this.last);if(Number.isFinite(dt)){this.elapsed+=Math.min(80,dt);if(dt>0&&this.gaps.length<1200)this.gaps.push(dt);}}
  this.last=now;this.frames++;return this.elapsed;
 }
 report(){const sorted=[...this.gaps].sort((a,b)=>a-b),p95=sorted.length?sorted[Math.ceil(sorted.length*.95)-1]:0;return {frames:this.frames,intervals:sorted.length,p95:Math.round(p95*10)/10,slow:sorted.filter(x=>x>33.4).length,elapsed:Math.round(this.elapsed)};}
}
export function fitOrderedGrip(xs:readonly number[],limit=2.88,gap=1.28){
 const out=xs.map(x=>Math.max(-limit,Math.min(limit,x)));
 for(let i=1;i<out.length;i++)out[i]=Math.max(out[i],out[i-1]+gap);
 if(out.length&&out.at(-1)!>limit){out[out.length-1]=limit;for(let i=out.length-2;i>=0;i--)out[i]=Math.min(out[i],out[i+1]-gap);}
 return out;
}
