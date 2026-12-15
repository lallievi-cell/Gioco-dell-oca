/** Art direction of the eight illuminated leaves. No new scene objects. */
export type ChapterIdentity=Readonly<{motif:string;paper:string;edge:string;ink:string;metal:string;ribbon:number;caption:string}>;
export const CHAPTER_IDENTITIES:readonly ChapterIdentity[]=[
 {motif:'sunburst',paper:'#faedce',edge:'#e2c895',ink:'#72502c',metal:'#b28a40',ribbon:0xb8833c,caption:'Là dove nasce il cammino'},
 {motif:'ivy',paper:'#e8edce',edge:'#c5d3a3',ink:'#3d6046',metal:'#8c9250',ribbon:0x47724d,caption:'Tra i custodi del verde'},
 {motif:'ripples',paper:'#e4edf0',edge:'#b9cfd2',ink:'#415d70',metal:'#8b9b9b',ribbon:0x527f94,caption:'Oltre il riflesso delle acque'},
 {motif:'oak',paper:'#f4e3c9',edge:'#d8ad7b',ink:'#7a492e',metal:'#b17c42',ribbon:0xa35737,caption:'Sotto le chiome di rame'},
 {motif:'peaks',paper:'#e8e9dc',edge:'#c6cbd0',ink:'#536570',metal:'#9d9f9b',ribbon:0x758993,caption:'Al di là delle nebbie'},
 {motif:'flame',paper:'#eed8c0',edge:'#c99a7c',ink:'#793c29',metal:'#aa6d39',ribbon:0x9c4634,caption:'Nel cuore della brace'},
 {motif:'crescent',paper:'#e0e3ef',edge:'#b9bcd6',ink:'#4d507c',metal:'#9b93b1',ribbon:0x62629b,caption:'Sotto il sigillo della luna'},
 {motif:'constellation',paper:'#f2ecd8',edge:'#d5d9bb',ink:'#365e60',metal:'#b79851',ribbon:0x447f75,caption:'Dove il cielo incontra il giardino'}
];
export function identityForRound(round:number){return CHAPTER_IDENTITIES[Math.max(0,Math.min(7,Math.floor(Number.isFinite(round)?round:1)-1))];}
/** Original engravings, drawn into existing textures, with normalized 16px footprint. */
export function engraveChapter(ctx:CanvasRenderingContext2D,motif:string){
 const line=(points:number[][])=>{ctx.beginPath();points.forEach(([x,y],i)=>i?ctx.lineTo(x,y):ctx.moveTo(x,y));ctx.stroke();};
 const circle=(x:number,y:number,r:number)=>{ctx.beginPath();ctx.arc(x,y,r,0,Math.PI*2);ctx.stroke();};
 switch(motif){
 case 'sunburst':circle(0,0,3);for(let i=0;i<8;i++){const a=i*Math.PI/4;line([[Math.cos(a)*4.5,Math.sin(a)*4.5],[Math.cos(a)*7.5,Math.sin(a)*7.5]]);}break;
 case 'ivy':line([[-7,0],[7,0]]);for(const s of [-1,1]){ctx.beginPath();ctx.moveTo(s*5,0);ctx.quadraticCurveTo(s*4,-7,-s*1,-3);ctx.quadraticCurveTo(s*1,1,s*5,0);ctx.stroke();}break;
 case 'ripples':for(const y of [-4,0,4]){ctx.beginPath();ctx.moveTo(-7,y);ctx.quadraticCurveTo(-3,y-4,0,y);ctx.quadraticCurveTo(3,y+4,7,y);ctx.stroke();}break;
 case 'oak':line([[-7,0],[7,0]]);ctx.beginPath();ctx.moveTo(-6,0);ctx.quadraticCurveTo(-8,-5,-3,-4);ctx.quadraticCurveTo(-2,-8,1,-4);ctx.quadraticCurveTo(6,-6,7,0);ctx.quadraticCurveTo(6,6,1,4);ctx.quadraticCurveTo(-2,8,-3,4);ctx.quadraticCurveTo(-8,5,-6,0);ctx.stroke();break;
 case 'peaks':line([[-8,5],[-3,-5],[0,0],[3,-7],[8,5],[-8,5]]);line([[1,-3],[3,-7],[5,-3]]);break;
 case 'flame':ctx.beginPath();ctx.moveTo(0,-8);ctx.bezierCurveTo(8,-1,7,6,0,7);ctx.bezierCurveTo(-7,6,-6,-2,0,-8);ctx.moveTo(0,6);ctx.quadraticCurveTo(-4,1,1,-2);ctx.quadraticCurveTo(4,2,0,6);ctx.stroke();break;
 case 'crescent':ctx.beginPath();ctx.arc(0,0,7,-Math.PI*.42,Math.PI*.42,true);ctx.quadraticCurveTo(-5,0,1.74,-6.78);ctx.stroke();circle(4,0,1);break;
 default:line([[-7,4],[-3,-5],[2,1],[7,-5]]);for(const [x,y] of [[-7,4],[-3,-5],[2,1],[7,-5]])circle(x,y,1.1);break;
 }
}
