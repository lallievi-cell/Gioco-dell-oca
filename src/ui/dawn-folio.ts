/** Alba dorata illumination is confined to the existing outer folio margins. */
export const DAWN_BINDING={leather:0x293d32,paper:0xe9d5a9,edge:0xc2a16a,ribbon:0xb8833c} as const;
export type FolioPoint={x:number;y:number};
export function dawnMarginOrnaments(w:number,h:number){
 const result:{x:number;y:number;radius:number;kind:'sun'|'vine'}[]=[];
 for(const x of [25,w-25]){
  for(let i=0;i<11;i++)result.push({x,y:103+i*(h-206)/10,radius:8,kind:i%2===0?'sun':'vine'});
 }
 return result;
}
export function solarSeal(ctx:CanvasRenderingContext2D,r:number){
 const ring=(radius:number,width:number,color:string)=>{ctx.beginPath();ctx.arc(0,0,radius,0,Math.PI*2);ctx.lineWidth=width;ctx.strokeStyle=color;ctx.stroke();};
 ring(r,.8,'#76532f');ring(r*.88,1.0,'#bf9851');ring(r*.39,.8,'#8e622c');
 for(let i=0;i<12;i++){
  const a=i*Math.PI/6;ctx.save();ctx.rotate(a);
  ctx.beginPath();ctx.moveTo(0,-r*.80);ctx.lineTo(-r*.105,-r*.45);ctx.lineTo(r*.105,-r*.45);ctx.closePath();
  ctx.fillStyle=i%2?'#a77b3b':'#d8b66c';ctx.fill();ctx.restore();
 }
 const g=ctx.createRadialGradient(-r*.08,-r*.10,0,0,0,r*.31);g.addColorStop(0,'#fff0c1');g.addColorStop(1,'#b58a45');ctx.fillStyle=g;ctx.beginPath();ctx.arc(0,0,r*.31,0,Math.PI*2);ctx.fill();
}
export function dawnMarginalia(ctx:CanvasRenderingContext2D,w:number,h:number){
 ctx.save();
 // Outer rules and small rosettes leave the title, numbers and central illustration untouched.
 ctx.strokeStyle='#9d783d88';ctx.lineWidth=.8;
 for(const x of [9,w-9]){ctx.beginPath();ctx.moveTo(x,74);ctx.lineTo(x,h-74);ctx.stroke();}
 for(const p of dawnMarginOrnaments(w,h)){
  ctx.save();ctx.translate(p.x,p.y);
  if(p.kind==='sun')solarSeal(ctx,p.radius);
  else{
   ctx.strokeStyle='#718153';ctx.lineWidth=.9;ctx.beginPath();ctx.moveTo(0,-9);ctx.quadraticCurveTo(-4,0,0,9);ctx.stroke();
   for(const s of [-1,1]){ctx.beginPath();ctx.moveTo(0,0);ctx.quadraticCurveTo(s*8,-7,s*7,-1);ctx.quadraticCurveTo(s*3,3,0,0);ctx.fillStyle='#84945e';ctx.fill();ctx.stroke();}
  }
  ctx.restore();
 }
 ctx.restore();
}
export function dawnCoverDetail(ctx:CanvasRenderingContext2D,w:number,h:number){
 ctx.save();ctx.scale(w/512,h/768);
 // Hand-tooled double rules and repeating gold lozenges, outside the title and spiral.
 ctx.strokeStyle='#8c7449';ctx.lineWidth=1;ctx.strokeRect(16,16,480,736);ctx.strokeRect(48,48,416,672);
 for(const x of [56,456])for(let i=0;i<12;i++){
  const y=82+i*54;ctx.beginPath();ctx.moveTo(x,y-5);ctx.lineTo(x+3,y);ctx.lineTo(x,y+5);ctx.lineTo(x-3,y);ctx.closePath();ctx.fillStyle='#b5945d';ctx.fill();
 }
 for(const x of [75,437])for(const y of [76,692]){ctx.save();ctx.translate(x,y);solarSeal(ctx,15);ctx.restore();}
 ctx.restore();
}
