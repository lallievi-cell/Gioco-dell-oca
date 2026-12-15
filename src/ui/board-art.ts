import {dawnPlantingFactor} from './dawn-botany.ts';
// Art direction, independent of gameplay and save state.
export type BoardArt=Readonly<{name:string;sky:number;sun:number;fill:number;ground:string;leaf:number;rock:number;roof:number;wood:number;gold:number;accent:number;tree:'broadleaf'|'cypress'|'bare';relief:number;exposure:number}>;
export const BOARD_ART:readonly BoardArt[]=[
 {name:'Alba dorata',sky:0x233d34,sun:0xffe0ab,fill:0xb3d6c6,ground:'#748365',leaf:0x72965c,rock:0xbcb196,roof:0x944d39,wood:0x936b47,gold:0xc5a267,accent:0xffd88b,tree:'broadleaf',relief:.20,exposure:1.10},
 {name:'Giardini di smeraldo',sky:0x173b38,sun:0xd9f4b4,fill:0x8dd3ca,ground:'#496d4a',leaf:0x4c8c51,rock:0xc5c7a8,roof:0x6d553c,wood:0x755b3b,gold:0xb8a567,accent:0xc1f09b,tree:'cypress',relief:.14,exposure:1.08},
 {name:'Acque d’argento',sky:0x233c49,sun:0xe9e5c7,fill:0x8cc8ef,ground:'#67847c',leaf:0x668d79,rock:0xaebfc0,roof:0x4f6979,wood:0x85745c,gold:0xc9b991,accent:0x97e6ff,tree:'broadleaf',relief:.16,exposure:1.10},
 {name:'Bosco d’autunno',sky:0x3e302b,sun:0xffbb78,fill:0x9ca5c5,ground:'#8b7150',leaf:0xb77942,rock:0xc3a88a,roof:0x8b3c2b,wood:0x79523a,gold:0xc8955b,accent:0xffbf69,tree:'broadleaf',relief:.26,exposure:1.08},
 {name:'Alture di nebbia',sky:0x344653,sun:0xe4eaff,fill:0xadc3dd,ground:'#87918b',leaf:0x5c7874,rock:0xbdc7cb,roof:0x536574,wood:0x696b64,gold:0xb7b8ad,accent:0xdce9ff,tree:'cypress',relief:.38,exposure:1.05},
 {name:'Terre di brace',sky:0x402c28,sun:0xffb378,fill:0x96a6cf,ground:'#796053',leaf:0x85694d,rock:0xa78b7a,roof:0x753e33,wood:0x674737,gold:0xc79c65,accent:0xff9767,tree:'bare',relief:.23,exposure:1.08},
 {name:'Chiostro lunare',sky:0x202c40,sun:0xc4d8ff,fill:0x9993d1,ground:'#566574',leaf:0x557c7e,rock:0x9aa9bd,roof:0x5e607c,wood:0x6e6465,gold:0xd0bca1,accent:0xb1ccff,tree:'bare',relief:.17,exposure:1.12},
 {name:'Giardino delle stelle',sky:0x273b42,sun:0xffe7b5,fill:0xa7cfe8,ground:'#708d7e',leaf:0x8fb29a,rock:0xe1d5bc,roof:0x776a90,wood:0x927c68,gold:0xe1bb74,accent:0xffe9ad,tree:'cypress',relief:.20,exposure:1.14}
];
export function artForRound(round:number){return BOARD_ART[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}
export function terrainElevation(x:number,y:number,route:readonly {x:number;y:number}[],relief:number){
 const nearest=Math.min(...route.map(p=>Math.hypot(p.x-x,p.y-y)));
 const t=Math.max(0,Math.min(1,(nearest-22)/42)),fade=t*t*(3-2*t);
 return relief*fade*(.35+.65*(.5+.5*Math.sin(x*.041+y*.027)*Math.cos(y*.039-x*.018)));
}

export type ScenicSite=Readonly<{x:number;y:number;radius:number;kind:'water'|'ember'|'moon';seed:number}>;
/** Place scenic vignettes only in generous clearings. Independent of game RNG. */
export function scenicSites(route:readonly {x:number;y:number}[],round:number):ScenicSite[]{
 const sites:ScenicSite[]=[];
 const kind=round===6?'ember':round===7||round===8?'moon':'water';
 const candidates:{x:number;y:number;clearance:number}[]=[];
 for(let y=42;y<=378;y+=7)for(let x=42;x<=478;x+=7){
  const clearance=Math.min(x-9,520-x-9,y-9,420-y-9,...route.map(p=>Math.hypot(p.x-x,p.y-y)-25));
  if(clearance>=21)candidates.push({x,y,clearance});
 }
 candidates.sort((a,b)=>b.clearance-a.clearance||a.x-b.x||a.y-b.y);
 for(const p of candidates){
  const radius=Math.min(34,p.clearance-2);
  if(sites.some(s=>Math.hypot(s.x-p.x,s.y-p.y)<s.radius+radius+26))continue;
  sites.push({x:p.x,y:p.y,radius,kind,seed:Math.round(p.x*31+p.y*17+round*101)});
  if(sites.length===(round===3?4:3))break;
 }
 return sites;
}
export function scenicHeight(x:number,y:number,route:readonly {x:number;y:number}[],relief:number,sites:readonly ScenicSite[]){
 const base=terrainElevation(x,y,route,relief);let multiplier=1;
 for(const p of sites){const d=Math.hypot(p.x-x,p.y-y);const t=Math.max(0,Math.min(1,(d-p.radius-3)/12));multiplier=Math.min(multiplier,t*t*(3-2*t));}
 return base*multiplier;
}

export type RoadStone=Readonly<{x:number;y:number;angle:number;length:number;variation:number}>;
/** Equal-distance paving along the exact smooth game route, not one block per sample. */
export function roadStones(route:readonly {x:number;y:number}[],spacing=11):RoadStone[]{
 if(route.length<2||!Number.isFinite(spacing)||spacing<=0)return [];
 const distances=[0];for(let i=1;i<route.length;i++)distances.push(distances[i-1]+Math.hypot(route[i].x-route[i-1].x,route[i].y-route[i-1].y));
 const total=distances.at(-1)!;if(total<=0)return [];
 const count=Math.max(1,Math.ceil(total/spacing)),step=total/count;let cursor=1;
 const at=(d:number)=>{while(cursor<distances.length-1&&distances[cursor]<d)cursor++;const i=cursor-1,span=distances[cursor]-distances[i],t=span?(d-distances[i])/span:0;return {x:route[i].x+(route[cursor].x-route[i].x)*t,y:route[i].y+(route[cursor].y-route[i].y)*t};};
 const out:RoadStone[]=[];let a=at(0);
 for(let i=0;i<count;i++){const b=at((i+1)*step);out.push({x:(a.x+b.x)/2,y:(a.y+b.y)/2,angle:Math.atan2(b.y-a.y,b.x-a.x),length:Math.hypot(b.x-a.x,b.y-a.y),variation:(Math.sin(i*12.9898+7.13)*43758.5453)%1});a=b;}
 return out;
}
export function terrainTone(x:number,y:number,route:readonly {x:number;y:number}[],height:number){
 const nearest=Math.min(...route.map(p=>Math.hypot(p.x-x,p.y-y)));
 const wear=Math.max(0,1-Math.abs(nearest-9)/15);
 const noise=.5+.24*Math.sin(x*.061+y*.042)+.17*Math.cos(x*.113-y*.081)+.09*Math.sin(x*.23+y*.17);
 return {wear,shade:Math.max(.66,Math.min(1.16,.83+noise*.22+height*.18))};
}

/** Chapter-specific diorama motifs. All decorations are cosmetic and bounded. */
export type Biome=Readonly<{
 id:string;grove:'oak'|'cypress'|'willow'|'autumn'|'pine'|'charred'|'silver'|'topiary';
 feature:'sun-reeds'|'fountain'|'lilies'|'leaf-islet'|'standing-stones'|'embers'|'moon-dial'|'star-sanctuary';
 crowns:readonly [number,number,number];density:number;treeScale:number;seed:number;
}>;
export const BIOMES:readonly Biome[]=[
 {id:'golden-meadow',grove:'oak',feature:'sun-reeds',crowns:[0x91a46b,0xd1c68b,0x657d49],density:48,treeScale:1,seed:1631},
 {id:'emerald-estate',grove:'cypress',feature:'fountain',crowns:[0x91b69d,0xc3deaa,0x739c83],density:50,treeScale:1.04,seed:2183},
 {id:'silver-marsh',grove:'willow',feature:'lilies',crowns:[0xb4ccc4,0xe1e7c7,0x92b5b4],density:44,treeScale:1.02,seed:3413},
 {id:'amber-wood',grove:'autumn',feature:'leaf-islet',crowns:[0xffd18a,0xb85e3c,0xe9a453],density:56,treeScale:1.06,seed:4591},
 {id:'mist-highlands',grove:'pine',feature:'standing-stones',crowns:[0xaab5b6,0xc8d7ce,0x899f9e],density:38,treeScale:.92,seed:5237},
 {id:'cinder-wastes',grove:'charred',feature:'embers',crowns:[0xa5998f,0xc0ad99,0x847267],density:32,treeScale:.88,seed:6781},
 {id:'lunar-cloister',grove:'silver',feature:'moon-dial',crowns:[0xb1b5d3,0xe0dce8,0x8e9dbf],density:42,treeScale:1,seed:7919},
 {id:'stellar-garden',grove:'topiary',feature:'star-sanctuary',crowns:[0xd0e3c3,0xf5edc7,0xa0c7ba],density:48,treeScale:1.02,seed:8941}
];
export function biomeForRound(round:number){return BIOMES[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}

/** A single bounded particle batch and one surface shader per chapter. */
export type AtmosphereArt=Readonly<{motif:'pollen'|'fireflies'|'mist'|'leaves'|'snow'|'sparks'|'moon-dust'|'stars';count:number;size:number;opacity:number;speed:number;color:number;waterFlow:number;waterGlint:number;fog:number}>;
export const ATMOSPHERES:readonly AtmosphereArt[]=[
 {motif:'pollen',count:28,size:.085,opacity:.46,speed:.20,color:0xffe8bc,waterFlow:.62,waterGlint:.88,fog:.025},
 {motif:'fireflies',count:30,size:.13,opacity:.55,speed:.34,color:0xd9f3a5,waterFlow:.85,waterGlint:.94,fog:.026},
 {motif:'mist',count:24,size:.38,opacity:.15,speed:.18,color:0xc2e0e6,waterFlow:1.04,waterGlint:1.12,fog:.035},
 {motif:'leaves',count:28,size:.14,opacity:.58,speed:.40,color:0xe9aa58,waterFlow:.65,waterGlint:.65,fog:.025},
 {motif:'snow',count:36,size:.11,opacity:.48,speed:.30,color:0xe1ecf6,waterFlow:.55,waterGlint:.74,fog:.041},
 {motif:'sparks',count:32,size:.105,opacity:.68,speed:.60,color:0xffa45b,waterFlow:.46,waterGlint:1.04,fog:.034},
 {motif:'moon-dust',count:28,size:.12,opacity:.44,speed:.18,color:0xc2d5ff,waterFlow:.48,waterGlint:1.05,fog:.030},
 {motif:'stars',count:36,size:.15,opacity:.62,speed:.26,color:0xffe8b3,waterFlow:.82,waterGlint:1.20,fog:.024}
];
export function atmosphereForRound(round:number){return ATMOSPHERES[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}

/** Open codex geometry: the book surface has shallow folds only outside gameplay and scenic clearings. */
export function pageContour(x:number,y:number,route:readonly {x:number;y:number}[],sites:readonly ScenicSite[]){
 const clearance=Math.min(...route.map(p=>Math.hypot(p.x-x,p.y-y)),...sites.map(p=>Math.hypot(p.x-x,p.y-y)-p.radius+20));
 const t=Math.max(0,Math.min(1,(clearance-20)/16)),fade=t*t*(3-2*t);
 const gutter=Math.exp(-Math.pow((x-260)/9,2));
 const edge=Math.max(0,Math.min(1,(Math.max(Math.abs(x-260)/270,Math.abs(y-210)/220)-.92)/.08));
 return fade===0?0:-.085*gutter*fade-.055*edge*edge*fade;
}
export function parchmentWeight(x:number,y:number){
 const e=Math.max(Math.abs(x-260)/270,Math.abs(y-210)/220);
 const t=Math.max(0,Math.min(1,(e-.78)/.19));return t*t*(3-2*t);
}
export type NumberPlaque=Readonly<{x:number;y:number;clearance:number}>;
/** Offset every number along a local normal; prefer the side with more room.
 * Plaques are decoration, never engine coordinates. Stable with mirrored routes. */
export function numberPlaques(points:readonly {x:number;y:number}[]):NumberPlaque[]{
 const result:NumberPlaque[]=[];
 for(let i=1;i<points.length;i++){
  const p=points[i],a=points[Math.max(0,i-1)],b=points[Math.min(points.length-1,i+1)];
  const angle=Math.atan2(b.y-a.y,b.x-a.x)+Math.PI/2;
  let best:NumberPlaque|null=null,score=-Infinity;
  for(const sign of [-1,1])for(const offset of [16,19,22])for(const turn of [0,-.30,.30]){
   const theta=angle+(sign<0?Math.PI:0)+turn,x=p.x+Math.cos(theta)*offset,y=p.y+Math.sin(theta)*offset;
   if(x<4||x>516||y<4||y>416)continue;
   const near=Math.min(...points.map(q=>Math.hypot(q.x-x,q.y-y)));
   const labels=result.length?Math.min(...result.map(q=>Math.hypot(q.x-x,q.y-y))):100;
   const value=Math.min(near,labels*.9)-.13*(offset-16)-Math.abs(turn)*.7;
   if(value>score){score=value;best={x,y,clearance:near};}
  }
  result.push(best??{x:p.x+Math.cos(angle)*16,y:p.y+Math.sin(angle)*16,clearance:0});
 }
 return result;
}

/** A leaf curling from the right page to the left, with its hinge fixed.
 * Integrate the tangent along the sheet instead of stretching its width. */
export function turningLeaf(u:number,progress:number,width:number):readonly [number,number]{
 const p=Math.max(0,Math.min(1,progress)),s=Math.max(0,Math.min(1,u)),w=Math.max(0,width);
 const angle=Math.PI*p,bend=.86*Math.sin(Math.PI*p);
 if(Math.abs(bend)<1e-7)return [w*s*Math.cos(angle),w*s*Math.sin(angle)];
 return [w*(Math.sin(angle)-Math.sin(angle-bend*s))/bend,w*(Math.cos(angle-bend*s)-Math.cos(angle))/bend];
}

/** Deterministic decorative planting, independent of the run RNG.
 * The radius is a conservative planar footprint in route coordinates. */
export type Planting=Readonly<{x:number;y:number;scale:number;angle:number;radius:number;variant:number}>;
export function vegetationLayout(route:readonly {x:number;y:number}[],sites:readonly ScenicSite[],biome:Biome,labels:readonly {x:number;y:number}[]=[]){
 let state=biome.seed;const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const trees:Planting[]=[],understory:Planting[]=[];
 function place(out:Planting[],limit:number,small:boolean){
  for(let i=0;i<1400&&out.length<limit;i++){
   const scale=(small?.6+rnd()*.65:.62+rnd()*.53)*(small?1:biome.treeScale),radius=(small?5:12)*scale;
   const x=27+rnd()*466,y=27+rnd()*366;
   if(x-radius<18||x+radius>502||y-radius<18||y+radius>402)continue;
   if(route.some(p=>Math.hypot(p.x-x,p.y-y)<20+radius)||sites.some(p=>Math.hypot(p.x-x,p.y-y)<p.radius+radius+7))continue;
   if(labels.some(p=>Math.hypot(p.x-x,p.y-y)<radius+7))continue;
   if(out.some(p=>Math.hypot(p.x-x,p.y-y)<p.radius+radius+2))continue;
   if(small&&trees.some(p=>Math.hypot(p.x-x,p.y-y)<p.radius*.62+radius))continue;
   out.push({x,y,scale,angle:rnd()*Math.PI*2,radius,variant:Math.floor(rnd()*3)});
  }
 }
 place(trees,biome.density,false);place(understory,Math.min(96,biome.density*2),true);
 return {trees,understory};
}

/** Stage lighting is authored per chapter. A single key casts shadows; the fill and
 * edge light are deliberately shadowless. Values never affect game RNG or rules. */
export type ChapterLighting=Readonly<{
 name:string;key:readonly [number,number,number];keyPower:number;hemisphere:number;
 fillPower:number;rimPower:number;rimColor:number;environment:number;exposure:number;
 shadowRadius:number;contact:number;tableTint:number
}>;
export const CHAPTER_LIGHTING:readonly ChapterLighting[]=[
 {name:'gilded-dawn',key:[-10,8.5,5],keyPower:2.78,hemisphere:.96,fillPower:.72,rimPower:.49,rimColor:0xffe6bd,environment:.65,exposure:1.04,shadowRadius:2.2,contact:.21,tableTint:0xa28b68},
 {name:'garden-canopy',key:[-5,13,7],keyPower:2.65,hemisphere:1.04,fillPower:.73,rimPower:.38,rimColor:0xd9ecc1,environment:.62,exposure:1.04,shadowRadius:2.2,contact:.19,tableTint:0x648773},
 {name:'silver-overcast',key:[-4,15,4],keyPower:2.25,hemisphere:1.18,fillPower:.78,rimPower:.39,rimColor:0xc9ebfa,environment:.70,exposure:1.06,shadowRadius:2.5,contact:.16,tableTint:0x708fa4},
 {name:'amber-sunset',key:[-9,8,6],keyPower:2.95,hemisphere:.83,fillPower:.65,rimPower:.56,rimColor:0xffd49c,environment:.55,exposure:1.04,shadowRadius:1.9,contact:.23,tableTint:0x94755f},
 {name:'alpine-diffusion',key:[-3,16,5],keyPower:2.15,hemisphere:1.20,fillPower:.80,rimPower:.35,rimColor:0xe7f0ff,environment:.68,exposure:1.04,shadowRadius:2.6,contact:.15,tableTint:0x889da7},
 {name:'ember-contrast',key:[-8,9,4],keyPower:2.85,hemisphere:.82,fillPower:.67,rimPower:.60,rimColor:0xff9f64,environment:.55,exposure:1.02,shadowRadius:1.8,contact:.24,tableTint:0x896a58},
 {name:'moon-silver',key:[6,11,-7],keyPower:2.60,hemisphere:.91,fillPower:.70,rimPower:.48,rimColor:0xbacbff,environment:.66,exposure:1.05,shadowRadius:2.3,contact:.21,tableTint:0x687d9c},
 {name:'celestial-gold',key:[-6,13,-6],keyPower:2.80,hemisphere:1.04,fillPower:.75,rimPower:.52,rimColor:0xffe4ae,environment:.70,exposure:1.05,shadowRadius:2.2,contact:.18,tableTint:0x809593}
];
export function lightingForRound(round:number){return CHAPTER_LIGHTING[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}
/** Convert exact board coordinates to the contoured folio texture's UV footprint.
 * The plane extends .22 world units beyond each original side (8.8 map units). */
export function folioUV(x:number,y:number){return {u:(x+8.8)/537.6,v:(y+8.8)/437.6};}

/** Material finish values are independent of gameplay and scene scale. */
export type MaterialFinish=Readonly<{stone:number;wood:number;brass:number;roof:number;waterGloss:number;waveScale:number;shore:number}>;
export const MATERIAL_FINISHES:readonly MaterialFinish[]=[
 {stone:.88,wood:.76,brass:.45,roof:.76,waterGloss:.74,waveScale:1,shore:.13},
 {stone:.84,wood:.70,brass:.41,roof:.70,waterGloss:.81,waveScale:.82,shore:.12},
 {stone:.76,wood:.64,brass:.37,roof:.66,waterGloss:.91,waveScale:.94,shore:.17},
 {stone:.91,wood:.81,brass:.48,roof:.80,waterGloss:.66,waveScale:1.13,shore:.15},
 {stone:.93,wood:.83,brass:.50,roof:.84,waterGloss:.70,waveScale:1.18,shore:.16},
 {stone:.95,wood:.88,brass:.54,roof:.86,waterGloss:.38,waveScale:.72,shore:.19},
 {stone:.81,wood:.75,brass:.39,roof:.71,waterGloss:.90,waveScale:.64,shore:.10},
 {stone:.83,wood:.72,brass:.36,roof:.70,waterGloss:.88,waveScale:.76,shore:.12}
];
export function finishForRound(round:number){return MATERIAL_FINISHES[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}

/** Timing for the opening of the atlas; hinge angle and growth have exact endpoints. */
export function codexAwakening(progress:number){
 const p=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0));
 const ease=(v:number)=>{const t=Math.max(0,Math.min(1,v));return t*t*(3-2*t);};
 const open=ease((p-.07)/.52),growth=ease((p-.59)/.35);
 return {hinge:-Math.PI*(1-open),growth,opened:p>=.59};
}

/** A staggered pop-up envelope, independent of engine state and frame rate. */
export function popupRise(progress:number,index:number,count:number,start:number,spread:number,duration:number){
 const p=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0));
 const order=Math.max(0,Math.min(1,index/Math.max(1,count-1)));
 const t=Math.max(0,Math.min(1,(p-start-spread*order)/Math.max(.001,duration)));
 if(t<=0)return 0;if(t>=1-1e-9)return 1;
 return 1-Math.pow(1-t,3)+.10*Math.sin(Math.PI*t)*t;
}
export function popupTimeline(progress:number){
 const p=Math.max(0,Math.min(1,Number.isFinite(progress)?progress:0));
 return {road:Math.max(0,Math.min(1,(p-.015)/.42)),plants:Math.max(0,Math.min(1,(p-.22)/.63)),pawn:popupRise(p,0,1,.76,0,.24)};
}

/** Visual-only articulated parts, expressed relative to their rest pivots. */
export type LivingPart='goose-head'|'goose-wing'|'torch'|'well-ripple'|'inn-sign'|'skull'|'gate'|'well-crank'|'maze-compass'|'prison-lock';
/** React only to the actual landmark encountered, never to a passing pawn. */
export function landmarkResponds(kind:LivingPart,cue:import('./cinematic.ts').Cue){
 switch(kind){
 case 'goose-head':case 'goose-wing':return cue==='goose';
 case 'torch':case 'prison-lock':return cue==='prison';
 case 'well-ripple':case 'well-crank':return cue==='well';
 case 'inn-sign':return cue==='inn';
 case 'maze-compass':return cue==='maze';
 case 'skull':return cue==='skeleton'||cue==='resurrection'||cue==='danger';
 case 'gate':return cue==='garden';
 }
}
export function livingPose(kind:LivingPart,time:number,phase:number,sign:number,reaction:number,opened:boolean,reduced=false){
 const t=Number.isFinite(time)?time:0,s=sign<0?-1:1,elapsed=Number.isFinite(reaction)?reaction:-1;
 const pulse=elapsed<0||elapsed>=.85?0:Math.sin(Math.PI*elapsed/.85);
 const gesture=elapsed<0||elapsed>=.85?0:Math.sin(Math.PI*elapsed/.85)*Math.sin(2*Math.PI*elapsed/.85);
 const gate=opened?1:elapsed>=0?Math.max(0,Math.min(1,elapsed/.52)):0;
 const e=gate*gate*(3-2*gate);
 let rx=0,ry=0,rz=0,y=0,scaleY=1,scaleXZ=1;
 if(kind==='gate')ry=s*1.03*(reduced?(opened?1:0):e);
 else if(!reduced)switch(kind){
  case 'goose-head':ry=.105*Math.sin(t*1.25+phase)+.27*pulse;rz=.044*Math.sin(t*2.1+phase)-.13*pulse;break;
  case 'goose-wing':rx=s*(.038*Math.sin(t*2.7+phase)+.26*pulse*Math.sin(t*14));break;
  case 'torch':scaleY=.92+.09*Math.sin(t*8.6+phase)+.045*Math.sin(t*13.7+phase)+.21*pulse;scaleXZ=1+.045*Math.sin(t*6.4+phase)+.07*pulse;rz=.065*Math.sin(t*5.3+phase)+s*.09*gesture;break;
  case 'well-ripple':scaleXZ=.70+.21*Math.sin(t*2.4+phase)+.22*pulse;y=.0015*Math.sin(t*3+phase)+.009*pulse;break;
  case 'inn-sign':rx=.055*Math.sin(t*2.1+phase)+.24*gesture;rz=.025*Math.sin(t*1.6+phase)+.12*pulse;break;
  case 'well-crank':rx=.28*gesture;break;
  case 'maze-compass':ry=.82*pulse; y=.045*pulse;break;
  case 'prison-lock':rz=.19*gesture; y=.009*pulse;break;
  case 'skull':ry=.13*Math.sin(t*.92+phase)+.18*pulse;rz=.04*Math.sin(t*1.5+phase);break;
 }
 return {rx,ry,rz,y,scaleY,scaleXZ};
}

/** Cinematographer's palette: independent colours for the source, sky, reflected
 * ground and opposing fill. Existing four-light rig; only the key casts a shadow.
 * Warm/cool separation is deliberately restrained to retain the painted tile colours. */
export type CinematicRig=Readonly<{
 name:string;keyTint:number;skyTint:number;groundTint:number;fillTint:number;
 fill:readonly [number,number,number];rim:readonly [number,number,number];
 keyScale:number;fillScale:number;rimScale:number;exposureScale:number;
}>;
export const CINEMATIC_RIGS:readonly CinematicRig[]=[
 {name:'honey-and-sage',keyTint:0xffe1b5,skyTint:0xdbece5,groundTint:0x8a8269,fillTint:0xcbdfe9,fill:[7,7,2],rim:[5,6,-8],keyScale:1.05,fillScale:1.02,rimScale:1.14,exposureScale:1.01},
 {name:'canopy-and-jade',keyTint:0xf2f5d1,skyTint:0xc7e4dc,groundTint:0x66765e,fillTint:0xb8dfdc,fill:[7,5,-2],rim:[4,7,-9],keyScale:1.00,fillScale:1.04,rimScale:1.16,exposureScale:1.00},
 {name:'pearl-and-tide',keyTint:0xf4eee1,skyTint:0xc4e2f5,groundTint:0x75848b,fillTint:0xd0e7f2,fill:[8,7,-4],rim:[2,8,-9],keyScale:.97,fillScale:1.08,rimScale:1.13,exposureScale:1.00},
 {name:'copper-and-violet',keyTint:0xffd0a1,skyTint:0xd0c8dc,groundTint:0x88715e,fillTint:0xbecde9,fill:[7,6,2],rim:[7,5,-7],keyScale:1.02,fillScale:1.03,rimScale:1.06,exposureScale:1.00},
 {name:'porcelain-and-mist',keyTint:0xe9efff,skyTint:0xd8e4ed,groundTint:0x7d8b8d,fillTint:0xd1e0f3,fill:[7,8,-2],rim:[1,9,-7],keyScale:.98,fillScale:1.06,rimScale:1.08,exposureScale:1.01},
 {name:'ember-and-steel',keyTint:0xffc49a,skyTint:0xbfc6db,groundTint:0x80675e,fillTint:0xbacbe8,fill:[8,6,3],rim:[5,5,-8],keyScale:1.00,fillScale:1.06,rimScale:1.10,exposureScale:1.00},
 {name:'moon-and-lavender',keyTint:0xd6e5ff,skyTint:0xc2c9e8,groundTint:0x676e87,fillTint:0xd4cbea,fill:[-7,6,3],rim:[-7,7,8],keyScale:1.01,fillScale:1.08,rimScale:1.12,exposureScale:1.02},
 {name:'starlight-and-champagne',keyTint:0xffebc7,skyTint:0xd6e7ed,groundTint:0x7e8d85,fillTint:0xcde1f5,fill:[8,6,-2],rim:[6,8,7],keyScale:1.03,fillScale:1.02,rimScale:1.12,exposureScale:1.01}
];
export function cinematicRigForRound(round:number){return CINEMATIC_RIGS[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}

/** Tight, stable light-space bounds for the complete book (not the player camera).
 * Opening needs extra vertical room for the cover. No moving shadow frustum in play. */
export type LightPoint=readonly [number,number,number];
export function shadowSpace(key:LightPoint,p:LightPoint){
 const length=Math.hypot(...key),horizontal=Math.hypot(key[0],key[2]);
 if(length<.01||horizontal<.01)return {x:p[0],y:p[2],depth:Math.max(1,length)-p[1]};
 const [dx,dy,dz]=key.map(v=>v/length),rx=key[2]/horizontal,rz=-key[0]/horizontal;
 return {x:(rx*p[0]+rz*p[2])||0,y:(dy*rz*p[0]+(dz*rx-dx*rz)*p[1]-dy*rx*p[2])||0,depth:length-(dx*p[0]+dy*p[1]+dz*p[2])};
}
export function bookShadowFrame(key:LightPoint,opening=false){
 const corners:ReturnType<typeof shadowSpace>[]=[];
 for(const x of [-7.25,7.25])for(const y of [-1,opening?7.4:3.0])for(const z of [-6.15,6.15])corners.push(shadowSpace(key,[x,y,z]));
 const lower=(v:number)=>Math.floor((v-.45)*4)/4,upper=(v:number)=>Math.ceil((v+.45)*4)/4;
 return {left:lower(Math.min(...corners.map(p=>p.x))),right:upper(Math.max(...corners.map(p=>p.x))),bottom:lower(Math.min(...corners.map(p=>p.y))),top:upper(Math.max(...corners.map(p=>p.y))),near:Math.max(.1,lower(Math.min(...corners.map(p=>p.depth)))),far:upper(Math.max(...corners.map(p=>p.depth)))};
}
/** A compact contact lobe and a weak directional penumbra baked in the existing folio.
 * Offsets are map units, not world units. The central contact stays anchored. */
export function contactLobes(radius:number,strength:number,key:LightPoint){
 const r=Math.max(0,radius),a=Math.max(0,Math.min(.26,strength)),horizontal=Math.hypot(key[0],key[2]);
 const dx=horizontal>0?-key[0]/horizontal:0,dz=horizontal>0?-key[2]/horizontal:0;
 const reach=r*Math.min(.35,horizontal/Math.max(1,key[1])*.26);
 return [{x:dx*reach,y:dz*reach,radius:r*1.14,strength:a*.38},{x:0,y:0,radius:r*.83,strength:a*.88}];
}

/** Chapter-specific restoration finishes for the same existing PBR surfaces.
 * Roughness values here are multiplied by the existing grayscale roughness map.
 * Small-scale relief stays in world units; no displacement or extra geometry. */
export type AtelierSurface=Readonly<{
 name:string;metalness:number;brassRoughness:number;stoneBump:number;woodBump:number;
 folioBump:number;leatherRoughness:number;leatherBump:number;paperRoughness:number;
 waterDepth:number;waterReflection:number;waterGlint:number
}>;
export const ATELIER_SURFACES:readonly AtelierSurface[]=[
 {name:'warm-antique',metalness:.80,brassRoughness:.42,stoneBump:.020,woodBump:.014,folioBump:.011,leatherRoughness:.79,leatherBump:.025,paperRoughness:.93,waterDepth:.43,waterReflection:.42,waterGlint:.44},
 {name:'garden-patina',metalness:.76,brassRoughness:.47,stoneBump:.018,woodBump:.015,folioBump:.010,leatherRoughness:.77,leatherBump:.023,paperRoughness:.94,waterDepth:.46,waterReflection:.42,waterGlint:.39},
 {name:'silver-polish',metalness:.81,brassRoughness:.40,stoneBump:.013,woodBump:.012,folioBump:.010,leatherRoughness:.75,leatherBump:.021,paperRoughness:.92,waterDepth:.52,waterReflection:.48,waterGlint:.46},
 {name:'weathered-copper',metalness:.74,brassRoughness:.54,stoneBump:.025,woodBump:.019,folioBump:.013,leatherRoughness:.82,leatherBump:.029,paperRoughness:.95,waterDepth:.39,waterReflection:.34,waterGlint:.38},
 {name:'chalk-and-vellum',metalness:.75,brassRoughness:.55,stoneBump:.023,woodBump:.017,folioBump:.012,leatherRoughness:.84,leatherBump:.027,paperRoughness:.95,waterDepth:.41,waterReflection:.36,waterGlint:.34},
 {name:'tempered-bronze',metalness:.73,brassRoughness:.59,stoneBump:.028,woodBump:.021,folioBump:.014,leatherRoughness:.85,leatherBump:.030,paperRoughness:.96,waterDepth:.38,waterReflection:.29,waterGlint:.30},
 {name:'moon-silver',metalness:.80,brassRoughness:.44,stoneBump:.016,woodBump:.013,folioBump:.010,leatherRoughness:.76,leatherBump:.024,paperRoughness:.93,waterDepth:.55,waterReflection:.47,waterGlint:.43},
 {name:'champagne-gilt',metalness:.82,brassRoughness:.39,stoneBump:.015,woodBump:.013,folioBump:.010,leatherRoughness:.75,leatherBump:.022,paperRoughness:.92,waterDepth:.50,waterReflection:.46,waterGlint:.45}
];
export function atelierSurfaceForRound(round:number){return ATELIER_SURFACES[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}
/** Sample the scalar reflectance used by the water shader for validation. */
export function waterFresnel(cosine:number,reflection:number,gloss:number){
 const clamp=(n:number)=>Math.max(0,Math.min(1,Number.isFinite(n)?n:0));
 return (.02+.98*Math.pow(1-clamp(cosine),5))*clamp(reflection)*clamp(gloss);
}

/** One handcrafted scenic landmark per chapter. Coordinates and dimensions are
 * fractions of the existing clearing radius, independent of engine cells. */
type VistaMaterial='stone'|'brass'|'leaf'|'accent';
export type VistaPart=Readonly<{shape:'box'|'column'|'gem';material:VistaMaterial;x:number;y:number;z:number;w:number;h:number;d:number}>;
const vb=(material:VistaMaterial,x:number,y:number,z:number,w:number,h:number,d:number):VistaPart=>({shape:'box',material,x,y,z,w,h,d});
const vc=(material:VistaMaterial,x:number,y:number,z:number,r:number,h:number):VistaPart=>({shape:'column',material,x,y,z,w:r*2,h,d:r*2});
const vg=(material:VistaMaterial,x:number,y:number,z:number,w:number,h:number,d:number):VistaPart=>({shape:'gem',material,x,y,z,w,h,d});
export const CHAPTER_VISTAS:readonly Readonly<{name:string;parts:readonly VistaPart[]}>[]=[
 {name:'sun-gate',parts:[vb('stone',0,.055,0,.78,.11,.44),vb('brass',0,.12,0,.72,.025,.40),...[-1,1].flatMap(s=>[vb('stone',s*.25,.35,0,.14,.45,.16),vb('brass',s*.25,.59,0,.18,.035,.20),vb('stone',s*.25,.15,0,.20,.06,.22)]),vb('stone',0,.64,0,.69,.085,.20),vb('brass',0,.70,0,.58,.035,.17),vg('accent',0,.80,0,.16,.17,.13)]},
 {name:'emerald-pergola',parts:[vc('stone',0,.055,0,.39,.11),...[-1,1].flatMap(x=>[-1,1].flatMap(z=>[vc('stone',x*.23,.32,z*.20,.05,.43),vc('brass',x*.23,.55,z*.20,.075,.05)])),...[-1,1].map(s=>vb('stone',s*.23,.60,0,.09,.08,.54)),...[-1,0,1].map(s=>vb('leaf',0,.67,s*.17,.58,.085,.12)),vg('accent',0,.76,0,.14,.14,.14)]},
 {name:'silver-pavilion',parts:[vc('stone',0,.055,0,.37,.11),vc('brass',0,.125,0,.31,.03),...[-1,1].flatMap(x=>[-1,1].map(z=>vc('stone',x*.19,.34,z*.19,.045,.41))),vc('stone',0,.59,0,.32,.075),vg('stone',0,.71,0,.68,.21,.68),vg('brass',0,.85,0,.105,.13,.105)]},
 {name:'amber-watchtower',parts:[vb('stone',0,.06,0,.67,.12,.58),vb('stone',0,.34,0,.40,.48,.40),...[-1,1].map(s=>vb('brass',s*.13,.43,.207,.04,.17,.025)),vb('brass',0,.59,0,.49,.055,.49),vb('stone',0,.64,0,.45,.055,.45),...[-1,1].flatMap(x=>[-1,1].map(z=>vb('stone',x*.18,.73,z*.18,.11,.16,.11))),vg('accent',0,.80,0,.14,.15,.14)]},
 {name:'mist-cairn',parts:[vc('stone',0,.05,0,.40,.10),...[-1,1].flatMap(s=>[vb('stone',s*.23,.30,0,.16,.46,.20),vb('stone',s*.23,.55,0,.19,.09,.23)]),vb('stone',0,.63,0,.67,.12,.25),vb('brass',0,.70,0,.39,.025,.18),vg('accent',0,.35,0,.12,.21,.12),...[-1,1].map(s=>vg('stone',0,.20,s*.29,.14,.22,.14))]},
 {name:'cinder-forge',parts:[vc('stone',0,.06,0,.38,.12),vb('stone',0,.29,-.13,.53,.34,.23),...[-1,1].map(s=>vb('stone',s*.23,.30,.08,.11,.36,.25)),vb('brass',0,.49,0,.57,.065,.44),vb('stone',0,.59,-.10,.23,.18,.22),vb('brass',0,.70,-.10,.27,.045,.27),vg('accent',0,.22,.08,.20,.23,.17),...[-1,1].map(s=>vg('accent',s*.17,.15,.20,.09,.13,.09))]},
 {name:'lunar-observatory',parts:[vc('stone',0,.065,0,.37,.13),vc('brass',0,.15,0,.31,.04),vc('stone',0,.31,0,.10,.29),vc('stone',0,.49,0,.22,.075),...[-1,1].flatMap(s=>[vb('brass',s*.17,.59,0,.035,.23,.045),vb('brass',s*.11,.72,0,.13,.035,.045)]),vg('accent',0,.65,0,.15,.23,.15),...[-1,0,1].map(s=>vb('brass',s*.13,.19,.22,.035,.025,.055))]},
 {name:'stellar-altar',parts:[vc('stone',0,.065,0,.39,.13),vc('brass',0,.15,0,.33,.04),...[-1,1].flatMap(x=>[-1,1].flatMap(z=>[vc('stone',x*.22,.35,z*.22,.045,.38),vg('brass',x*.22,.59,z*.22,.11,.13,.11)])),vc('stone',0,.29,0,.115,.22),vg('accent',0,.58,0,.25,.40,.25),vg('brass',0,.81,0,.095,.105,.095)]}
];
export function vistaForRound(round:number){return CHAPTER_VISTAS[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}
export function vistaFootprint(p:VistaPart){return Math.hypot(p.x,p.z)+(p.shape==='column'?p.w/2:Math.hypot(p.w,p.d)/2);}

/** Small botanical sculptures in the original understory instance batch.
 * Every prototype fits a .10 world-unit radius at unit scale; colours are
 * per-face pigments, not extra materials, textures or lights. */
export type BotanicalProfile=Readonly<{name:string;form:'grass'|'fern'|'reed'|'mushroom'|'heather'|'crystal'|'silver'|'flower';leaf:number;tip:number;flower:number;height:number}>;
export const BOTANICAL_PROFILES:readonly BotanicalProfile[]=[
 {name:'meadow-daisies',form:'flower',leaf:0x6d874b,tip:0xd9ad50,flower:0xffefd0,height:.115},
 {name:'emerald-ferns',form:'fern',leaf:0x4c8056,tip:0x9dbb72,flower:0xc9dba1,height:.12},
 {name:'marsh-reeds',form:'reed',leaf:0x718e77,tip:0xa9c1a8,flower:0xd9d3a9,height:.14},
 {name:'amber-fungi',form:'mushroom',leaf:0x9a7652,tip:0xe1bb79,flower:0xb96c48,height:.105},
 {name:'alpine-heather',form:'heather',leaf:0x6f8580,tip:0xabc4b8,flower:0xc9b3c9,height:.095},
 {name:'cinder-shards',form:'crystal',leaf:0x675c58,tip:0xc18a58,flower:0xe9a46c,height:.115},
 {name:'silver-leaves',form:'silver',leaf:0x929eae,tip:0xc8d4e5,flower:0xe4ddf0,height:.12},
 {name:'stellar-blossoms',form:'flower',leaf:0x779c77,tip:0xb1cf91,flower:0xf2e5ad,height:.125}
];
export function botanicalForRound(round:number){return BOTANICAL_PROFILES[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}
type BotanicalPoint=readonly [number,number,number];
export function botanicalMesh(profile:BotanicalProfile){
 const positions:number[]=[],pigments:number[]=[];
 const tri=(a:BotanicalPoint,b:BotanicalPoint,c:BotanicalPoint,color:number)=>{positions.push(...a,...b,...c);pigments.push(color,color,color);};
 const blade=(x:number,z:number,a:number,h:number,bend:number,w:number)=>{
  const dx=Math.cos(a),dz=Math.sin(a),sx=-dz*w,sz=dx*w;
  const left:BotanicalPoint=[x+sx,0,z+sz],right:BotanicalPoint=[x-sx,0,z-sz],mid:BotanicalPoint=[x+dx*bend*.42,h*.58,z+dz*bend*.42],tip:BotanicalPoint=[x+dx*bend,h,z+dz*bend];
  tri(left,right,mid,profile.leaf);tri(left,mid,tip,profile.tip);tri(mid,right,tip,profile.leaf);
 };
 const diamond=(x:number,y:number,z:number,r:number,h:number,color:number)=>{
  const top:BotanicalPoint=[x,y+h,z],bottom:BotanicalPoint=[x,y,z];
  for(let i=0;i<4;i++){const a=i*Math.PI/2,b=(i+1)*Math.PI/2,p:BotanicalPoint=[x+r*Math.cos(a),y+h*.35,z+r*Math.sin(a)],q:BotanicalPoint=[x+r*Math.cos(b),y+h*.35,z+r*Math.sin(b)];tri(top,p,q,color);tri(bottom,q,p,profile.leaf);}
 };
 const flower=(x:number,z:number,h:number,r:number)=>{
  blade(x,z,0,h,0,.005);blade(x,z,Math.PI/2,h,0,.005);
  const petals=profile.name==='meadow-daisies'?8:5;
  for(let i=0;i<petals;i++){const a=i*Math.PI*2/petals,dx=Math.cos(a),dz=Math.sin(a),p:BotanicalPoint=[x+dx*r,h+.006,z+dz*r],l:BotanicalPoint=[x+dx*r*.45-dz*r*.35,h+.002,z+dz*r*.45+dx*r*.35],q:BotanicalPoint=[x+dx*r*.45+dz*r*.35,h+.002,z+dz*r*.45-dx*r*.35];tri([x,h,z],l,p,profile.flower);tri([x,h,z],p,q,profile.flower);}
  diamond(x,h,z,r*.26,.012,profile.tip);
 };
 const h=profile.height;
 switch(profile.form){
 case 'fern':case 'silver':
  for(let i=0;i<5;i++){const a=i*2.39996;blade(0,0,a,h,.073,.009);for(let j=1;j<=2;j++)for(const s of [-1,1]){const r=j*.021,x=Math.cos(a)*r,z=Math.sin(a)*r,ang=a+s*.85,y=h*(.28+j*.15);tri([x,y,z],[x+Math.cos(ang)*.035,y+.021,z+Math.sin(ang)*.035],[x+Math.cos(a)*.020,y+.012,z+Math.sin(a)*.020],profile.tip);}}break;
 case 'mushroom':
  for(let i=0;i<3;i++){const a=i*2.39996,x=Math.cos(a)*.043,z=Math.sin(a)*.043,top=h*(.7+i*.12);blade(x,z,0,top,0,.009);blade(x,z,Math.PI/2,top,0,.009);for(let j=0;j<6;j++){const v=j*Math.PI/3,b=(j+1)*Math.PI/3;tri([x,top+.018,z],[x+.027*Math.cos(v),top-.004,z+.027*Math.sin(v)],[x+.027*Math.cos(b),top-.004,z+.027*Math.sin(b)],profile.flower);}}break;
 case 'crystal':
  for(let i=0;i<4;i++){const a=i*2.39996;diamond(Math.cos(a)*.042,0,Math.sin(a)*.042,.024,h*(.58+i*.12),i%2?profile.tip:profile.flower);}break;
 case 'reed':
  for(let i=0;i<6;i++){const a=i*2.39996,x=Math.cos(a)*.035,z=Math.sin(a)*.035,top=h*(.74+(i%3)*.10);blade(x,z,a,top,.025,.006);diamond(x+Math.cos(a)*.025,top-.018,z+Math.sin(a)*.025,.008,.024,profile.flower);}break;
 case 'heather':case 'flower':
  for(let i=0;i<5;i++)blade(0,0,i*2.39996,h*.55,.066,.013);
  for(let i=0;i<2;i++){const a=i*Math.PI+.4;flower(Math.cos(a)*.030,Math.sin(a)*.030,h*(.78+i*.15),profile.form==='heather'?.017:.026);}break;
 default:for(let i=0;i<7;i++)blade(0,0,i*2.39996,h*(.7+(i%3)*.1),.072,.013);
 }
 return {positions,pigments,triangles:positions.length/9};
}

/** Rooted, low-amplitude ambient motion. One scene clock, no game RNG.
 * The upper column of each instance matrix bends without moving its root. */
export type DioramaWind=Readonly<{name:string;tree:number;plant:number;rate:number;angle:number;ornament:number}>;
export const DIORAMA_WINDS:readonly DioramaWind[]=[
 {name:'meadow-breeze',tree:.018,plant:.105,rate:.82,angle:.35,ornament:.12},
 {name:'garden-whisper',tree:.014,plant:.085,rate:.67,angle:1.10,ornament:.10},
 {name:'marsh-drift',tree:.022,plant:.135,rate:.58,angle:2.20,ornament:.09},
 {name:'autumn-breeze',tree:.027,plant:.15,rate:.92,angle:-.55,ornament:.13},
 {name:'highland-air',tree:.023,plant:.095,rate:.74,angle:2.65,ornament:.08},
 {name:'cinder-stillness',tree:.004,plant:0,rate:.48,angle:.90,ornament:.09},
 {name:'lunar-whisper',tree:.009,plant:.06,rate:.43,angle:-1.25,ornament:.16},
 {name:'stellar-breath',tree:.012,plant:.08,rate:.56,angle:.20,ornament:.18}
];
export function dioramaWindForRound(round:number){return DIORAMA_WINDS[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}
export function dioramaWindPose(profile:DioramaWind,time:number,phase:number,plant=false,reduced=false){
 if(reduced)return {x:0,z:0};
 const t=(Number.isFinite(time)?time:0)*profile.rate,p=Number.isFinite(phase)?phase:0,amp=plant?profile.plant:profile.tree;
 if(amp===0)return {x:0,z:0};
 const s=amp*(.67*Math.sin(t+p)+.33*Math.sin(t*.47-p*.6));
 return {x:s*Math.cos(profile.angle),z:s*Math.sin(profile.angle)};
}
export function dioramaOrnament(profile:DioramaWind,time:number,reduced=false){
 return reduced?0:profile.ornament*Math.sin((Number.isFinite(time)?time:0)*profile.rate*.72);
}

/** Atmospheric particles use the same point batch in all chapters. The layout
 * reserves the route and plaques in map coordinates, with clearance for drift. */
export type AtmosphereLayer=Readonly<{name:string;drift:number;low:number;high:number;period:number;opacity:number;flow:'float'|'fall'|'rise'}>;
export const ATMOSPHERE_LAYERS:readonly AtmosphereLayer[]=[
 {name:'meadow-pollen',drift:.12,low:.30,high:.84,period:12,opacity:.78,flow:'float'},
 {name:'garden-fireflies',drift:.22,low:.26,high:.85,period:8,opacity:.90,flow:'float'},
 {name:'silver-bank-mist',drift:.25,low:.14,high:.28,period:14,opacity:.74,flow:'float'},
 {name:'amber-leaf-fall',drift:.23,low:.15,high:1.04,period:8,opacity:.86,flow:'fall'},
 {name:'highland-snow',drift:.18,low:.18,high:1.12,period:11,opacity:.87,flow:'fall'},
 {name:'cinder-embers',drift:.12,low:.15,high:.91,period:6,opacity:.89,flow:'rise'},
 {name:'lunar-dust',drift:.12,low:.27,high:.74,period:13,opacity:.81,flow:'float'},
 {name:'stellar-motes',drift:.16,low:.32,high:1.01,period:12,opacity:.85,flow:'float'}
];
export function atmosphereLayerForRound(round:number){return ATMOSPHERE_LAYERS[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}
export type AtmosphereAnchor=Readonly<{x:number;y:number;phase:number}>;
export function atmosphereAnchors(route:readonly {x:number;y:number}[],labels:readonly {x:number;y:number}[],count:number,layer:AtmosphereLayer,seed:number){
 const out:AtmosphereAnchor[]=[];let state=(seed|0)>>>0;
 const rnd=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 const wanted=Math.max(0,Math.min(36,Math.floor(count)||0)),margin=layer.drift*40;
 for(let i=0;i<2200&&out.length<wanted;i++){
  const x=22+rnd()*476,y=22+rnd()*376;
  if(route.some(q=>Math.hypot(q.x-x,q.y-y)<22+margin)||labels.some(q=>Math.hypot(q.x-x,q.y-y)<10+margin))continue;
  if(out.some(q=>Math.hypot(q.x-x,q.y-y)<9))continue;
  out.push({x,y,phase:rnd()});
 }
 return out;
}
export function atmosphereParticle(layer:AtmosphereLayer,anchor:AtmosphereAnchor,seconds:number,reduced=false){
 const t=reduced?0:Math.max(0,Number.isFinite(seconds)?seconds:0);
 const phase=anchor.phase,p=((t/layer.period+phase)%1+1)%1,angle=2*Math.PI*p,offset=phase*2*Math.PI;
 const r=layer.drift,dx=r*.72*Math.sin(angle+offset),dz=r*.69*Math.cos(angle-offset*.7);
 const fade=Math.sin(Math.PI*p)**2;
 const height=layer.flow==='fall'?1-p:layer.flow==='rise'?p:.5+.5*Math.sin(angle+offset);
 return {x:(anchor.x-260)/40+dx,y:layer.low+(layer.high-layer.low)*height,z:(anchor.y-210)/40+dz,alpha:layer.opacity*(layer.flow==='float'?.55+.45*fade:fade)};
}

/** Art-directed composition, constrained to the already verified clearings.
 * Preferred anchors are map coordinates; the route itself never moves.
 * The view corridor opens from the chosen vista toward the fore edge. */
export type ChapterComposition=Readonly<{name:string;anchor:readonly [number,number];axis:number;spread:number;foreground:number;cluster:number;tint:string}>;
export const CHAPTER_COMPOSITIONS:readonly ChapterComposition[]=[
 {name:'golden-triads',anchor:[170,140],axis:.35,spread:62,foreground:.23,cluster:.13,tint:'#f8e2a8'},
 {name:'formal-garden',anchor:[350,145],axis:0,spread:55,foreground:.21,cluster:.19,tint:'#d0e7ba'},
 {name:'silver-shoreline',anchor:[176,275],axis:-.42,spread:72,foreground:.26,cluster:.17,tint:'#cfe5ea'},
 {name:'amber-groves',anchor:[345,150],axis:.65,spread:58,foreground:.24,cluster:.23,tint:'#efca9b'},
 {name:'mountain-opening',anchor:[175,135],axis:-.60,spread:78,foreground:.28,cluster:.16,tint:'#e2e8e4'},
 {name:'cinder-clearing',anchor:[345,270],axis:.18,spread:70,foreground:.25,cluster:.22,tint:'#eac0a0'},
 {name:'lunar-court',anchor:[165,150],axis:0,spread:60,foreground:.22,cluster:.18,tint:'#d6d8ec'},
 {name:'stellar-axis',anchor:[345,135],axis:-.22,spread:66,foreground:.24,cluster:.16,tint:'#f4e3b5'}
];
export function compositionForRound(round:number){return CHAPTER_COMPOSITIONS[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}
export function composeScenicSites(sites:readonly ScenicSite[],round:number){
 const p=compositionForRound(round),score=(s:ScenicSite)=>Math.hypot(s.x-p.anchor[0],s.y-p.anchor[1])*.20-s.radius*2.6;
 return [...sites].sort((a,b)=>score(a)-score(b)||a.x-b.x||a.y-b.y);
}
export function compositionWeight(x:number,y:number,profile:ChapterComposition,focus:ScenicSite|undefined){
 if(!focus)return 1;
 const dx=x-focus.x,dy=y-focus.y,along=dx*Math.sin(profile.axis)+dy*Math.cos(profile.axis),across=dx*Math.cos(profile.axis)-dy*Math.sin(profile.axis);
 // Leave a low, open foreground and group taller silhouettes in bands to either side.
 const corridor=Math.exp(-Math.pow(across/profile.spread,2))*Math.max(0,Math.min(1,(along+20)/90));
 const bands=.5+.5*Math.cos(across*.043+along*.014);
 const near=Math.exp(-Math.pow((Math.hypot(dx,dy)-focus.radius)/45,2));
 return Math.max(.68,Math.min(1,1-profile.foreground*corridor-profile.cluster*(1-bands)*(.45+.55*near)));
}
export function composePlanting(layout:ReturnType<typeof vegetationLayout>,sites:readonly ScenicSite[],round:number){
 const profile=compositionForRound(round),focus=sites[0];
 const shape=(p:Planting,small:boolean)=>{const weight=compositionWeight(p.x,p.y,profile,focus),s=Math.max(.68,(small?.86+.14*weight:weight)*(round===1?dawnPlantingFactor(p,focus,small):1));
  return {...p,scale:p.scale*s,radius:p.radius*s};
 };
 return {trees:layout.trees.map(p=>shape(p,false)),understory:layout.understory.map(p=>shape(p,true))};
}
