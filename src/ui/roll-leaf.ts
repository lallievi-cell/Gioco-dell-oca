import {DICE_FIELD,collisionInk} from './dice-field-layout.ts';
import {identityForRound,engraveChapter} from './chapter-identity.ts';
/** The ink remains on the surface; the worker's rigid-body floor stays flat. */
export const ROLL_LEAF={width:DICE_FIELD.leafWidth,depth:DICE_FIELD.leafDepth,scale:DICE_FIELD.scale,widthPx:1024,heightPx:656,margin:36} as const;
export function rollLeafLayout(round:number){
 const identity=identityForRound(round),w=ROLL_LEAF.widthPx,h=ROLL_LEAF.heightPx;
 return {identity,w,h,corners:[[49,49],[w-49,49],[49,h-49],[w-49,h-49]] as const,seed:1973+Math.max(1,Math.min(8,Math.floor(Number.isFinite(round)?round:1)))*107};
}
export function paintRollLeaf(ctx:CanvasRenderingContext2D,round:number){
 const {identity,w,h,corners,seed}=rollLeafLayout(round);
 const wash=ctx.createRadialGradient(w*.48,h*.45,30,w*.48,h*.45,w*.66);wash.addColorStop(0,identity.paper);wash.addColorStop(.8,identity.paper);wash.addColorStop(1,identity.edge);ctx.fillStyle=wash;ctx.fillRect(0,0,w,h);
 let state=seed;const random=()=>{state=(Math.imul(state,1664525)+1013904223)>>>0;return state/4294967296;};
 // Fine irregular paper fibres and faded ink, rather than a uniform plastic slab.
 for(let i=0;i<11500;i++){const x=random()*w,y=random()*h;ctx.fillStyle=i%3?'#76542a0d':'#fffaf020';ctx.fillRect(x,y,.6+random()*2.2,.35+random()*.8);}
 for(let i=0;i<35;i++){const x=random()*w,y=random()*h,r=18+random()*85,g=ctx.createRadialGradient(x,y,0,x,y,r);g.addColorStop(0,'#8e65310b');g.addColorStop(1,'#8e653100');ctx.fillStyle=g;ctx.fillRect(x-r,y-r,2*r,2*r);}
 // Two gold rules, tiny manuscript flourishes and an almost invisible chapter watermark.
 ctx.strokeStyle=identity.metal;ctx.globalAlpha=.78;ctx.lineWidth=2;const edge=collisionInk(w,h);ctx.strokeRect(edge.x,edge.y,w-2*edge.x,h-2*edge.y);ctx.globalAlpha=.45;ctx.lineWidth=.9;ctx.strokeRect(29,29,w-58,h-58);
 for(const [x,y] of corners){ctx.save();ctx.translate(x,y);ctx.scale(2.5,2.5);ctx.strokeStyle=identity.ink;ctx.lineWidth=.65;ctx.globalAlpha=.72;engraveChapter(ctx,identity.motif);ctx.restore();}
 ctx.save();ctx.translate(w/2,h/2);ctx.scale(16,16);ctx.globalAlpha=.075;ctx.strokeStyle=identity.ink;ctx.lineWidth=.42;engraveChapter(ctx,identity.motif);ctx.restore();
 ctx.globalAlpha=.42;ctx.strokeStyle=identity.metal;ctx.lineWidth=1;for(const x of [w*.22,w*.78]){ctx.beginPath();ctx.moveTo(x,29);ctx.lineTo(x,35);ctx.stroke();ctx.beginPath();ctx.moveTo(x,h-29);ctx.lineTo(x,h-35);ctx.stroke();}
 ctx.globalAlpha=.85;ctx.fillStyle=identity.ink;ctx.font='600 13px Georgia';ctx.textAlign='center';ctx.textBaseline='middle';ctx.fillText('FORTUNA  ·  INGEGNO',w/2,36);ctx.font='italic 13px Georgia';ctx.fillText(identity.caption,w/2,h-36);ctx.globalAlpha=1;
}
