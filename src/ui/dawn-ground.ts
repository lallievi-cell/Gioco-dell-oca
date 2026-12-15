import type {ScenicSite} from './board-art.ts';
/** The garden uses the existing safe scenic sites and folio coordinates. */
const clamp=(n:number)=>Math.max(0,Math.min(1,n));
const smooth=(n:number)=>{const t=clamp(n);return t*t*(3-2*t);};
export const DAWN_COURT={outer:.84,inner:.70,medallion:.31,segments:24,heroBlend:1.28,secondaryBlend:1.10} as const;
export function dawnGroundWeights(x:number,y:number,sites:readonly ScenicSite[]){
 let clearing=0,hero=0;
 for(let i=0;i<sites.length;i++){const p=sites[i],d=Math.hypot(x-p.x,y-p.y)/p.radius;
 const weight=1-smooth((d-.58)/((i===0?DAWN_COURT.heroBlend:DAWN_COURT.secondaryBlend)-.58));clearing=Math.max(clearing,weight);if(i===0)hero=weight;}
 const meadow=clamp(.5+.24*Math.cos((x+y*.6)*.045)+.17*Math.sin((x-y)*.062));
 return {clearing,hero,meadow};
}
export function dawnCourtSegments(){return Array.from({length:DAWN_COURT.segments},(_,i)=>({start:i*Math.PI*2/DAWN_COURT.segments,end:(i+1)*Math.PI*2/DAWN_COURT.segments,accent:i%6===0}));}

/** Precisely spaced limestone coping, with two open ceremonial approaches. */
export function dawnCourtCoping(){return Array.from({length:24},(_,i)=>({angle:i*Math.PI/12,radius:.91})).filter((_,i)=>![5,6,7,17,18,19].includes(i));}
