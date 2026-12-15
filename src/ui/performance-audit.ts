export type RenderPhase='idle'|'camera'|'journey'|'book'|'grip'|'roll'|'result'|'update';
type Bucket={frames:number;intervals:number[];cpu:number[]};
const PHASES:RenderPhase[]=['idle','camera','journey','book','grip','roll','result','update'];
const LIMIT=600;
function push(a:number[],n:number){if(a.length===LIMIT)a.shift();a.push(n);}
function percentile(a:number[],p:number){if(!a.length)return null;const sorted=[...a].sort((x,y)=>x-y);return Math.round(sorted[Math.max(0,Math.ceil(p*sorted.length)-1)]*10)/10;}
function average(a:number[]){return a.length?Math.round(a.reduce((s,n)=>s+n,0)/a.length*10)/10:null;}
export class RenderAudit{
 private buckets=new Map<RenderPhase,Bucket>();
 private previous:{phase:RenderPhase;time:number}|null=null;
 reset(){this.buckets.clear();this.previous=null;}
 interrupt(){this.previous=null;}
 record(phase:RenderPhase,time:number,cpuMs:number){
  const b=this.buckets.get(phase)??{frames:0,intervals:[],cpu:[]};this.buckets.set(phase,b);b.frames++;
  if(Number.isFinite(cpuMs)&&cpuMs>=0)push(b.cpu,cpuMs);
  if(this.previous?.phase===phase){const dt=time-this.previous.time;if(dt>=2&&dt<=1000)push(b.intervals,dt);}
  this.previous={phase,time};
 }
 summary(){return PHASES.flatMap(phase=>{const b=this.buckets.get(phase);if(!b)return [];const mean=average(b.intervals);return [{phase,frames:b.frames,intervalSamples:b.intervals.length,renderHz:mean===null?null:Math.round(1000/mean*10)/10,p95IntervalMs:percentile(b.intervals,.95),cpuMeanMs:average(b.cpu),cpuP95Ms:percentile(b.cpu,.95)}];});}
}
